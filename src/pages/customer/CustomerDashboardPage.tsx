import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bookmark,
  Briefcase,
  Copy,
  CreditCard,
  PlusCircle,
  User,
  Zap,
} from 'lucide-react';
import { formatCurrency, PRICING_MODEL_DETAILS } from '../../config/constants';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { hiremeApi } from '../../services/apiClient';
import type { CustomerDashboardData } from '../../types/hireme';
import { WorkspaceLayout } from '../../components/layout/AppShell';
import {
  AvailableNowBadge,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Input,
  KpiMetricTile,
  SkeletonCard,
  StageBadge,
  VerificationBadge,
} from '../../components/ui/Primitives';

type CustomerTab = 'jobs' | 'saved' | 'payments' | 'profile';

export const CustomerDashboardPage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [tab, setTab] = useState<CustomerTab>('jobs');
  const [data, setData] = useState<CustomerDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Editable Profile State
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [primaryCity, setPrimaryCity] = useState('');
  const [defaultAddress, setDefaultAddress] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await hiremeApi.getCustomerDashboard();
      setData(res);
      if (res.profile) {
        setDisplayName(res.profile.displayName || '');
        setPhone(res.profile.phone || '');
        setPrimaryCity(res.profile.primaryCity || '');
        setDefaultAddress(res.profile.defaultAddress || '');
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load customer dashboard.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDashboard();
  }, []);

  const stats = useMemo(() => {
    const jobs = data?.jobs || [];
    const active = jobs.filter(
      (j) =>
        !['14_COMPLETED', '15_RATED_ARCHIVED', 'CANCELLED'].includes(
          j.currentStage
        )
    ).length;
    const completed = jobs.filter((j) =>
      ['14_COMPLETED', '15_RATED_ARCHIVED'].includes(j.currentStage)
    ).length;
    const verifiedSpend = (data?.transactions || [])
      .filter((t) => t.settlementStatus === 'VERIFIED')
      .reduce((s, t) => s + Number(t.grossAmount || 0), 0);

    return { active, completed, verifiedSpend };
  }, [data]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await hiremeApi.updateCustomerProfile({
        displayName,
        phone,
        primaryCity,
        defaultAddress,
      });
      await refreshUser();
      showToast('Profile Saved', 'Your household preferences were updated.', 'success');
    } catch (err) {
      showToast(
        'Save Failed',
        err instanceof Error ? err.message : 'Could not update profile.',
        'error'
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const referralUrl =
    typeof window !== 'undefined' && user
      ? `${window.location.origin}${window.location.pathname}#/register?ref=${user.myReferralCode}`
      : '';

  return (
    <WorkspaceLayout
      title="Customer Overview"
      subtitle="Post requirements, track all 15 job stages, and re-hire trusted professionals directly."
      primaryAction={
        <Button
          variant="primary"
          onClick={() => navigate('/customer/post-job')}
        >
          <PlusCircle className="h-4 w-4" />
          Post a Need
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
        <ErrorBanner message={error} onRetry={loadDashboard} />
      ) : (
        <div className="space-y-6">
          {/* KPIs */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <KpiMetricTile
              label="Active Requirements"
              value={stats.active}
              accent="terracotta"
            />
            <KpiMetricTile
              label="Completed Jobs"
              value={stats.completed}
              accent="forest"
            />
            <KpiMetricTile
              label="Saved Professionals"
              value={data?.savedPros.length || 0}
            />
            <KpiMetricTile
              label="Verified Spend"
              value={formatCurrency(stats.verifiedSpend)}
            />
          </div>

          {/* Tab Navigation */}
          <div className="flex flex-wrap gap-2 border-b border-sand-border pb-3">
            {[
              { id: 'jobs', label: `My Jobs (${data?.jobs.length || 0})`, icon: <Briefcase className="h-4 w-4" /> },
              { id: 'saved', label: `Saved Pros (${data?.savedPros.length || 0})`, icon: <Bookmark className="h-4 w-4" /> },
              { id: 'payments', label: `Payment Records (${data?.transactions.length || 0})`, icon: <CreditCard className="h-4 w-4" /> },
              { id: 'profile', label: 'Account & Referrals', icon: <User className="h-4 w-4" /> },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as CustomerTab)}
                className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg px-3.5 text-xs font-semibold transition-colors ${
                  tab === item.id
                    ? 'bg-charcoal text-ivory'
                    : 'bg-white text-charcoal-soft border border-sand-border hover:bg-sand'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </div>

          {/* TAB 1: JOBS */}
          {tab === 'jobs' && (
            <div className="space-y-3">
              {!data?.jobs.length ? (
                <EmptyState
                  icon={<Briefcase className="h-5 w-5" />}
                  title="No service requests posted yet"
                  description="Describe what you need, choose one of five pricing models, or trigger an urgent Available Now dispatch."
                  action={
                    <Button
                      variant="primary"
                      onClick={() => navigate('/customer/post-job')}
                    >
                      Post Your First Need
                    </Button>
                  }
                />
              ) : (
                data.jobs.map((job) => {
                  const isUrgent =
                    job.isUrgentAvailableNow === true ||
                    String(job.isUrgentAvailableNow).toUpperCase() === 'TRUE';
                  return (
                    <Card key={job.jobId} className="bg-white" padding="sm">
                      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-charcoal-muted">
                              {job.jobCode}
                            </span>
                            <StageBadge stage={job.currentStage} />
                            {isUrgent && (
                              <Badge tone="terracotta">
                                <Zap className="h-3 w-3" />
                                Available Now
                              </Badge>
                            )}
                          </div>
                          <h2 className="font-display text-base font-bold text-charcoal">
                            {job.title}
                          </h2>
                          <p className="text-xs text-charcoal-muted">
                            {job.locationCity} ·{' '}
                            {PRICING_MODEL_DETAILS[job.pricingModel]?.label ||
                              job.pricingModel}{' '}
                            {Number(job.agreedAmount) > 0 &&
                              `· ${formatCurrency(job.agreedAmount, job.currency)}`}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => navigate(`/customer/jobs/${job.jobId}`)}
                          >
                            Manage &amp; Track
                          </Button>
                        </div>
                      </div>
                    </Card>
                  );
                })
              )}
            </div>
          )}

          {/* TAB 2: SAVED PROFESSIONALS */}
          {tab === 'saved' && (
            <div>
              {!data?.savedPros.length ? (
                <EmptyState
                  icon={<Bookmark className="h-5 w-5" />}
                  title="No saved professionals yet"
                  description="Bookmark verified professionals from their QR Digital Profile for one-click direct repeat hiring."
                  action={
                    <Button variant="outline" onClick={() => navigate('/pros')}>
                      Browse Verified Pros
                    </Button>
                  }
                />
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {data.savedPros.map((pro) => (
                    <Card key={pro.providerId} className="bg-white" padding="sm">
                      <div className="flex flex-wrap gap-1.5">
                        <VerificationBadge status={pro.verificationBadgeStatus} />
                        <AvailableNowBadge active={pro.isAvailableNow} />
                      </div>
                      <h3 className="mt-2.5 font-display text-base font-bold text-charcoal">
                        {pro.displayName}
                      </h3>
                      <p className="text-xs text-charcoal-muted">{pro.headline}</p>
                      <div className="mt-4 flex gap-2">
                        <Link
                          to={`/pro/${pro.qrSlug}`}
                          className="inline-flex min-h-[38px] flex-1 items-center justify-center rounded-lg border border-sand-dark px-3 text-xs font-semibold text-charcoal hover:bg-sand"
                        >
                          QR Profile
                        </Link>
                        <Button
                          variant="primary"
                          size="sm"
                          className="flex-1"
                          onClick={() =>
                            navigate(
                              `/customer/post-job?directProviderId=${pro.providerId}`
                            )
                          }
                        >
                          Hire Direct
                        </Button>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: PAYMENT RECORDS */}
          {tab === 'payments' && (
            <div>
              {!data?.transactions.length ? (
                <EmptyState
                  icon={<CreditCard className="h-5 w-5" />}
                  title="No payment records yet"
                  description="Invoices and settlement references appear automatically once a job reaches Stage 12."
                />
              ) : (
                <div className="space-y-3">
                  {data.transactions.map((tx) => (
                    <Card key={tx.transactionId} className="bg-white" padding="sm">
                      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-charcoal">
                              {tx.invoiceNumber}
                            </span>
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
                            Ref: {tx.paymentMethodRef || 'Pending customer submission'} ·{' '}
                            {new Date(tx.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        <p className="font-display text-lg font-bold tabular-nums text-charcoal">
                          {formatCurrency(tx.grossAmount)}
                        </p>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: PROFILE & REFERRALS */}
          {tab === 'profile' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <Card className="bg-white lg:col-span-7">
                <h2 className="font-display text-lg font-bold text-charcoal">
                  Household Profile &amp; Default Location
                </h2>
                <form onSubmit={handleSaveProfile} className="mt-4 space-y-4">
                  <Input
                    label="Display Name"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                  />
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Input
                      label="Phone Number"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                    <Input
                      label="Primary City"
                      required
                      value={primaryCity}
                      onChange={(e) => setPrimaryCity(e.target.value)}
                    />
                  </div>
                  <Input
                    label="Default Service Address"
                    value={defaultAddress}
                    onChange={(e) => setDefaultAddress(e.target.value)}
                  />
                  <Button type="submit" variant="secondary" loading={savingProfile}>
                    Save Profile
                  </Button>
                </form>
              </Card>

              <Card className="bg-white lg:col-span-5">
                <h2 className="font-display text-lg font-bold text-charcoal">
                  Invite &amp; Referral Tracking
                </h2>
                <p className="mt-1 text-sm text-charcoal-muted">
                  Share your personal link with neighbors or tradespeople. All
                  registrations are tracked transparently.
                </p>
                <div className="mt-4 rounded-lg bg-sand p-3">
                  <p className="text-[11px] font-semibold uppercase text-charcoal-muted">
                    Your Referral Code
                  </p>
                  <p className="mt-0.5 font-mono text-base font-bold text-charcoal">
                    {user?.myReferralCode}
                  </p>
                </div>
                <Button
                  variant="outline"
                  fullWidth
                  className="mt-3"
                  onClick={() => {
                    void navigator.clipboard.writeText(referralUrl);
                    showToast('Copied', 'Referral invite link copied.', 'success');
                  }}
                >
                  <Copy className="h-4 w-4" />
                  Copy Invitation Link
                </Button>
                <p className="mt-4 text-xs text-charcoal-muted">
                  Referred signups recorded:{' '}
                  <strong className="tabular-nums text-charcoal">
                    {data?.referrals.length || 0}
                  </strong>
                </p>
              </Card>
            </div>
          )}
        </div>
      )}
    </WorkspaceLayout>
  );
};
