// Login API route
// Cette route gère la connexion des utilisateurs

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod'; // J'utilise Zod pour valider les données, c'est pratique
import { findUserByEmail } from '@/lib/db';
import { verifyPassword, generateToken } from '@/lib/auth';

// Schema de validation pour le login
// Zod vérifie que l'email est valide et que le password n'est pas vide
const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

// Fonction POST pour gérer le login
// Next.js utilise cette fonction quand on fait un POST vers /api/auth/login
export async function POST(request: NextRequest) {
  try {
    // Récupérer les données du body (email et password)
    const body = await request.json();
    
    // Valider les données avec Zod
    // Si les données ne sont pas valides, ça va throw une erreur
    const validatedData = loginSchema.parse(body);

    // Chercher l'utilisateur dans la base de données par email
    // Prisma.findUnique cherche un seul enregistrement
    const user = await findUserByEmail(validatedData.email);

    // Si l'utilisateur n'existe pas, retourner une erreur
    // Je ne dis pas "user doesn't exist" pour la sécurité (ne pas révéler si un email existe)
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Invalid email or password' },
        { status: 401 } // 401 = Unauthorized
      );
    }

    // Vérifier si le password correspond au hash dans la DB
    // verifyPassword compare le password en clair avec le hash
    const isPasswordValid = await verifyPassword(validatedData.password, user.password);

    if (!isPasswordValid) {
      return NextResponse.json(
        { success: false, error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    // Si tout est bon, créer un JWT token
    // Le token contient les infos de l'utilisateur
    const token = generateToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      clinicId: user.clinicId,
    });

    // Retourner les données de l'user SANS le password (important pour la sécurité!)
    // On utilise destructuring pour exclure le password
    const { password: _, ...userWithoutPassword } = user;

    // Retourner une réponse réussie avec le user et le token
    return NextResponse.json({
      success: true,
      data: {
        user: userWithoutPassword,
        token, // Le client va stocker ce token pour les prochaines requêtes
      },
      message: 'Login successful',
    });
  } catch (error) {
    // Si c'est une erreur de validation Zod
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.errors[0].message },
        { status: 400 } // 400 = Bad Request
      );
    }

    // Si c'est une autre erreur, log et retourner une erreur générique
    console.error('Login error:', error); // TODO: améliorer la gestion d'erreur
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 } // 500 = Internal Server Error
    );
  }
}
