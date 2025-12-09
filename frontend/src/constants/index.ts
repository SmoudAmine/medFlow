/**
 * Application Constants
 */

import { UserRole } from '@/types';

/**
 * API Endpoints
 */
export const API_ENDPOINTS = {
  // Auth
  AUTH: {
    LOGIN: '/api/auth/login',
    REGISTER: '/api/auth/register',
    LOGOUT: '/api/auth/logout',
    REFRESH: '/api/auth/refresh',
  },
  // Users
  USERS: '/api/users',
  // Clinics
  CLINICS: '/api/clinics',
  // Patients
  PATIENTS: '/api/patients',
  // Doctors
  DOCTORS: '/api/doctors',
  // Appointments
  APPOINTMENTS: '/api/appointments',
  // Consultations
  CONSULTATIONS: '/api/consultations',
  // Prescriptions
  PRESCRIPTIONS: '/api/prescriptions',
  // Invoices
  INVOICES: '/api/invoices',
  // Payments
  PAYMENTS: '/api/payments',
  // Services
  SERVICES: '/api/services',
} as const;

/**
 * Routes
 */
export const ROUTES = {
  // Public
  HOME: '/',
  LOGIN: '/login',
  REGISTER: '/register',
  // Admin
  ADMIN: '/admin',
  ADMIN_DASHBOARD: '/admin/dashboard',
  ADMIN_CLINICS: '/admin/clinics',
  ADMIN_USERS: '/admin/users',
  ADMIN_SETTINGS: '/admin/settings',
  // Doctor
  DOCTOR: '/doctor',
  DOCTOR_DASHBOARD: '/doctor/dashboard',
  DOCTOR_APPOINTMENTS: '/doctor/appointments',
  DOCTOR_PATIENTS: '/doctor/patients',
  DOCTOR_CONSULTATIONS: '/doctor/consultations',
  DOCTOR_PRESCRIPTIONS: '/doctor/prescriptions',
  // Receptionist
  RECEPTIONIST: '/receptionist',
  RECEPTIONIST_DASHBOARD: '/receptionist/dashboard',
  RECEPTIONIST_PATIENTS: '/receptionist/patients',
  RECEPTIONIST_APPOINTMENTS: '/receptionist/appointments',
  RECEPTIONIST_INVOICES: '/receptionist/invoices',
  // Patient
  PATIENT: '/patient',
  PATIENT_DASHBOARD: '/patient/dashboard',
  PATIENT_APPOINTMENTS: '/patient/appointments',
  PATIENT_HISTORY: '/patient/history',
  PATIENT_PROFILE: '/patient/profile',
  PATIENT_PAYMENTS: '/patient/payments',
  PATIENT_BOOK: '/patient/book',
} as const;

/**
 * App Configuration
 */
export const APP_CONFIG = {
  NAME: 'MedFlow',
  DESCRIPTION: 'SaaS pour Cliniques & Médecins',
  VERSION: '1.0.0',
  DEFAULT_LANGUAGE: 'fr',
  DATE_FORMAT: 'DD/MM/YYYY',
  TIME_FORMAT: 'HH:mm',
  ITEMS_PER_PAGE: 10,
  PAGINATION_SIZE: [10, 20, 50, 100],
} as const;

/**
 * Local Storage Keys
 */
export const STORAGE_KEYS = {
  AUTH_TOKEN: 'auth_token',
  USER: 'user',
  THEME: 'theme',
  LANGUAGE: 'language',
} as const;

/**
 * Appointment Configuration
 */
export const APPOINTMENT_CONFIG = {
  DEFAULT_DURATION: 30, // minutes
  SLOT_DURATION: 15, // minutes
  MIN_ADVANCE_BOOKING: 24, // hours
  MAX_ADVANCE_BOOKING: 90, // days
  BUSINESS_HOURS: {
    start: '08:00',
    end: '18:00',
  },
} as const;

/**
 * Days of the Week
 */
export const DAYS_OF_WEEK = [
  'Dimanche',
  'Lundi',
  'Mardi',
  'Mercredi',
  'Jeudi',
  'Vendredi',
  'Samedi',
] as const;

/**
 * Months
 */
export const MONTHS = [
  'Janvier',
  'Février',
  'Mars',
  'Avril',
  'Mai',
  'Juin',
  'Juillet',
  'Août',
  'Septembre',
  'Octobre',
  'Novembre',
  'Décembre',
] as const;

/**
 * User Role Permissions
 */
export const ROLE_PERMISSIONS = {
  [UserRole.ADMIN]: [
    'manage_clinic',
    'manage_users',
    'view_all_data',
    'manage_settings',
    'view_analytics',
  ],
  [UserRole.DOCTOR]: [
    'view_patients',
    'manage_appointments',
    'create_consultations',
    'create_prescriptions',
    'view_patient_history',
  ],
  [UserRole.RECEPTIONIST]: [
    'manage_patients',
    'manage_appointments',
    'manage_invoices',
    'view_reports',
  ],
  [UserRole.PATIENT]: [
    'view_own_profile',
    'manage_own_appointments',
    'view_own_history',
    'make_payments',
  ],
} as const;

/**
 * Status Colors
 */
export const STATUS_COLORS = {
  SCHEDULED: 'bg-blue-100 text-blue-800',
  CONFIRMED: 'bg-green-100 text-green-800',
  COMPLETED: 'bg-gray-100 text-gray-800',
  CANCELLED: 'bg-red-100 text-red-800',
  NO_SHOW: 'bg-orange-100 text-orange-800',
  DRAFT: 'bg-yellow-100 text-yellow-800',
  SENT: 'bg-blue-100 text-blue-800',
  PAID: 'bg-green-100 text-green-800',
  OVERDUE: 'bg-red-100 text-red-800',
  PENDING: 'bg-yellow-100 text-yellow-800',
  FAILED: 'bg-red-100 text-red-800',
  REFUNDED: 'bg-purple-100 text-purple-800',
} as const;

/**
 * Validation Rules
 */
export const VALIDATION = {
  EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  PHONE: /^[0-9]{10}$/,
  PASSWORD_MIN_LENGTH: 8,
  NAME_MAX_LENGTH: 50,
  DESCRIPTION_MAX_LENGTH: 500,
} as const;
