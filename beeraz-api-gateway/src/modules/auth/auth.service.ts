import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientProxy } from '@nestjs/microservices';
import { AUTH_SERVICE } from '../../clients/client.tokens';
import { AUTH_PATTERNS } from '../../clients/auth.patterns';
import { callService } from '../../common/utils/call-service';
import { LoginDto } from '../../dto/login.dto';
import { RegisterDto } from '../../dto/register.dto';

/** The gateway has no login logic: it forwards to the auth-service. */
@Injectable()
export class AuthService {
  private readonly timeoutMs: number;

  constructor(
    @Inject(AUTH_SERVICE) private readonly client: ClientProxy,
    config: ConfigService,
  ) {
    this.timeoutMs = config.getOrThrow<number>('services.timeoutMs');
  }

  register(dto: RegisterDto): Promise<unknown> {
    return callService(this.client, AUTH_PATTERNS.REGISTER, dto, this.timeoutMs);
  }

  login(dto: LoginDto): Promise<unknown> {
    return callService(this.client, AUTH_PATTERNS.LOGIN, dto, this.timeoutMs);
  }
}
