import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { UserRole } from '../../common/types/auth-user.type';

export type UserDocument = HydratedDocument<User>;

@Schema()
export class SavedAddress {
  @Prop({ required: true, trim: true }) label!: string;
  @Prop({ required: true, trim: true }) fullName!: string;
  @Prop({ required: true, trim: true }) addressLine1!: string;
  @Prop({ trim: true, default: '' }) addressLine2!: string;
  @Prop({ required: true, trim: true }) city!: string;
  @Prop({ required: true, trim: true }) state!: string;
  @Prop({ required: true, trim: true }) postalCode!: string;
  @Prop({ required: true, trim: true, default: 'India' }) country!: string;
  @Prop({ required: true, trim: true }) phone!: string;
  @Prop({ default: false }) isDefault!: boolean;
}
export const SavedAddressSchema = SchemaFactory.createForClass(SavedAddress);

@Schema({ _id: false })
export class AccountPreferences {
  @Prop({ default: true }) orderUpdates!: boolean;
  @Prop({ default: false }) marketingEmails!: boolean;
}
export const AccountPreferencesSchema = SchemaFactory.createForClass(AccountPreferences);

@Schema({
  timestamps: true,
  toJSON: {
    virtuals: true,
    transform: (_doc, ret: Record<string, unknown>) => {
      delete ret.password;
      delete ret.refreshTokenHash;
      return ret;
    },
  },
})
export class User {
  @Prop({ required: true, trim: true }) name!: string;
  @Prop({ required: true, unique: true, lowercase: true, trim: true, index: true }) email!: string;
  @Prop({ required: true, select: false }) password!: string;
  @Prop({ enum: ['user', 'admin'], default: 'user' }) role!: UserRole;
  @Prop({ type: [SavedAddressSchema], default: [] }) addresses!: SavedAddress[];
  @Prop({ type: AccountPreferencesSchema, default: () => ({}) })
  preferences!: AccountPreferences;
  @Prop({ type: String, select: false, default: null }) refreshTokenHash?: string | null;
  @Prop({ type: String, select: false, default: null }) passwordResetTokenHash?: string | null;
  @Prop({ type: Date, select: false, default: null }) passwordResetExpiresAt?: Date | null;
}

export const UserSchema = SchemaFactory.createForClass(User);
