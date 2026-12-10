import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
} from '@nestjs/common';
import { AuthenticatedUser } from '../../../shared/security/authenticated-user.interface';
import { CurrentUser } from '../../../shared/security/decorators/current-user.decorator';
import { NotificationsService } from '../../application/use-cases/notifications.service';

@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  async list(@CurrentUser() user: AuthenticatedUser) {
    // Genera notificaciones de vencimiento pendientes antes de listar.
    await this.notificationsService.sweepExpiredCompensatories();
    return this.notificationsService.listForUser(user.userId);
  }

  @Get('unread-count')
  async unreadCount(@CurrentUser() user: AuthenticatedUser) {
    // Barrido ligero de vencimientos: al sondear el contador (campanita),
    // se generan las alertas de compensatorios vencidos pendientes.
    await this.notificationsService.sweepExpiredCompensatories();
    const count = await this.notificationsService.unreadCount(user.userId);
    return { count };
  }

  @Patch(':id/read')
  @HttpCode(HttpStatus.NO_CONTENT)
  async markAsRead(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    await this.notificationsService.markAsRead(user.userId, id);
  }

  @Patch('read-all')
  @HttpCode(HttpStatus.NO_CONTENT)
  async markAllAsRead(@CurrentUser() user: AuthenticatedUser) {
    await this.notificationsService.markAllAsRead(user.userId);
  }
}
