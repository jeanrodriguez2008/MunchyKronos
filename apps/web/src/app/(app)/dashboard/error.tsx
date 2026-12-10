'use client';

import { useEffect } from 'react';
import { TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border bg-card py-24 text-center">
      <TriangleAlert className="size-8 text-destructive" />
      <h2 className="text-lg font-semibold">No se pudo cargar el dashboard</h2>
      <p className="max-w-md text-sm text-muted-foreground">
        El servicio pudo estar despertando tras un período de inactividad. Vuelve a intentarlo.
      </p>
      <Button onClick={reset} className="mt-2">
        Reintentar
      </Button>
    </div>
  );
}
