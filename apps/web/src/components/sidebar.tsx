'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Bell,
  CalendarClock,
  CalendarDays,
  LayoutDashboard,
  LogOut,
  Settings,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { SessionUser, UserRole } from '@/lib/auth';
import { logoutAction } from '@/app/actions/logout';
import { NotificationBell } from '@/components/notification-bell';

const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: 'Administrador',
  AREA_MANAGER: 'Responsable de área',
  EMPLOYEE: 'Trabajador',
};

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  roles: UserRole[];
}

const NAV: NavItem[] = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['ADMIN', 'AREA_MANAGER', 'EMPLOYEE'] },
  { href: '/compensatory', label: 'Compensatorios', icon: CalendarDays, roles: ['ADMIN', 'AREA_MANAGER', 'EMPLOYEE'] },
  { href: '/absences', label: 'Permisos y ausencias', icon: CalendarClock, roles: ['ADMIN', 'AREA_MANAGER', 'EMPLOYEE'] },
  { href: '/notifications', label: 'Notificaciones', icon: Bell, roles: ['ADMIN', 'AREA_MANAGER', 'EMPLOYEE'] },
  { href: '/admin', label: 'Administración', icon: Settings, roles: ['ADMIN'] },
];

export function Sidebar({ user }: { user: SessionUser }) {
  const pathname = usePathname();
  const nav = NAV.filter((item) => item.roles.includes(user.role));
  const displayName = user.employee
    ? `${user.employee.firstName} ${user.employee.lastName}`
    : user.email;

  return (
    <>
      {/* Sidebar escritorio */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r bg-card lg:flex">
        <div className="flex h-14 items-center border-b px-4">
          <div className="relative h-9 w-full max-w-[10rem]">
            <Image
              src="/logo.jpeg"
              alt="MunchyKronos"
              fill
              priority
              sizes="160px"
              className="object-contain object-left"
            />
          </div>
          <NotificationBell className="ml-auto text-muted-foreground transition-colors hover:text-foreground" />
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {nav.map((item) => {
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                  active
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
              >
                <item.icon className="size-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t p-3">
          <div className="mb-2 px-1">
            <p className="truncate text-sm font-medium">{displayName}</p>
            <p className="truncate text-xs text-muted-foreground">{ROLE_LABELS[user.role]}</p>
          </div>
          <form action={logoutAction}>
            <button
              type="submit"
              className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <LogOut className="size-4" />
              Cerrar sesión
            </button>
          </form>
        </div>
      </aside>

      {/* Barra superior móvil */}
      <div className="sticky top-0 z-30 border-b bg-card lg:hidden">
        <div className="flex h-14 items-center gap-2 px-4">
          <div className="relative h-9 w-40">
            <Image
              src="/logo.jpeg"
              alt="MunchyKronos"
              fill
              priority
              sizes="160px"
              className="object-contain object-left"
            />
          </div>
          <span className="ml-auto text-xs text-muted-foreground">{ROLE_LABELS[user.role]}</span>
          <NotificationBell className="text-muted-foreground" />
        </div>
        <nav className="flex gap-1 overflow-x-auto px-2 pb-2">
          {nav.map((item) => {
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium',
                  active ? 'bg-primary/10 text-primary' : 'text-muted-foreground',
                )}
              >
                <item.icon className="size-3.5" />
                {item.label}
              </Link>
            );
          })}
          <form action={logoutAction}>
            <button
              type="submit"
              className="flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-muted-foreground"
            >
              <LogOut className="size-3.5" />
              Salir
            </button>
          </form>
        </nav>
      </div>
    </>
  );
}
