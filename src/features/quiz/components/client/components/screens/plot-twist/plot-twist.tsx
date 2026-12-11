'use client';

import { motion } from 'framer-motion';
import { MonitorPlay } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React from 'react';

import PlayerLayout from '@/features/join/player-layout';
import useQuizClientContext from '@/features/quiz/components/client/context/use-quiz-client-context';
import { useEnding, useSabotageVote, useTeamChoices } from '@/features/quiz/hooks/use-ending';
import useTwistText from '@/features/quiz/hooks/use-twist-text';
import { getTwistStage, TWIST_EMOJI, withNames } from '@/features/quiz/utils/ending';
import { useBem } from '@/shared/hooks/useBem';

import './plot-twist.scss';

/**
 * A plot twist on the team's phone: what it does, then what it did to this team and who else it hit. During the
 * sabotage twist the team votes here for a rival.
 */
const PlotTwist = () => {
  const { bemClassName, bemClassNames } = useBem('player-twist');
  const t = useTranslations('quiz.plot-twists');
  const text = useTwistText();
  const { serverSession, clientSession, clientSessions, clientId } = useQuizClientContext();
  const stage = getTwistStage(serverSession);
  const voting = stage?.twist.key === 'sabotage' && !stage.revealed;
  const { data: ending } = useEnding(serverSession?.id, Boolean(stage));
  const { data: choices } = useTeamChoices(serverSession?.id, clientId, voting);
  const vote = useSabotageVote();

  if (!stage || !serverSession) return null;

  const { key } = stage.twist;
  const outcome = ending?.twists[stage.index];
  const effects = stage.revealed ? withNames(outcome?.effects, clientSessions) : [];
  const ownDelta = effects.filter(({ teamId }) => teamId === clientId).reduce((sum, { delta }) => sum + delta, 0);
  const votedFor = vote.variables?.targetId ?? choices?.voteTeamId;

  const renderVote = () => (
    <>
      <h2 className={bemClassName('subtitle')}>{t('vote-title')}</h2>
      <ul className="player__rows">
        {clientSessions
          ?.filter(({ id }) => id !== clientId)
          .map((team) => (
            <li key={team.id}>
              <button
                type="button"
                className={bemClassNames(
                  'player__row',
                  bemClassName('choice'),
                  team.id === votedFor && 'player__row--own',
                )}
                aria-pressed={team.id === votedFor}
                disabled={vote.isPending}
                onClick={() => clientId && vote.mutate({ gameId: serverSession.id, clientId, targetId: team.id })}>
                <span className="player__row-name">{team.name}</span>
              </button>
            </li>
          ))}
      </ul>
      <p className={bemClassName('hint')}>{votedFor ? t('vote-in') : t('vote-hint')}</p>
      {vote.isError && <p className="player__error">{vote.error.message}</p>}
    </>
  );

  const renderResult = () => (
    <>
      <motion.div
        className={bemClassNames(
          'player__card',
          bemClassName('result'),
          bemClassName('result', ownDelta > 0 ? 'good' : ownDelta < 0 ? 'bad' : 'neutral'),
        )}
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}>
        <strong>
          {ownDelta > 0
            ? t('you-gain', { points: ownDelta })
            : ownDelta < 0
              ? t('you-lose', { points: Math.abs(ownDelta) })
              : t('you-unchanged')}
        </strong>
        {outcome?.questionNumber !== undefined && (
          <span>{t('question-number', { number: outcome.questionNumber })}</span>
        )}
      </motion.div>
      {effects.length === 0 ? (
        <p className={bemClassName('hint')}>{t('nobody')}</p>
      ) : (
        <ul className="player__rows">
          {effects.map((effect) => (
            <li
              key={`${effect.teamId}-${effect.delta}`}
              className={bemClassNames('player__row', effect.teamId === clientId && 'player__row--own')}>
              <span className="player__row-name">{effect.name}</span>
              <span className={bemClassName('detail')}>{text.detail(key, effect)}</span>
              <span
                className={bemClassNames(
                  bemClassName('delta'),
                  bemClassName('delta', effect.delta > 0 ? 'up' : 'down'),
                )}>
                {effect.delta > 0 ? `+${effect.delta}` : `−${Math.abs(effect.delta)}`}
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  );

  return (
    <PlayerLayout
      title={serverSession?.quizTitle}
      logoLink={false}
      mainClassName={bemClassName()}
      aside={clientSession?.name && <span className="player__team">{clientSession.name}</span>}>
      <p className="player__eyebrow">{t('eyebrow', { number: stage.number, total: stage.total })}</p>
      <motion.div
        key={key}
        className={bemClassName('intro')}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}>
        <span className={bemClassName('emoji')} aria-hidden="true">
          {TWIST_EMOJI[key]}
        </span>
        <h1 className={bemClassName('title')}>{text.name(key)}</h1>
        <p className={bemClassName('body')}>{text.body(stage.twist)}</p>
      </motion.div>
      {voting && renderVote()}
      {stage.revealed && renderResult()}
      {!voting && !stage.revealed && (
        <div className={`player__card ${bemClassName('watch')}`}>
          <MonitorPlay aria-hidden="true" />
          <p>{t('watch')}</p>
        </div>
      )}
    </PlayerLayout>
  );
};

export default PlotTwist;
