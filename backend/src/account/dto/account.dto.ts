import { PartialType } from '@nestjs/mapped-types';
import {
  IsBoolean,
  IsEmail,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class UpdateProfileDto {
  @IsString() @MinLength(2) @MaxLength(80) name!: string;
  @IsEmail() email!: string;
}

export class CreateAddressDto {
  @IsString() @MinLength(2) @MaxLength(30) label!: string;
  @IsString() @MinLength(2) @MaxLength(80) fullName!: string;
  @IsString() @MinLength(5) @MaxLength(160) addressLine1!: string;
  @IsOptional() @IsString() @MaxLength(160) addressLine2?: string;
  @IsString() @MinLength(2) @MaxLength(80) city!: string;
  @IsString() @MinLength(2) @MaxLength(80) state!: string;
  @IsString() @MinLength(3) @MaxLength(20) postalCode!: string;
  @IsString() @MinLength(2) @MaxLength(80) country!: string;
  @IsString() @MinLength(7) @MaxLength(20) phone!: string;
  @IsOptional() @IsBoolean() isDefault?: boolean;
}

export class UpdateAddressDto extends PartialType(CreateAddressDto) {}

export class UpdatePreferencesDto {
  @IsBoolean() orderUpdates!: boolean;
  @IsBoolean() marketingEmails!: boolean;
}

export class DeleteAccountDto {
  @IsString() @MinLength(8) @MaxLength(72) password!: string;
}
