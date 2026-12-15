import { APP_ENV } from '../config/constants';
import type {
  AdminDashboardData,
  AdminGrowthData,
  ApiResponse,
  AppNotification,
  AuditLog,
  BusinessLocation,
  BusinessQuoteMatrixRow,
  BusinessSpendReport,
  CategorySavePayload,
  CommissionBreakdown,
  CustomerDashboardData,
  JobDetailBundle,
  JobRecord,
  ProviderDashboardData,
  ProviderEarningsData,
  PublicMarketplaceData,
  PublicProviderProfileBundle,
  ServiceCategory,
  SessionUser,
} from '../types/hireme';

const TOKEN_STORAGE_KEY = 'hireme_session_token';
const MAX_CLIENT_UPLOAD_BYTES = 3 * 1024 * 1024;
const ALLOWED_UPLOAD_MIMES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
];

export class HiremeApiError extends Error {
  code: string;
  status: number;

  constructor(code: string, message: string, status = 400) {
    super(message);
    this.name = 'HiremeApiError';
    this.code = code;
    this.status = status;
  }
}

export function getStoredToken(): string {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredToken(token: string): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota/privacy-mode errors
  }
}

let unauthorizedListener: (() => void) | null = null;

export function onUnauthorizedResponse(cb: () => void): void {
  unauthorizedListener = cb;
}

/**
 * Sends a CORS-safe POST request (text/plain JSON) to the GAS Web App
 */
export async function callGasApi<T>(
  action: string,
  payload: Record<string, unknown> = {},
  requiresAuth = true
): Promise<T> {
  const endpoint = APP_ENV.GAS_API_URL.trim();
  if (!endpoint) {
    throw new HiremeApiError(
      'API_NOT_CONFIGURED',
      'Backend Web App URL (VITE_GAS_API_URL) is not configured. Deploy backend/Code.gs in Google Apps Script and set VITE_GAS_API_URL in .env.',
      503
    );
  }

  const token = getStoredToken();
  if (requiresAuth && !token) {
    throw new HiremeApiError('UNAUTHORIZED', 'Please sign in to continue.', 401);
  }

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify({
        action,
        token: token || undefined,
        payload,
      }),
    });
  } catch {
    throw new HiremeApiError(
      'NETWORK_ERROR',
      'Unable to reach the HIREME™ backend service. Please verify your connection and Web App URL.',
      0
    );
  }

  let parsed: ApiResponse<T>;
  try {
    parsed = (await response.json()) as ApiResponse<T>;
  } catch {
    throw new HiremeApiError(
      'INVALID_SERVER_RESPONSE',
      'Received an unexpected response format from the backend.',
      response.status || 502
    );
  }

  if (!parsed.ok || parsed.data === null) {
    const code = parsed.error?.code || 'REQUEST_FAILED';
    const message = parsed.error?.message || 'Operation could not be completed.';
    const status = parsed.error?.status || 400;
    if (
      requiresAuth &&
      (code === 'UNAUTHORIZED' || code === 'TOKEN_EXPIRED' || code === 'INVALID_TOKEN')
    ) {
      setStoredToken('');
      if (unauthorizedListener) unauthorizedListener();
    }
    throw new HiremeApiError(code, message, status);
  }

  return parsed.data;
}

/**
 * Validates and converts a browser File object into Base64 payload for Drive upload
 */
