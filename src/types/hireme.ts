export type UserRole =
  | 'CUSTOMER_HOUSEHOLD'
  | 'CUSTOMER_BUSINESS'
  | 'PROVIDER'
  | 'MODERATOR'
  | 'ADMIN';

export type PricingModel =
  | 'FIXED'
  | 'HOURLY'
  | 'DAILY'
  | 'QUOTATION'
  | 'NEGOTIATED';

export type JobStage =
  | '01_DRAFT'
  | '02_SUBMITTED'
  | '03_MATCHING'
  | '04_QUOTED_NEGOTIATING'
  | '05_PROVIDER_SELECTED'
  | '06_BOOKING_CONFIRMED'
  | '07_PRE_WORK_PREP'
  | '08_DISPATCHED_EN_ROUTE'
  | '09_WORK_IN_PROGRESS'
  | '10_WORK_SUBMITTED'
  | '11_CUSTOMER_INSPECTION'
  | '12_PAYMENT_PENDING'
  | '13_PAYMENT_VERIFIED'
  | '14_COMPLETED'
  | '15_RATED_ARCHIVED'
  | 'CANCELLED'
  | 'DISPUTED';

export type VerificationBadgeStatus =
  | 'UNVERIFIED'
  | 'PENDING'
  | 'VERIFIED'
  | 'SUSPENDED';

export type SubscriptionTier = 'FREE' | 'PRO' | 'ENTERPRISE';

export type RecurrenceRule = 'NONE' | 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY';

export interface ApiErrorDetail {
  code: string;
  message: string;
  status?: number;
}

export interface ApiResponse<T> {
  ok: boolean;
  data: T | null;
  error: ApiErrorDetail | null;
  meta?: {
    serverTime: string;
    version: string;
  };
}

export interface CustomerProfile {
  customerId: string;
  customerType: 'HOUSEHOLD' | 'BUSINESS';
  displayName: string;
  companyName: string;
  businessTaxId: string;
  phone: string;
  primaryCity: string;
  defaultAddress: string;
  totalJobsPosted: number;
  updatedAt: string;
}

export interface ProviderProfile {
  providerId: string;
  qrSlug: string;
  displayName: string;
  headline: string;
  bio: string;
  primaryCategoryId: string;
  serviceAreasJson?: string;
  serviceAreas?: string[];
  yearsExperience: number;
  verificationBadgeStatus: VerificationBadgeStatus;
  isAvailableNow: boolean | string;
  availableUntil: string;
  subscriptionTier: SubscriptionTier;
  avgRating: number;
  completedJobsCount: number;
  promotedUntil?: string;
  categoryName?: string;
  services?: ProviderService[];
}

export interface SessionUser {
  userId: string;
  email: string;
  role: UserRole;
  status: 'ACTIVE' | 'SUSPENDED';
  myReferralCode: string;
  createdAt: string;
  customerProfile?: CustomerProfile | null;
  providerProfile?: ProviderProfile | null;
}

export interface ServiceCategory {
  categoryId: string;
  slug: string;
  name: string;
  description: string;
  photoUrl: string;
  defaultCommissionRate: number;
  supportedPricingModels: string;
  isActive: boolean | string;
  sortOrder: number;
}

export interface CategorySavePayload {
  categoryId?: string;
  name: string;
  slug: string;
  description: string;
  photoUrl: string;
  defaultCommissionRate: number;
  supportedPricingModels?: string;
}

export interface ProviderService {
  serviceId: string;
  providerId: string;
  categoryId: string;
  title: string;
  description: string;
  pricingModel: PricingModel;
  basePrice: number;
  currency: string;
  minUnitLabel: string;
  isActive: boolean | string;
}

export interface ProviderPortfolioItem {
  portfolioId: string;
  providerId: string;
  title: string;
  description: string;
  driveFileId: string;
  imageUrl: string;
  categoryId: string;
  createdAt: string;
}

export interface ProviderVerificationDoc {
  verificationId: string;
  providerId: string;
  docType: 'GOV_ID' | 'TRADE_LICENSE' | 'INSURANCE' | 'CERTIFICATION';
  docNumberMasked: string;
  driveFileId: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'EXPIRED';
  expiryDate: string;
  reviewedBy: string;
  reviewNotes: string;
  reviewedAt: string;
}

export interface BusinessLocation {
  locationId: string;
  businessUserId: string;
  siteLabel: string;
  city: string;
  streetAddress: string;
  siteContactName: string;
  siteContactPhone: string;
  accessInstructions: string;
  isActive: boolean | string;
  createdAt: string;
}

