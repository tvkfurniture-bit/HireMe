import type {
  CommissionBreakdown,
  JobStage,
  PricingModel,
  UserRole,
} from '../types/hireme';

export const APP_ENV = {
  GAS_API_URL: import.meta.env.VITE_GAS_API_URL || '',
  APP_NAME: import.meta.env.VITE_APP_NAME || 'HIREME™',
  TAGLINE: 'Hire Direct. Work Smart. Earn More.',
  DEFAULT_CURRENCY: import.meta.env.VITE_DEFAULT_CURRENCY || 'USD',
  SUPPORT_EMAIL:
    import.meta.env.VITE_SUPPORT_EMAIL || 'support@hireme-marketplace.example',
  SOCIAL_LINKS: {
    linkedin: import.meta.env.VITE_SOCIAL_LINKEDIN || 'https://www.linkedin.com',
    instagram: import.meta.env.VITE_SOCIAL_INSTAGRAM || 'https://www.instagram.com',
    x: import.meta.env.VITE_SOCIAL_X || 'https://x.com',
    youtube: import.meta.env.VITE_SOCIAL_YOUTUBE || 'https://www.youtube.com',
  },
};

export interface StageMeta {
  code: JobStage;
  stepNumber: number;
  label: string;
  milestone: 'Discovery' | 'Booking' | 'Execution' | 'Settlement' | 'Exception';
  description: string;
  tone: 'sand' | 'terracotta' | 'forest' | 'charcoal' | 'danger';
}

export const JOB_STAGE_META: Record<JobStage, StageMeta> = {
  '01_DRAFT': {
    code: '01_DRAFT',
    stepNumber: 1,
    label: 'Draft',
    milestone: 'Discovery',
    description: 'Requirement saved as draft before publishing.',
    tone: 'sand',
  },
  '02_SUBMITTED': {
    code: '02_SUBMITTED',
    stepNumber: 2,
    label: 'Submitted',
    milestone: 'Discovery',
    description: 'Requirement published to the HIREME™ marketplace.',
    tone: 'sand',
  },
  '03_MATCHING': {
    code: '03_MATCHING',
    stepNumber: 3,
    label: 'Matching & Dispatch',
    milestone: 'Discovery',
    description: 'Intelligent matching and Available Now dispatch active.',
    tone: 'terracotta',
  },
  '04_QUOTED_NEGOTIATING': {
    code: '04_QUOTED_NEGOTIATING',
    stepNumber: 4,
    label: 'Quoted & Negotiating',
    milestone: 'Discovery',
    description: 'Comparing itemized quotes or finalizing negotiated terms.',
    tone: 'terracotta',
  },
  '05_PROVIDER_SELECTED': {
    code: '05_PROVIDER_SELECTED',
    stepNumber: 5,
    label: 'Professional Selected',
    milestone: 'Booking',
    description: 'Provider and pricing agreed; awaiting schedule confirmation.',
    tone: 'charcoal',
  },
  '06_BOOKING_CONFIRMED': {
    code: '06_BOOKING_CONFIRMED',
    stepNumber: 6,
    label: 'Booking Confirmed',
    milestone: 'Booking',
    description: 'Time slot locked and synchronized to Google Calendar.',
    tone: 'forest',
  },
  '07_PRE_WORK_PREP': {
    code: '07_PRE_WORK_PREP',
    stepNumber: 7,
    label: 'Pre-Work Prep',
    milestone: 'Execution',
    description: 'Materials, site access, and pre-visit checklist confirmed.',
    tone: 'charcoal',
  },
  '08_DISPATCHED_EN_ROUTE': {
    code: '08_DISPATCHED_EN_ROUTE',
    stepNumber: 8,
    label: 'En Route',
    milestone: 'Execution',
    description: 'Professional is traveling to the service location.',
    tone: 'terracotta',
  },
  '09_WORK_IN_PROGRESS': {
    code: '09_WORK_IN_PROGRESS',
    stepNumber: 9,
    label: 'Work In Progress',
    milestone: 'Execution',
    description: 'Professional checked in on site; work actively underway.',
    tone: 'terracotta',
  },
  '10_WORK_SUBMITTED': {
    code: '10_WORK_SUBMITTED',
    stepNumber: 10,
    label: 'Work Delivered',
    milestone: 'Execution',
    description: 'Completion proof submitted by professional.',
    tone: 'charcoal',
  },
  '11_CUSTOMER_INSPECTION': {
    code: '11_CUSTOMER_INSPECTION',
    stepNumber: 11,
    label: 'Customer Inspection',
    milestone: 'Settlement',
    description: 'Customer reviewing delivered work before settlement.',
    tone: 'charcoal',
  },
  '12_PAYMENT_PENDING': {
    code: '12_PAYMENT_PENDING',
    stepNumber: 12,
    label: 'Payment Pending',
    milestone: 'Settlement',
    description: 'Invoice issued; awaiting payment reference and verification.',
    tone: 'terracotta',
  },
  '13_PAYMENT_VERIFIED': {
    code: '13_PAYMENT_VERIFIED',
    stepNumber: 13,
    label: 'Payment Verified',
    milestone: 'Settlement',
    description: 'Settlement confirmed and commission ledger reconciled.',
    tone: 'forest',
  },
  '14_COMPLETED': {
    code: '14_COMPLETED',
    stepNumber: 14,
    label: 'Completed',
    milestone: 'Settlement',
    description: 'Job closed successfully; ready for verified review.',
    tone: 'forest',
  },
  '15_RATED_ARCHIVED': {
    code: '15_RATED_ARCHIVED',
    stepNumber: 15,
    label: 'Rated & Archived',
    milestone: 'Settlement',
    description: 'Verified customer review recorded and record archived.',
    tone: 'forest',
  },
  CANCELLED: {
    code: 'CANCELLED',
    stepNumber: 0,
    label: 'Cancelled',
    milestone: 'Exception',
    description: 'Requirement cancelled prior to completion.',
    tone: 'sand',
  },
  DISPUTED: {
    code: 'DISPUTED',
    stepNumber: 0,
    label: 'Under Dispute Review',
    milestone: 'Exception',
    description: 'Settlement paused while operations team reviews evidence.',
    tone: 'danger',
  },
};

