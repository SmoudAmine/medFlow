'use client';

// Medical History page for patients
// Cette page permet aux patients de voir leur historique médical (consultations, prescriptions)

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ROUTES, STORAGE_KEYS } from '@/constants';
import { User, Medication } from '@/types';
import { FileText, Pill, Calendar, User as UserIcon, ArrowLeft, AlertCircle } from 'lucide-react';
import Link from 'next/link';

// Interface pour les consultations avec relations
interface ConsultationWithRelations {
  id: string;
  appointmentId: string;
  patientId: string;
  doctorId: string;
  chiefComplaint: string;
  diagnosis: string;
  treatmentPlan: string;
  notes?: string | null;
  createdAt: Date | string;
  appointment?: {
    scheduledDate: Date | string;
    scheduledTime: string;
    doctor?: {
      user?: {
        firstName: string;
        lastName: string;
      };
      specialization?: string;
    };
    clinic?: {
      name: string;
      address: string;
    };
  };
  doctor?: {
    user?: {
      firstName: string;
      lastName: string;
    };
    specialization?: string;
  };
  prescriptions?: PrescriptionWithRelations[];
}

// Interface pour les prescriptions
interface PrescriptionWithRelations {
  id: string;
  consultationId: string;
  patientId: string;
  doctorId: string;
  medications: Medication[] | any; // JSON field
  createdAt: Date | string;
  doctor?: {
    user?: {
      firstName: string;
      lastName: string;
    };
  };
  consultation?: {
    appointment?: {
      scheduledDate: Date | string;
      scheduledTime: string;
    };
  };
}

interface PatientHistoryData {
  consultations: ConsultationWithRelations[];
  prescriptions: PrescriptionWithRelations[];
  patientInfo: {
    medicalHistory?: string | null;
    allergies?: string | null;
  } | null;
}

