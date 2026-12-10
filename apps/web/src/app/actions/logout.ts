'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { COOKIE_ACCESS, COOKIE_REFRESH } from '@/lib/cookies';

export async function logoutAction(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_ACCESS);
  store.delete(COOKIE_REFRESH);
  redirect('/login');
}
