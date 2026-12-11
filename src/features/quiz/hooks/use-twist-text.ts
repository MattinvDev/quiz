import { useTranslations } from 'next-intl';
import { useCallback } from 'react';

import type { ActivePlotTwist, PlotTwistKey, TwistEffect } from '@/types/plot-twists';

/** The texts of a plot twist, the same on every screen: its name, what it does, and why a team was hit. */
const useTwistText = () => {
  const t = useTranslations('quiz.plot-twists');

  const name = useCallback((key: PlotTwistKey) => t(`name-${key}`), [t]);
  const body = useCallback(({ key, points }: ActivePlotTwist) => t(`body-${key}`, { points }), [t]);
  const detail = useCallback(
    (key: PlotTwistKey, effect: TwistEffect) => {
      if (key === 'robinHood') return t(effect.delta < 0 ? 'detail-robinHood-gives' : 'detail-robinHood-gets');

      return t(`detail-${key}`, { count: effect.count ?? 0 });
    },
    [t],
  );

  return { name, body, detail };
};

export default useTwistText;
