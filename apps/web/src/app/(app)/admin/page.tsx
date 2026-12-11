import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import {
  listAdminEmployeesPage,
  listDepartments,
  listLocations,
  listPositions,
  listUsers,
} from './_services/admin';
import { CreateUserForm } from './_components/create-user-form';
import { DepartmentsManagement } from './_components/departments-management';
import { EmployeesManagement } from './_components/employees-management';
import { UsersTable } from './_components/users-table';

const EMPLOYEES_PAGE_SIZE = 20;

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const session = await getSession();
  if (!session) return null;
  if (session.role !== 'ADMIN') redirect('/dashboard');

  const { page: pageParam } = await searchParams;
  const requestedPage = Number.parseInt(pageParam ?? '1', 10);
  const page = Number.isFinite(requestedPage) && requestedPage > 0 ? requestedPage : 1;

  const [users, departments, positions, locations, employeesPage] = await Promise.all([
    listUsers().catch(() => []),
    listDepartments().catch(() => []),
    listPositions().catch(() => []),
    listLocations().catch(() => []),
    listAdminEmployeesPage(page, EMPLOYEES_PAGE_SIZE).catch(() => ({
      items: [],
      total: 0,
    })),
  ]);

  const totalPages = Math.max(1, Math.ceil(employeesPage.total / EMPLOYEES_PAGE_SIZE));
  if (employeesPage.total > 0 && page > totalPages) {
    redirect(`/admin?page=${totalPages}`);
  }
  if (employeesPage.total > 0 && employeesPage.items.length === 0 && page > 1) {
    redirect(`/admin?page=${Math.max(1, page - 1)}`);
  }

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
        employees={employeesPage.items}
        total={employeesPage.total}
        page={page}
        pageSize={EMPLOYEES_PAGE_SIZE}
        departments={departments}
        positions={positions}
        locations={locations}
      />
    </div>
  );
}
