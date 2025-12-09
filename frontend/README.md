# MedFlow Frontend

## Overview
MedFlow Frontend is a modern Next.js 16 application built with React 19, TypeScript, Tailwind CSS v4, and shadcn/ui components.

## Tech Stack
- **Framework**: Next.js 16 (App Router)
- **React**: 19.2.0
- **TypeScript**: 5.x
- **Styling**: Tailwind CSS v4 with custom CSS variables
- **UI Components**: shadcn/ui (New York style)
- **Icons**: Lucide React
- **State Management**: React Context + Hooks (can be extended with Zustand/Redux)
- **Form Validation**: Zod (to be added)
- **Authentication**: Auth.js/NextAuth.js (to be configured)

## Project Structure
```
frontend/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── (auth)/            # Auth routes (login, register)
│   │   ├── (dashboard)/       # Protected routes
│   │   │   ├── admin/        # Admin dashboard
│   │   │   ├── doctor/       # Doctor dashboard
│   │   │   ├── receptionist/ # Receptionist dashboard
│   │   │   └── patient/      # Patient portal
│   │   ├── api/               # Next.js API routes
│   │   ├── globals.css        # Global styles & Tailwind
│   │   ├── layout.tsx         # Root layout
│   │   └── page.tsx           # Homepage
│   ├── components/            # React components
│   │   ├── ui/               # shadcn/ui components
│   │   ├── auth/             # Auth components
│   │   ├── dashboard/        # Dashboard layouts
│   │   ├── forms/            # Form components
│   │   └── shared/           # Shared components
│   ├── lib/                   # Utilities & configs
│   │   ├── utils.ts          # Helper functions
│   │   └── validations.ts    # Zod schemas (to be added)
│   ├── hooks/                 # Custom React hooks
│   ├── types/                 # TypeScript types
│   ├── store/                 # State management (optional)
│   └── constants/             # Constants & configs
├── public/                     # Static assets
├── components.json             # shadcn/ui config
├── package.json
├── tsconfig.json
└── tailwind.config.ts
```

## Key React Concepts Used

### 1. **Server Components & Client Components**
- **Server Components** (default): Rendered on the server, zero JS sent to client
- **Client Components**: Use `"use client"` directive for interactivity
  ```tsx
  'use client'
  import { useState } from 'react'
  ```

### 2. **App Router Architecture**
- **File-based routing**: Folders define routes
- **Layouts**: Shared UI across routes
- **Loading states**: `loading.tsx` files
- **Error boundaries**: `error.tsx` files
- **Parallel routes**: `@folder` syntax
- **Route groups**: `(folder)` for organization

### 3. **Data Fetching**
- **Server Components**: Direct DB/API calls
- **Client Components**: Fetch API, React Query, or SWR
- **Streaming**: Suspense boundaries for progressive loading

### 4. **State Management**
- **Local State**: `useState`, `useReducer`
- **Server State**: React Query or SWR
- **Global State**: Context API, Zustand, or Redux Toolkit
- **URL State**: Next.js routing + search params

### 5. **Form Handling**
- **Client-side**: React Hook Form + Zod
- **Server-side**: Server Actions for mutations
  ```tsx
  'use server'
  export async function createPatient(formData: FormData) {}
  ```

### 6. **Styling Approach**
- **Tailwind CSS**: Utility-first classes
- **CSS Variables**: Theme customization
- **Dark Mode**: Built-in dark class toggle
- **Component Variants**: `class-variance-authority`

### 7. **Type Safety**
- **TypeScript**: Strict mode enabled
- **Zod**: Runtime validation
- **Type inference**: Automatic from Prisma schemas

## Getting Started

### Install Dependencies
```bash
npm install
```

### Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000)

### Add shadcn/ui Components
```bash
npx shadcn@latest add button
npx shadcn@latest add card
npx shadcn@latest add input
# ... etc
```

### Build for Production
```bash
npm run build
npm start
```

## Common Patterns

### Creating a New Page
1. Create folder in `src/app/`
2. Add `page.tsx` for route
3. Add `layout.tsx` if needed
4. Add `loading.tsx` for suspense

### Creating a Client Component
```tsx
'use client'
import { Button } from '@/components/ui/button'

export function MyComponent() {
  const [state, setState] = useState('')
  return <Button onClick={() => setState('clicked')}>Click</Button>
}
```

### Creating a Server Component
```tsx
import { db } from '@/lib/db'

export default async function PatientsPage() {
  const patients = await db.patient.findMany()
  return <div>{/* render */}</div>
}
```

## Next Steps
- [ ] Configure authentication with NextAuth.js
- [ ] Set up Prisma ORM for database
- [ ] Create dashboard layouts for each role
- [ ] Implement RBAC middleware
- [ ] Add React Query for server state
- [ ] Set up form validation with Zod
- [ ] Configure API routes