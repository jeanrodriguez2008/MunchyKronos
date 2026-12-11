import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { Sidebar } from '@/components/sidebar';
import { Footer } from '@/components/footer';
import { CompensatoryBanner } from '@/components/compensatory-banner';
import { getDepartmentSummaryCounts } from './compensatory/_services/compensatory';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect('/login');

  const showBanner = session.role === 'ADMIN' || session.role === 'AREA_MANAGER';
  const summary = showBanner
    ? await getDepartmentSummaryCounts().catch(() => null)
    : null;

  return (
    <div className="flex min-h-screen flex-col bg-muted/30">
      <Sidebar user={session} />
      <div className="flex flex-1 flex-col lg:pl-64">
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 md:p-6 lg:p-8">
          {summary && summary.pendingEnjoymentCount > 0 ? (
            <CompensatoryBanner
              count={summary.pendingEnjoymentCount}
              overdueCount={summary.overdueCount}
            />
          ) : null}
          {children}
        </main>
        <Footer />
      </div>
    </div>
  );
}