export const ORDERED_LIFECYCLE_STAGES: JobStage[] = [
  '01_DRAFT',
  '02_SUBMITTED',
  '03_MATCHING',
  '04_QUOTED_NEGOTIATING',
  '05_PROVIDER_SELECTED',
  '06_BOOKING_CONFIRMED',
  '07_PRE_WORK_PREP',
  '08_DISPATCHED_EN_ROUTE',
  '09_WORK_IN_PROGRESS',
  '10_WORK_SUBMITTED',
  '11_CUSTOMER_INSPECTION',
  '12_PAYMENT_PENDING',
  '13_PAYMENT_VERIFIED',
  '14_COMPLETED',
  '15_RATED_ARCHIVED',
];

export interface PricingModelInfo {
  code: PricingModel;
  label: string;
  shortTag: string;
  description: string;
  bestFor: string;
}

export const PRICING_MODEL_DETAILS: Record<PricingModel, PricingModelInfo> = {
  FIXED: {
    code: 'FIXED',
    label: 'Fixed-Price Job',
    shortTag: 'Fixed',
    description: 'Upfront agreed price for clearly defined, repeatable tasks.',
    bestFor: 'Fixture installs, safety checks, standard repairs',
  },
  HOURLY: {
    code: 'HOURLY',
    label: 'Hourly Rate',
    shortTag: 'Hourly',
    description: 'Transparent hourly rate billed against verified check-in/out time.',
    bestFor: 'Urgent diagnostics, troubleshooting, flexible tasks',
  },
  DAILY: {
    code: 'DAILY',
    label: 'Daily Rate',
    shortTag: 'Daily',
    description: 'Full-day skilled trade booking with predictable day-rate pricing.',
    bestFor: 'Carpentry fit-outs, commercial maintenance days',
  },
  QUOTATION: {
    code: 'QUOTATION',
    label: 'Quotation-Based Project',
    shortTag: 'Quote',
    description: 'Receive itemized labor & material proposals from verified pros.',
    bestFor: 'Multi-step installations, upgrades, office projects',
  },
  NEGOTIATED: {
    code: 'NEGOTIATED',
    label: 'Negotiated Pricing',
    shortTag: 'Negotiated',
    description: 'Structured offer and counter-offer log locked before booking.',
    bestFor: 'Custom scopes, recurring business vendor contracts',
  },
};

