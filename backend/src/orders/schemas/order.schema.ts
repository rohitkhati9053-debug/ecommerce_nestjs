import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';
import { Product } from '../../products/schemas/product.schema';
import { User } from '../../users/schemas/user.schema';

export type OrderStatus =
  'pending' | 'confirmed' | 'shipped' | 'delivered' | 'completed' | 'cancelled' | 'failed';

@Schema({ _id: false })
export class ShippingAddress {
  @Prop({ required: true }) fullName!: string;
  @Prop({ required: true }) addressLine1!: string;
  @Prop() addressLine2?: string;
  @Prop({ required: true }) city!: string;
  @Prop({ required: true }) state!: string;
  @Prop({ required: true }) postalCode!: string;
  @Prop({ required: true }) country!: string;
  @Prop({ required: true }) phone!: string;
}
export const ShippingAddressSchema = SchemaFactory.createForClass(ShippingAddress);

@Schema({ _id: false })
export class OrderItem {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: Product.name, required: true }) product!: Types.ObjectId;
  @Prop({ required: true }) name!: string;
  @Prop({ required: true }) image!: string;
  @Prop({ required: true, min: 0 }) price!: number;
  @Prop({ required: true, min: 1 }) quantity!: number;
}
export const OrderItemSchema = SchemaFactory.createForClass(OrderItem);

export type OrderDocument = HydratedDocument<Order>;
@Schema({ timestamps: true })
export class Order {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: User.name, required: true, index: true })
  user!: Types.ObjectId;
  @Prop({ type: [OrderItemSchema], required: true }) items!: OrderItem[];
  @Prop({ type: ShippingAddressSchema, required: true }) shippingAddress!: ShippingAddress;
  @Prop({ enum: ['COD'], default: 'COD' }) paymentMethod!: 'COD';
  @Prop({ required: true, min: 0 }) total!: number;
  @Prop({ required: true, min: 0, default: 0 }) subtotal!: number;
  @Prop({ required: true, min: 0, default: 0 }) discount!: number;
  @Prop({ trim: true, uppercase: true }) couponCode?: string;
  @Prop({
    enum: ['pending', 'confirmed', 'shipped', 'delivered', 'completed', 'cancelled', 'failed'],
    default: 'pending',
    index: true,
  })
  status!: OrderStatus;
}
export const OrderSchema = SchemaFactory.createForClass(Order);
