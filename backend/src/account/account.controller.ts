import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Res, UseGuards } from '@nestjs/common';
import { Response } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthUser } from '../common/types/auth-user.type';
import { AccountService } from './account.service';
import {
  CreateAddressDto,
  DeleteAccountDto,
  UpdateAddressDto,
  UpdatePreferencesDto,
  UpdateProfileDto,
} from './dto/account.dto';

@Controller('account')
@UseGuards(JwtAuthGuard)
export class AccountController {
  constructor(private readonly account: AccountService) {}

  @Get() get(@CurrentUser() user: AuthUser) { return this.account.get(user.userId); }
  @Patch('profile') updateProfile(@CurrentUser() user: AuthUser, @Body() dto: UpdateProfileDto) {
    return this.account.updateProfile(user.userId, dto);
  }
  @Post('addresses') addAddress(@CurrentUser() user: AuthUser, @Body() dto: CreateAddressDto) {
    return this.account.addAddress(user.userId, dto);
  }
  @Patch('addresses/:id') updateAddress(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdateAddressDto,
  ) { return this.account.updateAddress(user.userId, id, dto); }
  @Delete('addresses/:id') removeAddress(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.account.removeAddress(user.userId, id);
  }
  @Patch('preferences') updatePreferences(
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdatePreferencesDto,
  ) { return this.account.updatePreferences(user.userId, dto); }
  @Get('refunds') refunds(@CurrentUser() user: AuthUser) {
    return this.account.getRefunds(user.userId);
  }
  @Delete()
  @HttpCode(200)
  async deleteAccount(
    @CurrentUser() user: AuthUser,
    @Body() dto: DeleteAccountDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    await this.account.deleteAccount(user.userId, dto.password);
    response.clearCookie('access_token', { path: '/' });
    response.clearCookie('refresh_token', { path: '/auth' });
    return { success: true };
  }
}
