'use client';

// Receptionist Invoice Creation page
// Cette page permet aux réceptionnistes de créer des factures après consultation

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ROUTES, STORAGE_KEYS } from '@/constants';
import { User, Appointment } from '@/types';
import { ArrowLeft, LogOut, Plus, Trash2, DollarSign } from 'lucide-react';
import Link from 'next/link';

interface InvoiceItem {
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export default function ReceptionistInvoicesPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const appointmentId = searchParams.get('appointmentId');

  const [user, setUser] = useState<User | null>(null);
  const [appointment, setAppointment] = useState<Appointment | null>(null);
  const [lineItems, setLineItems] = useState<InvoiceItem[]>([
    { description: 'Consultation', quantity: 1, unitPrice: 50, total: 50 },
  ]);
  const [depositPaid, setDepositPaid] = useState<number>(0);
  const [tax, setTax] = useState<number>(0);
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
    if (user && appointmentId) {
      fetchAppointment();
    }
  }, [user, appointmentId]);

  const fetchAppointment = async () => {
    setLoading(true);
    const token = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
    if (!token) return;

    try {
      const response = await fetch(`/api/receptionist/appointments?status=COMPLETED`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          const foundAppointment = data.data.find((apt: Appointment) => apt.id === appointmentId);
          if (foundAppointment) {
            setAppointment(foundAppointment);
          }
        }
      }
    } catch (error) {
      console.error('Error fetching appointment:', error);
    } finally {
      setLoading(false);
    }
  };

  const addLineItem = () => {
    setLineItems([...lineItems, { description: '', quantity: 1, unitPrice: 0, total: 0 }]);
  };

  const removeLineItem = (index: number) => {
    setLineItems(lineItems.filter((_, i) => i !== index));
  };

  const updateLineItem = (index: number, field: keyof InvoiceItem, value: string | number) => {
    const updated = [...lineItems];
    updated[index] = {
      ...updated[index],
      [field]: value,
    };
    
    // Recalculer le total
    if (field === 'quantity' || field === 'unitPrice') {
      updated[index].total = updated[index].quantity * updated[index].unitPrice;
    }
    
    setLineItems(updated);
  };

  const calculateSubtotal = () => {
    return lineItems.reduce((sum, item) => sum + item.total, 0);
  };

  const calculateTotal = () => {
    const subtotal = calculateSubtotal();
    const totalWithTax = subtotal + tax;
    return totalWithTax - depositPaid; // Soustraire le dépôt si payé
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!appointment) {
      setError('Appointment not found');
      return;
    }

    // Valider les line items
    if (lineItems.some(item => !item.description || item.quantity <= 0 || item.unitPrice <= 0)) {
      setError('Please fill in all line items correctly');
      return;
    }

    const token = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
    if (!token) return;

    setSubmitting(true);

    try {
      const response = await fetch('/api/receptionist/invoices', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          appointmentId: appointment.id,
          patientId: (appointment as any).patientId,
          clinicId: appointment.clinicId,
          lineItems: lineItems,
          subtotal: calculateSubtotal(),
          tax: tax,
          total: calculateTotal() + depositPaid, // Total avant soustraction du dépôt
          depositPaid: depositPaid > 0 ? depositPaid : undefined,
        }),
      });

      const data = await response.json();

      if (data.success) {
        setSuccess('Invoice created successfully!');
        setTimeout(() => {
          router.push(ROUTES.RECEPTIONIST_APPOINTMENTS);
        }, 2000);
      } else {
        setError(data.error || 'Failed to create invoice');
      }
    } catch (error) {
      setError('An error occurred. Please try again.');
      console.error('Error creating invoice:', error);
    } finally {
      setSubmitting(false);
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
            <Link href={ROUTES.RECEPTIONIST_APPOINTMENTS}>
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Appointments
              </Button>
            </Link>
            <h1 className="text-xl font-bold">Create Invoice</h1>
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
          <h2 className="text-3xl font-bold mb-2">Create Invoice</h2>
          <p className="text-muted-foreground">Generate invoice for consultation</p>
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

        {appointment && (
          <div className="grid gap-6 md:grid-cols-3">
            <div className="md:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle>Invoice Items</CardTitle>
                  <CardDescription>Add services and items for this consultation</CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-4">
                      {lineItems.map((item, index) => (
                        <div key={index} className="grid gap-4 md:grid-cols-5 border p-4 rounded-lg">
                          <div className="md:col-span-2">
                            <Label>Description</Label>
                            <Input
                              value={item.description}
                              onChange={(e) => updateLineItem(index, 'description', e.target.value)}
                              placeholder="Service description"
                              required
                            />
                          </div>
                          <div>
                            <Label>Quantity</Label>
                            <Input
                              type="number"
                              min="1"
                              value={item.quantity}
                              onChange={(e) => updateLineItem(index, 'quantity', parseInt(e.target.value) || 1)}
                              required
                            />
                          </div>
                          <div>
                            <Label>Unit Price (€)</Label>
                            <Input
                              type="number"
                              step="0.01"
                              min="0"
                              value={item.unitPrice}
                              onChange={(e) => updateLineItem(index, 'unitPrice', parseFloat(e.target.value) || 0)}
                              required
                            />
                          </div>
                          <div className="flex items-end gap-2">
                            <div className="flex-1">
                              <Label>Total (€)</Label>
                              <Input
                                type="number"
                                step="0.01"
                                value={item.total.toFixed(2)}
                                disabled
                                className="bg-zinc-100 dark:bg-zinc-800"
                              />
                            </div>
                            {lineItems.length > 1 && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => removeLineItem(index)}
                              >
                                <Trash2 className="h-4 w-4 text-red-600" />
                              </Button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    <Button type="button" variant="outline" onClick={addLineItem}>
                      <Plus className="h-4 w-4 mr-2" />
                      Add Item
                    </Button>

                    <div className="space-y-4 pt-4 border-t">
                      <div className="flex justify-between">
                        <Label>Subtotal</Label>
                        <span className="font-medium">{calculateSubtotal().toFixed(2)} €</span>
                      </div>

                      <div className="flex justify-between">
                        <Label>Tax</Label>
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          value={tax}
                          onChange={(e) => setTax(parseFloat(e.target.value) || 0)}
                          className="w-32"
                        />
                      </div>

                      <div className="flex justify-between">
                        <Label>Deposit Paid</Label>
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          value={depositPaid}
                          onChange={(e) => setDepositPaid(parseFloat(e.target.value) || 0)}
                          className="w-32"
                          placeholder="0.00"
                        />
                      </div>

                      <div className="flex justify-between text-lg font-bold pt-2 border-t">
                        <span>Total Due</span>
                        <span>{calculateTotal().toFixed(2)} €</span>
                      </div>

                      <Button type="submit" className="w-full" disabled={submitting}>
                        <DollarSign className="h-4 w-4 mr-2" />
                        {submitting ? 'Creating Invoice...' : 'Create Invoice'}
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            </div>

            {/* Appointment Info */}
            <div>
              <Card>
                <CardHeader>
                  <CardTitle>Appointment Details</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3 text-sm">
                    <div>
                      <p className="font-medium">Patient</p>
                      <p className="text-muted-foreground">
                        {(appointment as any).patient?.firstName} {(appointment as any).patient?.lastName}
                      </p>
                    </div>
                    <div>
                      <p className="font-medium">Doctor</p>
                      <p className="text-muted-foreground">
                        Dr. {(appointment as any).doctor?.user?.firstName} {(appointment as any).doctor?.user?.lastName}
                      </p>
                    </div>
                    <div>
                      <p className="font-medium">Date</p>
                      <p className="text-muted-foreground">
                        {new Date(appointment.scheduledDate).toLocaleDateString('fr-FR')} à {appointment.scheduledTime}
                      </p>
                    </div>
                    {appointment.reason && (
                      <div>
                        <p className="font-medium">Reason</p>
                        <p className="text-muted-foreground">{appointment.reason}</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {!appointment && !loading && (
          <Card>
            <CardContent className="pt-6 text-center">
              <p className="text-muted-foreground">No appointment selected. Please select an appointment to create an invoice.</p>
              <Link href={ROUTES.RECEPTIONIST_APPOINTMENTS}>
                <Button className="mt-4">Go to Appointments</Button>
              </Link>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}

