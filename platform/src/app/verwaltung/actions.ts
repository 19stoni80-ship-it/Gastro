'use server';

import { redirect } from 'next/navigation';
import { getSession, setActingRestaurant } from '@/lib/auth';

export async function backToPlatform() {
  const s = await getSession();
  if (!s || s.user.role !== 'superadmin') redirect('/login');
  await setActingRestaurant(null);
  redirect('/plattform');
}
