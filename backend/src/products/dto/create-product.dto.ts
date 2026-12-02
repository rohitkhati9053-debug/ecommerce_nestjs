import { Type } from 'class-transformer';
import { IsArray, IsBoolean, IsMongoId, IsNumber, IsOptional, IsString, IsUrl, Max, MaxLength, Min, MinLength } from 'class-validator';

export class CreateProductDto {
  @IsString() @MinLength(2) @MaxLength(160) name!: string;
  @IsString() @MinLength(10) @MaxLength(4000) description!: string;
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) price!: number;
  @IsMongoId() category!: string;
  @IsArray() @IsUrl({}, { each: true }) images!: string[];
  @Type(() => Number) @IsNumber() @Min(0) stock!: number;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) @Max(5) rating?: number;
  @IsOptional() @IsBoolean() isActive?: boolean;
}
