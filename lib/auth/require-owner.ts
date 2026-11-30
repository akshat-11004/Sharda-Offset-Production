import { redirect } from 'next/navigation';
import { getOwner } from './owner';

export async function requireOwner() {
  const user = await getOwner();
  if (!user) redirect('/admin/login');
  return user;
}
