import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { listEmployeeOptions } from '@/lib/employees';
import { listLocationOptions } from '@/lib/locations';
import { SedeFilter } from '@/components/sede-filter';
import { listLeaves } from './_services/absences';
import { LeaveTable } from './_components/leave-table';
import { SubmitForm } from './_components/submit-form';
import { UnplannedForm } from './_components/unplanned-form';

export default async function AbsencesPage({
  searchParams,
}: {
  searchParams: Promise<{ locationId?: string }>;
}) {
  const session = await getSession();
  if (!session) return null;

  // La sección de permisos y ausencias es exclusiva de administración:
  // los trabajadores (EMPLOYEE) no tienen acceso a esta pantalla.
  if (session.role === 'EMPLOYEE') redirect('/dashboard');

  const { locationId } = await searchParams;

  const [leaves, employees, locations] = await Promise.all([
    listLeaves({ locationId }),
    listEmployeeOptions().catch(() => []),
    listLocationOptions().catch(() => []),
  ]);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Permisos y ausencias</h1>
          <p className="text-sm text-muted-foreground">
            Gestiona solicitudes y controla el ausentismo de tu personal.
          </p>
        </div>
        <SedeFilter locations={locations} value={locationId} />
      </header>

      <div className="grid gap-6 xl:grid-cols-2">
        <SubmitForm
          employees={employees}
          canSelectEmployee
          canOverride={session.role === 'ADMIN'}
        />
        <UnplannedForm employees={employees} />
      </div>

      <LeaveTable leaves={leaves} canReview currentEmployeeId={session.employee?.id ?? null} />
    </div>
  );
}
