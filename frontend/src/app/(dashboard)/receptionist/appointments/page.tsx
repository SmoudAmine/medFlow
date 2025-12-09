'use client';

// Receptionist Appointments Management page
// Cette page permet aux réceptionnistes de gérer les rendez-vous et créations de factures

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DatePicker } from '@/components/ui/date-picker';
import { ROUTES, STORAGE_KEYS } from '@/constants';
import { User, Appointment, AppointmentStatus } from '@/types';
import { Clock, MapPin, User as UserIcon, CheckCircle, XCircle, ArrowLeft, LogOut, CreditCard, Stethoscope, UserPlus } from 'lucide-react';
import Link from 'next/link';

interface Doctor {
  id: string;
  specialization: string;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
}

export default function ReceptionistAppointmentsPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<AppointmentStatus | 'ALL'>('ALL');
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [transferringAppointment, setTransferringAppointment] = useState<string | null>(null);
  const [selectedDoctorForTransfer, setSelectedDoctorForTransfer] = useState<Record<string, string>>({});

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
      fetchDoctors();
    }
  }, [user, filterStatus, selectedDate]);

  const fetchDoctors = async () => {
    const token = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
    if (!token) return;

    try {
      const response = await fetch('/api/receptionist/doctors', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setDoctors(data.data || []);
        }
      }
    } catch (error) {
      console.error('Error fetching doctors:', error);
    }
  };

  const fetchAppointments = async () => {
    setLoading(true);
    const token = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
    if (!token) return;

    try {
      let url = '/api/receptionist/appointments';
      const params = new URLSearchParams();
      
      if (filterStatus !== 'ALL') {
        params.append('status', filterStatus);
      }
      // Only add date param if a date is selected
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

  const handleStatusUpdate = async (appointmentId: string, newStatus: AppointmentStatus) => {
    const token = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
    if (!token) return;

    try {
      const response = await fetch(`/api/receptionist/appointments/${appointmentId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: newStatus,
        }),
      });

      const data = await response.json();

      if (data.success) {
        // Refresh appointments
        fetchAppointments();
      } else {
        alert(data.error || 'Failed to update appointment status');
      }
    } catch (error) {
      console.error('Error updating appointment status:', error);
      alert('An error occurred while updating the appointment');
    }
  };

  const handleTransferDoctor = async (appointmentId: string) => {
    const token = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
    if (!token) return;

    const selectedDoctorId = selectedDoctorForTransfer[appointmentId];
    if (!selectedDoctorId) {
      alert('Please select a doctor');
      return;
    }

    try {
      const response = await fetch(`/api/receptionist/appointments/${appointmentId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          doctorId: selectedDoctorId,
        }),
      });

      const data = await response.json();

      if (data.success) {
        // Refresh appointments
        fetchAppointments();
        setTransferringAppointment(null);
        setSelectedDoctorForTransfer({ ...selectedDoctorForTransfer, [appointmentId]: '' });
      } else {
        alert(data.error || 'Failed to transfer appointment');
      }
    } catch (error) {
      console.error('Error transferring appointment:', error);
      alert('An error occurred while transferring the appointment');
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
            <Link href={ROUTES.RECEPTIONIST_DASHBOARD}>
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Dashboard
              </Button>
            </Link>
            <h1 className="text-xl font-bold">Manage Appointments</h1>
          </div>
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
        <div className="mb-6">
          <h2 className="text-3xl font-bold mb-2">Appointments Management</h2>
          <p className="text-muted-foreground">View and manage patient appointments</p>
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
                          <Stethoscope className="h-4 w-4" />
                          Dr. {(appointment as any).doctor?.user?.firstName} {(appointment as any).doctor?.user?.lastName}
                          {(appointment as any).doctor?.specialization && (
                            <span> - {(appointment as any).doctor.specialization}</span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4" />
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
                      </div>
                    </div>
                    <div className="ml-4">
                      {getStatusBadge(appointment.status)}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {appointment.reason && (
                    <p className="text-sm text-muted-foreground mb-4">
                      <strong>Reason:</strong> {appointment.reason}
                    </p>
                  )}
                  
                  <div className="space-y-3">
                    {/* Doctor Transfer Section */}
                    <div className="flex gap-2 items-center flex-wrap">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setTransferringAppointment(
                          transferringAppointment === appointment.id ? null : appointment.id
                        )}
                      >
                        <UserPlus className="h-4 w-4 mr-2" />
                        {transferringAppointment === appointment.id ? 'Cancel Transfer' : 'Transfer to Doctor'}
                      </Button>

                      {transferringAppointment === appointment.id && (
                        <div className="flex gap-2 items-center">
                          <select
                            className="px-3 py-1.5 text-sm border rounded-md"
                            value={selectedDoctorForTransfer[appointment.id] || ''}
                            onChange={(e) => setSelectedDoctorForTransfer({
                              ...selectedDoctorForTransfer,
                              [appointment.id]: e.target.value
                            })}
                          >
                            <option value="">Select doctor...</option>
                            {doctors
                              .filter(d => d.id !== (appointment as any).doctorId)
                              .map((doctor) => (
                                <option key={doctor.id} value={doctor.id}>
                                  Dr. {doctor.user.firstName} {doctor.user.lastName} - {doctor.specialization}
                                </option>
                              ))}
                          </select>
                          <Button
                            size="sm"
                            onClick={() => handleTransferDoctor(appointment.id)}
                            disabled={!selectedDoctorForTransfer[appointment.id]}
                          >
                            Transfer
                          </Button>
                        </div>
                      )}
                    </div>

                    {/* Status Actions */}
                    <div className="flex gap-2 flex-wrap">
                      {appointment.status === AppointmentStatus.SCHEDULED && (
                        <>
                          <Button
                            size="sm"
                            onClick={() => handleStatusUpdate(appointment.id, AppointmentStatus.CONFIRMED)}
                          >
                            <CheckCircle className="h-4 w-4 mr-2" />
                            Confirm
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleStatusUpdate(appointment.id, AppointmentStatus.CANCELLED)}
                          >
                            <XCircle className="h-4 w-4 mr-2" />
                            Cancel
                          </Button>
                        </>
                      )}
                      
                      {appointment.status === AppointmentStatus.COMPLETED && (
                        <Link href={`${ROUTES.RECEPTIONIST_INVOICES}?appointmentId=${appointment.id}`}>
                          <Button size="sm">
                            <CreditCard className="h-4 w-4 mr-2" />
                            Create Invoice
                          </Button>
                        </Link>
                      )}

                      {appointment.status === AppointmentStatus.CONFIRMED && (
                        <Button
                          size="sm"
                          onClick={() => handleStatusUpdate(appointment.id, AppointmentStatus.COMPLETED)}
                        >
                          Mark as Completed
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

