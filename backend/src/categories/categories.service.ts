import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import slugify from 'slugify';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { Category, CategoryDocument } from './schemas/category.schema';

@Injectable()
export class CategoriesService {
  constructor(@InjectModel(Category.name) private readonly model: Model<Category>) {}
  findAll(): Promise<CategoryDocument[]> {
    return this.model.find().sort({ name: 1 }).exec();
  }
  findBySlug(slug: string): Promise<CategoryDocument | null> {
    return this.model.findOne({ slug }).exec();
  }
  upsertImported(name: string, slug: string): Promise<CategoryDocument> {
    return this.model
      .findOneAndUpdate(
        { slug },
        {
          $setOnInsert: {
            name,
            slug,
            description: `Imported ${name.toLowerCase()} products.`,
          },
        },
        { new: true, upsert: true },
      )
      .exec();
  }
  async create(dto: CreateCategoryDto): Promise<CategoryDocument> {
    const slug = slugify(dto.name, { lower: true, strict: true });
    if (await this.model.exists({ $or: [{ slug }, { name: dto.name }] }))
      throw new ConflictException('Category already exists');
    return this.model.create({ ...dto, slug });
  }
  async update(id: string, dto: UpdateCategoryDto): Promise<CategoryDocument> {
    const update = {
      ...dto,
      ...(dto.name ? { slug: slugify(dto.name, { lower: true, strict: true }) } : {}),
    };
    const category = await this.model
      .findByIdAndUpdate(id, update, { new: true, runValidators: true })
      .exec();
    if (!category) throw new NotFoundException('Category not found');
    return category;
  }
  async remove(id: string): Promise<void> {
    const result = await this.model.deleteOne({ _id: id }).exec();
    if (!result.deletedCount) throw new NotFoundException('Category not found');
  }
}
