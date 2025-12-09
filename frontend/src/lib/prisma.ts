// Prisma Client - Pour se connecter à la base de données
// J'utilise Prisma comme ORM, c'est plus simple que d'écrire du SQL directement

import { PrismaClient } from '@prisma/client';
import { buildConnectionString } from '../../config/database';

// Type pour stocker Prisma dans global (pour éviter de créer plusieurs instances)
// J'ai appris ça dans la doc de Prisma
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

// Utiliser la même configuration que pg pour être cohérent
// Si DATABASE_URL n'est pas défini ou invalide dans les variables d'environnement,
// on utilise la config du fichier database.ts (comme pour pg)
const databaseUrl = process.env.DATABASE_URL?.trim();
if (!databaseUrl) {
  process.env.DATABASE_URL = buildConnectionString();
} else {
  // Valider le format de l'URL
  try {
    const url = new URL(databaseUrl);
    // Vérifier que le port est valide
    if (url.port) {
      const portNum = parseInt(url.port, 10);
      if (isNaN(portNum) || portNum <= 0 || portNum >= 65536) {
        console.warn('Invalid port in DATABASE_URL, using default configuration');
        process.env.DATABASE_URL = buildConnectionString();
      }
    }
  } catch (e) {
    console.warn('Invalid DATABASE_URL format, using default configuration');
    process.env.DATABASE_URL = buildConnectionString();
  }
}

// Créer ou réutiliser une instance de Prisma Client
// ?? signifie "si null/undefined, alors..."
// En développement, on réutilise l'instance pour éviter trop de connexions
const finalDatabaseUrl = process.env.DATABASE_URL || buildConnectionString();

// Prisma 7: datasources still work for PrismaClient, config file is only for migrations
export const prisma = globalForPrisma.prisma ?? new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  datasources: {
    db: {
      url: finalDatabaseUrl,
    },
  },
});

// En développement, on garde l'instance dans global pour la réutiliser
// (En production, on peut faire différemment)
if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
