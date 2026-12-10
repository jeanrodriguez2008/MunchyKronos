import { getSession } from '@/lib/auth';
import { listNotifications } from './_services/notifications';
import { NotificationList } from './_components/notification-list';
import { PushManager } from '@/components/push-manager';

export const metadata = { title: 'Notificaciones | MunchyKronos' };

export default async function NotificationsPage() {
  const session = await getSession();
  if (!session) return null;

  const notifications = await listNotifications().catch(() => []);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Notificaciones</h1>
        <p className="text-sm text-muted-foreground">
          Mensajes internos sobre permisos, compensatorios y alertas de tu área.
        </p>
      </header>

      <PushManager />

      <NotificationList notifications={notifications} />
    </div>
  );
}
