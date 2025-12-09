'use client';

// Doctor Consultations page
// Cette page permet aux médecins de gérer leurs consultations

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ROUTES, STORAGE_KEYS } from '@/constants';
import { User } from '@/types';
import { ArrowLeft, LogOut, FileText, Plus, Calendar, Clock, User as UserIcon } from 'lucide-react';
import Link from 'next/link';

interface Consultation {
  id: string;
  appointmentId: string;
  diagnosis: string;
  notes: string;
  createdAt: string;
  appointment?: {
    patient?: {
      firstName: string;
      lastName: string;
    };
    scheduledDate: string;
    scheduledTime: string;
  };
}

export default function DoctorConsultationsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const appointmentId = searchParams.get('appointmentId');
  const [user, setUser] = useState<User | null>(null);
  const [consultations, setConsultations] = useState<Consultation[]>([]);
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
      fetchConsultations();
    }
  }, [user]);

  const fetchConsultations = async () => {
    setLoading(true);
    const token = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
    if (!token) return;

    try {
      const response = await fetch('/api/doctor/consultations', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setConsultations(data.data || []);
        }
      }
    } catch (error) {
      console.error('Error fetching consultations:', error);
    } finally {
      setLoading(false);
    }
  };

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
      <header className="border-b bg-white dark:bg-zinc-900">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-4">
            <Link href={ROUTES.DOCTOR_DASHBOARD}>
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Dashboard
              </Button>
            </Link>
            <h1 className="text-xl font-bold">Consultations</h1>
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
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold mb-2">Consultations</h2>
            <p className="text-muted-foreground">Manage patient consultations</p>
          </div>
          {appointmentId && (
            <Link href={`${ROUTES.DOCTOR_CONSULTATIONS}/new?appointmentId=${appointmentId}`}>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                New Consultation
              </Button>
            </Link>
          )}
        </div>

        {/* Consultations List */}
        {consultations.length === 0 ? (
          <Card>
            <CardContent className="pt-6 text-center">
              <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground mb-4">No consultations found</p>
              {!appointmentId && (
                <Link href={ROUTES.DOCTOR_APPOINTMENTS}>
                  <Button variant="outline">
                    View Appointments
                  </Button>
                </Link>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {consultations.map((consultation) => (
              <Card key={consultation.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="flex items-center gap-2 mb-2">
                        <UserIcon className="h-5 w-5" />
                        {consultation.appointment?.patient?.firstName} {consultation.appointment?.patient?.lastName}
                      </CardTitle>
                      <div className="text-sm text-muted-foreground space-y-1">
                        {consultation.appointment && (
                          <>
                            <div className="flex items-center gap-2">
                              <Calendar className="h-4 w-4" />
                              {new Date(consultation.appointment.scheduledDate).toLocaleDateString('fr-FR')}
                            </div>
                            <div className="flex items-center gap-2">
                              <Clock className="h-4 w-4" />
                              {consultation.appointment.scheduledTime}
                            </div>
                          </>
                        )}
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4" />
                          {new Date(consultation.createdAt).toLocaleDateString('fr-FR')}
                        </div>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {consultation.diagnosis && (
                    <div className="mb-4">
                      <p className="text-sm font-medium mb-1">Diagnosis:</p>
                      <p className="text-sm text-muted-foreground">{consultation.diagnosis}</p>
                    </div>
                  )}
                  {consultation.notes && (
                    <div className="mb-4">
                      <p className="text-sm font-medium mb-1">Notes:</p>
                      <p className="text-sm text-muted-foreground">{consultation.notes}</p>
                    </div>
                  )}
                  <Link href={`${ROUTES.DOCTOR_PRESCRIPTIONS}?consultationId=${consultation.id}`}>
                    <Button size="sm" variant="outline">
                      Create Prescription
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

