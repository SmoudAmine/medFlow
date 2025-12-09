// Redirect page for /admin
// Cette page redirige vers le dashboard admin

'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ROUTES } from '@/constants';

export default function AdminPage() {
  const router = useRouter();

  useEffect(() => {
    // Rediriger vers le dashboard admin
    router.replace(ROUTES.ADMIN_DASHBOARD);
  }, [router]);

  return (
    <div className="flex min-h-screen items-center justify-center">
      <p>Redirecting to admin dashboard...</p>
    </div>
  );
}

