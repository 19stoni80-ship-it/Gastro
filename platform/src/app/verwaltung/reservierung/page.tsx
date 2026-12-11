import { adminContext } from '@/lib/admin';
import { viennaNow } from '@/lib/site';
import AdminHeader from '@/components/admin/AdminHeader';
import PhoneReservationForm from '@/components/admin/PhoneReservationForm';

export const metadata = { title: 'Reservierung eintragen · Verwaltung' };

export default async function NewReservation() {
  const { restaurant: r } = await adminContext();
  return (
    <>
      <AdminHeader restaurant={r.name} title="Reservierung eintragen" back="/verwaltung/plan" />
      <main className="a-main">
        <p className="muted">Für Reservierungen per Telefon oder vor Ort. Der kleinste passende freie Tisch wird automatisch vergeben, auch Tische, die online nicht buchbar sind.</p>
        <PhoneReservationForm today={viennaNow().date} />
      </main>
    </>
  );
}
