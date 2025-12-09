'use client';

// Doctor Appointments page
// Cette page permet aux médecins de voir et gérer leurs rendez-vous

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DatePicker } from '@/components/ui/date-picker';
import { ROUTES, STORAGE_KEYS } from '@/constants';
import { User, Appointment, AppointmentStatus } from '@/types';
import { Clock, MapPin, User as UserIcon, ArrowLeft, LogOut, Calendar } from 'lucide-react';
import Link from 'next/link';

export default function DoctorAppointmentsPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<AppointmentStatus | 'ALL'>('ALL');
  const [selectedDate, setSelectedDate] = useState<string>('');

  useEffect(() => {
    const token = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
    const userStr = localStorage.getItem(STORAGE_KEYS.USER);

    if (!token || !userStr) {
      router.push(ROUTES.LOGIN);
      return;
    }

    try {
      const userData = JSON.parse(userStr);
      if (userData.role !== 'DOCTOR') {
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
  }, [user, filterStatus, selectedDate]);

  const fetchAppointments = async () => {
    setLoading(true);
    const token = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
    if (!token) return;

    try {
      let url = '/api/doctor/appointments';
      const params = new URLSearchParams();
      
      if (filterStatus !== 'ALL') {
        params.append('status', filterStatus);
      }
      if (selectedDate && selectedDate.trim() !== '') {
        params.append('date', selectedDate);
      }
      
      if (params.toString()) {
        url += `?${params.toString()}`;
      }

      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setAppointments(data.data || []);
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
      PENDING: 'bg-yellow-100 text-yellow-800',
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

  if (loading && !appointments.length) {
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
          <div className="flex items-center gap-4">
            <Link href={ROUTES.DOCTOR_DASHBOARD}>
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Dashboard
              </Button>
            </Link>
            <h1 className="text-xl font-bold">My Appointments</h1>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">
              Dr. {user.firstName} {user.lastName}
            </span>
            <Button variant="outline" onClick={handleLogout}>
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <h2 className="text-3xl font-bold mb-2">Appointments</h2>
          <p className="text-muted-foreground">View and manage your scheduled appointments</p>
        </div>

        {/* Filters */}
        <div className="mb-6 flex gap-4 flex-wrap">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-sm font-medium mb-2">Filter by Date (Optional)</label>
            <div className="flex gap-2">
              <DatePicker
                value={selectedDate}
                onChange={setSelectedDate}
                placeholder="Select date to filter"
                className="flex-1"
              />
              {selectedDate && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedDate('')}
                >
                  Clear
                </Button>
              )}
            </div>
          </div>
          <div className="flex gap-2 items-end">
            <Button
              variant={filterStatus === 'ALL' ? 'default' : 'outline'}
              onClick={() => setFilterStatus('ALL')}
              size="sm"
            >
              All
            </Button>
            {Object.values(AppointmentStatus).map((status) => (
              <Button
                key={status}
                variant={filterStatus === status ? 'default' : 'outline'}
                onClick={() => setFilterStatus(status)}
                size="sm"
              >
                {status}
              </Button>
            ))}
          </div>
        </div>

        {/* Appointments List */}
        {appointments.length === 0 ? (
          <Card>
            <CardContent className="pt-6 text-center">
              <p className="text-muted-foreground">No appointments found</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {appointments.map((appointment) => (
              <Card key={appointment.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="flex items-center gap-2 mb-2">
                        <UserIcon className="h-5 w-5" />
                        {(appointment as any).patient?.firstName} {(appointment as any).patient?.lastName}
                      </CardTitle>
                      <div className="text-sm text-muted-foreground space-y-1">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4" />
                          {new Date(appointment.scheduledDate).toLocaleDateString('fr-FR')}
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4" />
                          {appointment.scheduledTime} ({appointment.duration} min)
                        </div>
                        {(appointment as any).clinic && (
                          <div className="flex items-center gap-2">
                            <MapPin className="h-4 w-4" />
                            {(appointment as any).clinic.name}
                          </div>
                        )}
                        {(appointment as any).patient?.email && (
                          <div className="text-xs text-muted-foreground">
                            Email: {(appointment as any).patient.email}
                          </div>
                        )}
                        {(appointment as any).patient?.phone && (
                          <div className="text-xs text-muted-foreground">
                            Phone: {(appointment as any).patient.phone}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="ml-4">
                      {getStatusBadge(appointment.status)}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {appointment.reason && (
                    <div className="mb-4">
                      <p className="text-sm font-medium mb-1">Reason for Visit:</p>
                      <p className="text-sm text-muted-foreground">{appointment.reason}</p>
                    </div>
                  )}
                  
                  {appointment.status === AppointmentStatus.CONFIRMED && (
                    <Link href={`${ROUTES.DOCTOR_CONSULTATIONS}?appointmentId=${appointment.id}`}>
                      <Button size="sm">
                        Start Consultation
                      </Button>
                    </Link>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

