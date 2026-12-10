import { CalendarDays } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { apiFetch } from '@/lib/api';
import type { SessionUser } from '@/lib/auth';
import { formatDays } from './format';

interface BalanceResponse {
  balance: {
    employeeId: string;
    totalEarned: number;
    totalUsed: number;
    totalExpired: number;
    totalVoided: number;
    availableBalance: number;
  };
}

export async function EmployeeDashboard({ session }: { session: SessionUser }) {
  let balance: BalanceResponse['balance'] | null = null;

  if (session.employee) {
    try {
      const data = await apiFetch<BalanceResponse>(
        `/api/v1/compensatory-days/balance/${session.employee.id}`,
      );
      balance = data.balance;
    } catch {
      balance = null;
    }
  }

  const name = session.employee
    ? `${session.employee.firstName} ${session.employee.lastName}`
    : session.email;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Hola, {name}</h1>
        <p className="text-sm text-muted-foreground">
          Tu resumen personal de días compensatorios y permisos.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Saldo compensatorio disponible
            </CardTitle>
            <CalendarDays className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold tracking-tight">
              {balance ? `${formatDays(balance.availableBalance)} días` : '—'}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Generados {formatDays(balance?.totalEarned ?? 0)} · Disfrutados{' '}
              {formatDays(balance?.totalUsed ?? 0)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Tus permisos
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              El detalle de tus fines de semana trabajados y permisos solicitados estará disponible
              en las secciones <span className="font-medium text-foreground">Compensatorios</span> y{' '}
              <span className="font-medium text-foreground">Permisos y ausencias</span>.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
