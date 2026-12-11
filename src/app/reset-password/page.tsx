import type { Metadata } from 'next';
import { Suspense } from 'react';

import { ResetPassword } from '@/features/auth/password-reset';

export const metadata: Metadata = { title: 'New password | Quizzy Battles' };

export default function Page() {
  // ResetPassword reads ?token=, which needs a Suspense boundary.
  return (
    <Suspense>
      <ResetPassword />
    </Suspense>
  );
}
