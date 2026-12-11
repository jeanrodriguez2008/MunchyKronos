import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { DashboardSummary } from '../_schemas/dashboard';

export function AnniversariesCard({ summary }: { summary: DashboardSummary }) {
  const list = summary.anniversaries;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm">Aniversarios laborales (este mes)</CardTitle>
      </CardHeader>
      <CardContent>
        {list.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No hay aniversarios de 5, 10, 15, 20… años este mes.
          </p>
        ) : (
          <ul className="space-y-2">
            {list.map((a) => (
              <li
                key={a.employeeId}
                className="flex items-center justify-between gap-2 rounded-lg border bg-muted/30 px-3 py-2 text-sm"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{a.fullName}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {a.departmentName}
                    {a.locationName ? ` · ${a.locationName}` : ''}
                  </p>
                </div>
                <Badge variant="success" className="shrink-0">
                  {a.years} años
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
