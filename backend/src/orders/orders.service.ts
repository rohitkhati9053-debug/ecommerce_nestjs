import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  MessageEvent,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { filter, interval, map, merge, Observable, Subject } from 'rxjs';
import { Cart } from '../cart/schemas/cart.schema';
import { Product } from '../products/schemas/product.schema';
import { User } from '../users/schemas/user.schema';
import { AuthUser } from '../common/types/auth-user.type';
import { CreateOrderDto } from './dto/create-order.dto';
import { Order, OrderDocument, OrderItem, OrderStatus } from './schemas/order.schema';

@Injectable()
export class OrdersService {
  private readonly statusEvents = new Subject<{
    userId: string;
    orderId: string;
    status: OrderStatus;
  }>();

  constructor(
    @InjectModel(Order.name) private readonly orders: Model<Order>,
    @InjectModel(Cart.name) private readonly carts: Model<Cart>,
    @InjectModel(Product.name) private readonly products: Model<Product>,
    @InjectModel(User.name) private readonly users: Model<User>,
  ) {}

  async create(userId: string, dto: CreateOrderDto): Promise<OrderDocument> {
    const session = await this.orders.db.startSession();
    try {
      let created: OrderDocument | undefined;
      await session.withTransaction(async () => {
        const cart = await this.carts
          .findOne({ user: new Types.ObjectId(userId) })
          .session(session)
          .exec();
        if (!cart?.items.length) throw new BadRequestException('Cart is empty');
        const items: OrderItem[] = [];
        for (const cartItem of cart.items) {
          const product = await this.products
            .findOne({ _id: cartItem.product, isActive: true })
            .session(session)
            .exec();
          if (!product) throw new BadRequestException('A product in your cart is no longer available');
          if (product.stock < cartItem.quantity)
            throw new BadRequestException(
              product.stock === 0
                ? `${product.name} is currently out of stock`
                : `Only ${product.stock} units of ${product.name} are available. Update your cart to continue.`,
            );
          const updated = await this.products
            .updateOne(
              { _id: product._id, stock: { $gte: cartItem.quantity } },
              { $inc: { stock: -cartItem.quantity } },
              { session },
            )
            .exec();
          if (!updated.modifiedCount)
            throw new BadRequestException(`${product.name} is out of stock`);
          items.push({
            product: product._id,
            name: product.name,
            image: product.images[0] ?? '',
            price: product.price,
            quantity: cartItem.quantity,
          });
        }
        const subtotal =
          Math.round(items.reduce((sum, item) => sum + item.price * item.quantity, 0) * 100) / 100;
        const couponCode = dto.couponCode?.trim().toUpperCase();
        let discount = 0;
        if (couponCode) {
          if (couponCode !== 'WELCOME10') throw new BadRequestException('Coupon code is invalid');
          if (subtotal < 500) throw new BadRequestException('WELCOME10 requires an order of at least ₹500');
          const alreadyUsed = await this.orders
            .exists({ user: new Types.ObjectId(userId), couponCode, status: { $nin: ['cancelled', 'failed'] } })
            .session(session);
          if (alreadyUsed) throw new BadRequestException('This coupon has already been used');
          discount = Math.min(Math.round(subtotal * 0.1 * 100) / 100, 1000);
        }
        const total = Math.round((subtotal - discount) * 100) / 100;
        [created] = await this.orders.create(
          [
            {
              user: new Types.ObjectId(userId),
              items,
              shippingAddress: dto.shippingAddress,
              paymentMethod: 'COD',
              subtotal,
              discount,
              ...(couponCode ? { couponCode } : {}),
              total,
            },
          ],
          { session },
        );
        cart.items = [];
        await cart.save({ session });
      });
      if (!created) throw new BadRequestException('Could not create order');
      return created;
    } finally {
      await session.endSession();
    }
  }

  findOwn(userId: string): Promise<OrderDocument[]> {
    if (!Types.ObjectId.isValid(userId)) return Promise.resolve([]);
    return this.orders
      .find({ user: new Types.ObjectId(userId) })
      .sort({ createdAt: -1 })
      .exec();
  }
  findAll(): Promise<OrderDocument[]> {
    return this.orders.find().populate('user', 'name email').sort({ createdAt: -1 }).exec();
  }

