'use client';

// Patient Profile page
// Cette page permet aux patients de voir et modifier leur profil

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DatePicker } from '@/components/ui/date-picker';
import { ROUTES, STORAGE_KEYS } from '@/constants';
import { User } from '@/types';
import { ArrowLeft, Save, User as UserIcon, Phone, MapPin, AlertCircle, Heart } from 'lucide-react';
import Link from 'next/link';

interface PatientData {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  medicalHistory?: string | null;
  allergies?: string | null;
  emergencyContactName?: string | null;
  emergencyContactPhone?: string | null;
  emergencyContactRelationship?: string | null;
  clinic?: {
    name: string;
    address: string;
    phone: string;
    email: string;
  };
}

export default function PatientProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [patient, setPatient] = useState<PatientData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Form state
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    address: '',
    clinicId: '',
    dateOfBirth: '',
    gender: '' as 'MALE' | 'FEMALE' | 'OTHER' | '',
    medicalHistory: '',
    allergies: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    emergencyContactRelationship: '',
  });
  const [clinics, setClinics] = useState<Array<{ id: string; name: string; address: string }>>([]);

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
      setFormData(prev => ({
        ...prev,
        firstName: userData.firstName || '',
        lastName: userData.lastName || '',
      }));
    } catch (error) {
      console.error('Error parsing user data:', error);
      router.push(ROUTES.LOGIN);
    }
  }, [router]);

  useEffect(() => {
    // Charger le profil quand l'utilisateur est chargé
    if (user) {
      fetchProfile();
      fetchClinics();
    }
  }, [user]);

  const fetchClinics = async () => {
    try {
      const token = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
      if (!token) return;

      const response = await fetch('/api/patient/clinics', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setClinics(data.data);
          // Set first clinic as default if no patient exists
          if (data.data.length > 0 && !patient) {
            setFormData(prev => ({ ...prev, clinicId: data.data[0].id }));
          }
        }
      }
    } catch (error) {
      console.error('Error fetching clinics:', error);
    }
  };

  const fetchProfile = async () => {
    try {
      const token = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
      if (!token) return;

      const response = await fetch('/api/patient/profile', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (data.success) {
        if (data.data.patient) {
          setPatient(data.data.patient);
          setFormData({
            firstName: data.data.patient.firstName || data.data.user.firstName || '',
            lastName: data.data.patient.lastName || data.data.user.lastName || '',
            phone: data.data.patient.phone || '',
            address: data.data.patient.address || '',
            clinicId: data.data.patient.clinicId || '',
            dateOfBirth: data.data.patient.dateOfBirth ? new Date(data.data.patient.dateOfBirth).toISOString().split('T')[0] : '',
            gender: data.data.patient.gender || '',
            medicalHistory: data.data.patient.medicalHistory || '',
            allergies: data.data.patient.allergies || '',
            emergencyContactName: data.data.patient.emergencyContactName || '',
            emergencyContactPhone: data.data.patient.emergencyContactPhone || '',
            emergencyContactRelationship: data.data.patient.emergencyContactRelationship || '',
          });
        } else {
          // Pas de profil patient encore
          setPatient(null);
        }
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);

    try {
      const token = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
      if (!token) {
        router.push(ROUTES.LOGIN);
        return;
      }

      // Si pas de patient, on doit inclure les champs requis pour créer le profil
      const payload = patient ? formData : {
        ...formData,
        clinicId: formData.clinicId || (clinics.length > 0 ? clinics[0].id : ''),
        dateOfBirth: formData.dateOfBirth,
        gender: formData.gender,
      };

      // Valider les champs requis si création
      if (!patient) {
        if (!payload.clinicId || !payload.phone || !payload.dateOfBirth || !payload.gender || !payload.address) {
          setError('Please fill in all required fields: Clinic, Phone, Date of Birth, Gender, and Address');
          setSaving(false);
          return;
        }
        
        // Validate minimum age (18 years)
        if (payload.dateOfBirth) {
          const birthDate = new Date(payload.dateOfBirth);
          const today = new Date();
          const age = today.getFullYear() - birthDate.getFullYear();
          const monthDiff = today.getMonth() - birthDate.getMonth();
          const dayDiff = today.getDate() - birthDate.getDate();
          const actualAge = monthDiff < 0 || (monthDiff === 0 && dayDiff < 0) ? age - 1 : age;
          
          if (actualAge < 18) {
            setError('You must be at least 18 years old to create a patient profile');
            setSaving(false);
            return;
          }
        }
      }

      const response = await fetch('/api/patient/profile', {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (data.success) {
        setSuccess(patient ? 'Profile updated successfully!' : 'Patient profile created successfully!');
        // Mettre à jour les données du patient
        if (data.data) {
          setPatient(data.data);
          // Reload the profile to get clinic info
          fetchProfile();
        }
        // Mettre à jour le user dans localStorage
        const userStr = localStorage.getItem(STORAGE_KEYS.USER);
        if (userStr) {
          const userData = JSON.parse(userStr);
          userData.firstName = formData.firstName;
          userData.lastName = formData.lastName;
          localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(userData));
          setUser(userData);
        }
      } else {
        setError(data.error || 'Failed to update profile');
      }
    } catch (error) {
      setError('An error occurred. Please try again.');
      console.error('Error updating profile:', error);
    } finally {
      setSaving(false);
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
            <h1 className="text-xl font-bold">My Profile</h1>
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
          <h2 className="text-3xl font-bold mb-2">Profile Information</h2>
          <p className="text-muted-foreground">Update your personal and medical information</p>
        </div>

        {/* Messages */}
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

        {!patient && (
          <Card className="mb-6 border-blue-200 bg-blue-50 dark:bg-blue-900/20">
            <CardContent className="pt-6">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5" />
                <div>
                  <p className="font-medium text-blue-800 dark:text-blue-200">
                    Complete Your Patient Profile
                  </p>
                  <p className="text-sm text-blue-700 dark:text-blue-300 mt-1">
                    Please fill in all required information below to create your patient profile. This is needed to book appointments.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <form onSubmit={handleSubmit}>
          <div className="grid gap-6 md:grid-cols-2">
            {/* Personal Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <UserIcon className="h-5 w-5" />
                  Personal Information
                </CardTitle>
                <CardDescription>Your basic personal details</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="firstName">First Name</Label>
                  <Input
                    id="firstName"
                    value={formData.firstName}
                    onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="lastName">Last Name</Label>
                  <Input
                    id="lastName"
                    value={formData.lastName}
                    onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={user.email}
                    disabled
                    className="bg-zinc-100 dark:bg-zinc-800"
                  />
                  <p className="text-xs text-muted-foreground">Email cannot be changed</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone">Phone *</Label>
                  <Input
                    id="phone"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+1234567890"
                    required={!patient}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="address">Address *</Label>
                  <Input
                    id="address"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    placeholder="Your address"
                    required={!patient}
                  />
                </div>

                {!patient && (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="clinicId">Clinic *</Label>
                      <select
                        id="clinicId"
                        className="w-full px-3 py-2 border rounded-md"
                        value={formData.clinicId}
                        onChange={(e) => setFormData({ ...formData, clinicId: e.target.value })}
                        required
                      >
                        <option value="">Select a clinic</option>
                        {clinics.map((clinic) => (
                          <option key={clinic.id} value={clinic.id}>
                            {clinic.name} - {clinic.address}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="dateOfBirth">Date of Birth *</Label>
                      <DatePicker
                        value={formData.dateOfBirth}
                        onChange={(value) => setFormData({ ...formData, dateOfBirth: value })}
                        placeholder="Select date of birth"
                        minAge={18}
                        maxDate={new Date()}
                        required
                      />
                      <p className="text-xs text-muted-foreground">You must be at least 18 years old</p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="gender">Gender *</Label>
                      <select
                        id="gender"
                        className="w-full px-3 py-2 border rounded-md"
                        value={formData.gender}
                        onChange={(e) => setFormData({ ...formData, gender: e.target.value as 'MALE' | 'FEMALE' | 'OTHER' })}
                        required
                      >
                        <option value="">Select gender</option>
                        <option value="MALE">Male</option>
                        <option value="FEMALE">Female</option>
                        <option value="OTHER">Other</option>
                      </select>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            {/* Medical Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Heart className="h-5 w-5" />
                  Medical Information
                </CardTitle>
                <CardDescription>Your medical history and allergies</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="medicalHistory">Medical History</Label>
                  <textarea
                    id="medicalHistory"
                    className="w-full min-h-[100px] px-3 py-2 border rounded-md"
                    value={formData.medicalHistory}
                    onChange={(e) => setFormData({ ...formData, medicalHistory: e.target.value })}
                    placeholder="Previous medical conditions, surgeries, etc."
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="allergies">Allergies</Label>
                  <textarea
                    id="allergies"
                    className="w-full min-h-[80px] px-3 py-2 border rounded-md"
                    value={formData.allergies}
                    onChange={(e) => setFormData({ ...formData, allergies: e.target.value })}
                    placeholder="Known allergies and adverse reactions"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Emergency Contact */}
            <Card className="md:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertCircle className="h-5 w-5" />
                  Emergency Contact
                </CardTitle>
                <CardDescription>Contact information for emergencies</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-3">
                  <div className="space-y-2">
                    <Label htmlFor="emergencyContactName">Contact Name</Label>
                    <Input
                      id="emergencyContactName"
                      value={formData.emergencyContactName}
                      onChange={(e) => setFormData({ ...formData, emergencyContactName: e.target.value })}
                      placeholder="Full name"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="emergencyContactPhone">Contact Phone</Label>
                    <Input
                      id="emergencyContactPhone"
                      value={formData.emergencyContactPhone}
                      onChange={(e) => setFormData({ ...formData, emergencyContactPhone: e.target.value })}
                      placeholder="+1234567890"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="emergencyContactRelationship">Relationship</Label>
                    <Input
                      id="emergencyContactRelationship"
                      value={formData.emergencyContactRelationship}
                      onChange={(e) => setFormData({ ...formData, emergencyContactRelationship: e.target.value })}
                      placeholder="Spouse, Parent, etc."
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Clinic Information */}
            {patient?.clinic && (
              <Card className="md:col-span-2">
                <CardHeader>
                  <CardTitle>Clinic Information</CardTitle>
                  <CardDescription>Your registered clinic</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <p className="text-sm font-medium">Clinic Name</p>
                      <p className="text-muted-foreground">{patient.clinic.name}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium">Address</p>
                      <p className="text-muted-foreground">{patient.clinic.address}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium">Phone</p>
                      <p className="text-muted-foreground">{patient.clinic.phone}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium">Email</p>
                      <p className="text-muted-foreground">{patient.clinic.email}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Submit Button */}
          <div className="mt-6 flex justify-end">
            <Button type="submit" disabled={saving}>
              <Save className="h-4 w-4 mr-2" />
              {saving ? 'Saving...' : patient ? 'Save Changes' : 'Create Patient Profile'}
            </Button>
          </div>
        </form>
      </main>
    </div>
  );
}

