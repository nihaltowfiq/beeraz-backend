import { Controller } from '@nestjs/common';
import { EventPattern, MessagePattern, Payload } from '@nestjs/microservices';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserIdDto } from './dto/user-id.dto';
import { EVENTS, UserRegisteredEvent } from './events';
import { USER_PATTERNS } from './user.patterns';
import { UserService } from './user.service';

@Controller()
export class UserController {
  constructor(private readonly users: UserService) {}

  // ---- Request/response (TCP) - the gateway waits for the answer ----

  @MessagePattern(USER_PATTERNS.FIND_ONE)
  findOne(@Payload() { id }: UserIdDto) {
    return this.users.findOne(id);
  }

  @MessagePattern(USER_PATTERNS.UPDATE)
  update(@Payload() dto: UpdateUserDto) {
    return this.users.update(dto);
  }

  // ---- Event (RabbitMQ) - nobody waits; we just react ----

  @EventPattern(EVENTS.USER_REGISTERED)
  onUserRegistered(@Payload() event: UserRegisteredEvent) {
    return this.users.createFromEvent(event);
  }
}
