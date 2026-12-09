import { redirect } from 'next/navigation';
import { getSession } from '@/lib/session';
import LoginForm from '@/components/LoginForm';

export default async function Home() {
  const session = await getSession();
  if (session) redirect(session.role === 'manager' ? '/manager' : '/employee');
  const demoPassword = process.env.DEMO_PASSWORD || 'crystal123';
  return <LoginForm showDemoAccounts={demoPassword === 'crystal123'} />;
}
