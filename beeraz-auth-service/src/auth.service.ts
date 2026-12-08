import { ConflictException, Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Credential } from './credential.entity';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { hashPassword, verifyPassword } from './common/password';
import { publish } from './common/rabbitmq';
import { EVENTS, NOTIFICATION_QUEUE_CLIENT, USER_QUEUE_CLIENT, UserRegisteredEvent } from './events';

/** Business logic. No HTTP and no TCP here: easy to read, easy to test. */
@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(Credential) private readonly credentials: Repository<Credential>,
    private readonly jwt: JwtService,
    @Inject(USER_QUEUE_CLIENT) private readonly userQueue: ClientProxy,
    @Inject(NOTIFICATION_QUEUE_CLIENT) private readonly notificationQueue: ClientProxy,
  ) {}

  async register(dto: RegisterDto): Promise<{ id: string; email: string }> {
    if (await this.credentials.findOneBy({ email: dto.email })) {
      throw new ConflictException('Email is already registered');
    }

    const saved = await this.credentials.save(
      this.credentials.create({ email: dto.email, passwordHash: await hashPassword(dto.password) }),
    );

    // Tell the rest of the system "a user exists now". We do NOT call the user-service directly:
    // auth neither knows nor cares who listens. That is the point of events.
    const event: UserRegisteredEvent = { userId: saved.id, email: saved.email, name: dto.name };
    await publish(this.userQueue, EVENTS.USER_REGISTERED, event); // user-service creates the profile
    await publish(this.notificationQueue, EVENTS.USER_REGISTERED, event); // notification-service says welcome

    return { id: saved.id, email: saved.email };
  }

  async login(dto: LoginDto): Promise<{ accessToken: string }> {
    const found = await this.credentials.findOneBy({ email: dto.email });
    // Same message for "no such email" and "wrong password": do not reveal which emails exist.
    if (!found || !(await verifyPassword(dto.password, found.passwordHash))) {
      throw new UnauthorizedException('Invalid email or password');
    }
    // `sub` ("subject") is the standard JWT field for the user id. The gateway reads it.
    return { accessToken: await this.jwt.signAsync({ sub: found.id, email: found.email }) };
  }
}
