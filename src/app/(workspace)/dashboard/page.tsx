import React from 'react';
import { auth } from '@/auth';
import DashboardClient from './DashboardClient';

export default async function DashboardPage() {
  const session = await auth();
  const firstName = session?.user?.name?.trim().split(/\s+/)[0] || undefined;

  return <DashboardClient firstName={firstName} />;
}
