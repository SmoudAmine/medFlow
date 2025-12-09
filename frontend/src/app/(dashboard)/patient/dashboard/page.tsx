'use client';

// Patient Dashboard page
// Cette page affiche un aperçu des rendez-vous à venir et de l'activité récente

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ROUTES, STORAGE_KEYS, API_ENDPOINTS } from '@/constants';
import { User, Appointment, AppointmentStatus } from '@/types';
import { Calendar, FileText, CreditCard, User as UserIcon, Clock, MapPin } from 'lucide-react';
import Link from 'next/link';

export default function PatientDashboard() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [upcomingAppointments, setUpcomingAppointments] = useState<Appointment[]>([]);
  const [recentActivity, setRecentActivity] = useState<Appointment[]>([]);
  const [loadingAppointments, setLoadingAppointments] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
    const userStr = localStorage.getItem(STORAGE_KEYS.USER);

    if (!token || !userStr) {
      router.push(ROUTES.LOGIN);
      return;
    }

    try {
      const userData = JSON.parse(userStr);
      setUser(userData);
    } catch (error) {
      console.error('Error parsing user data:', error);
      router.push(ROUTES.LOGIN);
    } finally {
      setLoading(false);
    }
  }, [router]);

  // Charger les rendez-vous à venir et l'activité récente
  useEffect(() => {
    if (!user) return;

    const fetchDashboardData = async () => {
      setLoadingAppointments(true);
      const token = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
      if (!token) return;

      try {
        // Récupérer tous les rendez-vous
        const response = await fetch(API_ENDPOINTS.APPOINTMENTS, {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });

        if (response.ok) {
          const data = await response.json();
          if (data.success && data.data) {
            const appointments: Appointment[] = data.data;
            const now = new Date();

            // Rendez-vous à venir (SCHEDULED, CONFIRMED, ou toute autre status avec date future)
            const upcoming = appointments
              .filter(apt => {
                const aptDate = new Date(apt.scheduledDate);
                return aptDate >= now && apt.status !== AppointmentStatus.CANCELLED && apt.status !== AppointmentStatus.COMPLETED;
              })
              .sort((a, b) => new Date(a.scheduledDate).getTime() - new Date(b.scheduledDate).getTime())
              .slice(0, 5); // Limiter à 5

            // Activité récente (COMPLETED, date passée, ou CANCELLED récent)
            const recent = appointments
              .filter(apt => {
                const aptDate = new Date(apt.scheduledDate);
                return (
                  apt.status === AppointmentStatus.COMPLETED ||
                  (apt.status === AppointmentStatus.CANCELLED && aptDate < now)
                );
              })
              .sort((a, b) => new Date(b.scheduledDate).getTime() - new Date(a.scheduledDate).getTime())
              .slice(0, 5); // Limiter à 5

            setUpcomingAppointments(upcoming);
            setRecentActivity(recent);
          }
        }
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoadingAppointments(false);
      }
    };

    fetchDashboardData();
  }, [user]);

  const handleLogout = () => {
    localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.USER);
    router.push(ROUTES.HOME);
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
      {/* Header */}
      <header className="border-b bg-white dark:bg-zinc-900">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <h1 className="text-xl font-bold">MedFlow - Patient Portal</h1>
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">
              {user.firstName} {user.lastName}
            </span>
            <Button variant="outline" onClick={handleLogout}>
              Logout
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold mb-2">Welcome, {user.firstName}!</h2>
          <p className="text-muted-foreground">Manage your appointments and medical records</p>
        </div>

        {/* Quick Actions */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 mb-8">
          <Card className="cursor-pointer hover:shadow-lg transition-shadow">
            <Link href={ROUTES.PATIENT_BOOK}>
              <CardHeader>
                <Calendar className="h-8 w-8 text-blue-600 mb-2" />
                <CardTitle>Book Appointment</CardTitle>
                <CardDescription>Schedule a new appointment</CardDescription>
              </CardHeader>
            </Link>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow">
            <Link href={ROUTES.PATIENT_APPOINTMENTS}>
              <CardHeader>
                <Calendar className="h-8 w-8 text-green-600 mb-2" />
                <CardTitle>My Appointments</CardTitle>
                <CardDescription>View and manage your appointments</CardDescription>
              </CardHeader>
            </Link>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow">
            <Link href={ROUTES.PATIENT_HISTORY}>
              <CardHeader>
                <FileText className="h-8 w-8 text-green-600 mb-2" />
                <CardTitle>Medical History</CardTitle>
                <CardDescription>Access your medical records</CardDescription>
              </CardHeader>
            </Link>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow">
            <Link href={ROUTES.PATIENT_PAYMENTS}>
              <CardHeader>
                <CreditCard className="h-8 w-8 text-purple-600 mb-2" />
                <CardTitle>Payments</CardTitle>
                <CardDescription>View and manage payments</CardDescription>
              </CardHeader>
            </Link>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow">
            <Link href={ROUTES.PATIENT_PROFILE}>
              <CardHeader>
                <UserIcon className="h-8 w-8 text-orange-600 mb-2" />
                <CardTitle>Profile</CardTitle>
                <CardDescription>Update your profile information</CardDescription>
              </CardHeader>
            </Link>
          </Card>
        </div>

        {/* Recent Activity */}
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Upcoming Appointments</CardTitle>
              <CardDescription>Your next scheduled visits</CardDescription>
            </CardHeader>
            <CardContent>
              {loadingAppointments ? (
                <p className="text-muted-foreground">Loading...</p>
              ) : upcomingAppointments.length === 0 ? (
                <p className="text-muted-foreground">No upcoming appointments</p>
              ) : (
                <div className="space-y-4">
                  {upcomingAppointments.map((appointment) => (
                    <div key={appointment.id} className="border-b pb-4 last:border-0 last:pb-0">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <p className="font-medium">
                            Dr. {appointment.doctor?.user?.firstName} {appointment.doctor?.user?.lastName}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {appointment.doctor?.specialization || 'General'}
                          </p>
                        </div>
                        <Badge
                          variant="secondary"
                          className={
                            appointment.status === AppointmentStatus.SCHEDULED
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-green-100 text-green-800'
                          }
                        >
                          {appointment.status}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Calendar className="h-4 w-4" />
                          {new Date(appointment.scheduledDate).toLocaleDateString('fr-FR')}
                        </div>
                        <div className="flex items-center gap-1">
                          <Clock className="h-4 w-4" />
                          {appointment.scheduledTime}
                        </div>
                      </div>
                      {appointment.clinic && (
                        <div className="flex items-center gap-1 text-sm text-muted-foreground mt-1">
                          <MapPin className="h-3 w-3" />
                          {appointment.clinic.name}
                        </div>
                      )}
                    </div>
                  ))}
                  {upcomingAppointments.length >= 5 && (
                    <Link href={ROUTES.PATIENT_APPOINTMENTS}>
                      <Button variant="outline" className="w-full mt-4">
                        View All Appointments
                      </Button>
                    </Link>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
              <CardDescription>Your latest medical activities</CardDescription>
            </CardHeader>
            <CardContent>
              {loadingAppointments ? (
                <p className="text-muted-foreground">Loading...</p>
              ) : recentActivity.length === 0 ? (
                <p className="text-muted-foreground">No recent activity</p>
              ) : (
                <div className="space-y-4">
                  {recentActivity.map((appointment) => (
                    <div key={appointment.id} className="border-b pb-4 last:border-0 last:pb-0">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <p className="font-medium">
                            Dr. {appointment.doctor?.user?.firstName} {appointment.doctor?.user?.lastName}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {appointment.doctor?.specialization || 'General'}
                          </p>
                        </div>
                        <Badge
                          variant="secondary"
                          className={
                            appointment.status === AppointmentStatus.COMPLETED
                              ? 'bg-gray-100 text-gray-800'
                              : 'bg-red-100 text-red-800'
                          }
                        >
                          {appointment.status}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Calendar className="h-4 w-4" />
                          {new Date(appointment.scheduledDate).toLocaleDateString('fr-FR')}
                        </div>
                        <div className="flex items-center gap-1">
                          <Clock className="h-4 w-4" />
                          {appointment.scheduledTime}
                        </div>
                      </div>
                    </div>
                  ))}
                  {recentActivity.length >= 5 && (
                    <Link href={ROUTES.PATIENT_APPOINTMENTS}>
                      <Button variant="outline" className="w-full mt-4">
                        View All Appointments
                      </Button>
                    </Link>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
