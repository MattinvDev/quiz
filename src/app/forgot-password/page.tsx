import type { Metadata } from 'next';

import { ForgotPassword } from '@/features/auth/password-reset';

export const metadata: Metadata = { title: 'Forgot password | Quizzy Battles' };

export default function Page() {
  return <ForgotPassword />;
}
