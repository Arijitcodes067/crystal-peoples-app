import { redirect } from 'next/navigation';
import { getSession } from '@/lib/session';
import EmployeeDashboard from '@/components/EmployeeDashboard';

export default async function EmployeePage() {
  const session = await getSession();
  if (!session) redirect('/');
  if (session.role !== 'employee') redirect('/manager');
  return <EmployeeDashboard user={session} />;
}
