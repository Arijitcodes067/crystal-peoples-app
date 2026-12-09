import { redirect } from 'next/navigation';
import { getSession } from '@/lib/session';
import ManagerDashboard from '@/components/ManagerDashboard';

export default async function ManagerPage() {
  const session = await getSession();
  if (!session) redirect('/');
  if (session.role !== 'manager') redirect('/employee');
  return <ManagerDashboard user={session} />;
}