export interface JobRecord {
  jobId: string;
  jobCode: string;
  workOrderNumber: string;
  customerId: string;
  businessLocationId: string;
  assignedProviderId: string;
  categoryId: string;
  title: string;
  description: string;
  locationCity: string;
  locationAddressMasked: string;
  pricingModel: PricingModel;
  agreedAmount: number;
  currency: string;
  isUrgentAvailableNow: boolean | string;
  recurrenceRule: RecurrenceRule;
  nextRecurrenceDate: string;
  currentStage: JobStage;
  preferredDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface JobStageHistoryItem {
  historyId: string;
  jobId: string;
  fromStage: string;
  toStage: string;
  actorUserId: string;
  actorRole: string;
  notes: string;
  timestamp: string;
}

export interface QuotationRecord {
  quoteId: string;
  jobId: string;
  providerId: string;
  pricingModel: PricingModel;
  laborAmount: number;
  materialsAmount: number;
  totalAmount: number;
  estimatedDuration: string;
  scopeNotes: string;
  validUntil: string;
  status: 'SUBMITTED' | 'SHORTLISTED' | 'ACCEPTED' | 'REJECTED' | 'WITHDRAWN';
  createdAt: string;
}

export interface NegotiationLog {
  negotiationId: string;
  jobId: string;
  quoteId: string;
  proposerUserId: string;
  proposedAmount: number;
  proposedTerms: string;
  status: 'OPEN' | 'ACCEPTED' | 'DECLINED';
  createdAt: string;
}

export interface DispatchInvite {
  dispatchId: string;
  jobId: string;
  providerId: string;
  matchScore: number;
  priorityTier: string;
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'EXPIRED';
  declineReason: string;
  sentAt: string;
  expiresAt: string;
  respondedAt: string;
}

export interface BookingSchedule {
  bookingId: string;
  jobId: string;
  providerId: string;
  customerId: string;
  scheduledStart: string;
  scheduledEnd: string;
  calendarEventId: string;
  calendarSyncStatus: string;
  checkInAt: string;
  checkOutAt: string;
  completionProofDriveIds: string;
}

export interface JobMessage {
  messageId: string;
  jobId: string;
  senderUserId: string;
  body: string;
  attachmentDriveId: string;
  isRead: boolean | string;
  createdAt: string;
}

export interface TransactionLedgerRow {
  transactionId: string;
  transactionType:
    | 'JOB_SETTLEMENT'
    | 'SUBSCRIPTION'
    | 'VISIBILITY_BOOST'
    | 'BUSINESS_PACKAGE';
  jobId: string;
  subscriptionId: string;
  customerId: string;
  providerId: string;
  invoiceNumber: string;
  grossAmount: number;
  commissionRate: number;
  commissionAmount: number;
  netProviderPayout: number;
  paymentMethodRef: string;
  settlementStatus:
    | 'PENDING'
    | 'PAYMENT_SUBMITTED'
    | 'VERIFIED'
    | 'DISPUTED_HOLD'
    | 'REFUNDED';
  verifiedByAdminId: string;
  verifiedAt: string;
  createdAt: string;
}

export interface CommissionRule {
  ruleId: string;
  categoryId: string;
  subscriptionTier: string;
  pricingModel: string;
  commissionRate: number;
  effectiveFrom: string;
  isActive: boolean | string;
}

export interface SubscriptionRecord {
  subscriptionId: string;
  userId: string;
  planCode: string;
  status: 'PENDING_PAYMENT' | 'ACTIVE' | 'PAST_DUE' | 'CANCELLED';
  priceAmount: number;
  startDate: string;
  renewalDate: string;
  approvedByAdminId: string;
  updatedAt: string;
}

export interface ReviewRating {
  reviewId: string;
  jobId: string;
  reviewerUserId: string;
  targetProviderId: string;
  rating: number;
  comment: string;
  isVerifiedCompletedJob: boolean | string;
  createdAt: string;
}

export interface SupportTicket {
  ticketId: string;
  userId: string;
  jobId: string;
  ticketType: 'SUPPORT' | 'DISPUTE' | 'ABUSE';
  subject: string;
  description: string;
  priority: string;
  status: 'OPEN' | 'IN_REVIEW' | 'RESOLVED' | 'CLOSED';
  assignedAdminId: string;
  resolutionNotes: string;
  updatedAt: string;
}

export interface AppNotification {
  notificationId: string;
  userId: string;
  title: string;
  message: string;
  type: string;
  linkRoute: string;
  isRead: boolean | string;
  emailSent: boolean | string;
  createdAt: string;
}

export interface ReferralRecord {
  referralId: string;
  referrerUserId: string;
  referredUserId: string;
  referralCode: string;
  utmSource: string;
  utmCampaign: string;
  status: string;
  createdAt: string;
}

export interface AutomationLog {
  autoLogId: string;
  automationName: string;
  triggerType: string;
  status: 'SUCCESS' | 'PARTIAL' | 'FAILED';
  recordsProcessed: number;
  errorDetail: string;
  durationMs: number;
  executedAt: string;
}

export interface AuditLog {
  auditId: string;
  actorUserId: string;
  actorRole: string;
  actionType: string;
  targetEntity: string;
  targetId: string;
  beforeSummary: string;
  afterSummary: string;
  reason: string;
  timestamp: string;
}

export interface CommissionBreakdown {
  grossAmount: number;
  commissionRate: number;
  commissionAmount: number;
  netProviderPayout: number;
}

export interface PublicMarketplaceData {
  categories: ServiceCategory[];
  providers: ProviderProfile[];
}

export interface PublicProviderProfileBundle {
  provider: ProviderProfile;
  services: ProviderService[];
  portfolio: ProviderPortfolioItem[];
  reviews: ReviewRating[];
}

export interface CustomerDashboardData {
  profile: CustomerProfile | null;
  jobs: JobRecord[];
  savedPros: ProviderProfile[];
  transactions: TransactionLedgerRow[];
  referrals: ReferralRecord[];
  businessLocations: BusinessLocation[];
}

export interface ProviderDashboardData {
  profile: ProviderProfile | null;
  services: ProviderService[];
  portfolio: ProviderPortfolioItem[];
  verifications: ProviderVerificationDoc[];
  dispatchInvites: Array<{ dispatch: DispatchInvite; job: JobRecord | null }>;
  assignedJobs: JobRecord[];
  referrals: ReferralRecord[];
  reviews: ReviewRating[];
}

export interface ProviderEarningsData {
  summary: {
    totalGross: number;
    totalCommission: number;
    totalNetVerified: number;
    totalPending: number;
  };
  transactions: TransactionLedgerRow[];
  subscriptions: SubscriptionRecord[];
}

export interface BusinessSpendReport {
  summary: {
    totalLocations: number;
    totalWorkOrders: number;
    totalVerifiedSpend: number;
    totalPendingSpend: number;
  };
  spendByLocation: Array<{
    locationId: string;
    siteLabel: string;
    city: string;
    jobCount: number;
    totalSpend: number;
  }>;
  invoices: TransactionLedgerRow[];
}

export interface BusinessQuoteMatrixRow {
  quote: QuotationRecord;
  jobCode: string;
  jobTitle: string;
  workOrderNumber: string;
  providerName: string;
  providerBadge: VerificationBadgeStatus;
  providerRating: number;
}

export interface JobDetailBundle {
  job: JobRecord;
  category: ServiceCategory | null;
  stageHistory: JobStageHistoryItem[];
  quotations: QuotationRecord[];
  negotiations: NegotiationLog[];
  bookings: BookingSchedule[];
  messages: JobMessage[];
  transactions: TransactionLedgerRow[];
  reviews: ReviewRating[];
  assignedProvider: ProviderProfile | null;
}

export interface AdminDashboardData {
  kpis: {
    totalUsers: number;
    verifiedProviders: number;
    availableNowProviders: number;
    totalJobs: number;
    pendingVerifications: number;
    pendingSettlements: number;
    openDisputes: number;
    verifiedGmv: number;
    verifiedCommissionRevenue: number;
  };
  stageCounts: Record<string, number>;
  pendingVerifications: ProviderVerificationDoc[];
  users: Array<{
    userId: string;
    email: string;
    role: UserRole;
    status: 'ACTIVE' | 'SUSPENDED';
    myReferralCode: string;
    createdAt: string;
    lastLoginAt: string;
  }>;
  providers: ProviderProfile[];
  jobs: JobRecord[];
  transactions: TransactionLedgerRow[];
  subscriptions: SubscriptionRecord[];
  tickets: SupportTicket[];
  commissionRules: CommissionRule[];
  automationLogs: AutomationLog[];
  dispatches?: DispatchInvite[];
}

export interface AdminGrowthData {
  experiments: {
    totalReferralsRegistered: number;
    referralsConvertedFirstJob: number;
    directQrHireInvites: number;
    dispatchAcceptanceRatePct: number;
    quoteToAcceptedPct: number;
    jobCompletionCount: number;
  };
  recentReferrals: ReferralRecord[];
}
