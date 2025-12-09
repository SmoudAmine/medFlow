// Login page - Page de connexion
// 'use client' parce qu'on utilise useState (React hooks) qui ne marche que côté client

'use client';

import { useState } from 'react'; // useState pour gérer les états (email, password, etc.)
import { useRouter } from 'next/navigation'; // useRouter pour naviguer vers d'autres pages
import Link from 'next/link'; // Link pour les liens Next.js
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { API_ENDPOINTS, ROUTES, APP_CONFIG } from '@/constants';
import { ApiResponse, AuthUser } from '@/types';

export default function LoginPage() {
  // Hook pour la navigation
  const router = useRouter();
  
  // États pour le formulaire
  // useState retourne [valeur, fonctionPourChangerLaValeur]
  const [email, setEmail] = useState(''); // Email de l'utilisateur
  const [password, setPassword] = useState(''); // Mot de passe
  const [error, setError] = useState(''); // Message d'erreur (si il y en a)
  const [loading, setLoading] = useState(false); // Si on est en train de charger (pour désactiver le bouton)

  // Fonction appelée quand on soumet le formulaire
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); // Empêcher le rechargement de la page
    
    // Réinitialiser l'erreur et mettre loading à true
    setError('');
    setLoading(true);

    try {
      // Faire une requête POST vers l'API de login
      const response = await fetch(API_ENDPOINTS.AUTH.LOGIN, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json', // On envoie du JSON
        },
        body: JSON.stringify({ email, password }), // Convertir en JSON
      });

      // Attendre la réponse et la convertir en JSON
      const data: ApiResponse<{ user: AuthUser; token: string }> = await response.json();

      // Si le login a réussi
      if (data.success && data.data) {
        // Stocker le token dans localStorage
        // localStorage garde les données même après fermeture du navigateur
        localStorage.setItem('auth_token', data.data.token);
        localStorage.setItem('user', JSON.stringify(data.data.user)); // Convertir l'objet en string

        // Rediriger vers le bon dashboard selon le rôle de l'utilisateur
        const user = data.data.user;
        if (user.role === 'ADMIN') {
          router.push(ROUTES.ADMIN_DASHBOARD);
        } else if (user.role === 'DOCTOR') {
          router.push(ROUTES.DOCTOR_DASHBOARD);
        } else if (user.role === 'RECEPTIONIST') {
          router.push(ROUTES.RECEPTIONIST_DASHBOARD);
        } else {
          router.push(ROUTES.PATIENT_DASHBOARD);
        }
      } else {
        // Si erreur, afficher le message
        setError(data.error || 'Login failed');
      }
    } catch (err) {
      // Si il y a une erreur réseau ou autre
      setError('An error occurred. Please try again.');
      console.error('Login error:', err); // TODO: améliorer la gestion d'erreur
    } finally {
      // Toujours mettre loading à false à la fin
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-black p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold text-center">
            Welcome to {APP_CONFIG.NAME}
          </CardTitle>
          <CardDescription className="text-center">
            Sign in to your account to continue
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 text-sm text-red-600 bg-red-50 dark:bg-red-900/20 dark:text-red-400 rounded-md">
                {error}
              </div>
            )}
            
            {/* Champ email */}
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="name@example.com"
                value={email} // Valeur contrôlée par React (controlled component)
                onChange={(e) => setEmail(e.target.value)} // Mettre à jour l'état quand l'utilisateur tape
                required // Champ obligatoire
                disabled={loading} // Désactiver pendant le chargement
              />
            </div>

            {/* Champ mot de passe */}
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password" // type="password" pour cacher le texte
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={loading}
              />
            </div>

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign In'}
            </Button>

            <div className="text-center text-sm text-muted-foreground">
              Don't have an account?{' '}
              <Link href={ROUTES.REGISTER} className="text-primary hover:underline">
                Sign up
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
