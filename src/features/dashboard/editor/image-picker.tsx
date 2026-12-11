'use client';

import { upload } from '@vercel/blob/client';
import { ImagePlus, Link2, LoaderCircle, Trash2, Upload } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';

import { useBem } from '@/shared/hooks/useBem';
import { MAX_IMAGE_BYTES, MAX_IMAGE_SIDE, QuestionImageInput, questionImageSchema } from '@/types/editor';

import AdminButton from '../ui/admin-button';
import { InputField } from '../ui/field';
import { ErrorNotice, Notice } from '../ui/notice';

import './image-picker.scss';

type ImagePickerProps = {
  questionId: string;
  value: QuestionImageInput | null;
  /** Blob folder for uploads; `null` when uploads are off, then only a link works. */
  imageFolder: string | null;
  onChange: (value: QuestionImageInput | null) => void;
};

type Problem = 'type' | 'size' | 'link';

const toBlob = (canvas: HTMLCanvasElement, type: string) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.85));

/** Shrinks a picture to at most `MAX_IMAGE_SIDE` on its longest side, as WebP (JPEG where the browser can't). */
const shrink = async (file: File) => {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');

  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const webp = await toBlob(canvas, 'image/webp');

  return webp?.type === 'image/webp' ? webp : await toBlob(canvas, 'image/jpeg');
};

/**
 * The picture of an ABCD question: upload one (shrunk in the browser first, then straight to the private Blob store)
 * or paste a link. The big screen shows it beside the answers.
 */
const ImagePicker = ({ questionId, value, imageFolder, onChange }: ImagePickerProps) => {
  const { bemClassName, bemClassNames } = useBem('image-picker');
  const t = useTranslations('admin.editor');
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [problem, setProblem] = useState<Problem>();
  const [uploadError, setUploadError] = useState<unknown>();
  const [dragging, setDragging] = useState(false);
  const [link, setLink] = useState('');
  // A fresh upload isn't saved yet, so our media route can't serve it: show the local file until it is.
  const [local, setLocal] = useState<{ url: string; preview: string }>();

  useEffect(() => () => (local ? URL.revokeObjectURL(local.preview) : undefined), [local]);

  const preview = !value
    ? undefined
    : local?.url === value.url
      ? local.preview
      : value.provider === 'url'
        ? value.url
        : `/api/media/questions/${questionId}/image?v=${encodeURIComponent(value.pathname.split('/').pop() ?? '')}`;

  const pick = async (file: File | undefined) => {
    if (!file || !imageFolder) return;

    setProblem(undefined);
    setUploadError(undefined);

    if (!file.type.startsWith('image/')) return setProblem('type');

    setUploading(true);

    try {
      const shrunk = await shrink(file);

      if (!shrunk) return setProblem('type');
      if (shrunk.size > MAX_IMAGE_BYTES) return setProblem('size');

      const extension = shrunk.type === 'image/webp' ? 'webp' : 'jpg';
      const name =
        file.name
          .replace(/\.[^.]+$/, '')
          .replace(/[^\w-]+/g, '-')
          .slice(0, 80) || 'picture';
      const blob = await upload(`${imageFolder}${name}.${extension}`, shrunk, {
        access: 'private',
        handleUploadUrl: '/api/images/upload',
        contentType: shrunk.type,
      });

      setLocal({ url: blob.url, preview: URL.createObjectURL(shrunk) });
      onChange({ provider: 'upload', url: blob.url, pathname: blob.pathname });
    } catch (error) {
      // `createImageBitmap` can't read some formats (HEIC in most browsers).
      if (error instanceof DOMException) setProblem('type');
      else setUploadError(error);
    } finally {
      setUploading(false);

      if (input.current) input.current.value = '';
    }
  };

  const applyLink = () => {
    const parsed = questionImageSchema.safeParse({ provider: 'url', url: link.trim() });

    if (!parsed.success) return setProblem('link');

    setProblem(undefined);
    setLink('');
    onChange(parsed.data);
  };

  return (
    <div className={bemClassName()}>
      <div className={bemClassName('head')}>
        <span className="admin-field__label">{t('picture')}</span>
        <span className="admin-field__hint">{t('picture-hint')}</span>
      </div>

      <div
        className={bemClassNames(bemClassName('frame'), bemClassName('frame', 'dragging', dragging))}
        onDragOver={(event) => {
          if (!imageFolder) return;

          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          void pick(event.dataTransfer.files[0]);
        }}>
        {preview ? (
          <>
            {/* oxlint-disable-next-line nextjs/no-img-element -- local previews, private uploads and arbitrary links, not optimisable */}
            <img src={preview} alt="" aria-hidden="true" className={bemClassName('backdrop')} />
            {/* oxlint-disable-next-line nextjs/no-img-element -- local previews, private uploads and arbitrary links, not optimisable */}
            <img src={preview} alt={t('picture-alt')} className={bemClassName('image')} />
          </>
        ) : (
          <span className={bemClassName('empty')}>
            <ImagePlus aria-hidden="true" />
            {imageFolder ? t('picture-empty') : t('picture-empty-link')}
          </span>
        )}
        {uploading && (
          <span className={bemClassName('busy')}>
            <LoaderCircle aria-hidden="true" />
            {t('picture-uploading')}
          </span>
        )}
      </div>

      <div className={bemClassName('actions')}>
        {imageFolder && (
          <>
            <input
              ref={input}
              type="file"
              accept="image/*"
              className="sr-only"
              tabIndex={-1}
              aria-hidden="true"
              onChange={(event) => void pick(event.target.files?.[0])}
            />
            <AdminButton
              size="sm"
              variant="secondary"
              icon={Upload}
              disabled={uploading}
              onClick={() => input.current?.click()}>
              {value ? t('picture-replace') : t('picture-upload')}
            </AdminButton>
          </>
        )}
        {value && (
          <AdminButton size="sm" variant="ghost" icon={Trash2} disabled={uploading} onClick={() => onChange(null)}>
            {t('picture-remove')}
          </AdminButton>
        )}
      </div>

      <form
        className={bemClassName('link')}
        onSubmit={(event) => {
          event.preventDefault();
          applyLink();
        }}>
        <InputField
          label={t('picture-link')}
          type="url"
          placeholder="https://"
          value={link}
          onChange={(event) => setLink(event.target.value)}
        />
        <AdminButton size="sm" variant="secondary" icon={Link2} type="submit" disabled={!link.trim() || uploading}>
          {t('picture-use-link')}
        </AdminButton>
      </form>

      {problem && <Notice tone="warning">{t(`picture-problem-${problem}`)}</Notice>}
      {uploadError !== undefined && <ErrorNotice error={uploadError} />}
    </div>
  );
};

export default ImagePicker;
