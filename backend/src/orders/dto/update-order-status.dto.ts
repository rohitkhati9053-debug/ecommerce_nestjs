import { IsIn } from 'class-validator';
import { OrderStatus } from '../schemas/order.schema';

export class UpdateOrderStatusDto {
  @IsIn(['pending', 'confirmed', 'shipped', 'delivered', 'completed', 'cancelled', 'failed'])
  status!: OrderStatus;
}
