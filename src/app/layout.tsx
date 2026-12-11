import type { Metadata } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale } from 'next-intl/server';
import { Sen } from 'next/font/google';

import Providers from '@/components/providers/providers';

import '@styling/variables.scss';
import '@styling/typography.scss';
import '@styling/globals.scss';
import '@/features/quiz/styling/quiz-variables.scss';

const sen = Sen({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-primary' });

export const metadata: Metadata = {
  title: 'Quizzy Battles',
  description: 'Host live quizzes for your party: players join with their phone, the big screen shows the questions.',
};

export default async function RootLayout({ children }: LayoutProps<'/'>) {
  const locale = await getLocale();

  return (
    <html lang={locale} className={sen.variable}>
      <body>
        <NextIntlClientProvider>
          <Providers>{children}</Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
