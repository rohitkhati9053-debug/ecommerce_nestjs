import { NestFactory } from '@nestjs/core';
import { getModelToken } from '@nestjs/mongoose';
import * as bcrypt from 'bcrypt';
import { Model } from 'mongoose';
import slugify from 'slugify';
import { AppModule } from '../app.module';
import { Category } from '../categories/schemas/category.schema';
import { Product } from '../products/schemas/product.schema';
import { User } from '../users/schemas/user.schema';

const categorySeeds = [
  { name: 'Electronics', description: 'Everyday devices and useful accessories.' },
  { name: 'Home & Living', description: 'Simple upgrades for a comfortable home.' },
  { name: 'Fashion', description: 'Modern wardrobe essentials.' },
  { name: 'Fitness', description: 'Gear for movement and recovery.' },
  { name: 'Books', description: 'Useful reads for work and life.' },
];

const productNames = [
  'Wireless Headphones', 'Compact Bluetooth Speaker', 'Mechanical Keyboard', 'Portable Charger', 'Smart Desk Lamp', 'Ceramic Mug',
  'Cotton Throw Blanket', 'Storage Basket', 'Linen Cushion Cover', 'Digital Kitchen Scale', 'Classic Oxford Shirt', 'Everyday Tote Bag',
  'Minimal Leather Wallet', 'Cotton Baseball Cap', 'Lightweight Rain Jacket', 'Resistance Band Set', 'Stainless Water Bottle', 'Yoga Mat',
  'Foam Roller', 'Training Towel', 'Deep Work Handbook', 'Everyday Cooking', 'The Design Mindset', 'Personal Finance Basics',
  'Better Habits Journal', 'USB-C Hub', 'Glass Food Container', 'Running Belt', 'Canvas Sneakers', 'Reading Light',
];

async function seed(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule);
  const users = app.get<Model<User>>(getModelToken(User.name));
  const categories = app.get<Model<Category>>(getModelToken(Category.name));
  const products = app.get<Model<Product>>(getModelToken(Product.name));
  const email = process.env.SEED_ADMIN_EMAIL;
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !password)
    throw new Error('SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD are required to run the seed');
  if (password.length < 12)
    throw new Error('SEED_ADMIN_PASSWORD must contain at least 12 characters');
  await users.updateOne({ email }, { $set: { name: 'Store Admin', email, password: await bcrypt.hash(password, 12), role: 'admin' } }, { upsert: true });
  const savedCategories = [];
  for (const category of categorySeeds) {
    const slug = slugify(category.name, { lower: true, strict: true });
    savedCategories.push(await categories.findOneAndUpdate({ slug }, { $set: { ...category, slug } }, { new: true, upsert: true }));
  }
  for (let index = 0; index < productNames.length; index += 1) {
    const name = productNames[index];
    const slug = slugify(name, { lower: true, strict: true });
    await products.updateOne({ slug }, { $set: {
      name, slug, description: `${name} made for reliable everyday use, with a clean design and practical details.`,
      price: 19.99 + index * 4.25, category: savedCategories[index % savedCategories.length]._id,
      images: [`https://picsum.photos/seed/${slug}/900/900`], stock: 8 + (index % 15), rating: 3.8 + (index % 6) * 0.2, isActive: true,
    } }, { upsert: true });
  }
  await app.close();
  process.stdout.write(`Seeded the admin account, ${savedCategories.length} categories, and ${productNames.length} products.\n`);
}

void seed();
