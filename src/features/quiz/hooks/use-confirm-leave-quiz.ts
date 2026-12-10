'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Guards against accidentally leaving the quiz via the browser back button or a
 * back-swipe gesture (both trigger a `popstate` event). Instead of navigating away
 * immediately, a confirmation prompt is shown; the navigation only proceeds once the
 * visitor confirms they want to leave.
 */
const useConfirmLeaveQuiz = () => {
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const isLeavingRef = useRef(false);

  const pushGuardState = useCallback(() => {
    window.history.pushState({ quizLeaveGuard: true }, '', window.location.href);
  }, []);

  useEffect(() => {
    // Reloading the page preserves history position/state — don't stack a duplicate guard
    // entry on top of one that's already there, or `confirmLeave`'s "go back 2" would undershoot.
    if (!window.history.state?.quizLeaveGuard) {
      pushGuardState();
    }

    const handlePopState = () => {
      if (isLeavingRef.current) {
        return;
      }

      // Undo the back navigation for now by re-adding the guard entry, then ask for confirmation.
      pushGuardState();
      setIsConfirmOpen(true);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [pushGuardState]);

  const cancelLeave = useCallback(() => {
    setIsConfirmOpen(false);
  }, []);

  const confirmLeave = useCallback(() => {
    isLeavingRef.current = true;
    setIsConfirmOpen(false);

    // Go back past our guard entry to the page that was actually open before the quiz.
    if (window.history.length > 2) {
      window.history.go(-2);
      return;
    }

    window.location.href = '/';
  }, []);

  return { isConfirmOpen, cancelLeave, confirmLeave };
};

export default useConfirmLeaveQuiz;
