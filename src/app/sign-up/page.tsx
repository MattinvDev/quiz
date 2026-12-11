import type { Metadata } from 'next';
import { Suspense } from 'react';

import AuthForm from '@/features/auth/auth-form';

export const metadata: Metadata = { title: 'Create account | Quizzy Battles' };

export default function Page() {
  // AuthForm reads ?next=, which needs a Suspense boundary.
  return (
    <Suspense>
      <AuthForm mode="sign-up" />
    </Suspense>
  );
}
