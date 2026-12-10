import { Body, Controller, Get, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ZodValidationPipe } from '../../../shared/pipes/zod-validation.pipe';
import { AuthenticatedUser } from '../../../shared/security/authenticated-user.interface';
import { CurrentUser } from '../../../shared/security/decorators/current-user.decorator';
import { PushService } from '../../application/use-cases/push.service';
import {
  SubscribeDto,
  subscribeSchema,
  UnsubscribeDto,
  unsubscribeSchema,
} from './dto/push.dto';

@Controller('push')
export class PushController {
  constructor(private readonly pushService: PushService) {}

  @Get('public-key')
  getPublicKey() {
    return { publicKey: this.pushService.getPublicKey() };
  }

  @Post('subscribe')
  @HttpCode(HttpStatus.NO_CONTENT)
  async subscribe(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(subscribeSchema)) dto: SubscribeDto,
  ) {
    await this.pushService.subscribe(user.userId, dto);
  }

  @Post('unsubscribe')
  @HttpCode(HttpStatus.NO_CONTENT)
  async unsubscribe(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(unsubscribeSchema)) dto: UnsubscribeDto,
  ) {
    await this.pushService.unsubscribe(user.userId, dto.endpoint);
  }
}
