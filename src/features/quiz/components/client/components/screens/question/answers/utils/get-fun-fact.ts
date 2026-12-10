import { FunFact } from '@/features/quiz/components/client/components/screens/question/answers/utils/answers-reducer';
import { SubmittedAnswer } from '@/features/quiz/hooks/use-answer';
import { ClientSession } from '@/types/quiz';

export type GetFunFactProps = {
  clientId: string;
  correctAnswerIndex: number;
  selectedAnswer?: number;
  hasTimedOutWithoutAnswer: boolean;
  currentQuestionAnswers?: SubmittedAnswer[];
  clientSessions?: ClientSession[];
};

const pickRandom = <T>(items: T[]): T | undefined => {
  if (items.length === 0) return undefined;

  return items[Math.floor(Math.random() * items.length)];
};

/**
 * Builds a pool of "fun fact" candidates about how this team's answer compares to the other
 * teams (same answer as another team, being the only one right/wrong, current speed ranking,
 * etc.) and returns one picked at random. Returns `undefined` when there isn't enough data
 * (e.g. no other teams have answered yet) or nothing noteworthy applies.
 */
export const getFunFact = ({
  clientId,
  correctAnswerIndex,
  selectedAnswer,
  hasTimedOutWithoutAnswer,
  currentQuestionAnswers,
  clientSessions,
}: GetFunFactProps): FunFact | undefined => {
  if (!currentQuestionAnswers?.length) {
    return undefined;
  }

  const nameByClientId = new Map(clientSessions?.map((session) => [session.id, session.name]) ?? []);
  const otherAnswers = currentQuestionAnswers.filter((answer) => answer.clientId !== clientId);

  // Not enough teams have answered yet to say anything meaningful about "the others".
  if (otherAnswers.length === 0) {
    return undefined;
  }

  const candidates: FunFact[] = [];

  if (hasTimedOutWithoutAnswer) {
    candidates.push({ key: 'timed-out' });
  } else if (selectedAnswer !== undefined) {
    const isCorrect = selectedAnswer === correctAnswerIndex;
    const sameAnswerTeams = otherAnswers.filter((answer) => answer.answerIndex === selectedAnswer);
    const correctCount = currentQuestionAnswers.filter((answer) => answer.answerIndex === correctAnswerIndex).length;
    const wrongCount = currentQuestionAnswers.length - correctCount;
    const isUniqueAnswer = sameAnswerTeams.length === 0;

    if (sameAnswerTeams.length === 1) {
      const teamName = nameByClientId.get(sameAnswerTeams[0].clientId);

      if (teamName) {
        candidates.push({ key: 'same-answer-one', values: { teamName } });
      }
    } else if (sameAnswerTeams.length > 1) {
      candidates.push({ key: 'same-answer-multiple', values: { count: sameAnswerTeams.length } });
    }

    if (isCorrect && correctCount === 1) {
      candidates.push({ key: 'only-correct' });
    }

    if (isCorrect && correctCount === currentQuestionAnswers.length && currentQuestionAnswers.length > 1) {
      candidates.push({ key: 'everyone-correct' });
    }

    if (!isCorrect && wrongCount === 1) {
      candidates.push({ key: 'only-wrong' });
    }

    if (!isCorrect && wrongCount === currentQuestionAnswers.length && currentQuestionAnswers.length > 1) {
      candidates.push({ key: 'everyone-wrong' });
    }

    if (isUniqueAnswer && currentQuestionAnswers.length > 1) {
      candidates.push({ key: isCorrect ? 'unique-answer-correct' : 'unique-answer-wrong' });
    }
  }

  // Sessions without a genuine totalSecondsUsed (0/null/undefined) are treated as falsy/unstarted
  // sessions and shouldn't count towards the speed comparison.
  const validSessions = clientSessions?.filter((session) => !!session.totalSecondsUsed);

  if (validSessions && validSessions.length > 1) {
    const secondsUsedValues = validSessions.map((session) => session.totalSecondsUsed);
    const hasVariance = Math.max(...secondsUsedValues) !== Math.min(...secondsUsedValues);
    const ownSession = validSessions.find((session) => session.id === clientId);

    if (hasVariance && ownSession) {
      if (ownSession.totalSecondsUsed === Math.max(...secondsUsedValues)) {
        candidates.push({ key: 'slowest' });
      }

      if (ownSession.totalSecondsUsed === Math.min(...secondsUsedValues)) {
        candidates.push({ key: 'fastest' });
      }
    }
  }

  return pickRandom(candidates);
};
