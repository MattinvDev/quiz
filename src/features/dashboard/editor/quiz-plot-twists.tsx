'use client';

import { useMutation } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { TWIST_EMOJI } from '@/features/quiz/utils/ending';
import { useBem } from '@/shared/hooks/useBem';
import type { EditorQuiz } from '@/types/editor';
import {
  MAX_TWIST_POINTS,
  MIN_TWIST_POINTS,
  PLOT_TWISTS,
  type PlotTwistKey,
  type PlotTwistSetting,
} from '@/types/plot-twists';

import Card from '../ui/card';
import { SelectField } from '../ui/field';
import { ErrorNotice, Notice } from '../ui/notice';
import type { QuizSettingsPatch } from './quiz-settings';

type QuizPlotTwistsProps = {
  quiz: EditorQuiz;
  onSave: (patch: QuizSettingsPatch) => Promise<unknown>;
};

const POINT_OPTIONS = Array.from({ length: MAX_TWIST_POINTS - MIN_TWIST_POINTS + 1 }, (_, i) => MIN_TWIST_POINTS + i);

/** The plot twists that end the quiz: each one on or off, and what it is worth. Saved on every change. */
const QuizPlotTwists = ({ quiz, onSave }: QuizPlotTwistsProps) => {
  const { bemClassName, bemClassNames } = useBem('plot-twists');
  const t = useTranslations('admin.plot-twists');
  const tTwist = useTranslations('quiz.plot-twists');
  const save = useMutation({ mutationFn: onSave });
  const enabledCount = PLOT_TWISTS.filter((key) => quiz.plotTwists[key].enabled).length;

  const change = (key: PlotTwistKey, setting: Partial<PlotTwistSetting>) =>
    save.mutate({ plotTwists: { [key]: { ...quiz.plotTwists[key], ...setting } } });

  return (
    <div className="admin-stack quiz-settings">
      {save.isError && <ErrorNotice error={save.error} />}
      {quiz.hasRunningGame && <Notice tone="info">{t('running-game')}</Notice>}
      <Card title={t('title')}>
        <div className="admin-stack">
          <p className="quiz-settings__muted">{t('intro', { count: enabledCount })}</p>
          <ul className={bemClassName()}>
            {PLOT_TWISTS.map((key) => {
              const setting = quiz.plotTwists[key];

              return (
                <li
                  key={key}
                  className={bemClassNames(bemClassName('item'), bemClassName('item', 'on', setting.enabled))}>
                  <label className={bemClassName('toggle')}>
                    <input
                      type="checkbox"
                      checked={setting.enabled}
                      disabled={save.isPending}
                      onChange={(event) => change(key, { enabled: event.target.checked })}
                    />
                    <span className={bemClassName('emoji')} aria-hidden="true">
                      {TWIST_EMOJI[key]}
                    </span>
                    <span className={bemClassName('text')}>
                      <strong>{tTwist(`name-${key}`)}</strong>
                      <span className="quiz-settings__muted">{tTwist(`body-${key}`, { points: setting.points })}</span>
                      {(key === 'finalWager' || key === 'sabotage') && (
                        <span className={bemClassName('note')}>{t(`note-${key}`)}</span>
                      )}
                    </span>
                  </label>
                  <SelectField
                    label={t(`points-${key}`)}
                    className={bemClassName('points')}
                    value={setting.points}
                    disabled={save.isPending || !setting.enabled}
                    onChange={(event) => change(key, { points: Number(event.target.value) })}>
                    {POINT_OPTIONS.map((points) => (
                      <option key={points} value={points}>
                        {points}
                      </option>
                    ))}
                  </SelectField>
                </li>
              );
            })}
          </ul>
        </div>
      </Card>
    </div>
  );
};

export default QuizPlotTwists;
