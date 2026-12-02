import { Type } from 'class-transformer';
import { IsInt, IsMongoId, Max, Min } from 'class-validator';

export class AddCartItemDto {
  @IsMongoId() productId!: string;
  @Type(() => Number) @IsInt() @Min(1) @Max(99) quantity = 1;
}