export async function readValidatedFileAsBase64(file: File): Promise<{
  fileBase64: string;
  fileName: string;
  mimeType: string;
}> {
  if (!ALLOWED_UPLOAD_MIMES.includes(file.type)) {
    throw new HiremeApiError(
      'INVALID_FILE_TYPE',
      'Only JPEG, PNG, WEBP, or PDF files are supported.',
      400
    );
  }
  if (file.size > MAX_CLIENT_UPLOAD_BYTES) {
    throw new HiremeApiError(
      'FILE_TOO_LARGE',
      'File exceeds the 3 MB maximum limit.',
      400
    );
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      resolve({
        fileBase64: String(reader.result || ''),
        fileName: file.name,
        mimeType: file.type,
      });
    };
    reader.onerror = () => {
      reject(new HiremeApiError('FILE_READ_ERROR', 'Failed to read selected file.', 400));
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Strongly-Typed Marketplace API Client
 */
export const hiremeApi = {
  // Public & Auth
  health: () => callGasApi<{ service: string; status: string; version: string }>('health', {}, false),
  register: (payload: Record<string, unknown>) =>
    callGasApi<{ token: string; user: SessionUser }>('register', payload, false),
  login: (payload: { email: string; password: string; rememberMe?: boolean }) =>
    callGasApi<{ token: string; user: SessionUser }>('login', payload, false),
  getMe: () => callGasApi<{ user: SessionUser }>('getMe', {}, true),
  getPublicMarketplace: (filters: Record<string, unknown> = {}) =>
    callGasApi<PublicMarketplaceData>('getPublicMarketplace', filters, false),
  getPublicProviderBySlug: (slug: string) =>
    callGasApi<PublicProviderProfileBundle>('getPublicProviderBySlug', { slug }, false),
  previewCommission: (payload: Record<string, unknown>) =>
    callGasApi<CommissionBreakdown>('previewCommission', payload, false),
  createPublicSupportTicket: (payload: Record<string, unknown>) =>
    callGasApi('createPublicSupportTicket', payload, false),

  // Notifications & Shared Job Lifecycle
  getNotifications: () =>
    callGasApi<{ notifications: AppNotification[] }>('getNotifications', {}, true),
  markNotificationRead: (notificationId: string) =>
    callGasApi('markNotificationRead', { notificationId }, true),
  getJobDetail: (jobId: string) =>
    callGasApi<JobDetailBundle>('getJobDetail', { jobId }, true),
  sendJobMessage: (jobId: string, body: string) =>
    callGasApi('sendJobMessage', { jobId, body }, true),
  advanceJobStage: (payload: Record<string, unknown>) =>
    callGasApi<JobRecord>('advanceJobStage', payload, true),
  confirmBookingSchedule: (payload: Record<string, unknown>) =>
    callGasApi('confirmBookingSchedule', payload, true),
  createTicketOrDispute: (payload: Record<string, unknown>) =>
    callGasApi('createTicketOrDispute', payload, true),
  runAiAssistant: (taskType: 'JOB_SCOPE' | 'PRO_BIO' | 'QUOTE_DRAFT', inputText: string) =>
    callGasApi<{ mode: string; output: string; remainingDailyCalls?: number }>(
      'runAiAssistant',
      { taskType, inputText },
      true
    ),
  requestSubscription: (planCode: string, paymentMethodRef: string) =>
    callGasApi('requestSubscription', { planCode, paymentMethodRef }, true),

  // Customer (Household & Business)
  getCustomerDashboard: () =>
    callGasApi<CustomerDashboardData>('getCustomerDashboard', {}, true),
  updateCustomerProfile: (payload: Record<string, unknown>) =>
    callGasApi('updateCustomerProfile', payload, true),
  createJob: (payload: Record<string, unknown>) =>
    callGasApi<{ job: JobRecord; dispatch: unknown }>('createJob', payload, true),
  acceptQuotation: (jobId: string, quoteId: string, negotiationId?: string) =>
    callGasApi('acceptQuotation', { jobId, quoteId, negotiationId }, true),
  submitNegotiation: (payload: Record<string, unknown>) =>
    callGasApi('submitNegotiation', payload, true),
  submitPaymentRef: (jobId: string, paymentMethodRef: string) =>
    callGasApi('submitPaymentRef', { jobId, paymentMethodRef }, true),
  submitJobReview: (jobId: string, rating: number, comment: string) =>
    callGasApi('submitJobReview', { jobId, rating, comment }, true),
  toggleSavedFavorite: (providerId: string) =>
    callGasApi<{ saved: boolean; providerId: string }>(
      'toggleSavedFavorite',
      { providerId },
      true
    ),

  // Business Specific
  getBusinessLocations: () =>
    callGasApi<{ locations: BusinessLocation[] }>('getBusinessLocations', {}, true),
  saveBusinessLocation: (payload: Record<string, unknown>) =>
    callGasApi<BusinessLocation>('saveBusinessLocation', payload, true),
  getBusinessSpendReport: () =>
    callGasApi<BusinessSpendReport>('getBusinessSpendReport', {}, true),
  getBusinessQuotesMatrix: () =>
    callGasApi<{ quotesMatrix: BusinessQuoteMatrixRow[] }>('getBusinessQuotesMatrix', {}, true),

  // Skilled Professional Specific
  getProviderDashboard: () =>
    callGasApi<ProviderDashboardData>('getProviderDashboard', {}, true),
  toggleAvailableNow: (isAvailableNow: boolean, durationHours = 4) =>
    callGasApi('toggleAvailableNow', { isAvailableNow, durationHours }, true),
  respondDispatch: (dispatchId: string, decision: 'ACCEPT' | 'DECLINE', declineReason = '') =>
    callGasApi('respondDispatch', { dispatchId, decision, declineReason }, true),
  submitQuotation: (payload: Record<string, unknown>) =>
    callGasApi('submitQuotation', payload, true),
  updateProviderProfile: (payload: Record<string, unknown>) =>
    callGasApi('updateProviderProfile', payload, true),
  addPortfolioItem: (payload: Record<string, unknown>) =>
    callGasApi('addPortfolioItem', payload, true),
  submitVerificationDoc: (payload: Record<string, unknown>) =>
    callGasApi('submitVerificationDoc', payload, true),
  getProviderEarnings: () =>
    callGasApi<ProviderEarningsData>('getProviderEarnings', {}, true),

  // Admin & Moderator Command Center
  adminGetDashboard: () => callGasApi<AdminDashboardData>('adminGetDashboard', {}, true),
  adminReviewVerification: (
    verificationId: string,
    decision: 'APPROVED' | 'REJECTED',
    reviewNotes: string
  ) =>
    callGasApi(
      'adminReviewVerification',
      { verificationId, decision, reviewNotes },
      true
    ),
  adminResolveDispute: (
    ticketId: string,
    status: string,
    resolutionNotes: string,
    resumeJobStage?: string
  ) =>
    callGasApi(
      'adminResolveDispute',
      { ticketId, status, resolutionNotes, resumeJobStage },
      true
    ),
  adminUpdateUser: (payload: Record<string, unknown>) =>
    callGasApi('adminUpdateUser', payload, true),
  adminVerifySettlement: (transactionId: string, reason: string) =>
    callGasApi('adminVerifySettlement', { transactionId, reason }, true),
  adminApproveSubscription: (subscriptionId: string, reason: string) =>
    callGasApi('adminApproveSubscription', { subscriptionId, reason }, true),
  adminSaveCommissionRule: (payload: Record<string, unknown>) =>
    callGasApi('adminSaveCommissionRule', payload, true),
  adminSaveCategory: (payload: CategorySavePayload) =>
    callGasApi<ServiceCategory>(
      'adminSaveCategory',
      payload as unknown as Record<string, unknown>,
      true
    ),
  adminGetAuditLogs: () =>
    callGasApi<{ logs: AuditLog[] }>('adminGetAuditLogs', {}, true),
  adminGetGrowthAnalytics: () =>
    callGasApi<AdminGrowthData>('adminGetGrowthAnalytics', {}, true),
  adminRunAutomation: (automationName: string) =>
    callGasApi('adminRunAutomation', { automationName }, true),
};
