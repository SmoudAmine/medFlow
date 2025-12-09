// Next.js Proxy for route protection
// Cette proxy vérifie l'authentification avant d'accéder aux routes protégées

import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Routes qui nécessitent une authentification
const protectedRoutes = {
  admin: ['/admin'],
  doctor: ['/doctor'],
  receptionist: ['/receptionist'],
  patient: ['/patient'],
};

// Routes publiques (accessibles sans authentification)
const publicRoutes = ['/', '/login', '/register'];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Vérifier si c'est une route publique
  if (publicRoutes.some(route => pathname === route || pathname.startsWith(route + '/'))) {
    return NextResponse.next();
  }

  // Pour les routes protégées, on laisse le client gérer l'authentification
  // car nous utilisons localStorage qui n'est pas accessible côté serveur
  // La vérification se fait dans les composants client
  return NextResponse.next();
}

// Configurer les routes sur lesquelles la proxy s'applique
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
};

