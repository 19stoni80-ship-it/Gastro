import { redirect } from 'next/navigation';
import LoginForm from '@/components/LoginForm';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Anmelden' };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ fehler?: string }> }) {
  const s = await getSession();
  if (s) redirect(s.user.role === 'superadmin' && !s.actingAs ? '/plattform' : '/verwaltung');
  const { fehler } = await searchParams;
  return (
    <main className="shell">
      <p className="brand">Restaurant-Verwaltung</p>
      <h1 style={{ fontSize: 34 }}>Anmelden</h1>
      {fehler === 'link' && (
        <p className="notice notice--error" role="alert">
          Dieser Anmelde-Link ist abgelaufen oder wurde schon benutzt. Fordern Sie einfach einen neuen an.
        </p>
      )}
      <LoginForm />
    </main>
  );
}