  async getAdminAnalytics() {
    const now = new Date();
    const start = new Date(now);
    start.setUTCHours(0, 0, 0, 0);
    start.setUTCDate(start.getUTCDate() - 13);
    const activeSince = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const revenueStatuses: OrderStatus[] = ['delivered', 'completed'];
    const saleStatuses: OrderStatus[] = ['pending', 'confirmed', 'shipped', 'delivered', 'completed'];
    const customerIds = await this.users.distinct('_id', { role: 'user' }).exec();

    const [
      orderingUsers,
      activeUsers,
      lowStockProducts,
      overviewRows,
      dailyRows,
      statusRows,
      topProductRows,
    ] = await Promise.all([
      this.orders.distinct('user', { user: { $in: customerIds } }).then((ids) => ids.length),
      this.orders
        .distinct('user', { user: { $in: customerIds }, createdAt: { $gte: activeSince } })
        .then((ids) => ids.length),
      this.products.countDocuments({ isActive: true, stock: { $lte: 5 } }).exec(),
      this.orders
        .aggregate<{
          totalOrders: number;
          validOrders: number;
          grossSales: number;
          revenue: number;
          pendingOrders: number;
          unitsSold: number;
        }>([
          {
            $group: {
              _id: null,
              totalOrders: { $sum: 1 },
              validOrders: { $sum: { $cond: [{ $in: ['$status', saleStatuses] }, 1, 0] } },
              grossSales: {
                $sum: { $cond: [{ $in: ['$status', saleStatuses] }, '$total', 0] },
              },
              revenue: {
                $sum: { $cond: [{ $in: ['$status', revenueStatuses] }, '$total', 0] },
              },
              pendingOrders: {
                $sum: { $cond: [{ $in: ['$status', ['pending', 'confirmed']] }, 1, 0] },
              },
              unitsSold: {
                $sum: {
                  $cond: [
                    { $in: ['$status', saleStatuses] },
                    { $sum: '$items.quantity' },
                    0,
                  ],
                },
              },
            },
          },
        ])
        .exec(),
      this.orders
        .aggregate<{ date: string; orders: number; sales: number }>([
          { $match: { createdAt: { $gte: start }, status: { $in: saleStatuses } } },
          {
            $group: {
              _id: {
                $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'Asia/Kolkata' },
              },
              orders: { $sum: 1 },
              sales: { $sum: '$total' },
            },
          },
          { $sort: { _id: 1 } },
          { $project: { _id: 0, date: '$_id', orders: 1, sales: 1 } },
        ])
        .exec(),
      this.orders
        .aggregate<{ status: OrderStatus; count: number; value: number }>([
          { $group: { _id: '$status', count: { $sum: 1 }, value: { $sum: '$total' } } },
          { $project: { _id: 0, status: '$_id', count: 1, value: 1 } },
          { $sort: { count: -1 } },
        ])
        .exec(),
      this.orders
        .aggregate<{ productId: Types.ObjectId; name: string; quantity: number; sales: number }>([
          { $match: { status: { $in: saleStatuses } } },
          { $unwind: '$items' },
          {
            $group: {
              _id: '$items.product',
              name: { $first: '$items.name' },
              quantity: { $sum: '$items.quantity' },
              sales: { $sum: { $multiply: ['$items.price', '$items.quantity'] } },
            },
          },
          { $sort: { sales: -1 } },
          { $limit: 5 },
          { $project: { _id: 0, productId: '$_id', name: 1, quantity: 1, sales: 1 } },
        ])
        .exec(),
    ]);

    const overview = overviewRows[0] ?? {
      totalOrders: 0,
      validOrders: 0,
      grossSales: 0,
      revenue: 0,
      pendingOrders: 0,
      unitsSold: 0,
    };
    const { validOrders } = overview;
    const publicOverview = {
      totalOrders: overview.totalOrders,
      grossSales: overview.grossSales,
      revenue: overview.revenue,
      pendingOrders: overview.pendingOrders,
      unitsSold: overview.unitsSold,
    };
    const dailyMap = new Map(dailyRows.map((row) => [row.date, row]));
    const salesByDay = Array.from({ length: 14 }, (_, index) => {
      const date = new Date(start);
      date.setUTCDate(start.getUTCDate() + index);
      const key = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(date);
      return dailyMap.get(key) ?? { date: key, orders: 0, sales: 0 };
    });

    return {
      generatedAt: now.toISOString(),
      overview: {
        ...publicOverview,
        totalUsers: customerIds.length,
        orderingUsers,
        activeUsers,
        lowStockProducts,
        averageOrderValue: validOrders ? overview.grossSales / validOrders : 0,
      },
      salesByDay,
      statusBreakdown: statusRows,
      topProducts: topProductRows,
    };
  }

  statusStream(userId: string): Observable<MessageEvent> {
    const updates = this.statusEvents.pipe(
      filter((event) => event.userId === userId),
      map((event) => ({
        type: 'order-status',
        data: { orderId: event.orderId, status: event.status },
      })),
    );
    const heartbeat = interval(20_000).pipe(
      map(() => ({ type: 'heartbeat', data: { timestamp: Date.now() } })),
    );
    return merge(updates, heartbeat);
  }

  async findOne(id: string, user: AuthUser): Promise<OrderDocument> {
    const order = Types.ObjectId.isValid(id) ? await this.orders.findById(id).exec() : null;
    if (!order) throw new NotFoundException('Order not found');
    if (user.role !== 'admin' && order.user.toString() !== user.userId)
      throw new ForbiddenException();
    return order;
  }

  async updateStatus(id: string, status: OrderStatus): Promise<OrderDocument> {
    const transitions: Record<OrderStatus, OrderStatus[]> = {
      pending: ['confirmed', 'cancelled', 'failed'],
      confirmed: ['shipped', 'cancelled'],
      shipped: ['delivered'],
      delivered: ['completed'],
      completed: [],
      cancelled: [],
      failed: [],
    };
    const session = await this.orders.db.startSession();
    try {
      let updated: OrderDocument | null = null;
      await session.withTransaction(async () => {
        const order = Types.ObjectId.isValid(id)
          ? await this.orders.findById(id).session(session).exec()
          : null;
        if (!order) throw new NotFoundException('Order not found');
        if (order.status === status) {
          updated = order;
          return;
        }
        if (!transitions[order.status].includes(status)) {
          throw new BadRequestException(`Order cannot move from ${order.status} to ${status}`);
        }
        if (status === 'cancelled' || status === 'failed') {
          await Promise.all(
            order.items.map((item) =>
              this.products
                .updateOne({ _id: item.product }, { $inc: { stock: item.quantity } }, { session })
                .exec(),
            ),
          );
        }
        order.status = status;
        updated = await order.save({ session });
      });
      if (!updated) throw new BadRequestException('Could not update order');
      const result = updated as OrderDocument;
      this.statusEvents.next({
        userId: result.user.toString(),
        orderId: result.id as string,
        status,
      });
      return result;
    } finally {
      await session.endSession();
    }
  }
}
