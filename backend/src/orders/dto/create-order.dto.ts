import { Type } from 'class-transformer';
import { IsIn, IsOptional, IsString, Matches, MaxLength, MinLength, ValidateNested } from 'class-validator';

export class ShippingAddressDto {
  @IsString() @MinLength(2) @MaxLength(100) fullName!: string;
  @IsString() @MinLength(5) @MaxLength(160) addressLine1!: string;
  @IsString() @MaxLength(160) addressLine2 = '';
  @IsString() @MinLength(2) @MaxLength(80) city!: string;
  @IsString() @MinLength(2) @MaxLength(80) state!: string;
  @IsString() @MinLength(3) @MaxLength(20) postalCode!: string;
  @IsString() @MinLength(2) @MaxLength(80) country!: string;
  @IsString() @MinLength(7) @MaxLength(20) phone!: string;
}

export class CreateOrderDto {
  @ValidateNested() @Type(() => ShippingAddressDto) shippingAddress!: ShippingAddressDto;
  @IsIn(['COD']) paymentMethod!: 'COD';
  @IsOptional()
  @IsString()
  @Matches(/^[A-Z0-9]{4,20}$/)
  couponCode?: string;
}
