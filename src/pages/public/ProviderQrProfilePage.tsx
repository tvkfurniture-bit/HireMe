import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  Briefcase,
  CheckCircle2,
  MapPin,
  Star,
} from 'lucide-react';
import { formatCurrency, PRICING_MODEL_DETAILS } from '../../config/constants';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { hiremeApi } from '../../services/apiClient';
import type { PublicProviderProfileBundle } from '../../types/hireme';
import { PublicLayout } from '../../components/layout/AppShell';
import {
  AvailableNowBadge,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  PhotoFrame,
  SkeletonCard,
  VerificationBadge,
} from '../../components/ui/Primitives';
import { QrProfileCard } from '../../components/ui/QrCodeGenerator';

export const ProviderQrProfilePage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [bundle, setBundle] = useState<PublicProviderProfileBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [savingFav, setSavingFav] = useState(false);

  const loadProfile = async () => {
    if (!slug) return;
    setLoading(true);
    setError('');
    try {
      const data = await hiremeApi.getPublicProviderBySlug(slug);
      setBundle(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load professional profile.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadProfile();
  }, [slug]);

  const handleToggleFavorite = async () => {
    if (!bundle) return;
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setSavingFav(true);
    try {
      const res = await hiremeApi.toggleSavedFavorite(bundle.provider.providerId);
      showToast(
        res.saved ? 'Professional Saved' : 'Removed from Saved',
        res.saved
          ? 'Added to your direct-hire favorites.'
          : 'Removed from your saved professionals.',
        'success'
      );
    } catch (err) {
      showToast(
        'Action Failed',
        err instanceof Error ? err.message : 'Could not update saved list.',
        'error'
      );
    } finally {
      setSavingFav(false);
    }
  };

  const canBookmark =
    !user ||
    user.role === 'CUSTOMER_HOUSEHOLD' ||
    user.role === 'CUSTOMER_BUSINESS';

  return (
    <PublicLayout>
      <div className="mx-auto max-w-container px-4 py-8 sm:px-6">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-charcoal-muted hover:text-charcoal"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>

        {loading ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-8">
              <SkeletonCard rows={5} />
              <SkeletonCard rows={4} />
            </div>
            <div className="lg:col-span-4">
              <SkeletonCard rows={6} />
            </div>
          </div>
        ) : error || !bundle ? (
          <ErrorBanner
            title="Profile unavailable"
            message={error || 'This professional profile could not be found.'}
            onRetry={loadProfile}
          />
        ) : (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* LEFT COLUMN: IDENTITY, SERVICES, PORTFOLIO & VERIFIED REVIEWS */}
            <div className="space-y-6 lg:col-span-8">
              <Card className="bg-white" padding="lg">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <VerificationBadge
                        status={bundle.provider.verificationBadgeStatus}
                      />
                      <AvailableNowBadge active={bundle.provider.isAvailableNow} />
                      {bundle.provider.categoryName && (
                        <Badge tone="sand">{bundle.provider.categoryName}</Badge>
                      )}
                    </div>
                    <h1 className="mt-3 font-display text-2xl font-extrabold text-charcoal sm:text-3xl">
                      {bundle.provider.displayName}
                    </h1>
                    <p className="mt-1 text-base font-medium text-charcoal-muted">
                      {bundle.provider.headline}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-2">
                    {canBookmark && (
                      <Button
                        variant="outline"
                        size="sm"
                        loading={savingFav}
                        onClick={handleToggleFavorite}
                      >
                        <Bookmark className="h-4 w-4" />
                        Save Pro
                      </Button>
                    )}
                    <Button
                      variant="primary"
                      onClick={() =>
                        navigate(
                          `/customer/post-job?directProviderId=${bundle.provider.providerId}`
                        )
                      }
                    >
                      Hire Direct / Request Quote
                    </Button>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3 border-y border-sand py-4 sm:grid-cols-3">
                  <div>
                    <p className="text-xs text-charcoal-muted">Experience</p>
                    <p className="mt-0.5 font-display text-base font-bold tabular-nums text-charcoal">
                      {bundle.provider.yearsExperience} years
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-charcoal-muted">Completed Jobs</p>
                    <p className="mt-0.5 font-display text-base font-bold tabular-nums text-charcoal">
                      {bundle.provider.completedJobsCount}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-charcoal-muted">Verified Rating</p>
                    <p className="mt-0.5 inline-flex items-center gap-1 font-display text-base font-bold tabular-nums text-charcoal">
                      <Star className="h-4 w-4 text-terracotta" />
                      {bundle.provider.avgRating > 0
                        ? `${bundle.provider.avgRating.toFixed(1)} / 5.0`
                        : 'No reviews yet'}
                    </p>
                  </div>
                </div>

                <div className="mt-5">
                  <h2 className="font-display text-sm font-bold uppercase tracking-wider text-charcoal-muted">
                    About
                  </h2>
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-charcoal">
                    {bundle.provider.bio ||
                      'Independent skilled professional registered on HIREME™.'}
                  </p>
                </div>

                {(bundle.provider.serviceAreas || []).length > 0 && (
                  <div className="mt-5">
                    <h2 className="font-display text-sm font-bold uppercase tracking-wider text-charcoal-muted">
                      Service Areas
                    </h2>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {(bundle.provider.serviceAreas || []).map((area) => (
                        <Badge key={area} tone="sand">
                          <MapPin className="h-3 w-3" />
                          {area}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </Card>

              {/* SERVICES & PRICING MODELS */}
              <Card className="bg-white">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-charcoal">
                    Services &amp; Transparent Pricing
                  </h2>
                  <Briefcase className="h-4 w-4 text-charcoal-muted" />
                </div>
                {bundle.services.length === 0 ? (
                  <p className="mt-3 text-sm text-charcoal-muted">
                    Custom quotations and negotiated rates are available upon request.
                  </p>
                ) : (
                  <div className="mt-4 space-y-3">
                    {bundle.services.map((srv) => {
                      const pm = PRICING_MODEL_DETAILS[srv.pricingModel];
                      return (
                        <div
                          key={srv.serviceId}
                          className="flex flex-col justify-between gap-3 rounded-lg border border-sand-border bg-ivory p-4 sm:flex-row sm:items-center"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="font-display text-sm font-bold text-charcoal">
                                {srv.title}
                              </h3>
                              <Badge tone="sand">
                                {pm ? pm.shortTag : srv.pricingModel}
                              </Badge>
                            </div>
                            {srv.description && (
                              <p className="mt-1 text-xs text-charcoal-muted">
                                {srv.description}
                              </p>
                            )}
                          </div>
                          <div className="shrink-0 text-left sm:text-right">
                            <p className="font-display text-base font-bold tabular-nums text-charcoal">
                              {Number(srv.basePrice) > 0
                                ? formatCurrency(srv.basePrice, srv.currency)
                                : 'Quote Based'}
                            </p>
                            <p className="text-[11px] text-charcoal-muted">
                              {srv.minUnitLabel}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>

              {/* PORTFOLIO GALLERY */}
              <Card className="bg-white">
                <h2 className="font-display text-lg font-bold text-charcoal">
                  Portfolio &amp; Work Samples
                </h2>
                {bundle.portfolio.length === 0 ? (
                  <div className="mt-4">
                    <EmptyState
                      title="No portfolio samples uploaded yet"
                      description="This professional has not uploaded project photos yet."
                    />
                  </div>
                ) : (
                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {bundle.portfolio.map((item) => (
                      <div
                        key={item.portfolioId}
                        className="rounded-lg border border-sand-border bg-ivory p-3"
                      >
                        <PhotoFrame
                          src={item.imageUrl}
                          alt={item.title}
                          fallbackLabel={item.title}
                          aspectClass="aspect-[4/3]"
                        />
                        <h3 className="mt-2.5 font-display text-sm font-bold text-charcoal">
                          {item.title}
                        </h3>
                        {item.description && (
                          <p className="mt-1 text-xs text-charcoal-muted">
                            {item.description}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              {/* VERIFIED COMPLETED-JOB REVIEWS */}
              <Card className="bg-white">
                <h2 className="font-display text-lg font-bold text-charcoal">
                  Verified Customer Reviews ({bundle.reviews.length})
                </h2>
                {bundle.reviews.length === 0 ? (
                  <div className="mt-4">
                    <EmptyState
                      title="No verified reviews yet"
                      description="Only customers who complete a job through Stage 15 on HIREME™ can publish a verified review."
                    />
                  </div>
                ) : (
                  <div className="mt-4 space-y-3">
                    {bundle.reviews.map((rev) => (
                      <div
                        key={rev.reviewId}
                        className="rounded-lg border border-sand-border bg-ivory p-4"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5">
                            <span className="inline-flex items-center gap-1 font-display text-sm font-bold tabular-nums text-charcoal">
                              <Star className="h-4 w-4 text-terracotta" />
                              {rev.rating}/5
                            </span>
                            <Badge tone="forest">
                              <CheckCircle2 className="h-3 w-3" />
                              Verified Job
                            </Badge>
                          </div>
                          <span className="text-xs text-charcoal-muted">
                            {new Date(rev.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        {rev.comment && (
                          <p className="mt-2 text-sm text-charcoal">{rev.comment}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>

            {/* RIGHT COLUMN: QR DIGITAL PROFILE & DIRECT BOOKING CTA */}
            <div className="space-y-5 lg:col-span-4">
              <QrProfileCard
                qrSlug={bundle.provider.qrSlug}
                displayName={bundle.provider.displayName}
                headline={bundle.provider.headline}
                isVerified={
                  bundle.provider.verificationBadgeStatus === 'VERIFIED'
                }
              />

              <Card className="bg-charcoal text-ivory">
                <p className="text-xs font-bold uppercase tracking-wider text-terracotta">
                  Direct Hiring Protection
                </p>
                <p className="mt-2 text-sm leading-relaxed text-ivory/85">
                  Booking through HIREME™ logs a 15-stage work record, Google
                  Calendar schedule sync, and transparent settlement
                  verification.
                </p>
                <Button
                  variant="primary"
                  fullWidth
                  className="mt-4"
                  onClick={() =>
                    navigate(
                      `/customer/post-job?directProviderId=${bundle.provider.providerId}`
                    )
                  }
                >
                  Book {bundle.provider.displayName} Direct
                </Button>
              </Card>
            </div>
          </div>
        )}
      </div>
    </PublicLayout>
  );
};
