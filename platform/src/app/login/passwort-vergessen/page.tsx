import { ResetRequestForm } from '@/components/SimpleForms';

export const metadata = { title: 'Passwort vergessen' };

export default function ForgotPage() {
  return (
    <main className="shell">
      <p className="brand">Restaurant-Verwaltung</p>
      <h1 style={{ fontSize: 34 }}>Passwort vergessen</h1>
      <p className="muted">Geben Sie Ihre E-Mail-Adresse ein. Sie bekommen einen Link, mit dem Sie ein neues Passwort festlegen.</p>
      <ResetRequestForm />
    </main>
  );
}
