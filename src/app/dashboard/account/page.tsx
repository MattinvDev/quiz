import type { Metadata } from 'next';

import AccountPage from '@/features/dashboard/account/account-page';
import { requirePageUser } from '@/lib/auth/require-user';

export const metadata: Metadata = { title: 'Account | Quizzy Battles' };

export default async function Page() {
  const user = await requirePageUser('/dashboard/account');

  return <AccountPage user={{ name: user.name, email: user.email }} />;
}
