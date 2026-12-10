import { CalendarDays, CalendarPlus, CalendarCheck } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { Balance } from '../_schemas/compensatory';

function fmt(n: number): string {
  return n.toLocaleString('es-VE', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

export function BalanceCards({ balance }: { balance: Balance }) {
  const items = [
    {
      title: 'Saldo disponible',
      value: `${fmt(balance.availableBalance)} días`,
      icon: <CalendarDays className="size-4" />,
    },
    {
      title: 'Total generado',
      value: `${fmt(balance.totalEarned)} días`,
      icon: <CalendarPlus className="size-4" />,
    },
    {
      title: 'Total disfrutado',
      value: `${fmt(balance.totalUsed)} días`,
      icon: <CalendarCheck className="size-4" />,
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {items.map((item) => (
        <Card key={item.title}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {item.title}
            </CardTitle>
            <span className="text-muted-foreground">{item.icon}</span>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold tracking-tight">{item.value}</div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
