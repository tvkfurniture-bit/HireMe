import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Briefcase,
  CheckCircle2,
  Clock,
  ShieldCheck,
  SlidersHorizontal,
  Users,
  XCircle,
  Zap,
} from 'lucide-react';
import { formatCurrency, JOB_STAGE_META } from '../../config/constants';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { hiremeApi } from '../../services/apiClient';
import type { AdminDashboardData, JobStage } from '../../types/hireme';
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
} from '../../components/ui/Primitives';

type AdminTab = 'verifications' | 'dispatches' | 'jobs' | 'users';

export const AdminDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [tab, setTab] = useState<AdminTab>('verifications');
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [userFilter, setUserFilter] = useState('');

  // Verification modal state
  const [verTargetId, setVerTargetId] = useState('');
  const [verDecision, setVerDecision] = useState<'APPROVED' | 'REJECTED'>('APPROVED');
  const [verNotes, setVerNotes] = useState('');
  const [busy, setBusy] = useState(false);

  // User Account Status Modal State (DEF-01 Resolution)
  const [userStatusModal, setUserStatusModal] = useState<{
    open: boolean;
    targetUserId: string;
    targetEmail: string;
    nextStatus: 'ACTIVE' | 'SUSPENDED';
    reason: string;
  }>({
    open: false,
    targetUserId: '',
    targetEmail: '',
    nextStatus: 'SUSPENDED',
    reason: '',
  });

  const loadAdmin = async () => {
    setLoading(true);
    setError('');
    try {
      setData(await hiremeApi.adminGetDashboard());
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load admin console.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAdmin();
  }, []);

  const handleVerificationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verTargetId) return;
    setBusy(true);
    try {
      await hiremeApi.adminReviewVerification(verTargetId, verDecision, verNotes);
      setVerTargetId('');
      setVerNotes('');
      showToast(
        `Verification ${verDecision}`,
        'Badge status updated and logged in Audit_Logs.',
        'success'
      );
      await loadAdmin();
    } catch (err) {
      showToast(
        'Review Failed',
        err instanceof Error ? err.message : 'Error reviewing verification.',
        'error'
      );
    } finally {
      setBusy(false);
    }
  };

  const openUserStatusModal = (
    targetUserId: string,
    targetEmail: string,
    nextStatus: 'ACTIVE' | 'SUSPENDED'
  ) => {
    setUserStatusModal({
      open: true,
      targetUserId,
      targetEmail,
      nextStatus,
      reason: nextStatus === 'SUSPENDED' ? 'Policy violation / unverified account' : 'Verification satisfied / reinstated by admin',
    });
  };

  const handleConfirmUserStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userStatusModal.targetUserId || !userStatusModal.reason.trim()) {
      showToast('Validation Error', 'A mandatory audit reason is required.', 'error');
      return;
    }

    setBusy(true);
    try {
      await hiremeApi.adminUpdateUser({
        targetUserId: userStatusModal.targetUserId,
        status: userStatusModal.nextStatus,
        reason: userStatusModal.reason.trim(),
      });
      showToast(
        'Account Updated',
        `User ${userStatusModal.targetEmail} set to ${userStatusModal.nextStatus}.`,
        'success'
      );
      setUserStatusModal((prev) => ({ ...prev, open: false, reason: '' }));
      await loadAdmin();
    } catch (err) {
      showToast(
        'Action Failed',
        err instanceof Error ? err.message : 'Unable to update account status.',
        'error'
      );
    } finally {
      setBusy(false);
    }
  };

  const filteredUsers = (data?.users || []).filter(
    (u) =>
      !userFilter.trim() ||
      u.email.toLowerCase().includes(userFilter.toLowerCase()) ||
      u.role.toLowerCase().includes(userFilter.toLowerCase())
  );

  return (
    <WorkspaceLayout
      title="Operations Command Center"
      subtitle="Oversee provider verifications, real-time dispatch queue, 15-stage jobs, and accounts."
      primaryAction={
        <Button
          variant="secondary"
          onClick={() => navigate('/admin/finance')}
        >
          <SlidersHorizontal className="h-4 w-4" />
          Finance &amp; Governance
        </Button>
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
        <ErrorBanner message={error} onRetry={loadAdmin} />
      ) : (
        <div className="space-y-6">
          {/* KPIs */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <KpiMetricTile
              label="Total Registered Accounts"
              value={data?.kpis.totalUsers || 0}
              hint={`${data?.kpis.verifiedProviders || 0} Verified Pros · ${
                data?.kpis.availableNowProviders || 0
              } Online`}
            />
            <KpiMetricTile
              label="Pending Verifications"
              value={data?.kpis.pendingVerifications || 0}
              accent="terracotta"
            />
            <KpiMetricTile
              label="Pending Settlements / Disputes"
              value={`${data?.kpis.pendingSettlements || 0} / ${
                data?.kpis.openDisputes || 0
              }`}
              accent="terracotta"
            />
            <KpiMetricTile
              label="Verified GMV / Commission"
              value={formatCurrency(data?.kpis.verifiedGmv || 0)}
              hint={`Commission: ${formatCurrency(
                data?.kpis.verifiedCommissionRevenue || 0
              )}`}
              accent="forest"
            />
          </div>

          {/* 15-Stage Pipeline Snapshot */}
          {data && Object.keys(data.stageCounts).length > 0 && (
            <Card className="bg-white" padding="sm">
              <p className="text-xs font-semibold uppercase tracking-wider text-charcoal-muted">
                Active Jobs by Lifecycle Stage
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {Object.entries(data.stageCounts).map(([stage, count]) => (
                  <Badge key={stage} tone="sand">
                    {JOB_STAGE_META[stage as JobStage]?.label || stage}:{' '}
                    <strong className="tabular-nums">{count}</strong>
                  </Badge>
                ))}
              </div>
            </Card>
          )}

          {/* Section Tabs */}
          <div className="flex flex-wrap gap-2 border-b border-sand-border pb-3">
            {[
              {
                id: 'verifications',
                label: `Verification Queue (${
                  data?.pendingVerifications.length || 0
                })`,
                icon: <ShieldCheck className="h-4 w-4" />,
              },
              {
                id: 'dispatches',
                label: `Live Dispatch (${data?.dispatches?.length || 0})`,
                icon: <Zap className="h-4 w-4" />,
              },
              {
                id: 'jobs',
                label: `All Jobs (${data?.jobs.length || 0})`,
                icon: <Briefcase className="h-4 w-4" />,
              },
              {
                id: 'users',
                label: `Users (${data?.users.length || 0})`,
                icon: <Users className="h-4 w-4" />,
              },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as AdminTab)}
                className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg px-3.5 text-xs font-semibold transition-colors ${
                  tab === t.id
                    ? 'bg-charcoal text-ivory'
                    : 'border border-sand-border bg-white text-charcoal-soft hover:bg-sand'
                }`}
              >
                {t.icon}
                {t.label}
              </button>
            ))}
          </div>

          {/* TAB 1: PROVIDER VERIFICATION QUEUE */}
          {tab === 'verifications' && (
            <div className="space-y-3">
              {!data?.pendingVerifications.length ? (
                <EmptyState
                  icon={<ShieldCheck className="h-5 w-5" />}
                  title="Verification queue is clear"
                  description="All submitted provider IDs, licenses, and insurance documents have been reviewed."
                />
              ) : (
                data.pendingVerifications.map((ver) => (
                  <Card key={ver.verificationId} className="bg-white" padding="sm">
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                      <div>
                        <div className="flex items-center gap-2">
                          <Badge tone="terracotta">{ver.docType}</Badge>
                          <span className="font-mono text-xs text-charcoal">
                            {ver.docNumberMasked}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-charcoal-muted">
                          Provider ID: {ver.providerId} · Drive File ID:{' '}
                          <code className="rounded bg-sand px-1">
                            {ver.driveFileId}
                          </code>
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <a
                          href={`https://drive.google.com/file/d/${ver.driveFileId}/view`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[38px] items-center rounded-lg border border-sand-dark bg-ivory px-3 text-xs font-semibold text-charcoal hover:bg-sand"
                        >
                          Inspect Drive File
                        </a>
                        <Button
                          variant="trust"
                          size="sm"
                          onClick={() => {
                            setVerTargetId(ver.verificationId);
                            setVerDecision('APPROVED');
                            setVerNotes('Credential verified against submission');
                          }}
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          Approve
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => {
                            setVerTargetId(ver.verificationId);
                            setVerDecision('REJECTED');
                            setVerNotes('');
                          }}
                        >
                          <XCircle className="h-4 w-4" />
                          Reject
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))
              )}
            </div>
          )}

          {/* TAB 2: LIVE DISPATCH MONITOR (DEF-04 Resolution) */}
          {tab === 'dispatches' && (
            <div className="space-y-3">
              {!data?.dispatches?.length ? (
                <EmptyState
                  icon={<Zap className="h-5 w-5" />}
                  title="No dispatch records in queue"
                  description="Job invitations created via Available Now or intelligent matching will be logged here."
                />
              ) : (
                data.dispatches.map((dsp) => (
                  <Card key={dsp.dispatchId} className="bg-white" padding="sm">
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-charcoal">
                            Dispatch {dsp.dispatchId}
                          </span>
                          <Badge
                            tone={
                              dsp.status === 'ACCEPTED'
                                ? 'forest'
                                : dsp.status === 'DECLINED'
                                ? 'danger'
                                : dsp.status === 'PENDING'
                                ? 'terracotta'
                                : 'sand'
                            }
                          >
                            {dsp.status}
                          </Badge>
                          <Badge tone="forest">
                            Match Score {dsp.matchScore}%
                          </Badge>
                          <Badge tone="sand">
                            {dsp.priorityTier}
                          </Badge>
                        </div>
                        <p className="text-xs text-charcoal-muted">
                          Job ID: <code className="rounded bg-sand px-1">{dsp.jobId}</code> · Provider ID: <code className="rounded bg-sand px-1">{dsp.providerId}</code>
                        </p>
                        {dsp.declineReason && (
                          <p className="text-xs text-status-danger">
                            Decline Reason: {dsp.declineReason}
                          </p>
                        )}
                      </div>
                      <div className="text-right text-xs text-charcoal-muted">
                        <p className="flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          Expires: {dsp.expiresAt ? new Date(dsp.expiresAt).toLocaleTimeString() : 'N/A'}
                        </p>
                        <p className="mt-0.5 text-[11px]">
                          Sent: {new Date(dsp.sentAt).toLocaleTimeString()}
                        </p>
                      </div>
                    </div>
                  </Card>
                ))
              )}
            </div>
          )}

          {/* TAB 3: ALL MARKETPLACE JOBS */}
          {tab === 'jobs' && (
            <div className="space-y-3">
              {!data?.jobs.length ? (
                <EmptyState
                  title="No jobs posted yet"
                  description="Jobs submitted by households and businesses will appear here."
                />
              ) : (
                data.jobs.map((job) => (
                  <Card key={job.jobId} className="bg-white" padding="sm">
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-charcoal">
                            {job.jobCode}
                          </span>
                          <StageBadge stage={job.currentStage} />
                        </div>
                        <h3 className="mt-1 font-display text-sm font-bold text-charcoal">
                          {job.title}
                        </h3>
                        <p className="text-xs text-charcoal-muted">
                          {job.locationCity} · {job.pricingModel} ·{' '}
                          {formatCurrency(job.agreedAmount)}
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => navigate(`/admin/jobs/${job.jobId}`)}
                      >
                        Inspect Job
                      </Button>
                    </div>
                  </Card>
                ))
              )}
            </div>
          )}

          {/* TAB 4: USER GOVERNANCE */}
          {tab === 'users' && (
            <div className="space-y-4">
              <div className="max-w-sm">
                <Input
                  label="Search Users by Email or Role"
                  value={userFilter}
                  onChange={(e) => setUserFilter(e.target.value)}
                  placeholder="e.g. PROVIDER, @company.com"
                />
              </div>

              <div className="space-y-2.5">
                {filteredUsers.map((u) => (
                  <Card key={u.userId} className="bg-white" padding="sm">
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display text-sm font-bold text-charcoal">
                            {u.email}
                          </span>
                          <Badge tone="sand">{u.role}</Badge>
                          <Badge
                            tone={u.status === 'ACTIVE' ? 'forest' : 'danger'}
                          >
                            {u.status}
                          </Badge>
                        </div>
                        <p className="mt-1 text-xs text-charcoal-muted">
                          ID: {u.userId} · Referral: {u.myReferralCode}
                        </p>
                      </div>
                      {user?.role === 'ADMIN' && u.userId !== user.userId && (
                        <Button
                          variant={u.status === 'ACTIVE' ? 'danger' : 'trust'}
                          size="sm"
                          disabled={busy}
                          onClick={() =>
                            openUserStatusModal(
                              u.userId,
                              u.email,
                              u.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE'
                            )
                          }
                        >
                          {u.status === 'ACTIVE' ? 'Suspend' : 'Reactivate'}
                        </Button>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Verification Approval / Rejection Modal */}
      <Modal
        open={Boolean(verTargetId)}
        onClose={() => setVerTargetId('')}
        title={`${verDecision} Provider Verification`}
      >
        <form onSubmit={handleVerificationSubmit} className="space-y-4">
          <Input
            label="Mandatory Audit Review Notes"
            required
            value={verNotes}
            onChange={(e) => setVerNotes(e.target.value)}
            placeholder="Document checked / reason for decision"
          />
          <Button
            type="submit"
            variant={verDecision === 'APPROVED' ? 'trust' : 'danger'}
            fullWidth
            loading={busy}
          >
            Confirm {verDecision}
          </Button>
        </form>
      </Modal>

      {/* User Suspension / Reactivation Audited Modal */}
      <Modal
        open={userStatusModal.open}
        onClose={() =>
          setUserStatusModal((prev) => ({ ...prev, open: false, reason: '' }))
        }
        title={`${
          userStatusModal.nextStatus === 'SUSPENDED'
            ? 'Suspend Account Access'
            : 'Reactivate Account Access'
        }`}
      >
        <form onSubmit={handleConfirmUserStatus} className="space-y-4">
          <p className="text-sm leading-relaxed text-charcoal-muted">
            Target User:{' '}
            <strong className="text-charcoal">{userStatusModal.targetEmail}</strong>
            <br />
            New Account State:{' '}
            <strong
              className={
                userStatusModal.nextStatus === 'SUSPENDED'
                  ? 'text-status-danger'
                  : 'text-forest'
              }
            >
              {userStatusModal.nextStatus}
            </strong>
          </p>

          <Input
            label="Mandatory Audit Reason"
            required
            minLength={4}
            value={userStatusModal.reason}
            onChange={(e) =>
              setUserStatusModal((prev) => ({ ...prev, reason: e.target.value }))
            }
            placeholder="Enter justification for this account status change..."
            helperText="This reason is permanently recorded in the immutable Audit_Logs table."
          />

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() =>
                setUserStatusModal((prev) => ({
                  ...prev,
                  open: false,
                  reason: '',
                }))
              }
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant={
                userStatusModal.nextStatus === 'SUSPENDED' ? 'danger' : 'trust'
              }
              loading={busy}
            >
              Confirm Status Change
            </Button>
          </div>
        </form>
      </Modal>
    </WorkspaceLayout>
  );
};
