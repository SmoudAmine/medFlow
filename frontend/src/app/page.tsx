// Homepage - Page d'accueil
// C'est la première page qu'on voit quand on arrive sur le site

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ROUTES, APP_CONFIG } from '@/constants';
import { Activity, Users, Calendar, FileText, Shield, Heart } from 'lucide-react'; // Icons de lucide-react

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col bg-zinc-50 dark:bg-black">
      {/* Header - En-tête du site */}
      <header className="border-b bg-white dark:bg-zinc-900">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <Heart className="h-6 w-6 text-blue-600" />
            <span className="text-xl font-bold">{APP_CONFIG.NAME}</span>
          </div>
          <nav className="flex items-center gap-4">
            <Link href={ROUTES.LOGIN}>
              <Button variant="ghost">Sign In</Button>
            </Link>
            <Link href={ROUTES.REGISTER}>
              <Button>Get Started</Button>
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1">
        <section className="container mx-auto px-4 py-24">
          <div className="mx-auto max-w-4xl text-center">
            <h1 className="mb-6 text-5xl font-bold tracking-tight text-black dark:text-zinc-50 sm:text-6xl">
              {APP_CONFIG.DESCRIPTION}
            </h1>
            <p className="mb-8 text-xl leading-8 text-zinc-600 dark:text-zinc-400">
              Digitalisez la gestion de votre clinique médicale avec une solution complète pour gérer patients, médecins, rendez-vous et facturation.
            </p>
            <div className="flex justify-center gap-4">
              <Link href={ROUTES.REGISTER}>
                <Button size="lg">Commencer gratuitement</Button>
              </Link>
              <Link href={ROUTES.LOGIN}>
                <Button size="lg" variant="outline">
                  Se connecter
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* Features Section - Section des fonctionnalités */}
        {/* J'ai créé cette section pour expliquer ce que fait l'app */}
        <section className="bg-white dark:bg-zinc-900 py-24">
          <div className="container mx-auto px-4">
            <h2 className="mb-12 text-center text-3xl font-bold text-black dark:text-zinc-50">
              Fonctionnalités principales
            </h2>
            {/* TODO: Certaines fonctionnalités ne sont pas encore implémentées */}
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              <Card>
                <CardHeader>
                  <Users className="mb-2 h-8 w-8 text-blue-600" />
                  <CardTitle>Gestion des Patients</CardTitle>
                  <CardDescription>
                    CRUD complet pour gérer les profils patients, historique médical et documents.
                  </CardDescription>
                </CardHeader>
              </Card>

              <Card>
                <CardHeader>
                  <Calendar className="mb-2 h-8 w-8 text-green-600" />
                  <CardTitle>Agenda & Rendez-vous</CardTitle>
                  <CardDescription>
                    Calendrier interactif pour planifier et gérer les rendez-vous avec notifications.
                  </CardDescription>
                </CardHeader>
              </Card>

              <Card>
                <CardHeader>
                  <FileText className="mb-2 h-8 w-8 text-purple-600" />
                  <CardTitle>Consultations & Ordonnances</CardTitle>
                  <CardDescription>
                    Enregistrement des diagnostics, prescriptions et export PDF des ordonnances.
                  </CardDescription>
                </CardHeader>
              </Card>

              <Card>
                <CardHeader>
                  <Activity className="mb-2 h-8 w-8 text-orange-600" />
                  <CardTitle>Facturation & Paiement</CardTitle>
                  <CardDescription>
                    Génération de factures, suivi des paiements et intégration Stripe.
                  </CardDescription>
                </CardHeader>
              </Card>

              <Card>
                <CardHeader>
                  <Shield className="mb-2 h-8 w-8 text-red-600" />
                  <CardTitle>Sécurité & RBAC</CardTitle>
                  <CardDescription>
                    Authentification sécurisée avec gestion des rôles et permissions.
                  </CardDescription>
                </CardHeader>
              </Card>

              <Card>
                <CardHeader>
                  <Heart className="mb-2 h-8 w-8 text-pink-600" />
                  <CardTitle>Portail Patient</CardTitle>
                  <CardDescription>
                    Dashboard personnel pour réservations, historique et paiements en ligne.
                  </CardDescription>
                </CardHeader>
              </Card>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="container mx-auto px-4 py-24">
          <Card className="mx-auto max-w-2xl">
            <CardHeader className="text-center">
              <CardTitle className="text-3xl">Prêt à commencer ?</CardTitle>
              <CardDescription className="text-lg">
                Rejoignez MedFlow aujourd'hui et transformez la gestion de votre clinique.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex justify-center">
              <Link href={ROUTES.REGISTER}>
                <Button size="lg">Créer un compte gratuit</Button>
              </Link>
            </CardContent>
          </Card>
        </section>
      </main>

      {/* Footer - Pied de page */}
      <footer className="border-t bg-white dark:bg-zinc-900 py-8">
        <div className="container mx-auto px-4 text-center text-sm text-zinc-600 dark:text-zinc-400">
          {/* TODO: Ajouter plus d'infos dans le footer (liens, etc.) */}
          <p>&copy; 2024 {APP_CONFIG.NAME}. Tous droits réservés.</p>
        </div>
      </footer>
    </div>
  );
}
