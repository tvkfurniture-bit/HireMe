import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  DollarSign,
  FolderTree,
  Play,
  Plus,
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
  ServiceCategory,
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
  PhotoFrame,
  Select,
  SkeletonCard,
  Textarea,
} from '../../components/ui/Primitives';

type GovernanceTab =
  | 'settlements'
  | 'rules'
  | 'categories'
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
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [growth, setGrowth] = useState<AdminGrowthData | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Settlement verification modal state (DEF-02 Resolution)
  const [settlementModal, setSettlementModal] = useState<{
    open: boolean;
    txId: string;
    invoiceNumber: string;
    grossAmount: number;
    reason: string;
  }>({
    open: false,
    txId: '',
    invoiceNumber: '',
    grossAmount: 0,
    reason: '',
  });

  // Subscription approval modal state (DEF-02 Resolution)
  const [subApprovalModal, setSubApprovalModal] = useState<{
    open: boolean;
    subId: string;
    planCode: string;
    priceAmount: number;
    reason: string;
  }>({
    open: false,
    subId: '',
    planCode: '',
    priceAmount: 0,
    reason: '',
  });

  // Commission rule form
  const [ruleCategory, setRuleCategory] = useState('ALL');
  const [ruleTier, setRuleTier] = useState('FREE');
  const [ruleModel, setRuleModel] = useState('ALL');
  const [ruleRate, setRuleRate] = useState('0.12');

  // Category management form state (DEF-03 Resolution)
  const [editingCategoryId, setEditingCategoryId] = useState('');
  const [catName, setCatName] = useState('');
  const [catSlug, setCatSlug] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catPhotoUrl, setCatPhotoUrl] = useState('');
  const [catCommissionRate, setCatCommissionRate] = useState('0.12');
  const [catPricingModels, setCatPricingModels] = useState('FIXED,HOURLY,QUOTATION');

  // Dispute modal
  const [activeTicketId, setActiveTicketId] = useState('');
  const [resNotes, setResNotes] = useState('');
  const [resumeStage, setResumeStage] = useState('');

  const isSuperAdmin = user?.role === 'ADMIN';

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [dashRes, marketRes] = await Promise.all([
        hiremeApi.adminGetDashboard(),
        hiremeApi.getPublicMarketplace({}),
      ]);
      setDash(dashRes);
      setCategories(marketRes.categories || []);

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

  const handleConfirmSettlementVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settlementModal.txId || !settlementModal.reason.trim()) {
      showToast('Validation Error', 'A mandatory audit verification note is required.', 'error');
      return;
    }
    setBusy(true);
    try {
      await hiremeApi.adminVerifySettlement(settlementModal.txId, settlementModal.reason.trim());
      showToast(
        'Settlement Verified',
        `Invoice ${settlementModal.invoiceNumber} verified and job marked completed.`,
        'success'
      );
      setSettlementModal((prev) => ({ ...prev, open: false, reason: '' }));
      await loadAll();
    } catch (err) {
      showToast(
        'Verification Error',
        err instanceof Error ? err.message : 'Failed to verify transaction.',
        'error'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmSubscriptionApproval = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subApprovalModal.subId || !subApprovalModal.reason.trim()) {
      showToast('Validation Error', 'Payment confirmation notes are required.', 'error');
      return;
    }
    setBusy(true);
    try {
      await hiremeApi.adminApproveSubscription(subApprovalModal.subId, subApprovalModal.reason.trim());
      showToast(
        'Subscription Activated',
        `Plan ${subApprovalModal.planCode} active and tier permissions synced.`,
        'success'
      );
      setSubApprovalModal((prev) => ({ ...prev, open: false, reason: '' }));
      await loadAll();
    } catch (err) {
      showToast(
        'Activation Failed',
        err instanceof Error ? err.message : 'Failed to activate subscription.',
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
        reason: 'Admin commission rules table update',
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
        err instanceof Error ? err.message : 'Commission rate must be strictly 0.10 to 0.15.',
        'error'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const rate = Number(catCommissionRate);
    if (!isFinite(rate) || rate < 0.10 || rate > 0.15) {
      showToast('Invalid Rate', 'Commission rate must remain between 10% and 15% (0.10–0.15).', 'error');
      return;
    }
    setBusy(true);
    try {
      await hiremeApi.adminSaveCategory({
        categoryId: editingCategoryId || undefined,
        name: catName.trim(),
        slug: catSlug.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        description: catDesc.trim(),
        photoUrl: catPhotoUrl.trim(),
        defaultCommissionRate: rate,
        supportedPricingModels: catPricingModels.trim(),
      });
      showToast(
        'Category Saved',
        `Category ${catName} configured in Service_Categories.`,
        'success'
      );
      setEditingCategoryId('');
      setCatName('');
      setCatSlug('');
      setCatDesc('');
      setCatPhotoUrl('');
      await loadAll();
    } catch (err) {
      showToast(
        'Category Save Failed',
        err instanceof Error ? err.message : 'Unable to update taxonomy.',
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
      showToast('Ticket Resolved', 'Dispute status updated and logged in Audit_Logs.', 'success');
      await loadAll();
    } catch (err) {
      showToast(
        'Resolution Error',
        err instanceof Error ? err.message : 'Failed to resolve dispute.',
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
        err instanceof Error ? err.message : 'Failed to execute automation trigger.',
        'error'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <WorkspaceLayout
      title="Finance, Taxonomy & Governance"
      subtitle="Human-approved financial reconciliation, 10%–15% commission rules, service taxonomy, automations, and audit logs."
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
              { id: 'categories', label: `Categories (${categories.length})`, icon: <FolderTree className="h-4 w-4" /> },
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
                    No ledger rows recorded yet.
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
                            {tx.paymentMethodRef || 'Pending submission'}
                          </p>
                        </div>
                        {isSuperAdmin &&
                          tx.settlementStatus !== 'VERIFIED' &&
                          tx.settlementStatus !== 'REFUNDED' && (
                            <Button
                              variant="trust"
                              size="sm"
                              disabled={busy}
                              onClick={() =>
                                setSettlementModal({
                                  open: true,
                                  txId: tx.transactionId,
                                  invoiceNumber: tx.invoiceNumber,
                                  grossAmount: Number(tx.grossAmount || 0),
                                  reason: `Payment verified against payment reference: ${tx.paymentMethodRef || 'Direct Transfer'}`,
                                })
                              }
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
                  Subscriptions &amp; Service Packages ({dash?.subscriptions.length || 0})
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
                          User ID: {sub.userId} · Price: {formatCurrency(sub.priceAmount)}
                        </p>
                      </div>
                      {isSuperAdmin && sub.status === 'PENDING_PAYMENT' && (
                        <Button
                          variant="trust"
                          size="sm"
                          disabled={busy}
                          onClick={() =>
                            setSubApprovalModal({
                              open: true,
                              subId: sub.subscriptionId,
                              planCode: sub.planCode,
                              priceAmount: Number(sub.priceAmount || 0),
                              reason: 'Subscription fee payment confirmed by admin',
                            })
                          }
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
                  Active Deterministic Rules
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

          {/* 3. CATEGORIES & TAXONOMY (DEF-03 Resolution) */}
          {tab === 'categories' && (
            <div className="space-y-6">
              {isSuperAdmin && (
                <Card className="bg-white">
                  <h2 className="font-display text-lg font-bold text-charcoal">
                    {editingCategoryId ? 'Edit Service Category' : 'Add New Service Category'}
                  </h2>
                  <form onSubmit={handleSaveCategory} className="mt-4 space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <Input
                        label="Category Name"
                        required
                        value={catName}
                        onChange={(e) => {
                          setCatName(e.target.value);
                          if (!editingCategoryId) {
                            setCatSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
                          }
                        }}
                        placeholder="e.g. Roofing & Guttering"
                      />
                      <Input
                        label="URL Slug"
                        required
                        value={catSlug}
                        onChange={(e) => setCatSlug(e.target.value)}
                        placeholder="e.g. roofing-guttering"
                      />
                      <Input
                        label="Default Commission Rate (0.10–0.15)"
                        type="number"
                        min="0.10"
                        max="0.15"
                        step="0.01"
                        required
                        value={catCommissionRate}
                        onChange={(e) => setCatCommissionRate(e.target.value)}
                      />
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <Input
                        label="Curated Professional Photography URL"
                        type="url"
                        value={catPhotoUrl}
                        onChange={(e) => setCatPhotoUrl(e.target.value)}
                        placeholder="https://images.unsplash.com/photo-..."
                      />
                      <Input
                        label="Supported Pricing Models (CSV)"
                        value={catPricingModels}
                        onChange={(e) => setCatPricingModels(e.target.value)}
                        placeholder="FIXED,HOURLY,DAILY,QUOTATION,NEGOTIATED"
                      />
                    </div>
                    <Textarea
                      label="Service Category Scope Guidance"
                      rows={2}
                      required
                      value={catDesc}
                      onChange={(e) => setCatDesc(e.target.value)}
                      placeholder="Explain typical requirements, safety expectations, and scope boundaries..."
                    />
                    <div className="flex justify-end gap-2">
                      {editingCategoryId && (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            setEditingCategoryId('');
                            setCatName('');
                            setCatSlug('');
                            setCatDesc('');
                            setCatPhotoUrl('');
                          }}
                        >
                          Cancel Edit
                        </Button>
                      )}
                      <Button type="submit" variant="primary" loading={busy}>
                        <Plus className="h-4 w-4" />
                        {editingCategoryId ? 'Update Category' : 'Create Category'}
                      </Button>
                    </div>
                  </form>
                </Card>
              )}

              <Card className="bg-white">
                <h2 className="font-display text-base font-bold text-charcoal">
                  Configured Service Categories ({categories.length})
                </h2>
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {categories.map((c) => (
                    <div
                      key={c.categoryId}
                      className="flex flex-col justify-between rounded-lg border border-sand-border bg-ivory p-3.5"
                    >
                      <div>
                        <PhotoFrame
                          src={c.photoUrl}
                          alt={c.name}
                          fallbackLabel={c.name}
                          aspectClass="aspect-[16/10]"
                        />
                        <div className="mt-3 flex items-center justify-between">
                          <h3 className="font-display text-sm font-bold text-charcoal">
                            {c.name}
                          </h3>
                          <Badge tone="forest">
                            {Math.round(Number(c.defaultCommissionRate) * 100)}% fee
                          </Badge>
                        </div>
                        <p className="mt-1 line-clamp-2 text-xs text-charcoal-muted">
                          {c.description}
                        </p>
                      </div>

                      {isSuperAdmin && (
                        <div className="mt-3 border-t border-sand-border pt-2 text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setEditingCategoryId(c.categoryId);
                              setCatName(c.name);
                              setCatSlug(c.slug);
                              setCatDesc(c.description);
                              setCatPhotoUrl(c.photoUrl);
                              setCatCommissionRate(String(c.defaultCommissionRate));
                              setCatPricingModels(c.supportedPricingModels);
                            }}
                          >
                            Edit Taxonomy
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          )}

          {/* 4. DISPUTES & SUPPORT TICKETS */}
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

          {/* 5. AUTOMATIONS & MANUAL BACKUP */}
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

          {/* 6. 60–90 DAY MEASURABLE GROWTH ANALYTICS */}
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

          {/* 7. IMMUTABLE AUDIT LOGS */}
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

      {/* Audited Settlement Verification Modal (DEF-02 Resolution) */}
      <Modal
        open={settlementModal.open}
        onClose={() => setSettlementModal((prev) => ({ ...prev, open: false }))}
        title="Verify Financial Settlement"
      >
        <form onSubmit={handleConfirmSettlementVerification} className="space-y-4">
          <p className="text-sm text-charcoal-muted">
            Invoice:{' '}
            <strong className="font-mono text-charcoal">
              {settlementModal.invoiceNumber}
            </strong>
            <br />
            Gross Value:{' '}
            <strong className="text-charcoal">
              {formatCurrency(settlementModal.grossAmount)}
            </strong>
          </p>

          <Input
            label="Mandatory Audit Verification Note"
            required
            minLength={4}
            value={settlementModal.reason}
            onChange={(e) =>
              setSettlementModal((prev) => ({ ...prev, reason: e.target.value }))
            }
            placeholder="e.g. Payment receipt verified against bank statement #..."
            helperText="Approving this will clear provider payouts and transition the linked job to Stage 14 Completed."
          />

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => setSettlementModal((prev) => ({ ...prev, open: false }))}
            >
              Cancel
            </Button>
            <Button type="submit" variant="trust" loading={busy}>
              Confirm Settlement
            </Button>
          </div>
        </form>
      </Modal>

      {/* Audited Subscription Activation Modal (DEF-02 Resolution) */}
      <Modal
        open={subApprovalModal.open}
        onClose={() => setSubApprovalModal((prev) => ({ ...prev, open: false }))}
        title="Activate Paid Subscription"
      >
        <form onSubmit={handleConfirmSubscriptionApproval} className="space-y-4">
          <p className="text-sm text-charcoal-muted">
            Plan Code:{' '}
            <strong className="text-charcoal">{subApprovalModal.planCode}</strong>
            <br />
            Fee Amount:{' '}
            <strong className="text-charcoal">
              {formatCurrency(subApprovalModal.priceAmount)}
            </strong>
          </p>

          <Input
            label="Payment Confirmation Note"
            required
            minLength={4}
            value={subApprovalModal.reason}
            onChange={(e) =>
              setSubApprovalModal((prev) => ({ ...prev, reason: e.target.value }))
            }
            placeholder="e.g. Wire transfer reference confirmed..."
          />

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => setSubApprovalModal((prev) => ({ ...prev, open: false }))}
            >
              Cancel
            </Button>
            <Button type="submit" variant="trust" loading={busy}>
              Activate Subscription
            </Button>
          </div>
        </form>
      </Modal>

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
