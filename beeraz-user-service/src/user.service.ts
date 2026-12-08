import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserRegisteredEvent } from './events';
import { User } from './user.entity';

@Injectable()
export class UserService {
  private readonly logger = new Logger(UserService.name);

  constructor(@InjectRepository(User) private readonly users: Repository<User>) {}

  /** Called when the `user.registered` event arrives. `save` with an existing id just updates: safe if the event repeats. */
  async createFromEvent(event: UserRegisteredEvent): Promise<void> {
    await this.users.save(this.users.create({ id: event.userId, email: event.email, name: event.name }));
    this.logger.log(`Profile created for ${event.email}`);
  }

  async findOne(id: string): Promise<User> {
    const user = await this.users.findOneBy({ id });
    if (!user) throw new NotFoundException(`User "${id}" not found (profile may still be being created)`);
    return user;
  }

  async update(dto: UpdateUserDto): Promise<User> {
    const user = await this.findOne(dto.id);
    user.name = dto.name;
    return this.users.save(user);
  }
}
