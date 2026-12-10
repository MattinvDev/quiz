'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';

import QuizPage from '@/features/quiz/components/shared/main/quiz-page/quiz-page';
import { useQuizJoinGame } from '@/features/quiz/hooks/use-client';
import { languageLabel, saveLocale } from '@/i18n/config';
import Button from '@components/button/Button';
import ErrorState from '@components/error-state/ErrorState';
import { SelectField, TextField } from '@components/form-field/form-field';
import Container from '@components/main/page/components/container';
import TextBlock from '@components/text-block/text-block';

type JoinFormProps = {
  joinCode: string;
  /** `null` when there is no active game with this code. */
  game: { quizTitle: string; languages: string[] } | null;
};

/** Players pick a team name and a language, then land on their play screen. */
const JoinForm = ({ joinCode, game }: JoinFormProps) => {
  const t = useTranslations('join');
  const [name, setName] = useState('');
  const [language, setLanguage] = useState(game?.languages[0] ?? 'en');
  const { mutate, isPending, isError, error } = useQuizJoinGame();

  return (
    <QuizPage>
      <Container flex centered>
        <TextBlock title={game?.quizTitle ?? t('title')} centered />
        <div className="panel">
          {!game && <p>{t('not-found')}</p>}
          {game && (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                mutate(
                  { joinCode, name, language },
                  {
                    onSuccess: ({ id }) => {
                      saveLocale(language);
                      // A full load, so the server renders the play screen in the chosen language.
                      window.location.assign(`/play/${id}`);
                    },
                  },
                );
              }}>
              <TextField
                label={t('team-name')}
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={100}
                required
              />
              {game.languages.length > 1 && (
                <SelectField
                  label={t('language')}
                  value={language}
                  onChange={(event) => setLanguage(event.target.value)}>
                  {game.languages.map((code) => (
                    <option key={code} value={code}>
                      {languageLabel(code)}
                    </option>
                  ))}
                </SelectField>
              )}
              {isError && <ErrorState error={error} compact />}
              <Button type="submit" disabled={isPending}>
                {t('submit')}
              </Button>
            </form>
          )}
        </div>
      </Container>
    </QuizPage>
  );
};

export default JoinForm;
