'use client';

import { Gamepad2, LayoutDashboard, ListChecks, LogOut, Menu, Music, UserRound, Video, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ReactNode, useState } from 'react';

import LogoMark from '@/components/logo-mark/logo-mark';
import { authClient } from '@/lib/auth/auth-client';
import { useBem } from '@/shared/hooks/useBem';

import '../ui/ui.scss';
import './admin-shell.scss';

type AdminShellProps = { user: { name: string; email: string }; children: ReactNode };

const NAV = [
  { href: '/dashboard', key: 'overview', icon: LayoutDashboard, exact: true },
  { href: '/dashboard/quizzes', key: 'quizzes', icon: ListChecks },
  { href: '/dashboard/games', key: 'games', icon: Gamepad2 },
  { href: '/dashboard/music', key: 'music', icon: Music },
] as const;

const SETTINGS_NAV = [
  { href: '/dashboard/account', key: 'account', icon: UserRound },
  { href: '/dashboard/settings', key: 'video-sources', icon: Video },
] as const;

/** Back-office frame: sidebar navigation (a drawer on small screens) around every `/dashboard` page. */
const AdminShell = ({ user, children }: AdminShellProps) => {
  const { bemClassName, bemClassNames } = useBem('admin-shell');
  const t = useTranslations('admin.nav');
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  const isActive = (href: string, exact = false) => (exact ? pathname === href : pathname.startsWith(href));
  const navLink = ({
    href,
    key,
    icon: Icon,
    exact,
  }: {
    href: string;
    key: string;
    icon: typeof Menu;
    exact?: boolean;
  }) => (
    <Link
      key={href}
      href={href}
      onClick={() => setMenuOpen(false)}
      aria-current={isActive(href, exact) ? 'page' : undefined}
      className={bemClassNames(bemClassName('nav-link'), bemClassName('nav-link', 'active', isActive(href, exact)))}>
      <Icon aria-hidden="true" />
      {t(key)}
    </Link>
  );

  return (
    <div className={bemClassName()}>
      <header className={bemClassName('topbar')}>
        <button
          type="button"
          className={bemClassName('menu-button')}
          onClick={() => setMenuOpen(true)}
          aria-label={t('open-menu')}>
          <Menu aria-hidden="true" />
        </button>
        <span className={bemClassName('brand')}>
          <span className={bemClassName('logo')}>
            <LogoMark variant="bare" />
          </span>
          <span className={bemClassName('name')}>Quizzy Battles</span>
        </span>
      </header>
      {menuOpen && (
        <button
          type="button"
          className={bemClassName('scrim')}
          aria-label={t('close-menu')}
          onClick={() => setMenuOpen(false)}
        />
      )}
      <aside className={bemClassNames(bemClassName('sidebar'), bemClassName('sidebar', 'open', menuOpen))}>
        <div className={bemClassName('sidebar-head')}>
          <Link href="/dashboard" className={bemClassName('brand')}>
            <span className={bemClassName('logo')}>
              <LogoMark variant="bare" />
            </span>
            <span className={bemClassName('name')}>Quizzy Battles</span>
          </Link>
          <button
            type="button"
            className={bemClassName('menu-button')}
            onClick={() => setMenuOpen(false)}
            aria-label={t('close-menu')}>
            <X aria-hidden="true" />
          </button>
        </div>
        <nav className={bemClassName('nav')} aria-label={t('label')}>
          {NAV.map(navLink)}
          <span className={bemClassName('nav-group')}>{t('settings')}</span>
          {SETTINGS_NAV.map(navLink)}
        </nav>
        <div className={bemClassName('user')}>
          <span className={bemClassName('avatar')} aria-hidden="true">
            {user.name.slice(0, 1).toUpperCase()}
          </span>
          <span className={bemClassName('user-text')}>
            <strong>{user.name}</strong>
            <span>{user.email}</span>
          </span>
          <button
            type="button"
            className={bemClassName('menu-button')}
            aria-label={t('sign-out')}
            title={t('sign-out')}
            onClick={() => void authClient.signOut().then(() => router.push('/'))}>
            <LogOut aria-hidden="true" />
          </button>
        </div>
      </aside>
      <main className={bemClassName('main')}>{children}</main>
    </div>
  );
};

export default AdminShell;
