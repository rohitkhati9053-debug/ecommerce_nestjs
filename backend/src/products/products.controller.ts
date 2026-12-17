import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { CreateProductDto } from './dto/create-product.dto';
import { ProductQueryDto } from './dto/product-query.dto';
import { RestockProductDto } from './dto/restock-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductsService } from './products.service';

@Controller('products')
export class ProductsController {
  constructor(private readonly products: ProductsService) {}
  @Get() @Header('Cache-Control', 'no-store, private') findAll(@Query() query: ProductQueryDto) {
    return this.products.findAll(query);
  }
  @Get(':slug') @Header('Cache-Control', 'no-store, private') findOne(@Param('slug') slug: string) {
    return this.products.findBySlug(slug);
  }
  @Post('import/dummyjson') @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin') importDummyJson() {
    return this.products.importDummyJson();
  }
  @Post() @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin') create(
    @Body() dto: CreateProductDto,
  ) {
    return this.products.create(dto);
  }
  @Patch(':id/restock') @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin') restock(
    @Param('id') id: string,
    @Body() dto: RestockProductDto,
  ) {
    return this.products.restock(id, dto.quantity);
  }
  @Patch(':id') @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin') update(
    @Param('id') id: string,
    @Body() dto: UpdateProductDto,
  ) {
    return this.products.update(id, dto);
  }
  @Delete(':id') @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin') async remove(
    @Param('id') id: string,
  ) {
    await this.products.remove(id);
    return { success: true };
  }
}
