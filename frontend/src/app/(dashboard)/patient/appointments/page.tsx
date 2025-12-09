'use client';

// Appointments page for patients
// Cette page permet aux patients de voir leurs rendez-vous

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ROUTES, STORAGE_KEYS, STATUS_COLORS } from '@/constants';
import { User, AppointmentStatus } from '@/types';
import { Calendar, Clock, MapPin, User as UserIcon, ArrowLeft, CreditCard } from 'lucide-react';
import Link from 'next/link';

// Interface pour les données d'appointment avec les relations
// J'ai créé cette interface parce que Prisma retourne plus d'infos que le type Appointment de base
interface AppointmentWithRelations {
  id: string;
  clinicId: string;
  patientId: string;
  doctorId: string;
  scheduledDate: Date | string;
  scheduledTime: string;
  duration: number;
  status: AppointmentStatus;
  reason?: string | null;
  notes?: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
  doctor?: {
    user?: {
      firstName: string;
      lastName: string;
      email: string;
    };
    specialization?: string;
  };
  clinic?: {
    name: string;
    address: string;
    phone: string;
  };
}

export default function PatientAppointmentsPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [appointments, setAppointments] = useState<AppointmentWithRelations[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<AppointmentStatus | 'ALL'>('ALL');

  useEffect(() => {
    // Vérifier l'authentification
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
    }
  }, [router]);

  useEffect(() => {
    // Charger les rendez-vous quand l'utilisateur est chargé
    if (user) {
      fetchAppointments();
    }
  }, [user, filter]);

  const fetchAppointments = async () => {
    try {
      const token = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
      if (!token) return;

      // Construire l'URL avec le filtre si nécessaire
      let url = '/api/appointments';
      if (filter !== 'ALL') {
        url += `?status=${filter}`;
      }

      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (data.success) {
        setAppointments(data.data || []);
      } else {
        console.error('Error fetching appointments:', data.error);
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

  // Formater la date pour l'affichage
  const formatDate = (date: string | Date) => {
    const d = new Date(date);
    return d.toLocaleDateString('fr-FR', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  // Obtenir la couleur du statut
  const getStatusColor = (status: AppointmentStatus) => {
    return STATUS_COLORS[status] || 'bg-gray-100 text-gray-800';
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
          <div className="flex items-center gap-4">
            <Link href={ROUTES.PATIENT_DASHBOARD}>
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Dashboard
              </Button>
            </Link>
            <h1 className="text-xl font-bold">My Appointments</h1>
          </div>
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
        <div className="mb-6">
          <h2 className="text-3xl font-bold mb-2">Appointments</h2>
          <p className="text-muted-foreground">View and manage your medical appointments</p>
        </div>

        {/* Filter Buttons */}
        <div className="mb-6 flex gap-2 flex-wrap">
          <Button
            variant={filter === 'ALL' ? 'default' : 'outline'}
            onClick={() => setFilter('ALL')}
            size="sm"
          >
            All
          </Button>
          <Button
            variant={filter === AppointmentStatus.SCHEDULED ? 'default' : 'outline'}
            onClick={() => setFilter(AppointmentStatus.SCHEDULED)}
            size="sm"
          >
            Scheduled
          </Button>
          <Button
            variant={filter === AppointmentStatus.CONFIRMED ? 'default' : 'outline'}
            onClick={() => setFilter(AppointmentStatus.CONFIRMED)}
            size="sm"
          >
            Confirmed
          </Button>
          <Button
            variant={filter === AppointmentStatus.COMPLETED ? 'default' : 'outline'}
            onClick={() => setFilter(AppointmentStatus.COMPLETED)}
            size="sm"
          >
            Completed
          </Button>
          <Button
            variant={filter === AppointmentStatus.CANCELLED ? 'default' : 'outline'}
            onClick={() => setFilter(AppointmentStatus.CANCELLED)}
            size="sm"
          >
            Cancelled
          </Button>
        </div>

        {/* Appointments List */}
        {appointments.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Calendar className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-lg font-medium mb-2">No appointments found</p>
              <p className="text-muted-foreground">
                {filter !== 'ALL' 
                  ? `No ${filter.toLowerCase()} appointments` 
                  : "You don't have any appointments yet"}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {appointments.map((appointment) => {
              // Vérifier si on peut payer (status CONFIRMED ou COMPLETED)
              const canPay = appointment.status === AppointmentStatus.CONFIRMED || appointment.status === AppointmentStatus.COMPLETED;
              
              return (
              <Card 
                key={appointment.id} 
                className={`hover:shadow-lg transition-shadow ${canPay ? 'cursor-pointer' : ''}`}
                onClick={canPay ? () => router.push(`${ROUTES.PATIENT_PAYMENTS}?appointmentId=${appointment.id}`) : undefined}
              >
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="mb-2">
                        {appointment.doctor?.user 
                          ? `Dr. ${appointment.doctor.user.firstName} ${appointment.doctor.user.lastName}`
                          : 'Doctor'}
                        {appointment.doctor?.specialization && (
                          <span className="text-sm font-normal text-muted-foreground ml-2">
                            - {appointment.doctor.specialization}
                          </span>
                        )}
                      </CardTitle>
                      <div className="text-sm text-muted-foreground space-y-1">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4" />
                          <span>{formatDate(appointment.scheduledDate)}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4" />
                          <span>{appointment.scheduledTime} ({appointment.duration} min)</span>
                        </div>
                        {appointment.clinic && (
                          <div className="flex items-center gap-2">
                            <MapPin className="h-4 w-4" />
                            <span>{appointment.clinic.name} - {appointment.clinic.address}</span>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="ml-4">
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(appointment.status)}`}>
                        {appointment.status}
                      </span>
                    </div>
                  </div>
                </CardHeader>
                {appointment.reason && (
                  <CardContent>
                    <div className="space-y-2">
                      <p className="text-sm text-muted-foreground">
                        <strong>Reason:</strong> {appointment.reason}
                      </p>
                      {canPay && (
                        <Button 
                          className="w-full mt-2" 
                          variant="outline"
                          onClick={(e) => {
                            e.stopPropagation();
                            router.push(`${ROUTES.PATIENT_PAYMENTS}?appointmentId=${appointment.id}`);
                          }}
                        >
                          <CreditCard className="h-4 w-4 mr-2" />
                          View Invoice & Pay
                        </Button>
                      )}
                    </div>
                  </CardContent>
                )}
              </Card>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

