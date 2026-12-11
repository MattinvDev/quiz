import { getTranslations } from 'next-intl/server';

/** Escapes text for the HTML version (a name is typed in by its owner). */
const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!);

/**
 * The password-reset email, in the language of the request (the same cookie and browser languages as the pages): a
 * plain-text version and a simple HTML one with the quiz's colours. `url` is Better Auth's link, valid for an hour.
 */
export const resetPasswordEmail = async ({ name, url }: { name: string; url: string }) => {
  const t = await getTranslations('reset-email');
  const greeting = t('greeting', { name });
  const lines = [t('body'), t('expires'), t('ignore')];

  return {
    subject: t('subject'),
    text: [greeting, '', lines[0], '', url, '', lines[1], lines[2], '', '- Quizzy Battles'].join('\n'),
    html: `<!doctype html>
<html><body style="margin:0;padding:32px 16px;background:#f1f2f6;font-family:Arial,Helvetica,sans-serif;color:#2f3266">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:16px;padding:32px">
      <tr><td style="font-size:20px;font-weight:bold;padding-bottom:16px">Quizzy Battles</td></tr>
      <tr><td style="font-size:16px;line-height:1.5;padding-bottom:8px">${escapeHtml(greeting)}</td></tr>
      <tr><td style="font-size:16px;line-height:1.5;padding-bottom:24px">${escapeHtml(lines[0])}</td></tr>
      <tr><td style="padding-bottom:24px"><a href="${escapeHtml(url)}" style="display:inline-block;padding:12px 24px;border-radius:999px;background:#5a60c4;color:#ffffff;font-weight:bold;text-decoration:none">${escapeHtml(t('button'))}</a></td></tr>
      <tr><td style="font-size:14px;line-height:1.5;color:#6b6e99">${escapeHtml(lines[1])} ${escapeHtml(lines[2])}</td></tr>
    </table>
  </td></tr></table>
</body></html>`,
  };
};
