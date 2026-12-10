'use client';

import { CircleAlert, Clapperboard, GripVertical, ListChecks, Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { useBem } from '@/shared/hooks/useBem';
import { EditorQuestion, questionIssues } from '@/types/editor';

import AdminButton from '../ui/admin-button';

type QuestionListProps = {
  questions: EditorQuestion[];
  languages: string[];
  selectedId: string | undefined;
  locked: boolean;
  adding: boolean;
  onSelect: (id: string) => void;
  onAdd: (type: 'abcd' | 'video') => void;
  onReorder: (ids: string[]) => void;
};

/** The quiz's questions in order; drag one onto another to move it there. */
const QuestionList = ({
  questions,
  languages,
  selectedId,
  locked,
  adding,
  onSelect,
  onAdd,
  onReorder,
}: QuestionListProps) => {
  const { bemClassName, bemClassNames } = useBem('question-list');
  const t = useTranslations('admin.editor');
  const [dragging, setDragging] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);

  const drop = (targetId: string) => {
    if (!dragging || dragging === targetId) return;

    const ids = questions.map(({ id }) => id).filter((id) => id !== dragging);

    ids.splice(
      ids.indexOf(targetId) +
        (questions.findIndex(({ id }) => id === dragging) < questions.findIndex(({ id }) => id === targetId) ? 1 : 0),
      0,
      dragging,
    );
    onReorder(ids);
  };

  return (
    <div className={bemClassName()}>
      <ol className={bemClassName('items')}>
        {questions.map((question, index) => {
          const text = question.translations[languages[0]]?.text.trim();
          const incomplete = questionIssues(question, languages).length > 0;
          const Icon = question.type === 'video' ? Clapperboard : ListChecks;

          return (
            // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- drag and drop is a mouse shortcut; keyboard users move questions with the form's up/down buttons
            <li
              key={question.id}
              draggable={!locked}
              onDragStart={(event) => {
                setDragging(question.id);
                event.dataTransfer.effectAllowed = 'move';
              }}
              onDragOver={(event) => {
                if (!dragging) return;

                event.preventDefault();
                setOver(question.id);
              }}
              onDragLeave={() => setOver((current) => (current === question.id ? null : current))}
              onDrop={(event) => {
                event.preventDefault();
                drop(question.id);
              }}
              onDragEnd={() => {
                setDragging(null);
                setOver(null);
              }}
              className={bemClassNames(
                bemClassName('item'),
                bemClassName('item', 'dragging', dragging === question.id),
                bemClassName('item', 'over', over === question.id && dragging !== question.id),
              )}>
              <button
                type="button"
                aria-current={question.id === selectedId ? 'true' : undefined}
                className={bemClassNames(
                  bemClassName('button'),
                  bemClassName('button', 'active', question.id === selectedId),
                )}
                onClick={() => onSelect(question.id)}>
                {!locked && <GripVertical aria-hidden="true" className={bemClassName('grip')} />}
                <span className={bemClassName('number')}>{index + 1}</span>
                <Icon
                  aria-label={question.type === 'video' ? t('type-video') : t('type-abcd')}
                  className={bemClassName('type')}
                />
                <span className={bemClassNames(bemClassName('text'), bemClassName('text', 'empty', !text))}>
                  {text || t('untitled')}
                </span>
                {incomplete && <CircleAlert aria-label={t('incomplete')} className={bemClassName('warning')} />}
              </button>
            </li>
          );
        })}
      </ol>
      <div className={bemClassName('add')}>
        <AdminButton size="sm" icon={Plus} onClick={() => onAdd('abcd')} disabled={locked || adding}>
          {t('add-question')}
        </AdminButton>
        <AdminButton
          size="sm"
          variant="ghost"
          icon={Clapperboard}
          onClick={() => onAdd('video')}
          disabled={locked || adding}>
          {t('add-video')}
        </AdminButton>
      </div>
    </div>
  );
};

export default QuestionList;
