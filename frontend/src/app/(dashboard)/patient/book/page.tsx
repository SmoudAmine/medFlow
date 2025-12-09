'use client';

// Patient Booking page
// Cette page permet aux patients de créer une réservation avec un docteur

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DatePicker } from '@/components/ui/date-picker';
import { ROUTES, STORAGE_KEYS, API_ENDPOINTS } from '@/constants';
import { User } from '@/types';
import { ArrowLeft, Clock, Stethoscope } from 'lucide-react';
import Link from 'next/link';

export default function PatientBookingPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [conditionCategory, setConditionCategory] = useState<string>('');
  const [conditionSeverity, setConditionSeverity] = useState<string>('');
  const [conditionType, setConditionType] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [reason, setReason] = useState('');
  const [paymentMode, setPaymentMode] = useState<string>('pay-later');
  const [depositAmount, setDepositAmount] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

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
      setLoading(false); // Set loading to false once user is loaded
    } catch (error) {
      console.error('Error parsing user data:', error);
      router.push(ROUTES.LOGIN);
    }
  }, [router]);

  // Condition categories
  const conditionCategories = [
    { value: '', label: 'Select category' },
    { value: 'general', label: 'General Consultation' },
    { value: 'cardiology', label: 'Cardiology' },
    { value: 'dermatology', label: 'Dermatology' },
    { value: 'pediatrics', label: 'Pediatrics' },
    { value: 'orthopedics', label: 'Orthopedics' },
    { value: 'gynecology', label: 'Gynecology' },
    { value: 'neurology', label: 'Neurology' },
    { value: 'psychiatry', label: 'Psychiatry' },
    { value: 'other', label: 'Other' },
  ];

  const conditionSeverities = [
    { value: '', label: 'Select severity' },
    { value: 'mild', label: 'Mild' },
    { value: 'moderate', label: 'Moderate' },
    { value: 'severe', label: 'Severe' },
    { value: 'urgent', label: 'Urgent' },
  ];

  const conditionTypes = [
    { value: '', label: 'Select type' },
    { value: 'routine-checkup', label: 'Routine Check-up' },
    { value: 'symptoms', label: 'Symptoms' },
    { value: 'follow-up', label: 'Follow-up Visit' },
    { value: 'chronic-condition', label: 'Chronic Condition Management' },
    { value: 'preventive-care', label: 'Preventive Care' },
    { value: 'other', label: 'Other' },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);

    if (!selectedDate || !selectedTime || !reason) {
      setError('Please fill in all required fields');
      setSubmitting(false);
      return;
    }

    const token = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
    if (!token) {
      router.push(ROUTES.LOGIN);
      return;
    }

    try {
      // Construire la raison avec les informations de condition
      let fullReason = reason;
      if (conditionCategory) {
        fullReason = `Category: ${conditionCategories.find(c => c.value === conditionCategory)?.label || conditionCategory}\n` + fullReason;
      }
      if (conditionSeverity) {
        fullReason += `\nSeverity: ${conditionSeverities.find(s => s.value === conditionSeverity)?.label || conditionSeverity}`;
      }
      if (conditionType) {
        fullReason += `\nType: ${conditionTypes.find(t => t.value === conditionType)?.label || conditionType}`;
      }

      // On ne spécifie pas de docteur - le réceptionniste assignera un docteur approprié basé sur la condition
      const response = await fetch('/api/patient/bookings', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          doctorId: '', // Sera assigné par le réceptionniste basé sur la condition
          clinicId: '', // Le backend utilisera le clinicId du patient
          scheduledDate: selectedDate,
          scheduledTime: selectedTime,
          duration: 30,
          reason: fullReason,
          depositAmount: paymentMode === 'deposit' ? depositAmount || undefined : undefined,
        }),
      });

      const data = await response.json();

      if (data.success) {
        setSuccess('Booking created successfully! Waiting for receptionist approval.');
        // Reset form
        setReason('');
        setConditionCategory('');
        setConditionSeverity('');
        setConditionType('');
        setSelectedDate('');
        setSelectedTime('');
        setPaymentMode('pay-later');
        setDepositAmount(null);
        // Redirect to appointments page after 2 seconds
        setTimeout(() => {
          router.push(ROUTES.PATIENT_APPOINTMENTS);
        }, 2000);
      } else {
        setError(data.error || 'Failed to create booking');
      }
    } catch (error) {
      setError('An error occurred. Please try again.');
      console.error('Error creating booking:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.USER);
    router.push(ROUTES.HOME);
  };

  // Get minimum date (today)
  const today = new Date().toISOString().split('T')[0];
  // Get maximum date (90 days from now)
  const maxDate = new Date();
  maxDate.setDate(maxDate.getDate() + 90);
  const maxDateStr = maxDate.toISOString().split('T')[0];

  // Generate time slots (8:00 to 18:00, every 30 minutes)
  const timeSlots = [];
  for (let hour = 8; hour < 18; hour++) {
    for (let minute = 0; minute < 60; minute += 30) {
      const timeStr = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
      timeSlots.push(timeStr);
    }
  }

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
            <Link href={ROUTES.PATIENT_DASHBOARD}>
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Dashboard
              </Button>
            </Link>
            <h1 className="text-xl font-bold">Book Appointment</h1>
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

      <main className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <h2 className="text-3xl font-bold mb-2">Book a New Appointment</h2>
          <p className="text-muted-foreground">Describe your condition and schedule your visit. Our team will assign the most appropriate doctor.</p>
        </div>

        {error && (
          <Card className="mb-6 border-red-200 bg-red-50 dark:bg-red-900/20">
            <CardContent className="pt-6">
              <p className="text-red-600 dark:text-red-400">{error}</p>
            </CardContent>
          </Card>
        )}

        {success && (
          <Card className="mb-6 border-green-200 bg-green-50 dark:bg-green-900/20">
            <CardContent className="pt-6">
              <p className="text-green-600 dark:text-green-400">{success}</p>
            </CardContent>
          </Card>
        )}

        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Stethoscope className="h-5 w-5" />
                Booking Request
              </CardTitle>
              <CardDescription>Fill in your condition details and preferred appointment time</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Condition Information */}
                <div className="space-y-4 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200">
                  <h3 className="font-semibold text-sm">Describe Your Condition</h3>
                  
                  <div className="space-y-2">
                    <Label htmlFor="conditionCategory">Condition Category</Label>
                    <select
                      id="conditionCategory"
                      className="w-full px-3 py-2 border rounded-md"
                      value={conditionCategory}
                      onChange={(e) => setConditionCategory(e.target.value)}
                    >
                      {conditionCategories.map((cat) => (
                        <option key={cat.value} value={cat.value}>
                          {cat.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="conditionSeverity">Severity</Label>
                      <select
                        id="conditionSeverity"
                        className="w-full px-3 py-2 border rounded-md"
                        value={conditionSeverity}
                        onChange={(e) => setConditionSeverity(e.target.value)}
                      >
                        {conditionSeverities.map((sev) => (
                          <option key={sev.value} value={sev.value}>
                            {sev.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="conditionType">Visit Type</Label>
                      <select
                        id="conditionType"
                        className="w-full px-3 py-2 border rounded-md"
                        value={conditionType}
                        onChange={(e) => setConditionType(e.target.value)}
                      >
                        {conditionTypes.map((type) => (
                          <option key={type.value} value={type.value}>
                            {type.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="date">Preferred Date *</Label>
                  <DatePicker
                    value={selectedDate}
                    onChange={setSelectedDate}
                    placeholder="Select preferred date"
                    minDate={new Date()}
                    maxDate={new Date(maxDateStr)}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="time">Preferred Time *</Label>
                  <select
                    id="time"
                    className="w-full px-3 py-2 border rounded-md"
                    value={selectedTime}
                    onChange={(e) => setSelectedTime(e.target.value)}
                    required
                  >
                    <option value="">Select a time</option>
                    {timeSlots.map((time) => (
                      <option key={time} value={time}>
                        {time}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="reason">Please leave any notes that would help the doctor understand your condition better *</Label>
                  <textarea
                    id="reason"
                    className="w-full min-h-[120px] px-3 py-2 border rounded-md"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Describe your symptoms, concerns, or any relevant information that would help the doctor prepare for your visit..."
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="paymentMode">Payment Mode *</Label>
                  <select
                    id="paymentMode"
                    className="w-full px-3 py-2 border rounded-md"
                    value={paymentMode}
                    onChange={(e) => {
                      setPaymentMode(e.target.value);
                      if (e.target.value === 'pay-later') {
                        setDepositAmount(null);
                      }
                    }}
                    required
                  >
                    <option value="pay-later">Pay Later</option>
                    <option value="deposit">Deposit Amount (Optional)</option>
                  </select>
                </div>

                {paymentMode === 'deposit' && (
                  <div className="space-y-2">
                    <Label htmlFor="deposit">Deposit Amount (€)</Label>
                    <div className="relative">
                      <Input
                        id="deposit"
                        type="number"
                        step="0.01"
                        min="0"
                        value={depositAmount || ''}
                        onChange={(e) => setDepositAmount(e.target.value ? parseFloat(e.target.value) : null)}
                        placeholder="0.00"
                      />
                      <span className="absolute right-3 top-2 text-muted-foreground">€</span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Optional: Pay a deposit now (20-30% recommended)
                    </p>
                  </div>
                )}

                <Button type="submit" className="w-full" disabled={submitting}>
                  {submitting ? 'Booking...' : 'Book Appointment'}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Booking Information */}
          <Card>
            <CardHeader>
              <CardTitle>Booking Information</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 text-sm">
                <div>
                  <p className="font-medium text-muted-foreground">Note</p>
                  <p className="text-muted-foreground">
                    After submitting your booking request, our receptionist will review it and assign the most appropriate doctor based on your condition. You will be notified once your appointment is confirmed.
                  </p>
                </div>
                {selectedDate && selectedTime && (
                  <>
                    <div className="pt-3 border-t">
                      <p className="font-medium">Preferred Date & Time</p>
                      <p className="text-muted-foreground">
                        {new Date(selectedDate).toLocaleDateString('fr-FR')} at {selectedTime}
                      </p>
                    </div>
                  </>
                )}
                {conditionCategory && (
                  <div>
                    <p className="font-medium">Selected Category</p>
                    <p className="text-muted-foreground">
                      {conditionCategories.find(c => c.value === conditionCategory)?.label || conditionCategory}
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}

