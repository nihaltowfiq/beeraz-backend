import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientProxy } from '@nestjs/microservices';
import { USER_SERVICE } from '../../clients/client.tokens';
import { USER_PATTERNS } from '../../clients/user.patterns';
import { callService } from '../../common/utils/call-service';
import { UpdateMeDto } from '../../dto/update-me.dto';

@Injectable()
export class UsersService {
  private readonly timeoutMs: number;

  constructor(
    @Inject(USER_SERVICE) private readonly client: ClientProxy,
    config: ConfigService,
  ) {
    this.timeoutMs = config.getOrThrow<number>('services.timeoutMs');
  }

  findOne(id: string): Promise<unknown> {
    return callService(this.client, USER_PATTERNS.FIND_ONE, { id }, this.timeoutMs);
  }

  update(id: string, dto: UpdateMeDto): Promise<unknown> {
    return callService(this.client, USER_PATTERNS.UPDATE, { id, ...dto }, this.timeoutMs);
  }
}
