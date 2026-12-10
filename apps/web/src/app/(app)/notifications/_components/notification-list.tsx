'use client';

import { useTransition } from 'react';
import {
  Bell,
  BellRing,
  CalendarDays,
  CalendarX,
  CheckCheck,
  ClipboardCheck,
  ClipboardX,
  type LucideIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { NotificationItem } from '../_schemas/notifications';
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from '../_actions/notifications';

const TYPE_META: Record<string, { icon: LucideIcon; label: string; variant: 'default' | 'success' | 'destructive' | 'warning' | 'secondary' }> = {
  LEAVE_SUBMITTED: { icon: ClipboardCheck, label: 'Solicitud', variant: 'default' },
  LEAVE_APPROVED: { icon: ClipboardCheck, label: 'Aprobado', variant: 'success' },
  LEAVE_REJECTED: { icon: ClipboardX, label: 'Rechazado', variant: 'destructive' },
  COMPENSATORY_GENERATED: { icon: CalendarDays, label: 'Compensatorio', variant: 'success' },
  COMPENSATORY_LATE: { icon: BellRing, label: 'Registro tardío', variant: 'warning' },
  COMPENSATORY_EXPIRED: { icon: CalendarX, label: 'Vencido', variant: 'destructive' },
};

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString('es-VE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function NotificationList({ notifications }: { notifications: NotificationItem[] }) {
  const [pending, startTransition] = useTransition();
  const hasUnread = notifications.some((n) => !n.readAt);

  if (notifications.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed bg-card p-12 text-center">
        <Bell className="size-8 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">No tienes notificaciones todavía.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {hasUnread ? (
        <div className="flex justify-end">
          <Button
            variant="outline"
            size="sm"
            disabled={pending}
            onClick={() => startTransition(() => markAllNotificationsReadAction())}
          >
            <CheckCheck className="mr-1.5 size-4" />
            Marcar todas como leídas
          </Button>
        </div>
      ) : null}

      <ul className="space-y-2">
        {notifications.map((n) => {
          const meta = TYPE_META[n.type] ?? {
            icon: Bell,
            label: n.type,
            variant: 'secondary' as const,
          };
          const Icon = meta.icon;
          const unread = !n.readAt;
          return (
            <li
              key={n.id}
              className={cn(
                'flex items-start gap-3 rounded-xl border bg-card p-4 transition-colors',
                unread && 'border-primary/40 bg-primary/5',
              )}
            >
              <div
                className={cn(
                  'mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg',
                  unread ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground',
                )}
              >
                <Icon className="size-4" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className={cn('text-sm font-medium', unread && 'font-semibold')}>{n.title}</p>
                  {unread ? (
                    <span className="size-2 shrink-0 rounded-full bg-primary" aria-label="No leída" />
                  ) : null}
                </div>
                <p className="mt-0.5 text-sm text-muted-foreground">{n.body}</p>
                <div className="mt-2 flex items-center gap-2">
                  <Badge variant={meta.variant}>{meta.label}</Badge>
                  <span className="text-xs text-muted-foreground">{formatDate(n.createdAt)}</span>
                </div>
              </div>

              {unread ? (
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={pending}
                  onClick={() => startTransition(() => markNotificationReadAction(n.id))}
                >
                  Marcar leída
                </Button>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
