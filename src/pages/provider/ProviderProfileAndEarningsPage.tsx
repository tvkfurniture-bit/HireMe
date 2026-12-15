import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  FileText,
  Plus,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  formatCurrency,
  PLATFORM_PLANS,
  PRICING_MODEL_DETAILS,
} from '../../config/constants';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  hiremeApi,
  readValidatedFileAsBase64,
} from '../../services/apiClient';
import type {
  PricingModel,
  ProviderDashboardData,
  ProviderEarningsData,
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
  PhotoFrame,
  Select,
  SkeletonCard,
  Textarea,
  VerificationBadge,
} from '../../components/ui/Primitives';
import { QrProfileCard } from '../../components/ui/QrCodeGenerator';

/* ============================================================================
 * 1. PROFILE, PORTFOLIO, VERIFICATION & QR STUDIO (/pro-portal/profile-builder)
 * ========================================================================== */
export const ProviderProfileBuilderPage: React.FC = () => {
  const { refreshUser } = useAuth();
  const { showToast } = useToast();

  const [data, setData] = useState<ProviderDashboardData | null>(null);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // Profile fields
  const [displayName, setDisplayName] = useState('');
  const [headline, setHeadline] = useState('');
  const [bio, setBio] = useState('');
  const [yearsExperience, setYearsExperience] = useState('1');
  const [areasText, setAreasText] = useState('');
  const [primaryCategoryId, setPrimaryCategoryId] = useState('cat_plumbing');

  // New Service Offering
  const [srvTitle, setSrvTitle] = useState('');
  const [srvDesc, setSrvDesc] = useState('');
  const [srvModel, setSrvModel] = useState<PricingModel>('FIXED');
  const [srvPrice, setSrvPrice] = useState('');
  const [srvUnit, setSrvUnit] = useState('per job');

  // Portfolio item
  const [portTitle, setPortTitle] = useState('');
  const [portDesc, setPortDesc] = useState('');
  const [portFile, setPortFile] = useState<{
    fileBase64: string;
    fileName: string;
    mimeType: string;
  } | null>(null);

  // Verification doc
  const [docType, setDocType] = useState('TRADE_LICENSE');
  const [docNumber, setDocNumber] = useState('');
  const [docExpiry, setDocExpiry] = useState('');
  const [verFile, setVerFile] = useState<{
    fileBase64: string;
    fileName: string;
    mimeType: string;
  } | null>(null);

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [proRes, marketRes] = await Promise.all([
        hiremeApi.getProviderDashboard(),
        hiremeApi.getPublicMarketplace({}),
      ]);
      setData(proRes);
      setCategories(marketRes.categories || []);
      if (proRes.profile) {
        setDisplayName(proRes.profile.displayName || '');
        setHeadline(proRes.profile.headline || '');
        setBio(proRes.profile.bio || '');
        setYearsExperience(String(proRes.profile.yearsExperience || 1));
        setPrimaryCategoryId(proRes.profile.primaryCategoryId || 'cat_plumbing');
        try {
          const parsedAreas = JSON.parse(
            proRes.profile.serviceAreasJson || '[]'
          ) as string[];
          setAreasText(parsedAreas.join(', '));
        } catch {
          setAreasText('');
        }
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load profile builder.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await hiremeApi.updateProviderProfile({
        displayName,
        headline,
        bio,
        primaryCategoryId,
        yearsExperience: Number(yearsExperience) || 1,
        serviceAreas: areasText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      await refreshUser();
      await loadAll();
      showToast('Profile Updated', 'Public QR profile synced.', 'success');
    } catch (err) {
      showToast(
        'Save Failed',
        err instanceof Error ? err.message : 'Unable to save.',
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleAiPolishBio = async () => {
    if (!bio.trim() && !headline.trim()) {
      showToast('Add brief notes', 'Enter a few skill notes first.', 'info');
      return;
    }
    setSaving(true);
    try {
      const res = await hiremeApi.runAiAssistant(
        'PRO_BIO',
        `${headline}. ${yearsExperience} years experience. Areas: ${areasText}. Notes: ${bio}`
      );
      setBio(res.output);
      showToast('Bio Polished', `Generated via ${res.mode}.`, 'success');
    } catch (err) {
      showToast(
        'Assistant Error',
        err instanceof Error ? err.message : 'Unavailable.',
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleAddService = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await hiremeApi.updateProviderProfile({
        serviceItem: {
          categoryId: primaryCategoryId,
          title: srvTitle,
          description: srvDesc,
          pricingModel: srvModel,
          basePrice: Number(srvPrice) || 0,
          minUnitLabel: srvUnit,
        },
      });
      setSrvTitle('');
      setSrvDesc('');
      setSrvPrice('');
      showToast('Service Added', 'Visible on your QR Digital Profile.', 'success');
      await loadAll();
    } catch (err) {
      showToast(
        'Service Error',
        err instanceof Error ? err.message : 'Could not add service.',
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleUploadPortfolio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!portFile) {
      showToast('Image Required', 'Select an image (max 3 MB).', 'error');
      return;
    }
    setSaving(true);
    try {
      await hiremeApi.addPortfolioItem({
        title: portTitle,
        description: portDesc,
        categoryId: primaryCategoryId,
        ...portFile,
      });
      setPortTitle('');
      setPortDesc('');
      setPortFile(null);
      showToast('Portfolio Added', 'Saved to Google Drive.', 'success');
      await loadAll();
    } catch (err) {
      showToast(
        'Upload Failed',
        err instanceof Error ? err.message : 'Could not upload sample.',
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verFile) {
      showToast('Document Required', 'Attach an ID or license file.', 'error');
      return;
    }
    setSaving(true);
    try {
      await hiremeApi.submitVerificationDoc({
        docType,
        docNumber: docNumber,
        expiryDate: docExpiry,
        ...verFile,
      });
      setDocNumber('');
      setDocExpiry('');
      setVerFile(null);
      showToast(
        'Verification Submitted',
        'Queued for Operations review.',
        'success'
      );
      await loadAll();
    } catch (err) {
      showToast(
        'Submission Error',
        err instanceof Error ? err.message : 'Could not submit document.',
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <WorkspaceLayout
      title="Profile, Portfolio & QR Studio"
      subtitle="Build your portable digital identity, configure 5-model rate cards, and verify your trade credentials."
    >
      {loading ? (
        <div className="space-y-4">
          <SkeletonCard rows={5} />
          <SkeletonCard rows={4} />
        </div>
      ) : error ? (
        <ErrorBanner message={error} onRetry={loadAll} />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* LEFT 8 COLS */}
          <div className="space-y-6 lg:col-span-8">
            {/* Identity & Bio */}
            <Card className="bg-white">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-charcoal">
                  1. Professional Identity
                </h2>
                {data?.profile && (
                  <VerificationBadge
                    status={data.profile.verificationBadgeStatus}
                  />
                )}
              </div>
              <form onSubmit={handleSaveProfile} className="mt-4 space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Input
                    label="Display / Business Name"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                  />
                  <Input
                    label="Professional Headline"
                    required
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <Select
                    label="Primary Category"
                    value={primaryCategoryId}
                    onChange={(e) => setPrimaryCategoryId(e.target.value)}
                    options={
                      categories.length > 0
                        ? categories.map((c) => ({
                            value: c.categoryId,
                            label: c.name,
                          }))
                        : [{ value: 'cat_plumbing', label: 'Plumbing & Pipework' }]
                    }
                  />
                  <Input
                    label="Years Experience"
                    type="number"
                    min="0"
                    max="60"
                    value={yearsExperience}
                    onChange={(e) => setYearsExperience(e.target.value)}
                  />
                  <Input
                    label="Service Areas (Comma-separated)"
                    value={areasText}
                    onChange={(e) => setAreasText(e.target.value)}
                    placeholder="Austin, Round Rock"
                  />
                </div>
                <Textarea
                  label="Bio & Experience Summary"
                  rows={4}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                />
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    loading={saving}
                    onClick={handleAiPolishBio}
                  >
                    <Sparkles className="h-4 w-4 text-terracotta-dark" />
                    Polish Bio
                  </Button>
                  <Button type="submit" variant="primary" loading={saving}>
                    Save Profile
                  </Button>
                </div>
              </form>
            </Card>

            {/* 5-Model Rate Card / Service Catalog */}
            <Card className="bg-white">
              <h2 className="font-display text-lg font-bold text-charcoal">
                2. Service Catalogue &amp; Pricing Models ({data?.services.length || 0})
              </h2>
              {data?.services && data.services.length > 0 && (
                <div className="mt-3 space-y-2">
                  {data.services.map((s) => (
                    <div
                      key={s.serviceId}
                      className="flex items-center justify-between rounded-lg bg-ivory px-3.5 py-2.5 text-sm"
                    >
                      <div>
                        <span className="font-bold text-charcoal">{s.title}</span>{' '}
                        <Badge tone="sand">{s.pricingModel}</Badge>
                      </div>
                      <span className="font-display font-bold tabular-nums text-charcoal">
                        {Number(s.basePrice) > 0
                          ? `${formatCurrency(s.basePrice)} (${s.minUnitLabel})`
                          : 'Quote Based'}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <form
                onSubmit={handleAddService}
                className="mt-4 space-y-3 border-t border-sand pt-4"
              >
                <p className="text-xs font-semibold uppercase tracking-wider text-charcoal-muted">
                  Add Service Offering
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Input
                    label="Service Title"
                    required
                    value={srvTitle}
                    onChange={(e) => setSrvTitle(e.target.value)}
                    placeholder="e.g. Emergency Leak Diagnostics"
                  />
                  <Select
                    label="Pricing Model"
                    value={srvModel}
                    onChange={(e) => setSrvModel(e.target.value as PricingModel)}
                    options={Object.values(PRICING_MODEL_DETAILS).map((p) => ({
                      value: p.code,
                      label: p.label,
                    }))}
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Input
                    label="Base Price (USD, 0 if Quote)"
                    type="number"
                    min="0"
                    step="0.01"
                    value={srvPrice}
                    onChange={(e) => setSrvPrice(e.target.value)}
                  />
                  <Input
                    label="Unit Label"
                    value={srvUnit}
                    onChange={(e) => setSrvUnit(e.target.value)}
                    placeholder="per hour / per day / per job"
                  />
                </div>
                <Input
                  label="Short Scope Description"
                  value={srvDesc}
                  onChange={(e) => setSrvDesc(e.target.value)}
                />
                <Button type="submit" variant="secondary" size="sm" loading={saving}>
                  <Plus className="h-4 w-4" />
                  Add to Rate Card
                </Button>
              </form>
            </Card>

            {/* Portfolio Uploader */}
            <Card className="bg-white">
              <h2 className="font-display text-lg font-bold text-charcoal">
                3. Portfolio Samples ({data?.portfolio.length || 0}/12)
              </h2>
              {data?.portfolio && data.portfolio.length > 0 && (
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {data.portfolio.map((item) => (
                    <div key={item.portfolioId} className="space-y-1">
                      <PhotoFrame
                        src={item.imageUrl}
                        alt={item.title}
                        fallbackLabel={item.title}
                      />
                      <p className="truncate text-xs font-semibold text-charcoal">
                        {item.title}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              <form
                onSubmit={handleUploadPortfolio}
                className="mt-4 space-y-3 border-t border-sand pt-4"
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Input
                    label="Project Title"
                    required
                    value={portTitle}
                    onChange={(e) => setPortTitle(e.target.value)}
                    placeholder="Copper Manifold Replacement"
                  />
                  <Input
                    label="Caption"
                    value={portDesc}
                    onChange={(e) => setPortDesc(e.target.value)}
                  />
                </div>
                <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-sand-dark bg-ivory px-4 py-3 text-xs font-medium text-charcoal hover:bg-sand">
                  <Upload className="h-4 w-4 text-terracotta-dark" />
                  <span>
                    {portFile
                      ? portFile.fileName
                      : 'Choose Work Photo (JPEG/PNG/WEBP, max 3 MB)'}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      try {
                        setPortFile(await readValidatedFileAsBase64(f));
                      } catch (err) {
                        showToast(
                          'File Error',
                          err instanceof Error ? err.message : 'Rejected.',
                          'error'
                        );
                      }
                    }}
                  />
                </label>
                <Button type="submit" variant="outline" size="sm" loading={saving}>
                  Upload Portfolio Sample
                </Button>
              </form>
            </Card>

            {/* Verification Credentials */}
            <Card className="bg-white">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-forest" />
                <h2 className="font-display text-lg font-bold text-charcoal">
                  4. Verification &amp; Badges
                </h2>
              </div>
              {data?.verifications && data.verifications.length > 0 && (
                <div className="mt-3 space-y-2">
                  {data.verifications.map((v) => (
                    <div
                      key={v.verificationId}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-ivory px-3.5 py-2.5 text-xs"
                    >
                      <span className="font-semibold text-charcoal">
                        {v.docType} ({v.docNumberMasked})
                      </span>
                      <Badge
                        tone={
                          v.status === 'APPROVED'
                            ? 'forest'
                            : v.status === 'REJECTED'
                            ? 'danger'
                            : 'terracotta'
                        }
                      >
                        {v.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}

              <form
                onSubmit={handleSubmitVerification}
                className="mt-4 space-y-3 border-t border-sand pt-4"
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <Select
                    label="Credential Type"
                    value={docType}
                    onChange={(e) => setDocType(e.target.value)}
                    options={[
                      { value: 'GOV_ID', label: 'Government ID' },
                      { value: 'TRADE_LICENSE', label: 'Trade License' },
                      { value: 'INSURANCE', label: 'Liability Insurance' },
                      { value: 'CERTIFICATION', label: 'Technical Certification' },
                    ]}
                  />
                  <Input
                    label="Document / License #"
                    required
                    value={docNumber}
                    onChange={(e) => setDocNumber(e.target.value)}
                  />
                  <Input
                    label="Expiry Date (Optional)"
                    type="date"
                    value={docExpiry}
                    onChange={(e) => setDocExpiry(e.target.value)}
                  />
                </div>
                <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-sand-dark bg-ivory px-4 py-3 text-xs font-medium text-charcoal hover:bg-sand">
                  <FileText className="h-4 w-4 text-forest" />
                  <span>
                    {verFile
                      ? verFile.fileName
                      : 'Upload Private Verification Document (PDF/JPEG/PNG, max 3 MB)'}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,application/pdf"
                    className="sr-only"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      try {
                        setVerFile(await readValidatedFileAsBase64(f));
                      } catch (err) {
                        showToast(
                          'File Error',
                          err instanceof Error ? err.message : 'Rejected.',
                          'error'
                        );
                      }
                    }}
                  />
                </label>
                <Button type="submit" variant="trust" size="sm" loading={saving}>
                  Submit for Admin Verification
                </Button>
              </form>
            </Card>
          </div>

          {/* RIGHT 4 COLS: LIVE QR CODE CARD */}
          <div className="lg:col-span-4">
            {data?.profile && (
              <QrProfileCard
                qrSlug={data.profile.qrSlug}
                displayName={data.profile.displayName}
                headline={data.profile.headline}
                isVerified={
                  data.profile.verificationBadgeStatus === 'VERIFIED'
                }
              />
            )}
          </div>
        </div>
      )}
    </WorkspaceLayout>
  );
};

/* ============================================================================
 * 2. EARNINGS, COMMISSIONS & PRO SUBSCRIPTIONS (/pro-portal/earnings)
 * ========================================================================== */
export const ProviderEarningsPage: React.FC = () => {
  const { showToast } = useToast();
  const [earnings, setEarnings] = useState<ProviderEarningsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [planCode, setPlanCode] = useState('PRO_MONTHLY');
  const [payRef, setPayRef] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadEarnings = async () => {
    setLoading(true);
    setError('');
    try {
      setEarnings(await hiremeApi.getProviderEarnings());
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load earnings ledger.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadEarnings();
  }, []);

  const handleRequestUpgrade = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await hiremeApi.requestSubscription(planCode, payRef);
      setPayRef('');
      showToast(
        'Upgrade Submitted',
        'Subscription queued for Admin payment verification.',
        'success'
      );
      await loadEarnings();
    } catch (err) {
      showToast(
        'Upgrade Error',
        err instanceof Error ? err.message : 'Failed.',
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const proPlans = PLATFORM_PLANS.filter((p) => p.code.startsWith('PRO_'));

  return (
    <WorkspaceLayout
      title="Earnings & Commission Statements"
      subtitle="Transparent gross job amounts, 10%–15% commission deductions, net payouts, and Pro tier subscriptions."
    >
      {loading ? (
        <SkeletonCard rows={5} />
      ) : error ? (
        <ErrorBanner message={error} onRetry={loadEarnings} />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <KpiMetricTile
              label="Total Gross Billed"
              value={formatCurrency(earnings?.summary.totalGross || 0)}
            />
            <KpiMetricTile
              label="Total Platform Commission"
              value={formatCurrency(earnings?.summary.totalCommission || 0)}
            />
            <KpiMetricTile
              label="Verified Net Payouts"
              value={formatCurrency(earnings?.summary.totalNetVerified || 0)}
              accent="forest"
            />
            <KpiMetricTile
              label="Pending Settlement"
              value={formatCurrency(earnings?.summary.totalPending || 0)}
              accent="terracotta"
            />
          </div>

          <Card className="bg-white">
            <h2 className="font-display text-lg font-bold text-charcoal">
              Commission &amp; Payout Ledger
            </h2>
            {!earnings?.transactions.length ? (
              <div className="mt-4">
                <EmptyState
                  title="No completed settlement entries yet"
                  description="Payout statements appear here deterministically when jobs reach Stage 12 Payment Pending."
                />
              </div>
            ) : (
              <div className="mt-4 space-y-2.5">
                {earnings.transactions.map((tx) => (
                  <div
                    key={tx.transactionId}
                    className="flex flex-col justify-between gap-2 rounded-lg border border-sand-border bg-ivory p-3.5 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-charcoal">
                          {tx.invoiceNumber}
                        </span>
                        <Badge
                          tone={
                            tx.settlementStatus === 'VERIFIED'
                              ? 'forest'
                              : 'terracotta'
                          }
                        >
                          {tx.settlementStatus}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-charcoal-muted">
                        Gross {formatCurrency(tx.grossAmount)} · Commission (
                        {Math.round(Number(tx.commissionRate) * 100)}%): -
                        {formatCurrency(tx.commissionAmount)}
                      </p>
                    </div>
                    <p className="font-display text-base font-bold tabular-nums text-forest">
                      Net {formatCurrency(tx.netProviderPayout)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="bg-white">
            <h2 className="font-display text-lg font-bold text-charcoal">
              Pro Subscription &amp; Lower Commission Tiers
            </h2>
            <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {proPlans.map((p) => (
                <div
                  key={p.code}
                  className="rounded-lg border border-sand-border bg-ivory p-4"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-base font-bold text-charcoal">
                      {p.name}
                    </h3>
                    <span className="font-display font-bold tabular-nums text-charcoal">
                      {formatCurrency(p.price)}/{p.cycle}
                    </span>
                  </div>
                  <ul className="mt-2 space-y-1 text-xs text-charcoal-muted">
                    {p.features.map((f) => (
                      <li key={f} className="flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 text-forest" />
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleRequestUpgrade}
              className="mt-5 grid grid-cols-1 gap-3 border-t border-sand pt-4 sm:grid-cols-3 sm:items-end"
            >
              <Select
                label="Choose Plan"
                value={planCode}
                onChange={(e) => setPlanCode(e.target.value)}
                options={proPlans.map((p) => ({
                  value: p.code,
                  label: `${p.name} (${formatCurrency(p.price)})`,
                }))}
              />
              <Input
                label="Payment Reference"
                required
                value={payRef}
                onChange={(e) => setPayRef(e.target.value)}
                placeholder="Transfer or invoice ref"
              />
              <Button type="submit" variant="primary" loading={submitting}>
                Submit Upgrade Request
              </Button>
            </form>
          </Card>
        </div>
      )}
    </WorkspaceLayout>
  );
};
