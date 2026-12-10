'use client';

import { AnimatePresence } from 'framer-motion';
import { useTranslations } from 'next-intl';
import React, { useMemo, useState } from 'react';

import { QuizThemeEnum } from '@/enums/quiz-theme';
import useQuizHostContext from '@/features/quiz/components/host/context/use-quiz-host-context';
import QuizPage from '@/features/quiz/components/shared/main/quiz-page/quiz-page';
import { useQuizServerUpdateSession } from '@/features/quiz/hooks/use-server';
import {
  getCorrectedClientSessions,
  getSpeedCorrections,
  SPEED_CORRECTION_BONUS,
} from '@/features/quiz/utils/speed-corrections';
import Button from '@components/button/Button';
import Variant from '@components/button/enums';
import DetailModal from '@components/detail-modal/detail-modal';
import Container from '@components/main/page/components/container';
import TextBlock from '@components/text-block/text-block';

const Corrections = () => {
  const { clientSessions, serverSession } = useQuizHostContext();
  const { mutate, isPending } = useQuizServerUpdateSession();
  const [isEndGameModalOpen, setIsEndGameModalOpen] = useState(false);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const t = useTranslations('quiz.corrections');

  const corrections = useMemo(() => getSpeedCorrections(clientSessions), [clientSessions]);
  const slowest = corrections.find((correction) => correction.scoreDelta < 0);
  const fastest = corrections.find((correction) => correction.scoreDelta > 0);

  // Scores here reflect the speed corrections without anything being
  // persisted to the database - the winner is simply derived on the fly.
  const winner = useMemo(() => {
    const correctedSessions = getCorrectedClientSessions(clientSessions);

    if (correctedSessions.length === 0) return undefined;

    return [...correctedSessions].sort((a, b) => b.score - a.score)[0];
  }, [clientSessions]);

  const handleOpenEndGameModal = () => {
    setIsEndGameModalOpen(true);
  };

  const handleCloseEndGameModal = () => {
    setIsEndGameModalOpen(false);
  };

  const handleEndGame = () => {
    if (!serverSession) return;

    mutate(
      {
        id: serverSession.id,
        active: false,
      },
      {
        onSuccess: handleCloseEndGameModal,
      },
    );
  };

  const handleOpenConfirmModal = () => {
    setIsConfirmModalOpen(true);
  };

  const handleCloseConfirmModal = () => {
    setIsConfirmModalOpen(false);
  };

  const handleApplyCorrections = () => {
    if (!serverSession) return;

    // Only the reveal flag is persisted so every screen can sync to this
    // step - the score corrections themselves stay local/derived and are
    // never written back to the client sessions.
    mutate(
      {
        id: serverSession.id,
        revealPositions: {
          ...serverSession.revealPositions,
          first: serverSession.revealPositions?.first ?? false,
          second: serverSession.revealPositions?.second ?? false,
          third: serverSession.revealPositions?.third ?? false,
          correction: true,
        },
      },
      {
        onSuccess: handleCloseConfirmModal,
      },
    );
  };

  const handleShowUltimateWinner = () => {
    if (!serverSession) return;

    mutate({
      id: serverSession.id,
      revealPositions: {
        ...serverSession.revealPositions,
        first: serverSession.revealPositions?.first ?? false,
        second: serverSession.revealPositions?.second ?? false,
        third: serverSession.revealPositions?.third ?? false,
        ultimateWinner: true,
      },
    });
  };

  return (
    <QuizPage theme={QuizThemeEnum.Purple}>
      <Container flex centered>
        <TextBlock title={t('title')} />

        {slowest && (
          <TextBlock description={`🐌 ${t('slowest-loses')}: ${slowest.name} (${SPEED_CORRECTION_BONUS} pts)`} />
        )}

        {fastest && (
          <TextBlock description={`🏎️ ${t('fastest-gains')}: ${fastest.name} (+${SPEED_CORRECTION_BONUS} pts)`} />
        )}

        {corrections.length > 0 && (
          <>
            <TextBlock description={t('affected-players')} />
            {corrections.map((correction) => (
              <TextBlock
                key={correction.id}
                description={`${correction.name}: ${correction.beforeScore} → ${correction.afterScore} pts`}
              />
            ))}
          </>
        )}

        <Button
          variant={Variant.Glass}
          onClick={handleOpenConfirmModal}
          disabled={
            isPending ||
            !serverSession ||
            corrections.length === 0 ||
            serverSession.revealPositions?.correction === true
          }>
          {t('apply-corrections')}
        </Button>

        <Button
          variant={Variant.Glass}
          onClick={handleShowUltimateWinner}
          disabled={
            isPending ||
            !serverSession ||
            serverSession.revealPositions?.correction !== true ||
            serverSession.revealPositions?.ultimateWinner === true
          }>
          {t('show-ultimate-winner')}
        </Button>

        {serverSession?.revealPositions?.ultimateWinner && winner && (
          <TextBlock description={`🏆 ${t('ultimate-winner-is')}: ${winner.name} (${winner.score} pts)`} />
        )}

        <Button variant={Variant.Glass} onClick={handleOpenEndGameModal} disabled={isPending || !serverSession}>
          {t('end-game')}
        </Button>
      </Container>

      <AnimatePresence>
        {isConfirmModalOpen && (
          <DetailModal small onClose={handleCloseConfirmModal}>
            <TextBlock title={t('confirm-title')} description={t('confirm-description')} />
            <div>
              <Button variant={Variant.Glass} onClick={handleCloseConfirmModal} disabled={isPending}>
                {t('cancel')}
              </Button>
              <Button variant={Variant.Glass} onClick={handleApplyCorrections} disabled={isPending}>
                {t('confirm')}
              </Button>
            </div>
          </DetailModal>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isEndGameModalOpen && (
          <DetailModal small onClose={handleCloseEndGameModal}>
            <TextBlock title={t('end-game-title')} description={t('end-game-description')} />
            <div>
              <Button variant={Variant.Glass} onClick={handleCloseEndGameModal} disabled={isPending}>
                {t('cancel')}
              </Button>
              <Button variant={Variant.Glass} onClick={handleEndGame} disabled={isPending}>
                {t('confirm-end-game')}
              </Button>
            </div>
          </DetailModal>
        )}
      </AnimatePresence>
    </QuizPage>
  );
};

export default Corrections;
