// Middleware utilities for authentication and authorization
// J'ai créé ces fonctions pour éviter de répéter le code dans chaque route API

import { NextRequest, NextResponse } from 'next/server';
import { verifyToken, JWTPayload } from './auth';
import { UserRole } from '@/types';

// Interface pour les options du middleware
export interface AuthOptions {
  requiredRoles?: UserRole[]; // Rôles autorisés (si vide, tous les rôles sont autorisés)
  requireClinic?: boolean; // Si true, l'utilisateur doit avoir un clinicId
}

// Fonction pour vérifier l'authentification
// Cette fonction extrait et vérifie le token JWT
export function getAuthUser(request: NextRequest): { payload: JWTPayload } | null {
  const authHeader = request.headers.get('authorization');
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }

  const token = authHeader.substring(7);
  
  try {
    const payload = verifyToken(token);
    return { payload };
  } catch (error) {
    return null;
  }
}

// Middleware pour protéger les routes API
// Vérifie l'authentification et les permissions
export function requireAuth(
  request: NextRequest,
  options: AuthOptions = {}
): { payload: JWTPayload; response?: never } | { payload?: never; response: NextResponse } {
  // Vérifier l'authentification
  const auth = getAuthUser(request);
  
  if (!auth) {
    return {
      response: NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      ),
    };
  }

  const { payload } = auth;

  // Vérifier les rôles requis
  if (options.requiredRoles && options.requiredRoles.length > 0) {
    if (!options.requiredRoles.includes(payload.role as UserRole)) {
      return {
        response: NextResponse.json(
          { success: false, error: 'Access denied. Insufficient permissions.' },
          { status: 403 }
        ),
      };
    }
  }

  // Vérifier si un clinicId est requis
  if (options.requireClinic && !payload.clinicId) {
    return {
      response: NextResponse.json(
        { success: false, error: 'Access denied. Clinic association required.' },
        { status: 403 }
      ),
    };
  }

  return { payload };
}

