'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bell } from 'lucide-react';
import { getUnreadCountAction } from '@/app/(app)/notifications/_actions/notifications';
import { cn } from '@/lib/utils';

const POLL_MS = 30_000;

export function NotificationBell({ className }: { className?: string }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      const c = await getUnreadCountAction();
      if (active) setCount(c);
    };
    void refresh();
    const id = setInterval(refresh, POLL_MS);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, []);

  return (
    <Link
      href="/notifications"
      className={cn('relative inline-flex items-center justify-center', className)}
      aria-label={`Notificaciones${count > 0 ? ` (${count} sin leer)` : ''}`}
    >
      <Bell className="size-5" />
      {count > 0 ? (
        <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold leading-none text-destructive-foreground">
          {count > 99 ? '99+' : count}
        </span>
      ) : null}
    </Link>
  );
}
