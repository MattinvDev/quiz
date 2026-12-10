'use client';

import { Eye, Play } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React from 'react';

import { QuestionEnum } from '@/enums/quiz-question';
import HostShell from '@/features/quiz/components/host/components/host-shell/host-shell';
import useQuizHostContext from '@/features/quiz/components/host/context/use-quiz-host-context';
import { useQuizServerUpdateSession } from '@/features/quiz/hooks/use-server';
import { languageLabel } from '@/i18n/config';

import './start-screen.scss';

/** Before the first question: who has joined, and starting the game. */
const StartScreen = () => {
  const { clientSessions, questions, serverSession } = useQuizHostContext();
  const { showTeams } = serverSession ?? {};
  const { mutate, isPending } = useQuizServerUpdateSession();
  const t = useTranslations('quiz.host-panel');
  const tTeams = useTranslations('quiz.teams');
  const teams = clientSessions ?? [];
  const firstQuestion = questions?.[0]?.id;
  const videoCount = questions?.filter(({ type }) => type === QuestionEnum.Video).length ?? 0;

  const startGame = () => {
    if (!serverSession || !firstQuestion) return;

    mutate({ id: serverSession.id, currentQuestion: firstQuestion, showTeams: false });
  };

  return (
    <HostShell
      eyebrow={t('lobby')}
      title={t('lobby-title', { count: teams.length })}
      actions={
        showTeams ? (
          <button type="button" className="host__go" onClick={startGame} disabled={isPending || !firstQuestion}>
            <Play aria-hidden="true" />
            {tTeams('start-game')}
          </button>
        ) : (
          <>
            <button
              type="button"
              className="host__go"
              onClick={() => serverSession && mutate({ id: serverSession.id, showTeams: true })}
              disabled={isPending || !serverSession}>
              <Eye aria-hidden="true" />
              {t('show-teams-on-screen')}
            </button>
            <button
              type="button"
              className="host__secondary"
              onClick={startGame}
              disabled={isPending || !firstQuestion}>
              {t('skip-to-first')}
            </button>
          </>
        )
      }>
      {teams.length > 0 ? (
        <ul className="host-lobby__teams">
          {teams.map(({ id, name }) => (
            <li key={id} className="host__chip">
              <span className="host__dot" aria-hidden="true" />
              {name}
            </li>
          ))}
        </ul>
      ) : (
        <p className="host__muted">{t('no-teams', { code: serverSession?.joinCode ?? '' })}</p>
      )}
      <p className="host__panel host-lobby__ready">
        {t('ready', {
          questions: questions?.length ?? 0,
          videos: videoCount,
          languages: (serverSession?.languages ?? []).map(languageLabel).join(', '),
        })}
      </p>
    </HostShell>
  );
};

export default StartScreen;
