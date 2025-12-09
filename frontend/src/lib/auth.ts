// Authentication utilities
// J'ai appris à utiliser JWT et bcrypt pour la sécurité

import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

// Secret key pour JWT - IMPORTANT: changer ça en production !
// J'ai mis une valeur par défaut au cas où, mais il faudrait vraiment la changer
const JWT_SECRET = process.env.JWT_SECRET || 'medflow-jwt-secret-key-change-in-production-for-security';
const JWT_EXPIRES_IN = '7d'; // Le token expire après 7 jours

// Interface pour les données qu'on met dans le JWT
export interface JWTPayload {
  userId: string;
  email: string;
  role: string;
  clinicId?: string | null; // Optional parce que tous les users n'ont pas de clinic
}

// Fonction pour hasher un mot de passe
// bcrypt.hash prend le password et un "salt rounds" (10 c'est assez bien je crois)
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

// Fonction pour vérifier si un password correspond au hash
// bcrypt.compare fait la vérification
export async function verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
  return bcrypt.compare(password, hashedPassword);
}

// Fonction pour créer un JWT token
// J'ai appris ça dans un tutoriel, ça permet de créer un token avec les infos de l'user
export function generateToken(payload: JWTPayload): string {
  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
  });
}

// Fonction pour vérifier et décoder un token
// TODO: gérer les erreurs si le token est invalide
export function verifyToken(token: string): JWTPayload {
  return jwt.verify(token, JWT_SECRET) as JWTPayload;
}
