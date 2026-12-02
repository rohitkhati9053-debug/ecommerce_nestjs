import { Body, Controller, Get, Header, Param, Patch, Post, Sse, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { AuthUser } from '../common/types/auth-user.type';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { OrdersService } from './orders.service';

@Controller('orders')
@UseGuards(JwtAuthGuard)
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}
  @Post() create(@CurrentUser() user: AuthUser, @Body() dto: CreateOrderDto) {
    return this.orders.create(user.userId, dto);
  }
  @Get() @Header('Cache-Control', 'no-store, private') findOwn(@CurrentUser() user: AuthUser) {
    return this.orders.findOwn(user.userId);
  }
  @Get('admin/all') @UseGuards(RolesGuard) @Roles('admin') findAll() {
    return this.orders.findAll();
  }
  @Get('admin/analytics')
  @UseGuards(RolesGuard)
  @Roles('admin')
  @Header('Cache-Control', 'no-store, private')
  analytics() {
    return this.orders.getAdminAnalytics();
  }
  @Sse('events') events(@CurrentUser() user: AuthUser) {
    return this.orders.statusStream(user.userId);
  }
  @Get(':id') @Header('Cache-Control', 'no-store, private') findOne(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.orders.findOne(id, user);
  }
  @Patch(':id/status') @UseGuards(RolesGuard) @Roles('admin') updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateOrderStatusDto,
  ) {
    return this.orders.updateStatus(id, dto.status);
  }
}
