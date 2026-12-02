import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';
import { Category } from '../../categories/schemas/category.schema';

export type ProductDocument = HydratedDocument<Product>;

@Schema({ timestamps: true })
export class Product {
  @Prop({ required: true, trim: true }) name!: string;
  @Prop({ required: true, unique: true, lowercase: true, index: true }) slug!: string;
  @Prop({ required: true }) description!: string;
  @Prop({ required: true, min: 0, index: true }) price!: number;
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: Category.name, required: true, index: true })
  category!: Types.ObjectId;
  @Prop({ type: [String], default: [] }) images!: string[];
  @Prop({ required: true, min: 0, default: 0 }) stock!: number;
  @Prop({ min: 0, max: 5, default: 0 }) rating!: number;
  @Prop({ default: true, index: true }) isActive!: boolean;
  @Prop({ trim: true }) source?: string;
  @Prop({ trim: true }) externalId?: string;
}

export const ProductSchema = SchemaFactory.createForClass(Product);
ProductSchema.index({ name: 'text', description: 'text' });
ProductSchema.index(
  { source: 1, externalId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      source: { $type: 'string' },
      externalId: { $type: 'string' },
    },
  },
);
