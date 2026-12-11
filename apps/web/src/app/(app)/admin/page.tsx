import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import {
  listAdminEmployees,
  listDepartments,
  listLocations,
  listPositions,
  listUsers,
} from './_services/admin';
import { CreateUserForm } from './_components/create-user-form';
import { DepartmentsManagement } from './_components/departments-management';
import { EmployeesManagement } from './_components/employees-management';
import { UsersTable } from './_components/users-table';

export default async function AdminPage() {
  const session = await getSession();
  if (!session) return null;
  if (session.role !== 'ADMIN') redirect('/dashboard');

  const [users, departments, employees, positions, locations] = await Promise.all([
    listUsers().catch(() => []),
    listDepartments().catch(() => []),
    listAdminEmployees().catch(() => []),
    listPositions().catch(() => []),
    listLocations().catch(() => []),
  ]);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Administración</h1>
        <p className="text-sm text-muted-foreground">
          Gestión de usuarios, departamentos y trabajadores.
        </p>
      </header>

      <div className="grid gap-6 xl:grid-cols-2">
        <CreateUserForm />
        <UsersTable users={users} currentUserId={session.id} />
      </div>

      <DepartmentsManagement departments={departments} />
      <EmployeesManagement
        employees={employees}
        departments={departments}
        positions={positions}
        locations={locations}
      />
    </div>
  );
}
