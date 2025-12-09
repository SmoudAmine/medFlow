'use client';

// Doctor Prescriptions page
// Cette page permet aux médecins de gérer les ordonnances

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ROUTES, STORAGE_KEYS } from '@/constants';
import { User } from '@/types';
import { ArrowLeft, LogOut, ClipboardList, Plus, FileText } from 'lucide-react';
import Link from 'next/link';

interface Prescription {
  id: string;
  consultationId: string;
  medications: string;
  instructions: string;
  createdAt: string;
  consultation?: {
    appointment?: {
      patient?: {
        firstName: string;
        lastName: string;
      };
    };
  };
}

export default function DoctorPrescriptionsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const consultationId = searchParams.get('consultationId');
  const [user, setUser] = useState<User | null>(null);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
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
      fetchPrescriptions();
    }
  }, [user]);

  const fetchPrescriptions = async () => {
    setLoading(true);
    const token = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
    if (!token) return;

    try {
      const response = await fetch('/api/doctor/prescriptions', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setPrescriptions(data.data || []);
        }
      }
    } catch (error) {
      console.error('Error fetching prescriptions:', error);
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
            <h1 className="text-xl font-bold">Prescriptions</h1>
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
            <h2 className="text-3xl font-bold mb-2">Prescriptions</h2>
            <p className="text-muted-foreground">Manage patient prescriptions</p>
          </div>
          {consultationId && (
            <Link href={`${ROUTES.DOCTOR_PRESCRIPTIONS}/new?consultationId=${consultationId}`}>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                New Prescription
              </Button>
            </Link>
          )}
        </div>

        {/* Prescriptions List */}
        {prescriptions.length === 0 ? (
          <Card>
            <CardContent className="pt-6 text-center">
              <ClipboardList className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground mb-4">No prescriptions found</p>
              {!consultationId && (
                <Link href={ROUTES.DOCTOR_CONSULTATIONS}>
                  <Button variant="outline">
                    View Consultations
                  </Button>
                </Link>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {prescriptions.map((prescription) => (
              <Card key={prescription.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="flex items-center gap-2 mb-2">
                        <FileText className="h-5 w-5" />
                        {prescription.consultation?.appointment?.patient?.firstName} {prescription.consultation?.appointment?.patient?.lastName}
                      </CardTitle>
                      <div className="text-sm text-muted-foreground">
                        Created: {new Date(prescription.createdAt).toLocaleDateString('fr-FR')}
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {prescription.medications && (
                    <div className="mb-4">
                      <p className="text-sm font-medium mb-1">Medications:</p>
                      <p className="text-sm text-muted-foreground">{prescription.medications}</p>
                    </div>
                  )}
                  {prescription.instructions && (
                    <div className="mb-4">
                      <p className="text-sm font-medium mb-1">Instructions:</p>
                      <p className="text-sm text-muted-foreground">{prescription.instructions}</p>
                    </div>
                  )}
                  <Button size="sm" variant="outline">
                    Download PDF
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

