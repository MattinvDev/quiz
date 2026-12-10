import { redirect } from 'next/navigation';

import AdminShell from '@/features/dashboard/shell/admin-shell';
import { getSession } from '@/lib/auth/session';

export default async function DashboardLayout({ children }: LayoutProps<'/dashboard'>) {
  const session = await getSession();

  if (!session) redirect('/sign-in?next=/dashboard');

  return <AdminShell user={{ name: session.user.name, email: session.user.email }}>{children}</AdminShell>;
}
