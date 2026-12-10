import Home from '@/features/join/home';
import { getSession } from '@/lib/auth/session';

export default async function HomePage() {
  return <Home signedIn={!!(await getSession())} />;
}
