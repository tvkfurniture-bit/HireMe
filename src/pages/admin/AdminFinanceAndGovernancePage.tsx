import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  DollarSign,
  Play,
  Shield,
  TrendingUp,
} from 'lucide-react';
import { formatCurrency } from '../../config/constants';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { hiremeApi } from '../../services/apiClient';
import type {
  AdminDashboardData,
  AdminGrowthData,
  AuditLog,
} from '../../types/hireme';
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
  Select,
  SkeletonCard,
  Textarea,
} from '../../components/ui/Primitives';

type GovernanceTab =
  | 'settlements'
  | 'rules'
  | 'disputes'
  | 'automations'
  | 'growth'
  | 'audit';

export const AdminFinanceAndGovernancePage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [tab, setTab] = useState<GovernanceTab>('settlements');
  const [dash, setDash] = useState<AdminDashboardData | null>(null);
  const [growth, setGrowth] = useState<AdminGrowthData | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Commission rule form
  const [ruleCategory, setRuleCategory] = useState('ALL');
  const [ruleTier, setRuleTier] = useState('FREE');
  const [ruleModel, setRuleModel] = useState('ALL');
  const [ruleRate, setRuleRate] = useState('0.12');

  // Dispute modal
  const [activeTicketId, setActiveTicketId] = useState('');
  const [resNotes, setResNotes] = useState('');
  const [resumeStage, setResumeStage] = useState('');

  const isSuperAdmin = user?.role === 'ADMIN';

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const dashRes = await hiremeApi.adminGetDashboard();
      setDash(dashRes);
      if (isSuperAdmin) {
        const [grRes, audRes] = await Promise.all([
          hiremeApi.adminGetGrowthAnalytics(),
          hiremeApi.adminGetAuditLogs(),
        ]);
        setGrowth(grRes);
        setAuditLogs(audRes.logs || []);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load governance data.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, [isSuperAdmin]);

  const handleVerifyTx = async (txId: string) => {
    const reason = window.prompt(
      'Enter settlement verification reference / audit note:'
    );
    if (!reason || !reason.trim()) return;
    setBusy(true);
    try {
      await hiremeApi.adminVerifySettlement(txId, reason);
      showToast(
        'Settlement Verified',
        'Commission ledger reconciled and job completed.',
        'success'
      );
      await loadAll();
    } catch (err) {
      showToast(
        'Verification Error',
        err instanceof Error ? err.message : 'Failed.',
        'error'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleApproveSub = async (subId: string) => {
    const reason = window.prompt(
      'Enter payment confirmation note to activate subscription:'
    );
    if (!reason || !reason.trim()) return;
    setBusy(true);
    try {
      await hiremeApi.adminApproveSubscription(subId, reason);
      showToast('Subscription Activated', 'Plan tier synced.', 'success');
      await loadAll();
    } catch (err) {
      showToast(
        'Activation Failed',
        err instanceof Error ? err.message : 'Failed.',
        'error'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSaveRule = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await hiremeApi.adminSaveCommissionRule({
        categoryId: ruleCategory,
        subscriptionTier: ruleTier,
        pricingModel: ruleModel,
        commissionRate: Number(ruleRate),
        reason: 'Admin rule update',
      });
      showToast(
        'Commission Rule Saved',
        `Deterministic rate set to ${Math.round(Number(ruleRate) * 100)}%.`,
        'success'
      );
      await loadAll();
    } catch (err) {
      showToast(
        'Invalid Rule',
        err instanceof Error ? err.message : 'Must be 0.10 to 0.15.',
        'error'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleResolveDispute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicketId) return;
    setBusy(true);
    try {
      await hiremeApi.adminResolveDispute(
        activeTicketId,
        'RESOLVED',
        resNotes,
        resumeStage || undefined
      );
      setActiveTicketId('');
      setResNotes('');
      setResumeStage('');
      showToast('Ticket Resolved', 'Logged in Audit_Logs.', 'success');
      await loadAll();
    } catch (err) {
      showToast(
        'Resolution Error',
        err instanceof Error ? err.message : 'Failed.',
        'error'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleRunAutomation = async (name: string) => {
    setBusy(true);
    try {
      await hiremeApi.adminRunAutomation(name);
      showToast('Automation Executed', `${name} completed.`, 'success');
      await loadAll();
    } catch (err) {
      showToast(
        'Automation Error',
        err instanceof Error ? err.message : 'Failed.',
        'error'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <WorkspaceLayout
      title="Finance, Disputes & Governance"
      subtitle="Human-approved financial reconciliation, 10%–15% commission rules, automations, growth experiments, and immutable audit logs."
      primaryAction={
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate('/admin/dashboard')}
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Ops Home
        </Button>
      }
    >
      {loading ? (
        <SkeletonCard rows={5} />
      ) : error ? (
        <ErrorBanner message={error} onRetry={loadAll} />
      ) : (
        <div className="space-y-6">
          {/* Sub-navigation */}
          <div className="flex flex-wrap gap-2 border-b border-sand-border pb-3">
            {[
              { id: 'settlements', label: 'Settlements & Subs', icon: <DollarSign className="h-4 w-4" /> },
              { id: 'rules', label: 'Commission Rules', icon: <CheckCircle2 className="h-4 w-4" /> },
              { id: 'disputes', label: `Disputes & Support (${dash?.tickets.length || 0})`, icon: <AlertTriangle className="h-4 w-4" /> },
              ...(isSuperAdmin
                ? [
                    { id: 'automations', label: 'Automations & Backup', icon: <Activity className="h-4 w-4" /> },
                    { id: 'growth', label: 'Growth (60–90d)', icon: <TrendingUp className="h-4 w-4" /> },
                    { id: 'audit', label: 'Audit Logs', icon: <Shield className="h-4 w-4" /> },
                  ]
                : []),
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as GovernanceTab)}
                className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg px-3.5 text-xs font-semibold ${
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

          {/* 1. SETTLEMENTS & SUBSCRIPTIONS */}
          {tab === 'settlements' && (
            <div className="space-y-6">
              <Card className="bg-white">
                <h2 className="font-display text-lg font-bold text-charcoal">
                  Transactions Ledger ({dash?.transactions.length || 0})
                </h2>
                {!dash?.transactions.length ? (
                  <p className="mt-2 text-sm text-charcoal-muted">
                    No ledger rows yet.
                  </p>
                ) : (
                  <div className="mt-4 space-y-2.5">
                    {dash.transactions.map((tx) => (
                      <div
                        key={tx.transactionId}
                        className="flex flex-col justify-between gap-3 rounded-lg border border-sand-border bg-ivory p-3.5 sm:flex-row sm:items-center"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold text-charcoal">
                              {tx.invoiceNumber}
                            </span>
                            <Badge tone="sand">{tx.transactionType}</Badge>
                            <Badge
                              tone={
                                tx.settlementStatus === 'VERIFIED'
                                  ? 'forest'
                                  : tx.settlementStatus === 'DISPUTED_HOLD'
                                  ? 'danger'
                                  : 'terracotta'
                              }
                            >
                              {tx.settlementStatus}
                            </Badge>
                          </div>
                          <p className="mt-1 text-xs text-charcoal-muted">
                            Gross: {formatCurrency(tx.grossAmount)} · Commission:{' '}
                            {formatCurrency(tx.commissionAmount)} · Net Pro:{' '}
                            {formatCurrency(tx.netProviderPayout)} · Ref:{' '}
                            {tx.paymentMethodRef || 'None'}
                          </p>
                        </div>
                        {isSuperAdmin &&
                          tx.settlementStatus !== 'VERIFIED' &&
                          tx.settlementStatus !== 'REFUNDED' && (
                            <Button
                              variant="trust"
                              size="sm"
                              disabled={busy}
                              onClick={() => void handleVerifyTx(tx.transactionId)}
                            >
                              Verify &amp; Clear
                            </Button>
                          )}
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card className="bg-white">
                <h2 className="font-display text-lg font-bold text-charcoal">
                  Subscriptions ({dash?.subscriptions.length || 0})
                </h2>
                <div className="mt-4 space-y-2.5">
                  {(dash?.subscriptions || []).map((sub) => (
                    <div
                      key={sub.subscriptionId}
                      className="flex flex-col justify-between gap-3 rounded-lg border border-sand-border bg-ivory p-3.5 sm:flex-row sm:items-center"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-display text-sm font-bold text-charcoal">
                            {sub.planCode}
                          </span>
                          <Badge
                            tone={sub.status === 'ACTIVE' ? 'forest' : 'terracotta'}
                          >
                            {sub.status}
                          </Badge>
                        </div>
                        <p className="mt-1 text-xs text-charcoal-muted">
                          User: {sub.userId} · Fee: {formatCurrency(sub.priceAmount)}
                        </p>
                      </div>
                      {isSuperAdmin && sub.status === 'PENDING_PAYMENT' && (
                        <Button
                          variant="trust"
                          size="sm"
                          disabled={busy}
                          onClick={() => void handleApproveSub(sub.subscriptionId)}
                        >
                          Activate Plan
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          )}

          {/* 2. COMMISSION RULES */}
          {tab === 'rules' && (
            <div className="space-y-6">
              {isSuperAdmin && (
                <Card className="bg-white">
                  <h2 className="font-display text-lg font-bold text-charcoal">
                    Add / Update Commission Rule (Strictly 10%–15%)
                  </h2>
                  <form
                    onSubmit={handleSaveRule}
                    className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-5 sm:items-end"
                  >
                    <Input
                      label="Category ID"
                      value={ruleCategory}
                      onChange={(e) => setRuleCategory(e.target.value)}
                    />
                    <Select
                      label="Provider Tier"
                      value={ruleTier}
                      onChange={(e) => setRuleTier(e.target.value)}
                      options={[
                        { value: 'FREE', label: 'FREE' },
                        { value: 'PRO', label: 'PRO' },
                        { value: 'ENTERPRISE', label: 'ENTERPRISE' },
                        { value: 'ALL', label: 'ALL' },
                      ]}
                    />
                    <Select
                      label="Pricing Model"
                      value={ruleModel}
                      onChange={(e) => setRuleModel(e.target.value)}
                      options={[
                        { value: 'ALL', label: 'ALL' },
                        { value: 'FIXED', label: 'FIXED' },
                        { value: 'HOURLY', label: 'HOURLY' },
                        { value: 'DAILY', label: 'DAILY' },
                        { value: 'QUOTATION', label: 'QUOTATION' },
                        { value: 'NEGOTIATED', label: 'NEGOTIATED' },
                      ]}
                    />
                    <Input
                      label="Rate (0.10 – 0.15)"
                      type="number"
                      min="0.10"
                      max="0.15"
                      step="0.01"
                      value={ruleRate}
                      onChange={(e) => setRuleRate(e.target.value)}
                    />
                    <Button type="submit" variant="primary" loading={busy}>
                      Save Rule
                    </Button>
                  </form>
                </Card>
              )}

              <Card className="bg-white">
                <h2 className="font-display text-base font-bold text-charcoal">
                  Active Commission Rules
                </h2>
                <div className="mt-3 space-y-2">
                  {(dash?.commissionRules || []).map((r) => (
                    <div
                      key={r.ruleId}
                      className="flex items-center justify-between rounded-lg bg-ivory px-3.5 py-2.5 text-xs"
                    >
                      <span>
                        Category: <strong>{r.categoryId}</strong> · Tier:{' '}
                        <strong>{r.subscriptionTier}</strong> · Model:{' '}
                        <strong>{r.pricingModel}</strong>
                      </span>
                      <Badge tone="forest">
                        {Math.round(Number(r.commissionRate) * 100)}%
                      </Badge>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          )}

          {/* 3. DISPUTES & SUPPORT TICKETS */}
          {tab === 'disputes' && (
            <div className="space-y-3">
              {!dash?.tickets.length ? (
                <EmptyState
                  title="No open disputes or support tickets"
                  description="Customer and professional support enquiries and job disputes appear here."
                />
              ) : (
                dash.tickets.map((tkt) => (
                  <Card key={tkt.ticketId} className="bg-white" padding="sm">
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge
                            tone={
                              tkt.ticketType === 'DISPUTE' ? 'danger' : 'sand'
                            }
                          >
                            {tkt.ticketType}
                          </Badge>
                          <Badge
                            tone={tkt.status === 'RESOLVED' ? 'forest' : 'terracotta'}
                          >
                            {tkt.status}
                          </Badge>
                        </div>
                        <h3 className="mt-1 font-display text-sm font-bold text-charcoal">
                          {tkt.subject}
                        </h3>
                        <p className="mt-0.5 text-xs text-charcoal-muted">
                          {tkt.description}
                        </p>
                      </div>
                      {tkt.status !== 'RESOLVED' && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setActiveTicketId(tkt.ticketId)}
                        >
                          Resolve Ticket
                        </Button>
                      )}
                    </div>
                  </Card>
                ))
              )}
            </div>
          )}

          {/* 4. AUTOMATIONS & MANUAL BACKUP */}
          {tab === 'automations' && isSuperAdmin && (
            <div className="space-y-6">
              <Card className="bg-white">
                <h2 className="font-display text-lg font-bold text-charcoal">
                  Manual Automation &amp; Backup Controls
                </h2>
                <div className="mt-4 flex flex-wrap gap-2.5">
                  {[
                    'DAILY_DATABASE_BACKUP',
                    'DISPATCH_CASCADE_ESCALATOR',
                    'RECURRING_WORK_ORDER_SPAWNER',
                    'DAILY_REMINDERS_AND_HYGIENE',
                    'SUB_AND_VERIFICATION_GUARD',
                  ].map((name) => (
                    <Button
                      key={name}
                      variant="outline"
                      size="sm"
                      disabled={busy}
                      onClick={() => void handleRunAutomation(name)}
                    >
                      <Play className="h-3.5 w-3.5 text-forest" />
                      Run {name}
                    </Button>
                  ))}
                </div>
              </Card>

              <Card className="bg-white">
                <h2 className="font-display text-base font-bold text-charcoal">
                  Recent Automation Execution Logs
                </h2>
                <div className="mt-3 space-y-2">
                  {(dash?.automationLogs || []).map((log) => (
                    <div
                      key={log.autoLogId}
                      className="flex flex-col justify-between gap-1 rounded-lg bg-ivory px-3.5 py-2.5 text-xs sm:flex-row sm:items-center"
                    >
                      <div>
                        <span className="font-semibold text-charcoal">
                          {log.automationName}
                        </span>{' '}
                        <Badge
                          tone={log.status === 'SUCCESS' ? 'forest' : 'danger'}
                        >
                          {log.status}
                        </Badge>{' '}
                        <span className="text-charcoal-muted">
                          ({log.recordsProcessed} records · {log.durationMs}ms)
                        </span>
                        {log.errorDetail && (
                          <p className="mt-0.5 text-status-danger">
                            {log.errorDetail}
                          </p>
                        )}
                      </div>
                      <span className="tabular-nums text-charcoal-muted">
                        {new Date(log.executedAt).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          )}

          {/* 5. 60–90 DAY MEASURABLE GROWTH ANALYTICS */}
          {tab === 'growth' && isSuperAdmin && growth && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
                <KpiMetricTile
                  label="Referrals Registered"
                  value={growth.experiments.totalReferralsRegistered}
                />
                <KpiMetricTile
                  label="Referrals Converted (1st Job)"
                  value={growth.experiments.referralsConvertedFirstJob}
                  accent="forest"
                />
                <KpiMetricTile
                  label="Direct QR Profile Hires"
                  value={growth.experiments.directQrHireInvites}
                  accent="terracotta"
                />
                <KpiMetricTile
                  label="Dispatch Acceptance Rate"
                  value={`${growth.experiments.dispatchAcceptanceRatePct}%`}
                />
                <KpiMetricTile
                  label="Quote-to-Booking Conversion"
                  value={`${growth.experiments.quoteToAcceptedPct}%`}
                />
                <KpiMetricTile
                  label="Completed Jobs"
                  value={growth.experiments.jobCompletionCount}
                  accent="forest"
                />
              </div>
            </div>
          )}

          {/* 6. IMMUTABLE AUDIT LOGS */}
          {tab === 'audit' && isSuperAdmin && (
            <Card className="bg-white">
              <h2 className="font-display text-lg font-bold text-charcoal">
                Immutable Security &amp; Admin Audit Trail
              </h2>
              <div className="mt-4 space-y-2">
                {auditLogs.map((a) => (
                  <div
                    key={a.auditId}
                    className="rounded-lg border border-sand-border bg-ivory p-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-charcoal">
                        {a.actionType} · {a.targetEntity} ({a.targetId})
                      </span>
                      <span className="tabular-nums text-charcoal-muted">
                        {new Date(a.timestamp).toLocaleString()}
                      </span>
                    </div>
                    <p className="mt-1 text-charcoal-muted">
                      Actor: {a.actorUserId} ({a.actorRole}) · Reason:{' '}
                      {a.reason || '—'}
                    </p>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}

      {/* Resolve Dispute Modal */}
      <Modal
        open={Boolean(activeTicketId)}
        onClose={() => setActiveTicketId('')}
        title="Resolve Support Ticket or Dispute"
      >
        <form onSubmit={handleResolveDispute} className="space-y-4">
          <Textarea
            label="Resolution Notes (Audited)"
            rows={3}
            required
            value={resNotes}
            onChange={(e) => setResNotes(e.target.value)}
          />
          <Select
            label="If Linked Job Is Disputed, Resume To Stage (Optional)"
            value={resumeStage}
            onChange={(e) => setResumeStage(e.target.value)}
            options={[
              { value: '', label: 'Do not alter job stage' },
              { value: '09_WORK_IN_PROGRESS', label: '09_WORK_IN_PROGRESS' },
              { value: '12_PAYMENT_PENDING', label: '12_PAYMENT_PENDING' },
              { value: 'CANCELLED', label: 'CANCELLED' },
            ]}
          />
          <Button type="submit" variant="trust" fullWidth loading={busy}>
            Confirm Resolution
          </Button>
        </form>
      </Modal>
    </WorkspaceLayout>
  );
};
