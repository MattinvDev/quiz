'use client';

import { ArrowLeft, Dices, SearchX } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useId, useState } from 'react';

import { useQuizJoinGame } from '@/features/quiz/hooks/use-client';
import { languageParts, saveLocale } from '@/i18n/config';
import { useBem } from '@/shared/hooks/useBem';

import CodeInput, { CODE_LENGTH } from './code-input';
import PlayerError from './player-error';
import PlayerLayout from './player-layout';

import './join-form.scss';

type JoinFormProps = {
  joinCode: string;
  /** `null` when there is no active game with this code. */
  game: { quizTitle: string; languages: string[] } | null;
};

type Step = 'name' | 'language';

const pickTeamName = (names: string[], current: string) => {
  const others = names.filter((name) => name !== current);

  return others[Math.floor(Math.random() * others.length)] ?? current;
};

/**
 * Joining in two short steps: the team name, then the language (skipped when the quiz has one). The player then lands
 * on their play screen.
 */
const JoinSteps = ({ joinCode, game }: { joinCode: string; game: NonNullable<JoinFormProps['game']> }) => {
  const { bemClassName, bemClassNames } = useBem('join');
  const t = useTranslations('join');
  const nameId = useId();
  const [step, setStep] = useState<Step>('name');
  const [name, setName] = useState('');
  const [language, setLanguage] = useState(game.languages[0] ?? 'en');
  const { mutate, isPending, isError, error } = useQuizJoinGame();
  const hasLanguageStep = game.languages.length > 1;
  const isLastStep = step === 'language' || !hasLanguageStep;

  const join = () =>
    mutate(
      { joinCode, name: name.trim(), language },
      {
        onSuccess: ({ id }) => {
          saveLocale(language);
          // A full load, so the server renders the play screen in the chosen language.
          window.location.assign(`/play/${id}`);
        },
      },
    );

  return (
    <PlayerLayout
      aside={
        step === 'language' ? (
          <button type="button" className="player__top-link" onClick={() => setStep('name')}>
            <ArrowLeft aria-hidden="true" />
            {t('back')}
          </button>
        ) : (
          <Link href="/" className="player__top-link">
            {t('other-code')}
          </Link>
        )
      }>
      <span className="player__eyebrow">{game.quizTitle}</span>
      {hasLanguageStep && (
        <p className={bemClassName('steps')}>
          <span className="sr-only">{t('step', { current: step === 'name' ? 1 : 2, total: 2 })}</span>
          <span aria-hidden="true" className={bemClassNames(bemClassName('step'), bemClassName('step', 'done'))} />
          <span
            aria-hidden="true"
            className={bemClassNames(bemClassName('step'), bemClassName('step', 'done', step === 'language'))}
          />
        </p>
      )}

      <form
        key={step}
        className={bemClassName('stage')}
        onSubmit={(event) => {
          event.preventDefault();

          if (!name.trim()) return;

          if (isLastStep) join();
          else setStep('language');
        }}>
        {step === 'name' ? (
          <>
            <h1 className="player__title">
              <label htmlFor={nameId}>{t('name-title')}</label>
            </h1>
            <div className="player__card">
              <div className={bemClassName('name')}>
                <input
                  id={nameId}
                  className={bemClassName('name-input')}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder={t('name-placeholder')}
                  maxLength={100}
                  autoComplete="off"
                  enterKeyHint={isLastStep ? 'go' : 'next'}
                  // oxlint-disable-next-line jsx-a11y/no-autofocus -- the name is the only thing on this screen
                  autoFocus
                  required
                />
                <button
                  type="button"
                  className={bemClassName('dice')}
                  aria-label={t('suggest-name')}
                  title={t('suggest-name')}
                  onClick={() => setName(pickTeamName(t.raw('team-names') as string[], name))}>
                  <Dices aria-hidden="true" />
                </button>
              </div>
              {isError && isLastStep && <PlayerError error={error} />}
              <button type="submit" className="player__button" disabled={!name.trim() || isPending}>
                {isLastStep ? t('play') : t('next')}
              </button>
            </div>
            <p className="player__hint">{t('name-hint')}</p>
          </>
        ) : (
          <>
            <h1 className="player__title">{t('language-title')}</h1>
            <fieldset className={bemClassName('languages')}>
              <legend className="sr-only">{t('language-title')}</legend>
              {game.languages.map((code, index) => {
                const { flag, name: languageName } = languageParts(code);

                return (
                  <label
                    key={code}
                    className={bemClassNames(
                      bemClassName('language'),
                      bemClassName('language', 'active', code === language),
                    )}>
                    <input
                      type="radio"
                      name="language"
                      className="sr-only"
                      value={code}
                      checked={code === language}
                      onChange={() => setLanguage(code)}
                      // oxlint-disable-next-line jsx-a11y/no-autofocus -- moves focus into the new step
                      autoFocus={index === 0}
                    />
                    <span className={bemClassName('flag')} aria-hidden="true">
                      {flag}
                    </span>
                    {languageName}
                  </label>
                );
              })}
            </fieldset>
            {isError && <PlayerError error={error} />}
            <button type="submit" className={`player__button ${bemClassName('play')}`} disabled={isPending}>
              {t('play')}
            </button>
          </>
        )}
      </form>
    </PlayerLayout>
  );
};

/** No running game has this code: say so, and let the player try another code right here. */
const GameNotFound = ({ joinCode }: { joinCode: string }) => {
  const { bemClassName } = useBem('join');
  const t = useTranslations('join');
  const router = useRouter();
  const [code, setCode] = useState('');

  return (
    <PlayerLayout>
      <span className={bemClassName('not-found-icon')}>
        <SearchX aria-hidden="true" />
      </span>
      <h1 className="player__title">{t('not-found-title')}</h1>
      <p className="player__intro">
        {t.rich('not-found-body', { code: joinCode.slice(0, 20), b: (chunks) => <strong>{chunks}</strong> })}
      </p>
      <form
        className="player__card"
        onSubmit={(event) => {
          event.preventDefault();

          if (code.length === CODE_LENGTH) router.push(`/join/${code}`);
        }}>
        <CodeInput label={t('try-again')} value={code} onChange={setCode} />
        <button type="submit" className="player__button" disabled={code.length < CODE_LENGTH}>
          {t('join')}
        </button>
      </form>
    </PlayerLayout>
  );
};

const JoinForm = ({ joinCode, game }: JoinFormProps) =>
  game ? <JoinSteps joinCode={joinCode} game={game} /> : <GameNotFound key={joinCode} joinCode={joinCode} />;

export default JoinForm;
