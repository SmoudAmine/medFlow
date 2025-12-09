# MedFlow Backend

## Overview
MedFlow Backend will handle API logic, database management, authentication, and business logic for the MedFlow SaaS application.

## Proposed Architecture

### Option 1: Next.js API Routes (Recommended for MVP)
- Uses Next.js built-in API routes
- Same codebase as frontend
- Easy to deploy on Vercel
- Good for server components integration

### Option 2: Separate Backend (NestJS/Express)
- Dedicated API server
- Better separation of concerns
- Can scale independently
- More traditional backend setup

## Tech Stack (to be decided)
- **Runtime**: Node.js
- **Framework**: Next.js API Routes OR NestJS/Express
- **ORM**: Prisma
- **Database**: PostgreSQL or MySQL
- **Authentication**: NextAuth.js (Auth.js)
- **Validation**: Zod
- **File Upload**: Uploadthing or AWS S3
- **PDF Generation**: jsPDF or react-pdf
- **Email**: Resend or Nodemailer
- **Payment**: Stripe (test mode)

## Backend Structure (if using separate backend)
```
backend/
├── src/
│   ├── modules/               # Feature modules
│   │   ├── auth/             # Authentication
│   │   ├── users/            # User management
│   │   ├── clinics/          # Clinic management
│   │   ├── patients/         # Patient CRUD
│   │   ├── appointments/     # Appointments
│   │   ├── consultations/    # Consultations
│   │   ├── prescriptions/    # Ordonnances
│   │   ├── billing/          # Facturation
│   │   └── payments/         # Paiements
│   ├── common/               # Shared code
│   │   ├── guards/          # Auth guards
│   │   ├── interceptors/    # Logging, errors
│   │   ├── decorators/      # Custom decorators
│   │   ├── pipes/           # Validation
│   │   └── filters/         # Exception filters
│   ├── database/            # Prisma schemas & migrations
│   ├── config/              # Configurations
│   └── main.ts              # Entry point
├── prisma/
│   ├── schema.prisma        # Database schema
│   ├── migrations/          # DB migrations
│   └── seed.ts              # Seed data
├── package.json
└── README.md
```

## Database Schema (Initial Concept)

### Entities
1. **User** - Authentication & profile
2. **Clinic** - Clinic information
3. **Patient** - Patient records
4. **Doctor** - Doctor details
5. **Appointment** - Rendez-vous
6. **Consultation** - Consultations
7. **Prescription** - Ordonnances
8. **Invoice** - Factures
9. **Payment** - Paiements

### Relationships
- User → Clinic (many-to-one)
- Patient → Clinic (many-to-one)
- Doctor → Clinic (many-to-one)
- Appointment → Patient, Doctor (many-to-one)
- Consultation → Appointment (one-to-one)
- Prescription → Consultation (one-to-many)
- Invoice → Consultation (one-to-one)
- Payment → Invoice (many-to-one)

## API Endpoints (Planned)

### Authentication
- POST /auth/register
- POST /auth/login
- POST /auth/logout
- POST /auth/refresh

### Patients
- GET /patients
- GET /patients/:id
- POST /patients
- PATCH /patients/:id
- DELETE /patients/:id

### Appointments
- GET /appointments
- POST /appointments
- PATCH /appointments/:id
- DELETE /appointments/:id

### Consultations
- POST /consultations
- GET /consultations/:id

### Prescriptions
- POST /prescriptions
- GET /prescriptions/:id/pdf

### Invoices & Payments
- GET /invoices
- POST /invoices
- GET /payments
- POST /payments/create-intent

## Security Considerations
- JWT tokens with refresh tokens
- Role-based access control (RBAC)
- Input validation with Zod
- SQL injection prevention (Prisma)
- Rate limiting
- CORS configuration
- HTTPS only
- Secure password hashing (bcrypt)

## Getting Started
Backend setup will be configured based on chosen architecture.
