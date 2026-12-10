import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import {
  listAdminEmployees,
  listDepartments,
  listUsers,
} from './_services/admin';
import { CreateUserForm } from './_components/create-user-form';
import { DepartmentsTable } from './_components/departments-table';
import { EmployeesTable } from './_components/employees-table';
import { UsersTable } from './_components/users-table';

export default async function AdminPage() {
  const session = await getSession();
  if (!session) return null;
  if (session.role !== 'ADMIN') redirect('/dashboard');

  const [users, departments, employees] = await Promise.all([
    listUsers().catch(() => []),
    listDepartments().catch(() => []),
    listAdminEmployees().catch(() => []),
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

      <DepartmentsTable departments={departments} />
      <EmployeesTable employees={employees} />
    </div>
  );
}