export const PLATFORM_PLANS = [
  {
    code: 'FREE',
    audience: 'Professionals',
    name: 'Standard Independent',
    price: 0,
    cycle: 'Forever Free',
    commissionRate: 0.14,
    features: [
      'QR-shareable digital profile',
      'All 5 pricing models supported',
      'Standard job matching & 15-stage workspace',
      '14% transparent platform commission',
    ],
  },
  {
    code: 'PRO_MONTHLY',
    audience: 'Professionals',
    name: 'Verified Pro Monthly',
    price: 19,
    cycle: 'per month',
    commissionRate: 0.11,
    features: [
      'Lower 11% commission on completed jobs',
      'Priority Available Now dispatch ranking',
      'Up to 12 portfolio showcase items',
      'Featured Verified Pro directory badge',
    ],
  },
  {
    code: 'PRO_ANNUAL',
    audience: 'Professionals',
    name: 'Verified Pro Annual',
    price: 180,
    cycle: 'per year',
    commissionRate: 0.10,
    features: [
      'Lowest 10% platform commission rate',
      'Priority Available Now dispatch ranking',
      'Annual savings vs monthly billing',
      'Full earnings & tax-ready statement export',
    ],
  },
  {
    code: 'BIZ_STARTER',
    audience: 'Businesses',
    name: 'Business Operations Starter',
    price: 49,
    cycle: 'per month',
    commissionRate: 0.12,
    features: [
      'Multiple work locations management',
      'Internal Work-Order codes & quote matrix',
      'Weekly / Monthly recurring maintenance jobs',
      'Consolidated invoice & location spend ledger',
    ],
  },
];

export const ROLE_HOME_ROUTES: Record<UserRole, string> = {
  CUSTOMER_HOUSEHOLD: '/customer/dashboard',
  CUSTOMER_BUSINESS: '/business/dashboard',
  PROVIDER: '/pro-portal/dashboard',
  MODERATOR: '/admin/dashboard',
  ADMIN: '/admin/dashboard',
};

export const EDITORIAL_PHOTOS = {
  heroTradesperson:
    'https://images.unsplash.com/photo-1581578731548-c6464c337952?auto=format&fit=crop&w=1200&q=80',
  businessSite:
    'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1000&q=80',
  craftsmanship:
    'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=1000&q=80',
};

/**
 * Deterministic currency formatter (tabular display friendly)
 */
export function formatCurrency(amount: number | string, currency = APP_ENV.DEFAULT_CURRENCY): string {
  const num = Number(amount || 0);
  if (!Number.isFinite(num)) return `$0.00`;
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(num);
  } catch {
    return `$${num.toFixed(2)}`;
  }
}

/**
 * Deterministic commission preview matching backend/FinanceService.gs
 */
export function calculateClientCommissionPreview(
  grossAmount: number,
  commissionRate: number
): CommissionBreakdown {
  const round2 = (v: number) => Math.round((v + Number.EPSILON) * 100) / 100;
  const gross = Math.max(0, round2(grossAmount));
  const boundedRate = Math.min(0.15, Math.max(0.10, commissionRate));
  const commissionAmount = round2(gross * boundedRate);
  const netProviderPayout = round2(gross - commissionAmount);
  return {
    grossAmount: gross,
    commissionRate: boundedRate,
    commissionAmount,
    netProviderPayout,
  };
}