export default function PatientHistoryPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [history, setHistory] = useState<PatientHistoryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'consultations' | 'prescriptions' | 'info'>('consultations');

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
    // Charger l'historique quand l'utilisateur est chargé
    if (user) {
      fetchHistory();
    }
  }, [user]);

  const fetchHistory = async () => {
    try {
      const token = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
      if (!token) return;

      const response = await fetch('/api/patient/history', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (data.success) {
        setHistory(data.data);
      } else {
        console.error('Error fetching history:', data.error);
      }
    } catch (error) {
      console.error('Error fetching history:', error);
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
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  // Formater la date et l'heure
  const formatDateTime = (date: string | Date, time?: string) => {
    const d = new Date(date);
    const dateStr = d.toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
    return time ? `${dateStr} à ${time}` : dateStr;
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
            <h1 className="text-xl font-bold">Medical History</h1>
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
          <h2 className="text-3xl font-bold mb-2">Medical History</h2>
          <p className="text-muted-foreground">View your consultations, prescriptions, and medical information</p>
        </div>

        {/* Tabs */}
        <div className="mb-6 flex gap-2 border-b">
          <Button
            variant={activeTab === 'consultations' ? 'default' : 'ghost'}
            onClick={() => setActiveTab('consultations')}
            className="rounded-b-none"
          >
            <FileText className="h-4 w-4 mr-2" />
            Consultations ({history?.consultations?.length || 0})
          </Button>
          <Button
            variant={activeTab === 'prescriptions' ? 'default' : 'ghost'}
            onClick={() => setActiveTab('prescriptions')}
            className="rounded-b-none"
          >
            <Pill className="h-4 w-4 mr-2" />
            Prescriptions ({history?.prescriptions?.length || 0})
          </Button>
          <Button
            variant={activeTab === 'info' ? 'default' : 'ghost'}
            onClick={() => setActiveTab('info')}
            className="rounded-b-none"
          >
            <AlertCircle className="h-4 w-4 mr-2" />
            Medical Info
          </Button>
        </div>

        {/* Consultations Tab */}
        {activeTab === 'consultations' && (
          <div className="space-y-4">
            {!history || history.consultations.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-lg font-medium mb-2">No consultations found</p>
                  <p className="text-muted-foreground">
                    You don't have any consultation records yet
                  </p>
                </CardContent>
              </Card>
            ) : (
              history.consultations.map((consultation) => (
                <Card key={consultation.id} className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <CardTitle className="mb-2">
                          {consultation.doctor?.user
                            ? `${consultation.doctor.user.firstName} ${consultation.doctor.user.lastName}`
                            : 'Doctor'}
                          {consultation.doctor?.specialization && (
                            <span className="text-sm font-normal text-muted-foreground ml-2">
                              - {consultation.doctor.specialization}
                            </span>
                          )}
                        </CardTitle>
                        <CardDescription>
                          <div className="flex items-center gap-2 mt-1">
                            <Calendar className="h-4 w-4" />
                            <span>
                              {consultation.appointment
                                ? formatDateTime(
                                    consultation.appointment.scheduledDate,
                                    consultation.appointment.scheduledTime
                                  )
                                : formatDate(consultation.createdAt)}
                            </span>
                          </div>
                          {consultation.appointment?.clinic && (
                            <div className="mt-1">
                              {consultation.appointment.clinic.name}
                            </div>
                          )}
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <h4 className="font-semibold mb-1">Chief Complaint</h4>
                      <p className="text-sm text-muted-foreground">{consultation.chiefComplaint}</p>
                    </div>
                    <div>
                      <h4 className="font-semibold mb-1">Diagnosis</h4>
                      <p className="text-sm text-muted-foreground">{consultation.diagnosis}</p>
                    </div>
                    <div>
                      <h4 className="font-semibold mb-1">Treatment Plan</h4>
                      <p className="text-sm text-muted-foreground">{consultation.treatmentPlan}</p>
                    </div>
                    {consultation.notes && (
                      <div>
                        <h4 className="font-semibold mb-1">Notes</h4>
                        <p className="text-sm text-muted-foreground">{consultation.notes}</p>
                      </div>
                    )}
                    {consultation.prescriptions && consultation.prescriptions.length > 0 && (
                      <div className="mt-4 pt-4 border-t">
                        <h4 className="font-semibold mb-2 flex items-center gap-2">
                          <Pill className="h-4 w-4" />
                          Prescriptions ({consultation.prescriptions.length})
                        </h4>
                        <div className="space-y-2">
                          {consultation.prescriptions.map((prescription) => (
                            <div key={prescription.id} className="text-sm bg-zinc-100 dark:bg-zinc-800 p-3 rounded">
                              {Array.isArray(prescription.medications) ? (
                                prescription.medications.map((med: Medication, idx: number) => (
                                  <div key={idx} className="mb-2">
                                    <strong>{med.name}</strong> - {med.dosage} - {med.frequency} - {med.duration}
                                    {med.instructions && <div className="text-xs text-muted-foreground mt-1">{med.instructions}</div>}
                                  </div>
                                ))
                              ) : (
                                <p className="text-muted-foreground">Prescription data available</p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        )}

        {/* Prescriptions Tab */}
        {activeTab === 'prescriptions' && (
          <div className="space-y-4">
            {!history || history.prescriptions.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <Pill className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-lg font-medium mb-2">No prescriptions found</p>
                  <p className="text-muted-foreground">
                    You don't have any prescription records yet
                  </p>
                </CardContent>
              </Card>
            ) : (
              history.prescriptions.map((prescription) => (
                <Card key={prescription.id} className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="mb-2">
                          Prescription
                          {prescription.doctor?.user && (
                            <span className="text-sm font-normal text-muted-foreground ml-2">
                              by {prescription.doctor.user.firstName} {prescription.doctor.user.lastName}
                            </span>
                          )}
                        </CardTitle>
                        <CardDescription>
                          <div className="flex items-center gap-2">
                            <Calendar className="h-4 w-4" />
                            <span>
                              {prescription.consultation?.appointment
                                ? formatDateTime(
                                    prescription.consultation.appointment.scheduledDate,
                                    prescription.consultation.appointment.scheduledTime
                                  )
                                : formatDate(prescription.createdAt)}
                            </span>
                          </div>
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div>
                      <h4 className="font-semibold mb-2">Medications</h4>
                      {Array.isArray(prescription.medications) ? (
                        <div className="space-y-3">
                          {prescription.medications.map((med: Medication, idx: number) => (
                            <div key={idx} className="bg-zinc-100 dark:bg-zinc-800 p-4 rounded">
                              <div className="font-medium mb-1">{med.name}</div>
                              <div className="text-sm text-muted-foreground space-y-1">
                                <div>Dosage: {med.dosage}</div>
                                <div>Frequency: {med.frequency}</div>
                                <div>Duration: {med.duration}</div>
                                {med.instructions && (
                                  <div className="mt-2 pt-2 border-t border-zinc-300 dark:border-zinc-700">
                                    <strong>Instructions:</strong> {med.instructions}
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-muted-foreground">Prescription data available</p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        )}

        {/* Medical Info Tab */}
        {activeTab === 'info' && (
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Medical History</CardTitle>
                <CardDescription>Your general medical history and background</CardDescription>
              </CardHeader>
              <CardContent>
                {history?.patientInfo?.medicalHistory ? (
                  <p className="whitespace-pre-wrap text-sm">{history.patientInfo.medicalHistory}</p>
                ) : (
                  <p className="text-muted-foreground">No medical history recorded</p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Allergies</CardTitle>
                <CardDescription>Known allergies and adverse reactions</CardDescription>
              </CardHeader>
              <CardContent>
                {history?.patientInfo?.allergies ? (
                  <p className="whitespace-pre-wrap text-sm">{history.patientInfo.allergies}</p>
                ) : (
                  <p className="text-muted-foreground">No allergies recorded</p>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}

