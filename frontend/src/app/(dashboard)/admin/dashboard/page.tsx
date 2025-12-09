'use client';

// Admin Dashboard page
// Cette page affiche un aperçu général de l'application pour les administrateurs

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { usePathname } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ROUTES, STORAGE_KEYS, API_ENDPOINTS } from '@/constants';
import { User } from '@/types';
import {
  Building2,
  Users,
  UserCheck,
  Calendar,
  FileText,
  CreditCard,
  TrendingUp,
  AlertCircle,
  LogOut,
  Settings,
} from 'lucide-react';
import Link from 'next/link';

interface DashboardStats {
  overview: {
    totalClinics: number;
    totalUsers: number;
    totalPatients: number;
    totalDoctors: number;
    totalReceptionists: number;
    totalAppointments: number;
    totalConsultations: number;
    totalInvoices: number;
    pendingInvoices: number;
    totalRevenue: number;
  };
  recent: {
    appointments: number;
    consultations: number;
    invoices: number;
    revenue: number;
  };
}

export default function AdminDashboard() {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(null);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [shouldRedirect, setShouldRedirect] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  // S'assurer qu'on est côté client
  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    // Ne rien faire si on n'est pas encore monté côté client
    if (!mounted) return;

    // Vérifier l'authentification immédiatement
    const token = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
    const userStr = localStorage.getItem(STORAGE_KEYS.USER);

    if (!token || !userStr) {
      // Rediriger immédiatement vers login si pas authentifié
      setShouldRedirect(ROUTES.LOGIN);
      return;
    }

    try {
      const userData = JSON.parse(userStr);

      // Vérifier que l'utilisateur est admin
      if (userData.role !== 'ADMIN') {
        // Si pas admin, rediriger vers la page d'accueil
        setShouldRedirect(ROUTES.HOME);
        return;
      }

      // Si tout est bon, mettre à jour l'état
      setUser(userData);
      setIsAuthenticated(true);
    } catch (error) {
      console.error('Error parsing user data:', error);
      setShouldRedirect(ROUTES.LOGIN);
      return;
    } finally {
      setLoading(false);
    }
  }, [router, mounted]);

  // Effect pour gérer la redirection
  useEffect(() => {
    if (shouldRedirect) {
      router.replace(shouldRedirect);
    }
  }, [shouldRedirect, router]);

  useEffect(() => {
    if (isAuthenticated && user && user.role === 'ADMIN') {
      fetchStats();
    }
  }, [isAuthenticated, user]);

  const fetchStats = async () => {
    const token = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
    if (!token) return;

    try {
      const response = await fetch('/api/admin/stats', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setStats(data.data);
        }
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.USER);
    router.push(ROUTES.HOME);
  };

  // Ne rien afficher jusqu'à ce que le composant soit monté côté client
  if (!mounted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-black">
        <div className="text-center">
          <p className="text-lg">Initializing...</p>
        </div>
      </div>
    );
  }

  // Rediriger si nécessaire
  if (shouldRedirect) {
    // Utiliser window.location pour forcer une redirection complète
    if (typeof window !== 'undefined') {
      window.location.href = shouldRedirect;
    }
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-black">
        <div className="text-center">
          <p className="text-lg">Redirecting to login...</p>
        </div>
      </div>
    );
  }

  // Ne rien afficher pendant la vérification de l'authentification
  if (loading || !isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-black">
        <div className="text-center">
          <p className="text-lg">Loading admin dashboard...</p>
        </div>
      </div>
    );
  }

  // Si pas admin, rediriger
  if (!user || user.role !== 'ADMIN') {
    if (typeof window !== 'undefined') {
      window.location.href = ROUTES.HOME;
    }
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-black">
        <div className="text-center">
          <p className="text-lg">Access denied. Redirecting...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black">
      {/* Header */}
      <header className="border-b bg-white dark:bg-zinc-900">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <h1 className="text-xl font-bold">MedFlow - Admin Dashboard</h1>
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">
              {user.firstName} {user.lastName}
            </span>
            <Button variant="outline" onClick={handleLogout}>
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold mb-2">Dashboard Overview</h2>
          <p className="text-muted-foreground">Manage your clinics, staff, and services</p>
        </div>

        {/* Quick Actions */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 mb-8">
          <Card className="cursor-pointer hover:shadow-lg transition-shadow">
            <Link href={ROUTES.ADMIN_CLINICS}>
              <CardHeader>
                <Building2 className="h-8 w-8 text-blue-600 mb-2" />
                <CardTitle>Clinics</CardTitle>
                <CardDescription>Manage clinics</CardDescription>
              </CardHeader>
            </Link>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow">
            <Link href={ROUTES.ADMIN_USERS}>
              <CardHeader>
                <Users className="h-8 w-8 text-green-600 mb-2" />
                <CardTitle>Staff</CardTitle>
                <CardDescription>Manage staff members</CardDescription>
              </CardHeader>
            </Link>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow">
            <CardHeader>
              <Settings className="h-8 w-8 text-purple-600 mb-2" />
              <CardTitle>Services</CardTitle>
              <CardDescription>Configure services</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow">
            <Link href={ROUTES.ADMIN_SETTINGS}>
              <CardHeader>
                <Settings className="h-8 w-8 text-orange-600 mb-2" />
                <CardTitle>Settings</CardTitle>
                <CardDescription>System settings</CardDescription>
              </CardHeader>
            </Link>
          </Card>
        </div>

        {/* Statistics Overview */}
        {stats && (
          <>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 mb-8">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Clinics</CardTitle>
                  <Building2 className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.overview.totalClinics}</div>
                  <p className="text-xs text-muted-foreground">Active clinics</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Users</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.overview.totalUsers}</div>
                  <p className="text-xs text-muted-foreground">
                    {stats.overview.totalDoctors} doctors, {stats.overview.totalReceptionists} receptionists
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Patients</CardTitle>
                  <UserCheck className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.overview.totalPatients}</div>
                  <p className="text-xs text-muted-foreground">Registered patients</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {stats.overview.totalRevenue.toFixed(2)} €
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {stats.recent.revenue.toFixed(2)} € last 30 days
                  </p>
                </CardContent>
              </Card>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="h-5 w-5" />
                    Appointments
                  </CardTitle>
                  <CardDescription>Appointment statistics</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold mb-2">{stats.overview.totalAppointments}</div>
                  <p className="text-sm text-muted-foreground">
                    {stats.recent.appointments} in the last 30 days
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    Consultations
                  </CardTitle>
                  <CardDescription>Medical consultations</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold mb-2">{stats.overview.totalConsultations}</div>
                  <p className="text-sm text-muted-foreground">
                    {stats.recent.consultations} in the last 30 days
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CreditCard className="h-5 w-5" />
                    Invoices
                  </CardTitle>
                  <CardDescription>Billing information</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold mb-2">{stats.overview.totalInvoices}</div>
                  <p className="text-sm text-muted-foreground">
                    {stats.overview.pendingInvoices} pending payments
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {stats.recent.invoices} in the last 30 days
                  </p>
                </CardContent>
              </Card>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
