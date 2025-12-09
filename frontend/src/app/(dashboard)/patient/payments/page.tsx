'use client';

// Patient Payments page
// Cette page permet aux patients de voir leurs factures et de faire des paiements

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ROUTES, STORAGE_KEYS, API_ENDPOINTS } from '@/constants';
import { User, Invoice, Payment, InvoiceStatus, PaymentStatus } from '@/types';
import { ArrowLeft, CreditCard, FileText, Calendar, DollarSign, CheckCircle, XCircle, Clock } from 'lucide-react';
import Link from 'next/link';

interface InvoiceWithDetails extends Invoice {
  appointment?: {
    doctor?: {
      user?: {
        firstName: string;
        lastName: string;
      };
      specialization?: string;
    };
  };
  clinic?: {
    name: string;
    address: string;
    phone: string;
    email: string;
  };
  payments?: Payment[];
}

export default function PatientPaymentsPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [invoices, setInvoices] = useState<InvoiceWithDetails[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceWithDetails | null>(null);
  const [processingPayment, setProcessingPayment] = useState(false);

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
    }
  }, [router]);

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user]);

  useEffect(() => {
    // Vérifier si on vient d'un appointment
    const urlParams = new URLSearchParams(window.location.search);
    const appointmentId = urlParams.get('appointmentId');
    if (appointmentId && invoices.length > 0) {
      // Trouver la facture correspondante
      const invoice = invoices.find(inv => inv.appointmentId === appointmentId);
      if (invoice) {
        setSelectedInvoice(invoice);
      }
    }
  }, [invoices]);

  const fetchData = async () => {
    setLoading(true);
    setError('');

    const token = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
    if (!token) return;

    try {
      // Récupérer les factures
      const invoicesResponse = await fetch(API_ENDPOINTS.INVOICES, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (invoicesResponse.ok) {
        const invoicesData = await invoicesResponse.json();
        if (invoicesData.success) {
          setInvoices(invoicesData.data || []);
        }
      }

      // Récupérer les paiements
      const paymentsResponse = await fetch(API_ENDPOINTS.PAYMENTS, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (paymentsResponse.ok) {
        const paymentsData = await paymentsResponse.json();
        if (paymentsData.success) {
          setPayments(paymentsData.data || []);
        }
      }
    } catch (err: any) {
      console.error('Error fetching data:', err);
      setError(err.message || 'An error occurred while fetching data.');
    } finally {
      setLoading(false);
    }
  };

  const handlePayInvoice = async (invoice: InvoiceWithDetails) => {
    setSelectedInvoice(invoice);
    setProcessingPayment(true);
    setError('');

    try {
      const token = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
      if (!token) {
        router.push(ROUTES.LOGIN);
        return;
      }

      // Créer une intention de paiement Stripe (mode test)
      const stripeResponse = await fetch('/api/payments/stripe', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ invoiceId: invoice.id }),
      });

      const stripeData = await stripeResponse.json();

      if (stripeData.success) {
        // En mode simulation, on simule directement le paiement
        // En production, on utiliserait Stripe Elements pour le formulaire de paiement
        if (stripeData.data.mode === 'test') {
          // Simuler le paiement
          const paymentResponse = await fetch(API_ENDPOINTS.PAYMENTS, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              invoiceId: invoice.id,
              amount: invoice.total,
              paymentMethod: 'card',
              transactionId: stripeData.data.paymentIntentId,
            }),
          });

          const paymentData = await paymentResponse.json();

          if (paymentData.success) {
            // Mettre à jour le statut du paiement (simulation)
            // En production, cela serait fait via un webhook Stripe
            alert(`Payment successful! Transaction ID: ${stripeData.data.paymentIntentId}\n\nNote: This is a simulation. In production, Stripe would handle the actual payment.`);
            setSelectedInvoice(null);
            fetchData(); // Recharger les données
          } else {
            setError(paymentData.error || 'Failed to process payment');
          }
        }
      } else {
        setError(stripeData.error || 'Failed to create payment intent');
      }
    } catch (err: any) {
      console.error('Error processing payment:', err);
      setError(err.message || 'An error occurred while processing payment.');
    } finally {
      setProcessingPayment(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.USER);
    router.push(ROUTES.HOME);
  };

  const getStatusBadge = (status: InvoiceStatus | PaymentStatus) => {
    const statusColors: Record<string, string> = {
      DRAFT: 'bg-yellow-100 text-yellow-800',
      SENT: 'bg-blue-100 text-blue-800',
      PAID: 'bg-green-100 text-green-800',
      OVERDUE: 'bg-red-100 text-red-800',
      CANCELLED: 'bg-gray-100 text-gray-800',
      PENDING: 'bg-yellow-100 text-yellow-800',
      COMPLETED: 'bg-green-100 text-green-800',
      FAILED: 'bg-red-100 text-red-800',
      REFUNDED: 'bg-purple-100 text-purple-800',
    };

    return (
      <Badge variant="secondary" className={statusColors[status] || 'bg-gray-100 text-gray-800'}>
        {status}
      </Badge>
    );
  };

  const getTotalPaid = (invoice: InvoiceWithDetails) => {
    if (!invoice.payments) return 0;
    return invoice.payments
      .filter(p => p.status === PaymentStatus.COMPLETED)
      .reduce((sum, p) => sum + p.amount, 0);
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
              <Button variant="ghost" size="icon">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <h1 className="text-xl font-bold">Payments & Invoices</h1>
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
        <div className="mb-8">
          <h2 className="text-3xl font-bold mb-2">Your Invoices</h2>
          <p className="text-muted-foreground">View and pay your medical invoices</p>
        </div>

        {error && (
          <Card className="mb-6 border-red-200 bg-red-50 dark:bg-red-900/20">
            <CardContent className="pt-6">
              <p className="text-red-600 dark:text-red-400">{error}</p>
            </CardContent>
          </Card>
        )}

        {/* Invoices List */}
        {invoices.length === 0 ? (
          <Card>
            <CardContent className="pt-6">
              <p className="text-center text-muted-foreground">No invoices found</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4 mb-8">
            {invoices.map((invoice) => {
              const totalPaid = getTotalPaid(invoice);
              const remaining = invoice.total - totalPaid;
              const isPaid = invoice.status === InvoiceStatus.PAID || remaining <= 0;

              return (
                <Card key={invoice.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="flex items-center gap-2">
                          <FileText className="h-5 w-5" />
                          Invoice #{invoice.invoiceNumber}
                        </CardTitle>
                        <CardDescription className="mt-2">
                          {invoice.appointment?.doctor?.user && (
                            <div>
                              Dr. {invoice.appointment.doctor.user.firstName}{' '}
                              {invoice.appointment.doctor.user.lastName}
                              {invoice.appointment.doctor.specialization && (
                                <span className="text-muted-foreground">
                                  {' '}
                                  - {invoice.appointment.doctor.specialization}
                                </span>
                              )}
                            </div>
                          )}
                          {invoice.clinic && (
                            <div className="text-sm mt-1">{invoice.clinic.name}</div>
                          )}
                        </CardDescription>
                      </div>
                      {getStatusBadge(invoice.status)}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {/* Invoice Details */}
                      <div className="grid gap-4 md:grid-cols-2">
                        <div>
                          <p className="text-sm font-medium">Issue Date</p>
                          <p className="text-sm text-muted-foreground">
                            {new Date(invoice.issueDate).toLocaleDateString('fr-FR')}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm font-medium">Due Date</p>
                          <p className="text-sm text-muted-foreground">
                            {new Date(invoice.dueDate).toLocaleDateString('fr-FR')}
                          </p>
                        </div>
                      </div>

                      {/* Line Items */}
                      {Array.isArray(invoice.lineItems) && invoice.lineItems.length > 0 && (
                        <div>
                          <p className="text-sm font-medium mb-2">Items</p>
                          <div className="space-y-2">
                            {invoice.lineItems.map((item: any, index: number) => (
                              <div key={index} className="flex justify-between text-sm">
                                <span>
                                  {item.description} x {item.quantity}
                                </span>
                                <span className="font-medium">{item.total.toFixed(2)} €</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Totals */}
                      <div className="border-t pt-4 space-y-2">
                        <div className="flex justify-between text-sm">
                          <span>Subtotal</span>
                          <span>{invoice.subtotal.toFixed(2)} €</span>
                        </div>
                        {invoice.tax > 0 && (
                          <div className="flex justify-between text-sm">
                            <span>Tax</span>
                            <span>{invoice.tax.toFixed(2)} €</span>
                          </div>
                        )}
                        <div className="flex justify-between font-bold text-lg">
                          <span>Total</span>
                          <span>{invoice.total.toFixed(2)} €</span>
                        </div>
                        {totalPaid > 0 && (
                          <div className="flex justify-between text-sm text-muted-foreground">
                            <span>Paid</span>
                            <span>{totalPaid.toFixed(2)} €</span>
                          </div>
                        )}
                        {remaining > 0 && !isPaid && (
                          <div className="flex justify-between text-sm font-medium text-red-600">
                            <span>Remaining</span>
                            <span>{remaining.toFixed(2)} €</span>
                          </div>
                        )}
                      </div>

                      {/* Payment Button */}
                      {!isPaid && remaining > 0 && (
                        <Button
                          onClick={() => handlePayInvoice(invoice)}
                          disabled={processingPayment}
                          className="w-full"
                        >
                          <CreditCard className="h-4 w-4 mr-2" />
                          {processingPayment && selectedInvoice?.id === invoice.id
                            ? 'Processing...'
                            : `Pay ${remaining.toFixed(2)} €`}
                        </Button>
                      )}

                      {/* Payment History */}
                      {invoice.payments && invoice.payments.length > 0 && (
                        <div className="border-t pt-4">
                          <p className="text-sm font-medium mb-2">Payment History</p>
                          <div className="space-y-2">
                            {invoice.payments.map((payment) => (
                              <div
                                key={payment.id}
                                className="flex items-center justify-between text-sm p-2 bg-zinc-50 dark:bg-zinc-900 rounded"
                              >
                                <div className="flex items-center gap-2">
                                  {payment.status === PaymentStatus.COMPLETED ? (
                                    <CheckCircle className="h-4 w-4 text-green-600" />
                                  ) : payment.status === PaymentStatus.FAILED ? (
                                    <XCircle className="h-4 w-4 text-red-600" />
                                  ) : (
                                    <Clock className="h-4 w-4 text-yellow-600" />
                                  )}
                                  <span>
                                    {payment.amount.toFixed(2)} € via {payment.paymentMethod}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2">
                                  {getStatusBadge(payment.status)}
                                  {payment.paidAt && (
                                    <span className="text-xs text-muted-foreground">
                                      {new Date(payment.paidAt).toLocaleDateString('fr-FR')}
                                    </span>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        {/* Payment History Section */}
        {payments.length > 0 && (
          <div className="mt-8">
            <h2 className="text-2xl font-bold mb-4">Payment History</h2>
            <div className="space-y-4">
              {payments.map((payment) => (
                <Card key={payment.id}>
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <CreditCard className="h-5 w-5 text-muted-foreground" />
                        <div>
                          <p className="font-medium">
                            {payment.amount.toFixed(2)} € - {payment.paymentMethod}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {new Date(payment.createdAt).toLocaleDateString('fr-FR')}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {getStatusBadge(payment.status)}
                        {payment.transactionId && (
                          <span className="text-xs text-muted-foreground">
                            {payment.transactionId.substring(0, 10)}...
                          </span>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

