import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from './schemas/user.schema';

@Injectable()
export class UsersService {
  constructor(@InjectModel(User.name) private readonly userModel: Model<User>) {}

  findById(id: string): Promise<UserDocument | null> { return this.userModel.findById(id).exec(); }
  findByEmailWithSecrets(email: string): Promise<UserDocument | null> {
    return this.userModel.findOne({ email: email.toLowerCase() }).select('+password +refreshTokenHash').exec();
  }
  findByIdWithRefreshToken(id: string): Promise<UserDocument | null> {
    return this.userModel.findById(id).select('+refreshTokenHash').exec();
  }
  create(input: { name: string; email: string; password: string; role?: 'user' | 'admin' }): Promise<UserDocument> {
    return this.userModel.create({ ...input, email: input.email.toLowerCase() });
  }
  async setRefreshTokenHash(id: string, hash: string | null): Promise<void> {
    await this.userModel.updateOne({ _id: id }, { $set: { refreshTokenHash: hash } }).exec();
  }
}
