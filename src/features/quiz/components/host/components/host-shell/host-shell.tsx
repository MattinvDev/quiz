'use client';

import { ListOrdered, Users, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { ReactNode, useRef } from 'react';

import LogoMark from '@/components/logo-mark/logo-mark';
import useQuizHostContext from '@/features/quiz/components/host/context/use-quiz-host-context';
import { useBem } from '@/shared/hooks/useBem';

import { getOnScreen } from './on-screen';
import RunSheet from './run-sheet';
import TeamsPanel from './teams-panel';

import './host-shell.scss';

type HostShellProps = {
  /** Small line above the title, e.g. "Question 4 of 13 · Video · 30 s". */
  eyebrow?: ReactNode;
  title: ReactNode;
  children?: ReactNode;
  /** The buttons; the first `host__go` is the one bright next step. Pinned to the bottom on a phone. */
  actions?: ReactNode;
};

/**
 * The host's control room. On a PC: run sheet, the current step and the teams side by side. On a phone it folds into
 * a remote: the current step with its big button at the bottom, and the run sheet and teams in bottom sheets.
 */
const HostShell = ({ eyebrow, title, children, actions }: HostShellProps) => {
  const { bemClassName } = useBem('host');
  const t = useTranslations('quiz.host-panel');
  const { serverSession, isFinalQuestion, clientSessions } = useQuizHostContext();
  const runSheetRef = useRef<HTMLDialogElement>(null);
  const teamsRef = useRef<HTMLDialogElement>(null);
  const onScreen = getOnScreen(serverSession, isFinalQuestion);
  const onScreenLabel =
    onScreen.view === 'question' ? t('view-question', { number: onScreen.number }) : t(`view-${onScreen.view}`);

  const sheet = (ref: React.RefObject<HTMLDialogElement | null>, label: string, content: ReactNode) => (
    // Tapping the backdrop closes the sheet; keyboards use Escape, which a modal <dialog> handles itself.
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- backdrop tap only
    <dialog
      ref={ref}
      className={bemClassName('sheet')}
      aria-label={label}
      onClick={(event) => event.target === event.currentTarget && ref.current?.close()}>
      <div className={bemClassName('sheet-body')}>
        <button type="button" className={bemClassName('sheet-close')} onClick={() => ref.current?.close()}>
          <X aria-hidden="true" />
          <span className="sr-only">{t('close')}</span>
        </button>
        {content}
      </div>
    </dialog>
  );

  return (
    <div className={bemClassName()}>
      <header className={bemClassName('top')}>
        <span className={bemClassName('mark')}>
          <LogoMark variant="bare" />
        </span>
        <span className={bemClassName('quiz')}>{serverSession?.quizTitle}</span>
        <span className="host__chip">
          {t('code')} <strong className={bemClassName('code')}>{serverSession?.joinCode}</strong>
        </span>
        <span className={`host__chip ${bemClassName('live')}`}>
          <span className="host__dot" aria-hidden="true" />
          {t('on-screen', { view: onScreenLabel })}
        </span>
      </header>
      <div className={bemClassName('body')}>
        <aside className={bemClassName('side')}>
          <RunSheet />
        </aside>
        <main className={bemClassName('main')}>
          {eyebrow && <p className={bemClassName('eyebrow')}>{eyebrow}</p>}
          <h1 className={bemClassName('title')}>{title}</h1>
          {children}
          {/* Pinned to the bottom on a phone: the step's buttons and the sheet buttons in one bar, so nothing overlaps. */}
          <div className={bemClassName('dock')}>
            {actions && <div className={bemClassName('actions')}>{actions}</div>}
            <div className={bemClassName('sheet-buttons')}>
              <button type="button" className="host__secondary" onClick={() => teamsRef.current?.showModal()}>
                <Users aria-hidden="true" />
                {t('teams-count', { count: clientSessions?.length ?? 0 })}
              </button>
              <button type="button" className="host__secondary" onClick={() => runSheetRef.current?.showModal()}>
                <ListOrdered aria-hidden="true" />
                {t('run-sheet')}
              </button>
            </div>
          </div>
        </main>
        <aside className={bemClassName('side')}>
          <TeamsPanel />
        </aside>
      </div>
      {sheet(teamsRef, t('teams'), <TeamsPanel />)}
      {sheet(runSheetRef, t('run-sheet'), <RunSheet />)}
    </div>
  );
};

export default HostShell;
