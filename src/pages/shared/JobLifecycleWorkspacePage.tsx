import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  MessageSquare,
  Send,
  Sparkles,
  Star,
  Upload,
} from 'lucide-react';
import { formatCurrency, PRICING_MODEL_DETAILS } from '../../config/constants';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  hiremeApi,
  readValidatedFileAsBase64,
} from '../../services/apiClient';
import type { JobDetailBundle } from '../../types/hireme';
import { WorkspaceLayout } from '../../components/layout/AppShell';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  ErrorBanner,
  Input,
  Modal,
  SkeletonCard,
  Textarea,
  VerificationBadge,
} from '../../components/ui/Primitives';
import { StageLifecyclePanel } from '../../components/ui/StageLifecyclePanel';

export const JobLifecycleWorkspacePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [bundle, setBundle] = useState<JobDetailBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  // Forms state
  const [messageText, setMessageText] = useState('');
  const [laborAmt, setLaborAmt] = useState('');
  const [materialsAmt, setMaterialsAmt] = useState('0');
  const [quoteDuration, setQuoteDuration] = useState('2-3 hours');
  const [quoteScope, setQuoteScope] = useState('');

  const [negotiateQuoteId, setNegotiateQuoteId] = useState('');
  const [negAmount, setNegAmount] = useState('');
  const [negTerms, setNegTerms] = useState('');

  const [bookingStart, setBookingStart] = useState('');
  const [bookingEnd, setBookingEnd] = useState('');

  const [proofFile, setProofFile] = useState<{
    fileBase64: string;
    fileName: string;
    mimeType: string;
  } | null>(null);

  const [finalAgreedInput, setFinalAgreedInput] = useState('');
  const [paymentRefInput, setPaymentRefInput] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);
  const [disputeModalOpen, setDisputeModalOpen] = useState(false);
  const [disputeSubject, setDisputeSubject] = useState('');
  const [disputeDesc, setDisputeDesc] = useState('');

  const loadBundle = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const data = await hiremeApi.getJobDetail(id);
      setBundle(data);
      if (data.job.agreedAmount > 0) {
        setFinalAgreedInput(String(data.job.agreedAmount));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load job details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadBundle();
  }, [loadBundle]);

  if (!user) return null;

  const job = bundle?.job;
  const isCustomer = job && job.customerId === user.userId;
  const isAssignedPro = job && job.assignedProviderId === user.userId;
  const isStaff = user.role === 'ADMIN' || user.role === 'MODERATOR';

  const runStageAdvance = async (
    targetStage: string,
    extra: Record<string, unknown> = {}
  ) => {
    if (!job) return;
    setActionLoading(true);
    try {
      await hiremeApi.advanceJobStage({
        jobId: job.jobId,
        targetStage,
        ...extra,
      });
      showToast('Stage Updated', `Job moved to ${targetStage}.`, 'success');
      await loadBundle();
    } catch (err) {
      showToast(
        'Transition Blocked',
        err instanceof Error ? err.message : 'Unable to advance job stage.',
        'error'
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleSubmitQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!job) return;
    setActionLoading(true);
    try {
      await hiremeApi.submitQuotation({
        jobId: job.jobId,
        laborAmount: Number(laborAmt),
        materialsAmount: Number(materialsAmt) || 0,
        estimatedDuration: quoteDuration,
        scopeNotes: quoteScope,
      });
      setLaborAmt('');
      setQuoteScope('');
      showToast('Quotation Sent', 'Customer has been notified.', 'success');
      await loadBundle();
    } catch (err) {
      showToast(
        'Quote Error',
        err instanceof Error ? err.message : 'Failed to submit quote.',
        'error'
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleAiDraftQuote = async () => {
    if (!job) return;
    setActionLoading(true);
    try {
      const res = await hiremeApi.runAiAssistant(
        'QUOTE_DRAFT',
        `${job.title}. ${job.description}. Notes: ${quoteScope || 'Standard installation and testing.'}`
      );
      setQuoteScope(res.output);
      showToast('Draft Ready', `Generated via ${res.mode}.`, 'info');
    } catch (err) {
      showToast(
        'Assistant Error',
        err instanceof Error ? err.message : 'Unavailable.',
        'error'
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleAcceptQuote = async (quoteId: string, negotiationId?: string) => {
    if (!job) return;
    setActionLoading(true);
    try {
      await hiremeApi.acceptQuotation(job.jobId, quoteId, negotiationId);
      showToast(
        'Professional Selected',
        'Moved to Stage 05. Confirm a booking slot next.',
        'success'
      );
      await loadBundle();
    } catch (err) {
      showToast(
        'Accept Failed',
        err instanceof Error ? err.message : 'Unable to accept quote.',
        'error'
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleSendNegotiation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!job || !negotiateQuoteId) return;
    setActionLoading(true);
    try {
      await hiremeApi.submitNegotiation({
        jobId: job.jobId,
        quoteId: negotiateQuoteId,
        proposedAmount: Number(negAmount),
        proposedTerms: negTerms,
      });
      setNegotiateQuoteId('');
      setNegAmount('');
      setNegTerms('');
      showToast('Counter-Offer Logged', 'Negotiation proposal sent.', 'success');
      await loadBundle();
    } catch (err) {
      showToast(
        'Negotiation Error',
        err instanceof Error ? err.message : 'Could not log offer.',
        'error'
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!job) return;
    setActionLoading(true);
    try {
      await hiremeApi.confirmBookingSchedule({
        jobId: job.jobId,
        scheduledStart: bookingStart
          ? new Date(bookingStart).toISOString()
          : new Date().toISOString(),
        scheduledEnd: bookingEnd ? new Date(bookingEnd).toISOString() : '',
      });
      showToast(
        'Booking Confirmed',
        'Stage 06 locked & synchronized with Google Calendar.',
        'success'
      );
      await loadBundle();
    } catch (err) {
      showToast(
        'Booking Error',
        err instanceof Error ? err.message : 'Unable to confirm booking.',
        'error'
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleProofSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const converted = await readValidatedFileAsBase64(file);
      setProofFile(converted);
      showToast('File Ready', converted.fileName, 'info');
    } catch (err) {
      showToast(
        'Invalid File',
        err instanceof Error ? err.message : 'File rejected.',
        'error'
      );
    }
  };

  const handleSubmitPaymentRef = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!job) return;
    setActionLoading(true);
    try {
      await hiremeApi.submitPaymentRef(job.jobId, paymentRefInput);
      setPaymentRefInput('');
      showToast(
        'Payment Reference Logged',
        'Submitted for Admin settlement verification.',
        'success'
      );
      await loadBundle();
    } catch (err) {
      showToast(
        'Payment Error',
        err instanceof Error ? err.message : 'Failed to record payment.',
        'error'
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!job) return;
    setActionLoading(true);
    try {
      await hiremeApi.submitJobReview(job.jobId, reviewRating, reviewComment);
      showToast(
        'Review Published',
        'Job reached Stage 15 Rated & Archived.',
        'success'
      );
      await loadBundle();
    } catch (err) {
      showToast(
        'Review Error',
        err instanceof Error ? err.message : 'Unable to submit review.',
        'error'
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!job || !messageText.trim()) return;
    setActionLoading(true);
    try {
      await hiremeApi.sendJobMessage(job.jobId, messageText);
      setMessageText('');
      await loadBundle();
    } catch (err) {
      showToast(
        'Message Failed',
        err instanceof Error ? err.message : 'Could not send message.',
        'error'
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleOpenDispute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!job) return;
    setActionLoading(true);
    try {
      await hiremeApi.createTicketOrDispute({
        jobId: job.jobId,
        ticketType: 'DISPUTE',
        subject: disputeSubject,
        description: disputeDesc,
      });
      setDisputeModalOpen(false);
      showToast(
        'Dispute Opened',
        'Job paused for operations review.',
        'info'
      );
      await loadBundle();
    } catch (err) {
      showToast(
        'Error',
        err instanceof Error ? err.message : 'Could not raise dispute.',
        'error'
      );
    } finally {
      setActionLoading(false);
    }
  };

  const primaryTx = bundle?.transactions?.[0];
  const primaryBooking = bundle?.bookings?.[0];

  return (
    <WorkspaceLayout
      title={job ? `${job.jobCode} · ${job.title}` : 'Job Lifecycle Workspace'}
      subtitle={
        job
          ? `${job.locationCity} · ${
              PRICING_MODEL_DETAILS[job.pricingModel]?.label || job.pricingModel
            }`
          : 'Loading 15-stage operational view'
      }
      primaryAction={
        <Button variant="outline" size="sm" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>
      }
    >
      {loading ? (
        <div className="space-y-4">
          <SkeletonCard rows={4} />
          <SkeletonCard rows={5} />
        </div>
      ) : error || !bundle || !job ? (
        <ErrorBanner
          message={error || 'Job record could not be loaded.'}
          onRetry={loadBundle}
        />
      ) : (
        <div className="space-y-6">
          {/* 15-Stage Progress Component */}
          <StageLifecyclePanel
            currentStage={job.currentStage}
            history={bundle.stageHistory}
          />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* LEFT 8 COLS: STAGE ACTIONS, QUOTES, BOOKING, SETTLEMENT, MESSAGES */}
            <div className="space-y-6 lg:col-span-8">
              {/* ROLE-APPROPRIATE NEXT ACTION PANEL */}
              <Card className="border-l-4 border-l-terracotta bg-white">
                <h2 className="font-display text-lg font-bold text-charcoal">
                  Current Stage Action
                </h2>

                {job.currentStage === '01_DRAFT' && isCustomer && (
                  <div className="mt-3 space-y-3">
                    <p className="text-sm text-charcoal-muted">
                      This requirement is saved as a draft. Publish it now to start
                      matching verified professionals.
                    </p>
                    <Button
                      variant="primary"
                      loading={actionLoading}
                      onClick={() => void runStageAdvance('02_SUBMITTED')}
                    >
                      Publish Requirement Now
                    </Button>
                  </div>
                )}

                {['02_SUBMITTED', '03_MATCHING', '04_QUOTED_NEGOTIATING'].includes(
                  job.currentStage
                ) &&
                  user.role === 'PROVIDER' && (
                    <form onSubmit={handleSubmitQuote} className="mt-4 space-y-4">
                      <p className="text-sm text-charcoal-muted">
                        Submit an itemized quotation for the customer to review
                        and accept.
                      </p>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <Input
                          label="Labor Amount ($)"
                          type="number"
                          required
                          min="1"
                          step="0.01"
                          value={laborAmt}
                          onChange={(e) => setLaborAmt(e.target.value)}
                        />
                        <Input
                          label="Materials ($)"
                          type="number"
                          min="0"
                          step="0.01"
                          value={materialsAmt}
                          onChange={(e) => setMaterialsAmt(e.target.value)}
                        />
                        <Input
                          label="Est. Duration"
                          value={quoteDuration}
                          onChange={(e) => setQuoteDuration(e.target.value)}
                        />
                      </div>
                      <Textarea
                        label="Scope & Assumptions"
                        rows={3}
                        required
                        value={quoteScope}
                        onChange={(e) => setQuoteScope(e.target.value)}
                        placeholder="Detail what is included, warranty, and parts notes..."
                      />
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          loading={actionLoading}
                          onClick={handleAiDraftQuote}
                        >
                          <Sparkles className="h-4 w-4 text-terracotta-dark" />
                          Draft Scope Notes
                        </Button>
                        <Button
                          type="submit"
                          variant="primary"
                          loading={actionLoading}
                        >
                          Submit Quotation
                        </Button>
                      </div>
                    </form>
                  )}

                {['02_SUBMITTED', '03_MATCHING', '04_QUOTED_NEGOTIATING'].includes(
                  job.currentStage
                ) &&
                  isCustomer && (
                    <p className="mt-2 text-sm text-charcoal-muted">
                      Review incoming quotations below to select your professional,
                      or submit a negotiation counter-offer.
                    </p>
                  )}

                {job.currentStage === '05_PROVIDER_SELECTED' &&
                  (isCustomer || isAssignedPro || isStaff) && (
                    <form onSubmit={handleConfirmBooking} className="mt-4 space-y-4">
                      <p className="text-sm text-charcoal-muted">
                        Lock the confirmed work date &amp; time. This moves the job
                        to Stage 06 and creates a Google Calendar booking with
                        automated reminders.
                      </p>
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <Input
                          label="Scheduled Start"
                          type="datetime-local"
                          required
                          value={bookingStart}
                          onChange={(e) => setBookingStart(e.target.value)}
                        />
                        <Input
                          label="Scheduled End (Optional)"
                          type="datetime-local"
                          value={bookingEnd}
                          onChange={(e) => setBookingEnd(e.target.value)}
                        />
                      </div>
                      <Button type="submit" variant="trust" loading={actionLoading}>
                        <Calendar className="h-4 w-4" />
                        Confirm Booking &amp; Sync Calendar
                      </Button>
                    </form>
                  )}

                {[
                  '06_BOOKING_CONFIRMED',
                  '07_PRE_WORK_PREP',
                  '08_DISPATCHED_EN_ROUTE',
                ].includes(job.currentStage) &&
                  isAssignedPro && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {job.currentStage === '06_BOOKING_CONFIRMED' && (
                        <Button
                          variant="outline"
                          loading={actionLoading}
                          onClick={() => void runStageAdvance('07_PRE_WORK_PREP')}
                        >
                          Mark Pre-Work Ready (Stage 07)
                        </Button>
                      )}
                      {job.currentStage !== '08_DISPATCHED_EN_ROUTE' && (
                        <Button
                          variant="outline"
                          loading={actionLoading}
                          onClick={() =>
                            void runStageAdvance('08_DISPATCHED_EN_ROUTE')
                          }
                        >
                          Mark En Route (Stage 08)
                        </Button>
                      )}
                      <Button
                        variant="primary"
                        loading={actionLoading}
                        onClick={() =>
                          void runStageAdvance('09_WORK_IN_PROGRESS', {
                            notes: 'Checked in on site',
                          })
                        }
                      >
                        Check In &amp; Start Work (Stage 09)
                      </Button>
                    </div>
                  )}

                {job.currentStage === '09_WORK_IN_PROGRESS' && isAssignedPro && (
                  <div className="mt-4 space-y-4">
                    <p className="text-sm text-charcoal-muted">
                      Upload optional completion proof (photo or PDF up to 3 MB)
                      and mark the job delivered for customer inspection.
                    </p>
                    <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-sand-dark bg-ivory px-4 py-3 text-xs font-medium text-charcoal hover:bg-sand">
                      <Upload className="h-4 w-4 text-terracotta-dark" />
                      <span>
                        {proofFile
                          ? `Selected: ${proofFile.fileName}`
                          : 'Attach Completion Proof (JPEG/PNG/PDF, max 3 MB)'}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,application/pdf"
                        onChange={handleProofSelect}
                        className="sr-only"
                      />
                    </label>
                    <Button
                      variant="trust"
                      loading={actionLoading}
                      onClick={() =>
                        void runStageAdvance('10_WORK_SUBMITTED', {
                          notes: 'Work completed and delivered',
                          ...(proofFile
                            ? {
                                proofFileBase64: proofFile.fileBase64,
                                proofFileName: proofFile.fileName,
                                proofMimeType: proofFile.mimeType,
                              }
                            : {}),
                        })
                      }
                    >
                      Submit Completed Work (Stage 10)
                    </Button>
                  </div>
                )}

                {job.currentStage === '10_WORK_SUBMITTED' && isCustomer && (
                  <div className="mt-3 space-y-3">
                    <p className="text-sm text-charcoal-muted">
                      The professional has marked work delivered. Begin your
                      inspection to verify quality.
                    </p>
                    <Button
                      variant="primary"
                      loading={actionLoading}
                      onClick={() =>
                        void runStageAdvance('11_CUSTOMER_INSPECTION')
                      }
                    >
                      Begin Inspection (Stage 11)
                    </Button>
                  </div>
                )}

                {job.currentStage === '11_CUSTOMER_INSPECTION' && isCustomer && (
                  <div className="mt-4 space-y-4">
                    {(job.pricingModel === 'HOURLY' ||
                      job.pricingModel === 'DAILY') && (
                      <Input
                        label="Confirm Final Agreed Total ($)"
                        type="number"
                        min="1"
                        step="0.01"
                        value={finalAgreedInput}
                        onChange={(e) => setFinalAgreedInput(e.target.value)}
                      />
                    )}
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="trust"
                        loading={actionLoading}
                        onClick={() =>
                          void runStageAdvance('12_PAYMENT_PENDING', {
                            finalAgreedAmount: Number(finalAgreedInput) || undefined,
                          })
                        }
                      >
                        Approve Work &amp; Generate Invoice (Stage 12)
                      </Button>
                      <Button
                        variant="outline"
                        loading={actionLoading}
                        onClick={() =>
                          void runStageAdvance('09_WORK_IN_PROGRESS', {
                            notes: 'Customer requested follow-up adjustment',
                          })
                        }
                      >
                        Request Follow-Up Adjustment
                      </Button>
                    </div>
                  </div>
                )}

                {job.currentStage === '12_PAYMENT_PENDING' && (
                  <div className="mt-4 space-y-4">
                    {primaryTx && (
                      <div className="rounded-lg border border-sand-border bg-ivory p-4 text-sm">
                        <div className="flex justify-between">
                          <span className="text-charcoal-muted">Invoice #</span>
                          <span className="font-mono font-bold text-charcoal">
                            {primaryTx.invoiceNumber}
                          </span>
                        </div>
                        <div className="mt-1 flex justify-between">
                          <span className="text-charcoal-muted">Gross Amount</span>
                          <span className="font-bold tabular-nums text-charcoal">
                            {formatCurrency(primaryTx.grossAmount)}
                          </span>
                        </div>
                        <div className="mt-1 flex justify-between text-xs">
                          <span className="text-charcoal-muted">
                            Platform Commission (
                            {Math.round(Number(primaryTx.commissionRate) * 100)}%)
                          </span>
                          <span className="tabular-nums text-charcoal-muted">
                            {formatCurrency(primaryTx.commissionAmount)}
                          </span>
                        </div>
                        <div className="mt-1 flex justify-between text-xs">
                          <span className="text-charcoal-muted">
                            Net Professional Payout
                          </span>
                          <span className="font-semibold tabular-nums text-forest">
                            {formatCurrency(primaryTx.netProviderPayout)}
                          </span>
                        </div>
                        <div className="mt-2 border-t border-sand pt-2 text-xs">
                          Status:{' '}
                          <strong>{primaryTx.settlementStatus}</strong>
                          {primaryTx.paymentMethodRef &&
                            ` · Ref: ${primaryTx.paymentMethodRef}`}
                        </div>
                      </div>
                    )}

                    {isCustomer &&
                      primaryTx?.settlementStatus !== 'VERIFIED' && (
                        <form
                          onSubmit={handleSubmitPaymentRef}
                          className="flex flex-col gap-2 sm:flex-row sm:items-end"
                        >
                          <div className="flex-1">
                            <Input
                              label="Payment Reference / Receipt ID"
                              required
                              value={paymentRefInput}
                              onChange={(e) => setPaymentRefInput(e.target.value)}
                              placeholder="Bank transfer ref, check #, or payment confirmation"
                            />
                          </div>
                          <Button
                            type="submit"
                            variant="primary"
                            loading={actionLoading}
                          >
                            Submit Payment Proof
                          </Button>
                        </form>
                      )}

                    {user.role === 'ADMIN' &&
                      primaryTx &&
                      primaryTx.settlementStatus !== 'VERIFIED' && (
                        <Button
                          variant="trust"
                          loading={actionLoading}
                          onClick={async () => {
                            setActionLoading(true);
                            try {
                              await hiremeApi.adminVerifySettlement(
                                primaryTx.transactionId,
                                'Verified via Job Workspace'
                              );
                              showToast(
                                'Settlement Verified',
                                'Job completed (Stage 14).',
                                'success'
                              );
                              await loadBundle();
                            } catch (err) {
                              showToast(
                                'Verify Error',
                                err instanceof Error ? err.message : 'Failed.',
                                'error'
                              );
                            } finally {
                              setActionLoading(false);
                            }
                          }}
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          Admin: Verify Settlement &amp; Complete (Stage 13–14)
                        </Button>
                      )}
                  </div>
                )}

                {job.currentStage === '14_COMPLETED' && isCustomer && (
                  <form onSubmit={handleSubmitReview} className="mt-4 space-y-3">
                    <p className="text-sm text-charcoal-muted">
                      Your job is complete! Submit a verified rating to archive
                      this record (Stage 15).
                    </p>
                    <div className="flex items-center gap-2">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setReviewRating(n)}
                          className={`inline-flex h-10 w-10 items-center justify-center rounded-lg border text-sm font-bold ${
                            reviewRating >= n
                              ? 'border-terracotta bg-terracotta-tint text-terracotta-dark'
                              : 'border-sand-dark bg-ivory text-charcoal-muted'
                          }`}
                        >
                          <Star className="h-4 w-4" />
                        </button>
                      ))}
                      <span className="ml-2 text-sm font-semibold text-charcoal">
                        {reviewRating} / 5
                      </span>
                    </div>
                    <Textarea
                      label="Verified Review Comment"
                      rows={3}
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      placeholder="Share how the workmanship, communication, and pricing went..."
                    />
                    <Button type="submit" variant="trust" loading={actionLoading}>
                      Submit Verified Review (Stage 15)
                    </Button>
                  </form>
                )}

                {job.currentStage === '15_RATED_ARCHIVED' && (
                  <p className="mt-2 text-sm font-medium text-forest-dark">
                    This job completed all 15 lifecycle stages and is archived with
                    a verified review.
                  </p>
                )}
              </Card>

              {/* QUOTATIONS & NEGOTIATIONS */}
              {bundle.quotations.length > 0 && (
                <Card className="bg-white">
                  <h2 className="font-display text-lg font-bold text-charcoal">
                    Quotations &amp; Negotiations ({bundle.quotations.length})
                  </h2>
                  <div className="mt-4 space-y-3">
                    {bundle.quotations.map((qt) => {
                      const relatedNegs = bundle.negotiations.filter(
                        (n) => n.quoteId === qt.quoteId
                      );
                      return (
                        <div
                          key={qt.quoteId}
                          className="rounded-lg border border-sand-border bg-ivory p-4"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <Badge
                                tone={
                                  qt.status === 'ACCEPTED'
                                    ? 'forest'
                                    : qt.status === 'REJECTED'
                                    ? 'sand'
                                    : 'terracotta'
                                }
                              >
                                {qt.status}
                              </Badge>
                              <span className="text-xs text-charcoal-muted">
                                Est. {qt.estimatedDuration}
                              </span>
                            </div>
                            <p className="font-display text-lg font-bold tabular-nums text-charcoal">
                              {formatCurrency(qt.totalAmount)}
                            </p>
                          </div>

                          <p className="mt-2 whitespace-pre-line text-sm text-charcoal">
                            {qt.scopeNotes}
                          </p>
                          <p className="mt-1 text-xs text-charcoal-muted">
                            Labor: {formatCurrency(qt.laborAmount)} · Materials:{' '}
                            {formatCurrency(qt.materialsAmount)}
                          </p>

                          {relatedNegs.length > 0 && (
                            <div className="mt-3 space-y-1.5 border-t border-sand-border pt-2.5">
                              {relatedNegs.map((neg) => (
                                <div
                                  key={neg.negotiationId}
                                  className="flex flex-wrap items-center justify-between gap-2 rounded bg-white px-3 py-2 text-xs"
                                >
                                  <span>
                                    Counter-offer:{' '}
                                    <strong className="tabular-nums">
                                      {formatCurrency(neg.proposedAmount)}
                                    </strong>{' '}
                                    — {neg.proposedTerms}
                                  </span>
                                  {isCustomer &&
                                    qt.status === 'SUBMITTED' &&
                                    neg.status === 'OPEN' && (
                                      <Button
                                        variant="trust"
                                        size="sm"
                                        onClick={() =>
                                          void handleAcceptQuote(
                                            qt.quoteId,
                                            neg.negotiationId
                                          )
                                        }
                                      >
                                        Accept Offer
                                      </Button>
                                    )}
                                </div>
                              ))}
                            </div>
                          )}

                          {isCustomer && qt.status === 'SUBMITTED' && (
                            <div className="mt-3 flex flex-wrap gap-2">
                              <Button
                                variant="trust"
                                size="sm"
                                loading={actionLoading}
                                onClick={() => void handleAcceptQuote(qt.quoteId)}
                              >
                                Accept Quote ({formatCurrency(qt.totalAmount)})
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setNegotiateQuoteId(qt.quoteId);
                                  setNegAmount(String(qt.totalAmount));
                                }}
                              >
                                Negotiate Counter-Offer
                              </Button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </Card>
              )}

              {/* JOB-SCOPED MESSAGING */}
              <Card className="bg-white">
                <div className="flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-terracotta-dark" />
                  <h2 className="font-display text-lg font-bold text-charcoal">
                    Job Communication Thread
                  </h2>
                </div>
                <div className="mt-4 max-h-72 space-y-2.5 overflow-y-auto rounded-lg bg-ivory p-3">
                  {bundle.messages.length === 0 ? (
                    <p className="py-4 text-center text-xs text-charcoal-muted">
                      No messages yet. Coordinate access, parts, or timing here.
                    </p>
                  ) : (
                    bundle.messages.map((m) => {
                      const mine = m.senderUserId === user.userId;
                      return (
                        <div
                          key={m.messageId}
                          className={`rounded-lg p-3 text-sm ${
                            mine
                              ? 'ml-6 bg-charcoal text-ivory'
                              : 'mr-6 border border-sand-border bg-white text-charcoal'
                          }`}
                        >
                          <p>{m.body}</p>
                          <p className="mt-1 text-[10px] opacity-70">
                            {new Date(m.createdAt).toLocaleString()}
                          </p>
                        </div>
                      );
                    })
                  )}
                </div>

                <form onSubmit={handleSendMessage} className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    placeholder="Write a message on this job..."
                    className="min-h-[44px] flex-1 rounded-lg border border-sand-dark bg-white px-3.5 text-sm text-charcoal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
                  />
                  <Button type="submit" variant="secondary" loading={actionLoading}>
                    <Send className="h-4 w-4" />
                    Send
                  </Button>
                </form>
              </Card>
            </div>

            {/* RIGHT 4 COLS: SCOPE SUMMARY, SCHEDULE, PROVIDER & SAFETY ACTIONS */}
            <div className="space-y-5 lg:col-span-4">
              <Card className="bg-white">
                <h2 className="font-display text-base font-bold text-charcoal">
                  Job Summary
                </h2>
                <dl className="mt-3 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <dt className="text-charcoal-muted">Category</dt>
                    <dd className="font-semibold text-charcoal">
                      {bundle.category?.name || job.categoryId}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-charcoal-muted">Pricing Model</dt>
                    <dd className="font-semibold text-charcoal">
                      {job.pricingModel}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-charcoal-muted">Agreed / Target</dt>
                    <dd className="font-bold tabular-nums text-charcoal">
                      {Number(job.agreedAmount) > 0
                        ? formatCurrency(job.agreedAmount, job.currency)
                        : 'Pending Quote'}
                    </dd>
                  </div>
                  {job.workOrderNumber && (
                    <div className="flex justify-between">
                      <dt className="text-charcoal-muted">Work Order #</dt>
                      <dd className="font-mono font-semibold text-charcoal">
                        {job.workOrderNumber}
                      </dd>
                    </div>
                  )}
                  {job.recurrenceRule !== 'NONE' && (
                    <div className="flex justify-between">
                      <dt className="text-charcoal-muted">Recurrence</dt>
                      <dd className="font-semibold text-forest">
                        {job.recurrenceRule}
                      </dd>
                    </div>
                  )}
                </dl>
                <p className="mt-4 border-t border-sand pt-3 text-xs leading-relaxed text-charcoal-muted">
                  {job.description}
                </p>
              </Card>

              {bundle.assignedProvider && (
                <Card className="bg-white">
                  <p className="text-xs font-semibold uppercase tracking-wider text-charcoal-muted">
                    Assigned Professional
                  </p>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-charcoal">
                      {bundle.assignedProvider.displayName}
                    </h3>
                    <VerificationBadge
                      status={bundle.assignedProvider.verificationBadgeStatus}
                    />
                  </div>
                  <p className="mt-1 text-xs text-charcoal-muted">
                    {bundle.assignedProvider.headline}
                  </p>
                </Card>
              )}

              {primaryBooking && (
                <Card className="bg-forest-tint/60">
                  <p className="text-xs font-semibold uppercase tracking-wider text-forest-dark">
                    Schedule &amp; Check-In Log
                  </p>
                  <p className="mt-2 text-xs text-charcoal">
                    <strong>Start:</strong>{' '}
                    {new Date(primaryBooking.scheduledStart).toLocaleString()}
                  </p>
                  <p className="mt-1 text-xs text-charcoal">
                    <strong>Calendar Sync:</strong>{' '}
                    {primaryBooking.calendarSyncStatus}
                  </p>
                  {primaryBooking.checkInAt && (
                    <p className="mt-1 text-xs text-charcoal">
                      <strong>Checked In:</strong>{' '}
                      {new Date(primaryBooking.checkInAt).toLocaleString()}
                    </p>
                  )}
                  {primaryBooking.checkOutAt && (
                    <p className="mt-1 text-xs text-charcoal">
                      <strong>Delivered:</strong>{' '}
                      {new Date(primaryBooking.checkOutAt).toLocaleString()}
                    </p>
                  )}
                </Card>
              )}

              {/* Cancel / Dispute Safety Controls */}
              {![
                '14_COMPLETED',
                '15_RATED_ARCHIVED',
                'CANCELLED',
                'DISPUTED',
              ].includes(job.currentStage) && (
                <Card className="bg-ivory" padding="sm">
                  <p className="text-xs font-semibold text-charcoal-muted">
                    Need Assistance?
                  </p>
                  <div className="mt-2.5 flex flex-col gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setDisputeModalOpen(true)}
                    >
                      <AlertTriangle className="h-3.5 w-3.5 text-terracotta-dark" />
                      Raise a Dispute
                    </Button>
                    {isCustomer &&
                      [
                        '01_DRAFT',
                        '02_SUBMITTED',
                        '03_MATCHING',
                        '04_QUOTED_NEGOTIATING',
                        '05_PROVIDER_SELECTED',
                      ].includes(job.currentStage) && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setCancelConfirmOpen(true)}
                        >
                          Cancel Requirement
                        </Button>
                      )}
                  </div>
                </Card>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Counter-Offer Modal */}
      <Modal
        open={Boolean(negotiateQuoteId)}
        onClose={() => setNegotiateQuoteId('')}
        title="Propose Negotiation Counter-Offer"
      >
        <form onSubmit={handleSendNegotiation} className="space-y-4">
          <Input
            label="Proposed Total Amount ($)"
            type="number"
            required
            min="1"
            step="0.01"
            value={negAmount}
            onChange={(e) => setNegAmount(e.target.value)}
          />
          <Textarea
            label="Proposed Terms or Scope Adjustment"
            rows={3}
            required
            value={negTerms}
            onChange={(e) => setNegTerms(e.target.value)}
            placeholder="Explain adjustments to timeline, materials, or scope..."
          />
          <Button type="submit" variant="primary" fullWidth loading={actionLoading}>
            Send Counter-Offer
          </Button>
        </form>
      </Modal>

      {/* Cancel Confirmation */}
      <ConfirmDialog
        open={cancelConfirmOpen}
        title="Cancel this requirement?"
        description="Pending quotations and dispatch invitations will be closed. This transition is recorded permanently in Job_Stage_History."
        confirmLabel="Confirm Cancellation"
        danger
        loading={actionLoading}
        onCancel={() => setCancelConfirmOpen(false)}
        onConfirm={() => {
          setCancelConfirmOpen(false);
          void runStageAdvance('CANCELLED', { notes: 'Cancelled by customer' });
        }}
      />

      {/* Dispute Modal */}
      <Modal
        open={disputeModalOpen}
        onClose={() => setDisputeModalOpen(false)}
        title="Raise a Job Dispute"
      >
        <form onSubmit={handleOpenDispute} className="space-y-4">
          <Input
            label="Dispute Subject"
            required
            value={disputeSubject}
            onChange={(e) => setDisputeSubject(e.target.value)}
            placeholder="e.g. Scope disagreement or incomplete delivery"
          />
          <Textarea
            label="Detailed Evidence & Explanation"
            rows={4}
            required
            value={disputeDesc}
            onChange={(e) => setDisputeDesc(e.target.value)}
          />
          <Button type="submit" variant="danger" fullWidth loading={actionLoading}>
            Pause Job &amp; Submit Dispute
          </Button>
        </form>
      </Modal>
    </WorkspaceLayout>
  );
};
