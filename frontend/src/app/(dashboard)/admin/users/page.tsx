'use client';

// Admin Users/Staff Management page
// Cette page permet aux admins de gérer le personnel (doctors, receptionists)

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { ROUTES, STORAGE_KEYS } from '@/constants';
import { User, UserRole } from '@/types';
import { Users, Plus, Edit, Trash2, ArrowLeft, UserCheck, UserCog } from 'lucide-react';
import Link from 'next/link';

interface StaffUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  clinicId: string | null;
  createdAt: Date;
  clinic?: {
    name: string;
  };
  doctor?: {
    specialization: string;
    licenseNumber: string;
  };
}

interface Clinic {
  id: string;
  name: string;
}

export default function AdminUsersPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [staff, setStaff] = useState<StaffUser[]>([]);
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingUser, setEditingUser] = useState<StaffUser | null>(null);
  const [roleFilter, setRoleFilter] = useState<UserRole | 'ALL'>('ALL');
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    role: UserRole.DOCTOR,
    clinicId: '',
  });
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
      if (userData.role !== 'ADMIN') {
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
      fetchData();
    }
  }, [user, roleFilter]);

  const fetchData = async () => {
    setLoading(true);
    const token = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
    if (!token) return;

    try {
      // Fetch staff
      const url = roleFilter !== 'ALL'
        ? `/api/admin/users?role=${roleFilter}`
        : '/api/admin/users';
      
      const staffResponse = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (staffResponse.ok) {
        const staffData = await staffResponse.json();
        if (staffData.success) {
          setStaff(staffData.data);
        }
      }

      // Fetch clinics
      const clinicsResponse = await fetch('/api/admin/clinics', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (clinicsResponse.ok) {
        const clinicsData = await clinicsResponse.json();
        if (clinicsData.success) {
          setClinics(clinicsData.data);
        }
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const token = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
    if (!token) return;

    try {
      const url = editingUser
        ? `/api/admin/users/${editingUser.id}`
        : '/api/admin/users';
      const method = editingUser ? 'PUT' : 'POST';

      const payload = {
        ...formData,
        clinicId: formData.clinicId || null,
        ...(editingUser && !formData.password ? {} : { password: formData.password }),
      };

      // Remove password from payload if editing and password is empty
      if (editingUser && !formData.password) {
        delete payload.password;
      }

      const response = await fetch(url, {
        method,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (data.success) {
        setSuccess(editingUser ? 'User updated successfully!' : 'User created successfully!');
        setShowForm(false);
        setEditingUser(null);
        setFormData({
          email: '',
          password: '',
          firstName: '',
          lastName: '',
          role: UserRole.DOCTOR,
          clinicId: '',
        });
        fetchData();
      } else {
        setError(data.error || 'An error occurred');
      }
    } catch (error) {
      setError('An error occurred. Please try again.');
      console.error('Error saving user:', error);
    }
  };

  const handleEdit = (staffUser: StaffUser) => {
    setEditingUser(staffUser);
    setFormData({
      email: staffUser.email,
      password: '', // Don't pre-fill password
      firstName: staffUser.firstName,
      lastName: staffUser.lastName,
      role: staffUser.role,
      clinicId: staffUser.clinicId || '',
    });
    setShowForm(true);
  };

  const handleDelete = async (userId: string) => {
    if (!confirm('Are you sure you want to delete this user?')) return;

    const token = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
    if (!token) return;

    try {
      const response = await fetch(`/api/admin/users/${userId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (data.success) {
        setSuccess('User deleted successfully!');
        fetchData();
      } else {
        setError(data.error || 'Failed to delete user');
      }
    } catch (error) {
      setError('An error occurred. Please try again.');
      console.error('Error deleting user:', error);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.USER);
    router.push(ROUTES.HOME);
  };

  const getRoleBadge = (role: UserRole) => {
    if (role === UserRole.DOCTOR) {
      return <Badge className="bg-blue-100 text-blue-800">Doctor</Badge>;
    }
    if (role === UserRole.RECEPTIONIST) {
      return <Badge className="bg-green-100 text-green-800">Receptionist</Badge>;
    }
    return <Badge>{role}</Badge>;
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

  const filteredStaff = roleFilter === 'ALL'
    ? staff
    : staff.filter((s) => s.role === roleFilter);

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black">
      <header className="border-b bg-white dark:bg-zinc-900">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-4">
            <Link href={ROUTES.ADMIN_DASHBOARD}>
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Dashboard
              </Button>
            </Link>
            <h1 className="text-xl font-bold">Staff Management</h1>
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
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold mb-2">Staff Members</h2>
            <p className="text-muted-foreground">Manage doctors and receptionists</p>
          </div>
          <Button onClick={() => {
            setShowForm(true);
            setEditingUser(null);
            setFormData({
              email: '',
              password: '',
              firstName: '',
              lastName: '',
              role: UserRole.DOCTOR,
              clinicId: '',
            });
          }}>
            <Plus className="h-4 w-4 mr-2" />
            Add Staff Member
          </Button>
        </div>

        {/* Filter Buttons */}
        <div className="mb-6 flex gap-2">
          <Button
            variant={roleFilter === 'ALL' ? 'default' : 'outline'}
            onClick={() => setRoleFilter('ALL')}
            size="sm"
          >
            All
          </Button>
          <Button
            variant={roleFilter === UserRole.DOCTOR ? 'default' : 'outline'}
            onClick={() => setRoleFilter(UserRole.DOCTOR)}
            size="sm"
          >
            Doctors
          </Button>
          <Button
            variant={roleFilter === UserRole.RECEPTIONIST ? 'default' : 'outline'}
            onClick={() => setRoleFilter(UserRole.RECEPTIONIST)}
            size="sm"
          >
            Receptionists
          </Button>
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

        {showForm && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>{editingUser ? 'Edit Staff Member' : 'Create New Staff Member'}</CardTitle>
              <CardDescription>
                {editingUser ? 'Update staff member information' : 'Add a new doctor or receptionist'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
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
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="password">
                      Password {editingUser && '(leave empty to keep current)'}
                    </Label>
                    <Input
                      id="password"
                      type="password"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      required={!editingUser}
                      minLength={8}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="role">Role</Label>
                    <select
                      id="role"
                      className="w-full px-3 py-2 border rounded-md"
                      value={formData.role}
                      onChange={(e) => setFormData({ ...formData, role: e.target.value as UserRole })}
                      required
                      disabled={!!editingUser}
                    >
                      <option value={UserRole.DOCTOR}>Doctor</option>
                      <option value={UserRole.RECEPTIONIST}>Receptionist</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="clinicId">Clinic (Optional)</Label>
                    <select
                      id="clinicId"
                      className="w-full px-3 py-2 border rounded-md"
                      value={formData.clinicId}
                      onChange={(e) => setFormData({ ...formData, clinicId: e.target.value })}
                    >
                      <option value="">No clinic</option>
                      {clinics.map((clinic) => (
                        <option key={clinic.id} value={clinic.id}>
                          {clinic.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button type="submit">{editingUser ? 'Update' : 'Create'}</Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setShowForm(false);
                      setEditingUser(null);
                      setFormData({
                        email: '',
                        password: '',
                        firstName: '',
                        lastName: '',
                        role: UserRole.DOCTOR,
                        clinicId: '',
                      });
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredStaff.map((staffUser) => (
            <Card key={staffUser.id}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    {staffUser.role === UserRole.DOCTOR ? (
                      <UserCheck className="h-5 w-5 text-blue-600" />
                    ) : (
                      <UserCog className="h-5 w-5 text-green-600" />
                    )}
                    <div>
                      <CardTitle>
                        {staffUser.firstName} {staffUser.lastName}
                      </CardTitle>
                      <CardDescription>{staffUser.email}</CardDescription>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleEdit(staffUser)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDelete(staffUser.id)}
                    >
                      <Trash2 className="h-4 w-4 text-red-600" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2">
                    {getRoleBadge(staffUser.role)}
                  </div>
                  {staffUser.clinic && (
                    <p className="text-muted-foreground">
                      <strong>Clinic:</strong> {staffUser.clinic.name}
                    </p>
                  )}
                  {staffUser.doctor && (
                    <div className="pt-2 border-t">
                      <p className="text-muted-foreground">
                        <strong>Specialization:</strong> {staffUser.doctor.specialization}
                      </p>
                      <p className="text-muted-foreground">
                        <strong>License:</strong> {staffUser.doctor.licenseNumber}
                      </p>
                    </div>
                  )}
                  <p className="text-xs text-muted-foreground">
                    Created: {new Date(staffUser.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {filteredStaff.length === 0 && !loading && (
          <Card>
            <CardContent className="pt-6 text-center">
              <p className="text-muted-foreground">
                No staff members found{roleFilter !== 'ALL' ? ` for role ${roleFilter}` : ''}. Create your first staff member!
              </p>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}

