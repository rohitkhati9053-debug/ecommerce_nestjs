import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthUser } from '../common/types/auth-user.type';
import { CartService } from './cart.service';
import { AddCartItemDto } from './dto/add-cart-item.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';

@Controller('cart')
@UseGuards(JwtAuthGuard)
export class CartController {
  constructor(private readonly cart: CartService) {}
  @Get() get(@CurrentUser() user: AuthUser) { return this.cart.get(user.userId); }
  @Post('items') add(@CurrentUser() user: AuthUser, @Body() dto: AddCartItemDto) { return this.cart.add(user.userId, dto.productId, dto.quantity); }
  @Patch('items/:productId') update(@CurrentUser() user: AuthUser, @Param('productId') productId: string, @Body() dto: UpdateCartItemDto) { return this.cart.update(user.userId, productId, dto.quantity); }
  @Delete('items/:productId') remove(@CurrentUser() user: AuthUser, @Param('productId') productId: string) { return this.cart.remove(user.userId, productId); }
  @Delete() async clear(@CurrentUser() user: AuthUser) { await this.cart.clear(user.userId); return { success: true }; }
}
