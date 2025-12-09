'use client';

// Receptionist Dashboard page
// Cette page affiche un aperçu pour les réceptionnistes avec les rendez-vous et statistiques

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ROUTES, STORAGE_KEYS } from '@/constants';
import { User, Appointment, AppointmentStatus } from '@/types';
import { Users, Calendar, FileText, CreditCard, Clock, MapPin, LogOut, ArrowRight } from 'lucide-react';
import Link from 'next/link';

export default function ReceptionistDashboard() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [todayAppointments, setTodayAppointments] = useState<Appointment[]>([]);
  const [upcomingAppointments, setUpcomingAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
    const userStr = localStorage.getItem(STORAGE_KEYS.USER);

    if (!token || !userStr) {
      router.push(ROUTES.LOGIN);
      return;
    }

    try {
      const userData = JSON.parse(userStr);
      if (userData.role !== 'RECEPTIONIST') {
        router.push(ROUTES.HOME);
        return;
      }
      setUser(userData);
    } catch (error) {
      console.error('Error parsing user data:', error);
      router.push(ROUTES.LOGIN);
    }
  }, [router]);

  useEffect(() => {
    if (user) {
      fetchAppointments();
    }
  }, [user]);

  const fetchAppointments = async () => {
    setLoading(true);
    const token = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
    if (!token) return;

    try {
      // Récupérer les rendez-vous d'aujourd'hui
      const today = new Date().toISOString().split('T')[0];
      const todayResponse = await fetch(`/api/receptionist/appointments?date=${today}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (todayResponse.ok) {
        const todayData = await todayResponse.json();
        if (todayData.success) {
          setTodayAppointments(todayData.data || []);
        }
      }

      // Récupérer les prochains rendez-vous
      const upcomingResponse = await fetch('/api/receptionist/appointments?status=SCHEDULED,CONFIRMED', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (upcomingResponse.ok) {
        const upcomingData = await upcomingResponse.json();
        if (upcomingData.success) {
          const appointments = upcomingData.data || [];
          const now = new Date();
          const upcoming = appointments
            .filter((apt: Appointment) => new Date(apt.scheduledDate) >= now)
            .sort((a: Appointment, b: Appointment) => 
              new Date(a.scheduledDate).getTime() - new Date(b.scheduledDate).getTime()
            )
            .slice(0, 5);
          setUpcomingAppointments(upcoming);
        }
      }
    } catch (error) {
      console.error('Error fetching appointments:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.USER);
    router.push(ROUTES.HOME);
  };

  const getStatusBadge = (status: AppointmentStatus) => {
    const statusColors: Record<string, string> = {
      SCHEDULED: 'bg-blue-100 text-blue-800',
      CONFIRMED: 'bg-green-100 text-green-800',
      COMPLETED: 'bg-gray-100 text-gray-800',
      CANCELLED: 'bg-red-100 text-red-800',
      NO_SHOW: 'bg-orange-100 text-orange-800',
    };

    return (
      <Badge variant="secondary" className={statusColors[status] || 'bg-gray-100 text-gray-800'}>
        {status}
      </Badge>
    );
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p>Loading...</p>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black">
      <header className="border-b bg-white dark:bg-zinc-900">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <h1 className="text-xl font-bold">MedFlow - Receptionist Dashboard</h1>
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

      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold mb-2">Welcome, {user.firstName}!</h2>
          <p className="text-muted-foreground">Manage patients, appointments, and billing</p>
        </div>

        {/* Quick Actions */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 mb-8">
          <Card className="cursor-pointer hover:shadow-lg transition-shadow">
            <Link href={ROUTES.RECEPTIONIST_PATIENTS}>
              <CardHeader>
                <Users className="h-8 w-8 text-blue-600 mb-2" />
                <CardTitle>Patients</CardTitle>
                <CardDescription>Register and manage patients</CardDescription>
              </CardHeader>
            </Link>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow">
            <Link href={ROUTES.RECEPTIONIST_APPOINTMENTS}>
              <CardHeader>
                <Calendar className="h-8 w-8 text-green-600 mb-2" />
                <CardTitle>Appointments</CardTitle>
                <CardDescription>Schedule appointments</CardDescription>
              </CardHeader>
            </Link>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow">
            <Link href={ROUTES.RECEPTIONIST_INVOICES}>
              <CardHeader>
                <FileText className="h-8 w-8 text-purple-600 mb-2" />
                <CardTitle>Invoices</CardTitle>
                <CardDescription>Manage invoices</CardDescription>
              </CardHeader>
            </Link>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow">
            <CardHeader>
              <CreditCard className="h-8 w-8 text-orange-600 mb-2" />
              <CardTitle>Payments</CardTitle>
              <CardDescription>Process payments</CardDescription>
            </CardHeader>
          </Card>
        </div>

        {/* Today's Appointments */}
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Today's Appointments
              </CardTitle>
              <CardDescription>Appointments scheduled for today</CardDescription>
            </CardHeader>
            <CardContent>
              {todayAppointments.length === 0 ? (
                <p className="text-muted-foreground">No appointments scheduled for today</p>
              ) : (
                <div className="space-y-4">
                  {todayAppointments.map((appointment) => (
                    <div key={appointment.id} className="border-b pb-4 last:border-0 last:pb-0">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <p className="font-medium">
                            {(appointment as any).patient?.firstName} {(appointment as any).patient?.lastName}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            Dr. {(appointment as any).doctor?.user?.firstName} {(appointment as any).doctor?.user?.lastName}
                          </p>
                        </div>
                        {getStatusBadge(appointment.status)}
                      </div>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Clock className="h-4 w-4" />
                          {appointment.scheduledTime}
                        </div>
                        {(appointment as any).clinic && (
                          <div className="flex items-center gap-1">
                            <MapPin className="h-4 w-4" />
                            {(appointment as any).clinic.name}
                          </div>
                        )}
                      </div>
                      {appointment.reason && (
                        <p className="text-sm text-muted-foreground mt-1">
                          Reason: {appointment.reason}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Upcoming Appointments */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Upcoming Appointments
              </CardTitle>
              <CardDescription>Next scheduled appointments</CardDescription>
            </CardHeader>
            <CardContent>
              {upcomingAppointments.length === 0 ? (
                <p className="text-muted-foreground">No upcoming appointments</p>
              ) : (
                <div className="space-y-4">
                  {upcomingAppointments.map((appointment) => (
                    <div key={appointment.id} className="border-b pb-4 last:border-0 last:pb-0">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <p className="font-medium">
                            {(appointment as any).patient?.firstName} {(appointment as any).patient?.lastName}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {new Date(appointment.scheduledDate).toLocaleDateString('fr-FR')}
                          </p>
                        </div>
                        {getStatusBadge(appointment.status)}
                      </div>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Clock className="h-4 w-4" />
                          {appointment.scheduledTime}
                        </div>
                      </div>
                    </div>
                  ))}
                  <Link href={ROUTES.RECEPTIONIST_APPOINTMENTS}>
                    <Button variant="outline" className="w-full mt-4">
                      View All Appointments
                      <ArrowRight className="h-4 w-4 ml-2" />
                    </Button>
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
