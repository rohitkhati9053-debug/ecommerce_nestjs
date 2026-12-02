import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import * as bcrypt from 'bcrypt';
import { Model, Types } from 'mongoose';
import { Cart } from '../cart/schemas/cart.schema';
import { Order } from '../orders/schemas/order.schema';
import { User, UserDocument } from '../users/schemas/user.schema';
import {
  CreateAddressDto,
  UpdateAddressDto,
  UpdatePreferencesDto,
  UpdateProfileDto,
} from './dto/account.dto';

@Injectable()
export class AccountService {
  constructor(
    @InjectModel(User.name) private readonly users: Model<User>,
    @InjectModel(Cart.name) private readonly carts: Model<Cart>,
    @InjectModel(Order.name) private readonly orders: Model<Order>,
  ) {}

  async get(userId: string): Promise<UserDocument> {
    const user = await this.users.findById(userId).exec();
    if (!user) throw new NotFoundException('Account not found');
    return user;
  }

  async updateProfile(userId: string, dto: UpdateProfileDto): Promise<UserDocument> {
    try {
      const user = await this.users
        .findByIdAndUpdate(
          userId,
          { name: dto.name.trim(), email: dto.email.trim().toLowerCase() },
          { new: true, runValidators: true },
        )
        .exec();
      if (!user) throw new NotFoundException('Account not found');
      return user;
    } catch (error) {
      if ((error as { code?: number }).code === 11000)
        throw new ConflictException('Email is already registered');
      throw error;
    }
  }

  async addAddress(userId: string, dto: CreateAddressDto): Promise<UserDocument> {
    const user = await this.get(userId);
    if (user.addresses.length >= 10) throw new ConflictException('Address limit reached');
    if (dto.isDefault) user.addresses.forEach((address) => { address.isDefault = false; });
    user.addresses.push({ ...dto, addressLine2: dto.addressLine2 ?? '', isDefault: dto.isDefault ?? user.addresses.length === 0 });
    return user.save();
  }

  async updateAddress(userId: string, id: string, dto: UpdateAddressDto): Promise<UserDocument> {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException('Address not found');
    const user = await this.get(userId);
    const address = user.addresses.find((entry) => String((entry as unknown as { _id: Types.ObjectId })._id) === id);
    if (!address) throw new NotFoundException('Address not found');
    if (dto.isDefault) user.addresses.forEach((entry) => { entry.isDefault = false; });
    Object.assign(address, dto);
    return user.save();
  }

  async removeAddress(userId: string, id: string): Promise<UserDocument> {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException('Address not found');
    const user = await this.get(userId);
    const index = user.addresses.findIndex((entry) => String((entry as unknown as { _id: Types.ObjectId })._id) === id);
    if (index < 0) throw new NotFoundException('Address not found');
    const [removed] = user.addresses.splice(index, 1);
    if (removed.isDefault && user.addresses[0]) user.addresses[0].isDefault = true;
    return user.save();
  }

  async updatePreferences(userId: string, dto: UpdatePreferencesDto): Promise<UserDocument> {
    const user = await this.users
      .findByIdAndUpdate(userId, { preferences: dto }, { new: true, runValidators: true })
      .exec();
    if (!user) throw new NotFoundException('Account not found');
    return user;
  }

  getRefunds(userId: string) {
    return this.orders
      .find({ user: new Types.ObjectId(userId), status: { $in: ['cancelled', 'failed'] } })
      .select('items total status createdAt')
      .sort({ createdAt: -1 })
      .lean()
      .exec();
  }

  async deleteAccount(userId: string, password: string): Promise<void> {
    const user = await this.users.findById(userId).select('+password').exec();
    if (!user || !(await bcrypt.compare(password, user.password)))
      throw new UnauthorizedException('Password is incorrect');
    const session = await this.users.db.startSession();
    try {
      await session.withTransaction(async () => {
        await this.orders
          .updateMany(
            { user: user._id },
            {
              $set: {
                'shippingAddress.fullName': 'Deleted customer',
                'shippingAddress.addressLine1': 'Removed',
                'shippingAddress.addressLine2': '',
                'shippingAddress.city': 'Removed',
                'shippingAddress.state': 'Removed',
                'shippingAddress.postalCode': '000000',
                'shippingAddress.country': 'Removed',
                'shippingAddress.phone': 'Removed',
              },
            },
            { session },
          )
          .exec();
        await this.carts.deleteMany({ user: user._id }, { session }).exec();
        await this.users.deleteOne({ _id: user._id }, { session }).exec();
      });
    } finally {
      await session.endSession();
    }
  }
}
