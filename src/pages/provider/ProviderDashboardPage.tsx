import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Briefcase,
  Check,
  Clock,
  Copy,
  QrCode,
  Star,
  X,
  Zap,
} from 'lucide-react';
import { formatCurrency, PRICING_MODEL_DETAILS } from '../../config/constants';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { hiremeApi } from '../../services/apiClient';
import type { ProviderDashboardData } from '../../types/hireme';
import { WorkspaceLayout } from '../../components/layout/AppShell';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Input,
  KpiMetricTile,
  Modal,
  SkeletonCard,
  StageBadge,
  VerificationBadge,
} from '../../components/ui/Primitives';

export const ProviderDashboardPage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [data, setData] = useState<ProviderDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [togglingAvail, setTogglingAvail] = useState(false);
  const [availHours, setAvailHours] = useState(4);
  const [respondingId, setRespondingId] = useState('');

  const [declineModalId, setDeclineModalId] = useState('');
  const [declineReason, setDeclineReason] = useState('Schedule currently booked');

  const loadDashboard = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const res = await hiremeApi.getProviderDashboard();
      setData(res);
    } catch (err) {
      if (!silent) {
        setError(
          err instanceof Error ? err.message : 'Unable to load professional hub.'
        );
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard(false);
  }, [loadDashboard]);

  const isAvailableNow =
    data?.profile?.isAvailableNow === true ||
    String(data?.profile?.isAvailableNow).toUpperCase() === 'TRUE';

  // Poll dispatch queue every 20s only while Available Now is active
  useEffect(() => {
    if (!isAvailableNow) return;
    const timer = window.setInterval(() => {
      void loadDashboard(true);
    }, 20000);
    return () => window.clearInterval(timer);
  }, [isAvailableNow, loadDashboard]);

  const handleToggleAvailable = async () => {
    setTogglingAvail(true);
    try {
      await hiremeApi.toggleAvailableNow(!isAvailableNow, availHours);
      await loadDashboard(true);
      await refreshUser();
      showToast(
        !isAvailableNow ? 'Available Now Active' : 'Offline Mode',
        !isAvailableNow
          ? `You are eligible for urgent dispatch for ${availHours} hours.`
          : 'You will no longer receive urgent Available Now dispatches.',
        'success'
      );
    } catch (err) {
      showToast(
        'Toggle Failed',
        err instanceof Error ? err.message : 'Unable to update status.',
        'error'
      );
    } finally {
      setTogglingAvail(false);
    }
  };

  const handleDispatchResponse = async (
    dispatchId: string,
    decision: 'ACCEPT' | 'DECLINE',
    reason = ''
  ) => {
    setRespondingId(dispatchId);
    try {
      const res = (await hiremeApi.respondDispatch(
        dispatchId,
        decision,
        reason
      )) as { job?: { jobId: string }; message?: string };
      setDeclineModalId('');
      showToast(
        decision === 'ACCEPT' ? 'Invitation Accepted' : 'Invitation Declined',
        res.message || 'Dispatch status updated.',
        'success'
      );
      await loadDashboard(true);
      if (decision === 'ACCEPT' && res.job?.jobId) {
        navigate(`/pro-portal/jobs/${res.job.jobId}`);
      }
    } catch (err) {
      showToast(
        'Action Failed',
        err instanceof Error ? err.message : 'Unable to process response.',
        'error'
      );
    } finally {
      setRespondingId('');
    }
  };

  const pendingInvites = (data?.dispatchInvites || []).filter(
    (item) => item.dispatch.status === 'PENDING' && item.job
  );

  const referralUrl =
    typeof window !== 'undefined' && user
      ? `${window.location.origin}${window.location.pathname}#/register?ref=${user.myReferralCode}`
      : '';

  return (
    <WorkspaceLayout
      title="Professional Dispatch & Jobs"
      subtitle="Manage your Available Now status, respond to job invitations, and execute confirmed bookings."
      primaryAction={
        data?.profile ? (
          <Link
            to={`/pro/${data.profile.qrSlug}`}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-sand-dark bg-white px-4 text-sm font-semibold text-charcoal hover:bg-sand"
          >
            <QrCode className="h-4 w-4 text-terracotta-dark" />
            View Public QR Profile
          </Link>
        ) : undefined
      }
    >
      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <SkeletonCard rows={2} />
          <SkeletonCard rows={2} />
          <SkeletonCard rows={2} />
          <SkeletonCard rows={2} />
        </div>
      ) : error ? (
        <ErrorBanner message={error} onRetry={() => void loadDashboard(false)} />
      ) : (
        <div className="space-y-6">
          {/* Onboarding & Verification Prompt */}
          {data?.profile?.verificationBadgeStatus === 'UNVERIFIED' && (
            <Card className="border-terracotta/40 bg-terracotta-tint" padding="sm">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <p className="font-display text-sm font-bold text-charcoal">
                    Complete your Verified Pro onboarding
                  </p>
                  <p className="text-xs text-charcoal-muted">
                    Upload your ID or trade license and add your service rates to
                    boost match rankings and earn your Verified Pro badge.
                  </p>
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => navigate('/pro-portal/profile-builder')}
                >
                  Complete Onboarding
                </Button>
              </div>
            </Card>
          )}

          {/* Live Available Now Control Bar */}
          <Card
            className={
              isAvailableNow
                ? 'border-forest/40 bg-forest-tint/70'
                : 'bg-white'
            }
          >
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Zap
                    className={`h-5 w-5 ${
                      isAvailableNow ? 'text-forest' : 'text-charcoal-muted'
                    }`}
                  />
                  <h2 className="font-display text-lg font-bold text-charcoal">
                    Available Now Dispatch:{' '}
                    <span className={isAvailableNow ? 'text-forest' : 'text-charcoal-muted'}>
                      {isAvailableNow ? 'ONLINE' : 'OFFLINE'}
                    </span>
                  </h2>
                  {data?.profile && (
                    <VerificationBadge
                      status={data.profile.verificationBadgeStatus}
                    />
                  )}
                </div>
                <p className="text-xs text-charcoal-muted">
                  {isAvailableNow && data?.profile?.availableUntil
                    ? `Active until ${new Date(
                        data.profile.availableUntil
                      ).toLocaleTimeString()} · Receiving priority urgent matches.`
                    : 'Turn on when ready to take immediate nearby jobs within the next few hours.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {!isAvailableNow && (
                  <select
                    value={availHours}
                    onChange={(e) => setAvailHours(Number(e.target.value))}
                    aria-label="Availability window hours"
                    className="min-h-[44px] rounded-lg border border-sand-dark bg-white px-3 text-xs font-medium text-charcoal"
                  >
                    <option value={2}>2 hours</option>
                    <option value={4}>4 hours</option>
                    <option value={8}>8 hours</option>
                  </select>
                )}
                <Button
                  variant={isAvailableNow ? 'outline' : 'trust'}
                  loading={togglingAvail}
                  onClick={handleToggleAvailable}
                >
                  {isAvailableNow ? 'Go Offline' : 'Go Available Now'}
                </Button>
              </div>
            </div>
          </Card>

          {/* KPIs */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <KpiMetricTile
              label="Pending Invitations"
              value={pendingInvites.length}
              accent="terracotta"
            />
            <KpiMetricTile
              label="Assigned Jobs"
              value={data?.assignedJobs.length || 0}
            />
            <KpiMetricTile
              label="Completed Jobs"
              value={data?.profile?.completedJobsCount || 0}
              accent="forest"
            />
            <KpiMetricTile
              label="Verified Rating"
              value={
                data?.profile && data.profile.avgRating > 0
                  ? `${data.profile.avgRating.toFixed(1)} / 5`
                  : 'No reviews'
              }
            />
          </div>

          {/* Dispatch Invitations Queue */}
          <div className="space-y-3">
            <h2 className="font-display text-lg font-bold text-charcoal">
              Job Invitations &amp; Dispatch Feed ({pendingInvites.length})
            </h2>

            {pendingInvites.length === 0 ? (
              <EmptyState
                icon={<Zap className="h-5 w-5" />}
                title="No pending dispatch invitations"
                description="Matched jobs and urgent Available Now pings will appear here with quick accept or quote controls."
              />
            ) : (
              pendingInvites.map(({ dispatch, job }) => {
                if (!job) return null;
                const isUrgent =
                  job.isUrgentAvailableNow === true ||
                  String(job.isUrgentAvailableNow).toUpperCase() === 'TRUE';
                return (
                  <Card key={dispatch.dispatchId} className="bg-white">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-charcoal">
                            {job.jobCode}
                          </span>
                          <Badge tone={isUrgent ? 'terracotta' : 'sand'}>
                            {isUrgent ? 'AVAILABLE NOW' : dispatch.priorityTier}
                          </Badge>
                          <Badge tone="forest">
                            Match {dispatch.matchScore}%
                          </Badge>
                        </div>
                        <h3 className="font-display text-base font-bold text-charcoal">
                          {job.title}
                        </h3>
                        <p className="text-xs text-charcoal-muted">
                          {job.locationCity} ·{' '}
                          {PRICING_MODEL_DETAILS[job.pricingModel]?.label ||
                            job.pricingModel}{' '}
                          {Number(job.agreedAmount) > 0 &&
                            `· Budget ${formatCurrency(job.agreedAmount)}`}
                        </p>
                        <p className="inline-flex items-center gap-1 text-[11px] text-charcoal-muted">
                          <Clock className="h-3 w-3" />
                          Expires:{' '}
                          {new Date(dispatch.expiresAt).toLocaleTimeString()}
                        </p>
                      </div>

                      <div className="flex shrink-0 flex-wrap gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setDeclineModalId(dispatch.dispatchId)}
                        >
                          <X className="h-4 w-4" />
                          Decline
                        </Button>
                        <Button
                          variant="trust"
                          size="sm"
                          loading={respondingId === dispatch.dispatchId}
                          onClick={() =>
                            void handleDispatchResponse(
                              dispatch.dispatchId,
                              'ACCEPT'
                            )
                          }
                        >
                          <Check className="h-4 w-4" />
                          {job.pricingModel === 'QUOTATION' ||
                          job.pricingModel === 'NEGOTIATED'
                            ? 'Accept & Quote'
                            : 'Accept Job'}
                        </Button>
                      </div>
                    </div>
                  </Card>
                );
              })
            )}
          </div>

          {/* Assigned Active & Past Jobs */}
          <div className="space-y-3">
            <h2 className="font-display text-lg font-bold text-charcoal">
              Assigned Jobs &amp; Execution ({data?.assignedJobs.length || 0})
            </h2>
            {!data?.assignedJobs.length ? (
              <EmptyState
                icon={<Briefcase className="h-5 w-5" />}
                title="No assigned jobs yet"
                description="Once a customer accepts your quote or you accept a dispatch booking, manage check-ins and completion proof here."
              />
            ) : (
              data.assignedJobs.map((job) => (
                <Card key={job.jobId} className="bg-white" padding="sm">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-charcoal-muted">
                          {job.jobCode}
                        </span>
                        <StageBadge stage={job.currentStage} />
                      </div>
                      <h3 className="mt-1 font-display text-base font-bold text-charcoal">
                        {job.title}
                      </h3>
                      <p className="text-xs text-charcoal-muted">
                        {job.locationCity} ·{' '}
                        {Number(job.agreedAmount) > 0
                          ? formatCurrency(job.agreedAmount)
                          : 'Rate TBD'}
                      </p>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => navigate(`/pro-portal/jobs/${job.jobId}`)}
                    >
                      Open Execution Console
                    </Button>
                  </div>
                </Card>
              ))
            )}
          </div>

          {/* Verified Reviews & Referral Sharing */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card className="bg-white">
              <h2 className="font-display text-base font-bold text-charcoal">
                Recent Customer Feedback ({data?.reviews.length || 0})
              </h2>
              {!data?.reviews.length ? (
                <p className="mt-2 text-xs text-charcoal-muted">
                  Verified Stage-15 reviews will appear here after completed jobs.
                </p>
              ) : (
                <div className="mt-3 space-y-2.5">
                  {data.reviews.slice(0, 4).map((r) => (
                    <div key={r.reviewId} className="rounded-lg bg-ivory p-3 text-xs">
                      <span className="inline-flex items-center gap-1 font-bold text-charcoal">
                        <Star className="h-3.5 w-3.5 text-terracotta" />
                        {r.rating}/5
                      </span>
                      <p className="mt-1 text-charcoal-muted">{r.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="bg-white">
              <h2 className="font-display text-base font-bold text-charcoal">
                Invite Clients &amp; Fellow Trades
              </h2>
              <p className="mt-1 text-xs text-charcoal-muted">
                Share your referral link ({user?.myReferralCode}) to bring repeat
                customers or fellow pros onto HIREME™.
              </p>
              <div className="mt-3 flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    void navigator.clipboard.writeText(referralUrl);
                    showToast('Copied', 'Referral link copied.', 'success');
                  }}
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy Referral Link
                </Button>
                <span className="self-center text-xs text-charcoal-muted">
                  Tracked signups: <strong>{data?.referrals.length || 0}</strong>
                </span>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* Decline Reason Modal */}
      <Modal
        open={Boolean(declineModalId)}
        onClose={() => setDeclineModalId('')}
        title="Decline Job Invitation"
      >
        <div className="space-y-4">
          <Input
            label="Reason for declining"
            value={declineReason}
            onChange={(e) => setDeclineReason(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeclineModalId('')}>
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={respondingId === declineModalId}
              onClick={() =>
                void handleDispatchResponse(
                  declineModalId,
                  'DECLINE',
                  declineReason
                )
              }
            >
              Confirm Decline
            </Button>
          </div>
        </div>
      </Modal>
    </WorkspaceLayout>
  );
};
