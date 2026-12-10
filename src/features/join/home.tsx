'use client';

import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import QuizPage from '@/features/quiz/components/shared/main/quiz-page/quiz-page';
import Button from '@components/button/Button';
import { TextField } from '@components/form-field/form-field';
import Container from '@components/main/page/components/container';
import TextBlock from '@components/text-block/text-block';

const Home = () => {
  const t = useTranslations('home');
  const router = useRouter();
  const [code, setCode] = useState('');

  return (
    <QuizPage>
      <Container flex centered>
        <TextBlock title={t('title')} description={t('intro')} centered />
        <div className="panel">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (code.trim()) router.push(`/join/${encodeURIComponent(code.trim().toUpperCase())}`);
            }}>
            <TextField
              label={t('code-label')}
              value={code}
              onChange={(event) => setCode(event.target.value)}
              autoCapitalize="characters"
              autoComplete="off"
              maxLength={8}
              required
            />
            <Button type="submit">{t('join')}</Button>
          </form>
          <Link href="/dashboard">{t('host')}</Link>
        </div>
      </Container>
    </QuizPage>
  );
};

export default Home;
