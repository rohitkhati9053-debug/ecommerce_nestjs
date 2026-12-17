import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ProductsService } from '../products/products.service';
import { Cart, CartDocument } from './schemas/cart.schema';

@Injectable()
export class CartService {
  constructor(@InjectModel(Cart.name) private readonly model: Model<Cart>, private readonly products: ProductsService) {}

  async get(userId: string): Promise<Record<string, unknown>> {
    const user = new Types.ObjectId(userId);
    const cart = await this.model.findOneAndUpdate({ user }, { $setOnInsert: { user, items: [] } }, { new: true, upsert: true }).populate('items.product', 'name slug images stock price isActive').exec();
    return this.withTotals(cart);
  }

  async getDocument(userId: string): Promise<CartDocument> {
    const user = new Types.ObjectId(userId);
    return this.model.findOneAndUpdate({ user }, { $setOnInsert: { user, items: [] } }, { new: true, upsert: true }).exec();
  }

  async add(userId: string, productId: string, quantity: number) {
    const product = await this.products.findById(productId);
    const cart = await this.getDocument(userId);
    const item = cart.items.find((entry) => entry.product.toString() === productId);
    const nextQuantity = (item?.quantity ?? 0) + quantity;
    if (nextQuantity > product.stock)
      throw new BadRequestException(
        product.stock === 0
          ? `${product.name} is currently out of stock`
          : `Only ${product.stock} units of ${product.name} are available`,
      );
    if (item) { item.quantity = nextQuantity; item.priceAtAdd = product.price; }
    else cart.items.push({ product: product._id, quantity, priceAtAdd: product.price });
    await cart.save();
    return this.get(userId);
  }

  async update(userId: string, productId: string, quantity: number) {
    const product = await this.products.findById(productId);
    if (quantity > product.stock)
      throw new BadRequestException(
        product.stock === 0
          ? `${product.name} is currently out of stock`
          : `Only ${product.stock} units of ${product.name} are available`,
      );
    const cart = await this.getDocument(userId);
    const item = cart.items.find((entry) => entry.product.toString() === productId);
    if (!item) throw new NotFoundException('Cart item not found');
    item.quantity = quantity;
    await cart.save();
    return this.get(userId);
  }

  async remove(userId: string, productId: string) {
    await this.model.updateOne({ user: new Types.ObjectId(userId) }, { $pull: { items: { product: new Types.ObjectId(productId) } } }).exec();
    return this.get(userId);
  }

  async clear(userId: string): Promise<void> { await this.model.updateOne({ user: new Types.ObjectId(userId) }, { $set: { items: [] } }).exec(); }

  private withTotals(cart: CartDocument): Record<string, unknown> {
    const subtotal = cart.items.reduce((sum, item) => sum + item.priceAtAdd * item.quantity, 0);
    const itemCount = cart.items.reduce((sum, item) => sum + item.quantity, 0);
    return { ...cart.toJSON(), subtotal: Math.round(subtotal * 100) / 100, itemCount };
  }
}
