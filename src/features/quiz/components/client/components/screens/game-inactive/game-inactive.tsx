import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';

import { QuizThemeEnum } from '@/enums/quiz-theme';
import QuizPage from '@/features/quiz/components/shared/main/quiz-page/quiz-page';
import Button from '@components/button/Button';
import Variant from '@components/button/enums';
import Container from '@components/main/page/components/container';
import TextBlock from '@components/text-block/text-block';

const GameInactive = () => {
  const t = useTranslations('quiz');
  const router = useRouter();

  return (
    <QuizPage theme={QuizThemeEnum.Yellow}>
      <Container flex centered>
        <TextBlock title={t('inactive.title')} description={t('inactive.description')} centered />
        <Button variant={Variant.Glass} onClick={() => router.push('/')}>
          {t('inactive.return-to-home')}
        </Button>
      </Container>
    </QuizPage>
  );
};

export default GameInactive;
