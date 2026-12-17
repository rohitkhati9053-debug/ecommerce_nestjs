import { BadGatewayException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model, SortOrder, Types } from 'mongoose';
import slugify from 'slugify';
import { CategoriesService } from '../categories/categories.service';
import { CreateProductDto } from './dto/create-product.dto';
import { ProductQueryDto } from './dto/product-query.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { Product, ProductDocument } from './schemas/product.schema';

interface DummyJsonProduct {
  id: number;
  title: string;
  description: string;
  category: string;
  price: number;
  rating: number;
  stock: number;
  thumbnail?: string;
  images?: string[];
}

interface DummyJsonProductsResponse {
  products: DummyJsonProduct[];
  total: number;
}

@Injectable()
export class ProductsService {
  constructor(
    @InjectModel(Product.name) private readonly model: Model<Product>,
    private readonly categories: CategoriesService,
  ) {}

  async findAll(query: ProductQueryDto) {
    const filter: FilterQuery<Product> = { isActive: true };
    if (query.search?.trim()) {
      const escaped = query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { name: { $regex: escaped, $options: 'i' } },
        { description: { $regex: escaped, $options: 'i' } },
        { slug: { $regex: escaped, $options: 'i' } },
      ];
    }
    if (query.category) {
      if (Types.ObjectId.isValid(query.category)) {
        filter.category = new Types.ObjectId(query.category);
      } else {
        const category = await this.categories.findBySlug(query.category);
        if (!category) {
          return {
            data: [],
            total: 0,
            page: query.page,
            limit: query.limit,
            totalPages: 0,
          };
        }
        filter.category = category._id;
      }
    }
    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      filter.price = {
        ...(query.minPrice !== undefined ? { $gte: query.minPrice } : {}),
        ...(query.maxPrice !== undefined ? { $lte: query.maxPrice } : {}),
      };
    }
    const sorts: Record<string, Record<string, SortOrder>> = {
      price_asc: { price: 1 },
      price_desc: { price: -1 },
      newest: { createdAt: -1 },
      rating: { rating: -1 },
    };
    const [data, total] = await Promise.all([
      this.model
        .find(filter)
        .populate('category', 'name slug')
        .sort(sorts[query.sort])
        .skip((query.page - 1) * query.limit)
        .limit(query.limit)
        .exec(),
      this.model.countDocuments(filter).exec(),
    ]);
    return {
      data,
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.ceil(total / query.limit),
    };
  }

  async findBySlug(slug: string): Promise<ProductDocument> {
    const product = await this.model
      .findOne({ slug, isActive: true })
      .populate('category', 'name slug')
      .exec();
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  async findById(id: string): Promise<ProductDocument> {
    const product = Types.ObjectId.isValid(id)
      ? await this.model.findOne({ _id: id, isActive: true }).exec()
      : null;
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  async create(dto: CreateProductDto): Promise<ProductDocument> {
    return this.model.create({
      ...dto,
      category: new Types.ObjectId(dto.category),
      slug: await this.uniqueSlug(dto.name),
    });
  }

  async importDummyJson(): Promise<{ imported: number; skipped: number; total: number }> {
    let response: Response;
    try {
      response = await fetch('https://dummyjson.com/products?limit=0');
    } catch {
      throw new BadGatewayException('Could not reach DummyJSON');
    }
    if (!response.ok) throw new BadGatewayException('DummyJSON returned an error');

    const payload = (await response.json()) as DummyJsonProductsResponse;
    let imported = 0;
    for (const item of payload.products) {
      const categoryName = item.category
        .split('-')
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ');
      const category = await this.categories.upsertImported(categoryName, item.category);
      const slug = `dummy-${item.id}-${slugify(item.title, { lower: true, strict: true })}`;
      const images = item.images?.length ? item.images : item.thumbnail ? [item.thumbnail] : [];
      const result = await this.model
        .updateOne(
          { source: 'dummyjson', externalId: String(item.id) },
          {
            $setOnInsert: {
              name: item.title,
              slug,
              description: item.description,
              price: Math.round(item.price * 83 * 100) / 100,
              category: category._id,
              images,
              stock: item.stock,
              rating: item.rating,
              isActive: true,
              source: 'dummyjson',
              externalId: String(item.id),
            },
          },
          { upsert: true },
        )
        .exec();
      imported += result.upsertedCount;
    }
    return {
      imported,
      skipped: payload.products.length - imported,
      total: payload.total,
    };
  }

  async update(id: string, dto: UpdateProductDto): Promise<ProductDocument> {
    const update = {
      ...dto,
      ...(dto.category ? { category: new Types.ObjectId(dto.category) } : {}),
      ...(dto.name ? { slug: await this.uniqueSlug(dto.name, id) } : {}),
    };
    const product = await this.model
      .findByIdAndUpdate(id, update, { new: true, runValidators: true })
      .exec();
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  async restock(id: string, quantity: number): Promise<ProductDocument> {
    const product = Types.ObjectId.isValid(id)
      ? await this.model
          .findOneAndUpdate(
            { _id: new Types.ObjectId(id), isActive: true },
            { $inc: { stock: quantity } },
            { new: true, runValidators: true },
          )
          .exec()
      : null;
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  async remove(id: string): Promise<void> {
    const product = await this.model.findByIdAndUpdate(id, { isActive: false }).exec();
    if (!product) throw new NotFoundException('Product not found');
  }

  private async uniqueSlug(name: string, excludeId?: string): Promise<string> {
    const base = slugify(name, { lower: true, strict: true });
    let slug = base;
    let suffix = 2;
    while (await this.model.exists({ slug, ...(excludeId ? { _id: { $ne: excludeId } } : {}) })) {
      slug = `${base}-${suffix++}`;
    }
    return slug;
  }
}
