import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  CheckSquare,
  MapPin,
  Scale,
  Search,
  Square,
  Star,
  Zap,
} from 'lucide-react';
import { formatCurrency, PRICING_MODEL_DETAILS } from '../../config/constants';
import { hiremeApi } from '../../services/apiClient';
import type {
  PricingModel,
  ProviderProfile,
  ServiceCategory,
} from '../../types/hireme';
import { PublicLayout } from '../../components/layout/AppShell';
import {
  AvailableNowBadge,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Modal,
  PhotoFrame,
  SectionHeading,
  SkeletonCard,
  VerificationBadge,
} from '../../components/ui/Primitives';

/* ============================================================================
 * 1. SERVICES DIRECTORY & CATEGORY DETAIL PAGE (/services & /services/:slug)
 * ========================================================================== */
export const ServicesDirectoryPage: React.FC = () => {
  const { slug } = useParams<{ slug?: string }>();
  const navigate = useNavigate();
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [providers, setProviders] = useState<ProviderProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await hiremeApi.getPublicMarketplace({});
      setCategories(res.categories || []);
      setProviders(res.providers || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load services.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const selectedCategory = useMemo(
    () => (slug ? categories.find((c) => c.slug === slug) || null : null),
    [categories, slug]
  );

  const matchingPros = useMemo(() => {
    if (!selectedCategory) return [];
    return providers.filter((p) => p.primaryCategoryId === selectedCategory.categoryId);
  }, [providers, selectedCategory]);

  return (
    <PublicLayout>
      <div className="mx-auto max-w-container px-4 py-10 sm:px-6">
        {loading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <SkeletonCard rows={4} />
            <SkeletonCard rows={4} />
            <SkeletonCard rows={4} />
          </div>
        ) : error ? (
          <ErrorBanner message={error} onRetry={loadData} />
        ) : selectedCategory ? (
          /* CATEGORY DETAIL VIEW */
          <div className="space-y-8">
            <div className="flex items-center gap-2 text-xs text-charcoal-muted">
              <Link to="/services" className="hover:text-charcoal hover:underline">
                All Services
              </Link>
              <span>/</span>
              <span className="font-semibold text-charcoal">
                {selectedCategory.name}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <PhotoFrame
                  src={selectedCategory.photoUrl}
                  alt={selectedCategory.name}
                  fallbackLabel={selectedCategory.name}
                  aspectClass="aspect-[4/3]"
                />
              </div>
              <div className="flex flex-col justify-center lg:col-span-7">
                <Badge tone="forest" className="self-start">
                  {Math.round(Number(selectedCategory.defaultCommissionRate) * 100)}%
                  Standard Platform Commission
                </Badge>
                <h1 className="mt-3 font-display text-3xl font-extrabold text-charcoal">
                  {selectedCategory.name}
                </h1>
                <p className="mt-3 text-base leading-relaxed text-charcoal-muted">
                  {selectedCategory.description}
                </p>

                <div className="mt-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-charcoal-muted">
                    Supported Pricing Models
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {String(selectedCategory.supportedPricingModels || '')
                      .split(',')
                      .filter(Boolean)
                      .map((pm) => {
                        const info = PRICING_MODEL_DETAILS[pm.trim() as PricingModel];
                        return (
                          <Badge key={pm} tone="sand">
                            {info ? info.label : pm}
                          </Badge>
                        );
                      })}
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap gap-3">
                  <Button
                    variant="primary"
                    size="lg"
                    onClick={() =>
                      navigate(
                        `/customer/post-job?categoryId=${selectedCategory.categoryId}`
                      )
                    }
                  >
                    Post a Need in {selectedCategory.name}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="lg"
                    onClick={() =>
                      navigate(`/pros?categoryId=${selectedCategory.categoryId}`)
                    }
                  >
                    Browse Matching Pros ({matchingPros.length})
                  </Button>
                </div>
              </div>
            </div>

            <div className="border-t border-sand-border pt-8">
              <SectionHeading
                title={`Professionals in ${selectedCategory.name}`}
                subtitle="Compare verified credentials, pricing models, and Available Now status."
              />
              {matchingPros.length === 0 ? (
                <div className="mt-5">
                  <EmptyState
                    title="No professionals listed in this category yet"
                    description="Post your requirement and our matching engine will notify newly onboarded tradespeople as soon as they join."
                    action={
                      <Button
                        variant="primary"
                        onClick={() =>
                          navigate(
                            `/customer/post-job?categoryId=${selectedCategory.categoryId}`
                          )
                        }
                      >
                        Post Requirement Anyway
                      </Button>
                    }
                  />
                </div>
              ) : (
                <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
                  {matchingPros.map((pro) => (
                    <ProviderDirectoryCard key={pro.providerId} pro={pro} />
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          /* ALL SERVICES TAXONOMY VIEW */
          <div className="space-y-8">
            <SectionHeading
              eyebrow="Service Catalogue"
              title="Browse skilled trades and business services"
              subtitle="Every category supports transparent commission rates and flexible pricing models."
              action={
                <Button
                  variant="primary"
                  onClick={() => navigate('/customer/post-job')}
                >
                  Post a Need
                </Button>
              }
            />

            {categories.length === 0 ? (
              <EmptyState
                title="No active categories found"
                description="Ensure the backend spreadsheet has been initialized via setupHiremeBackend()."
              />
            ) : (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {categories.map((cat) => (
                  <Card
                    key={cat.categoryId}
                    className="flex flex-col justify-between bg-white"
                    padding="sm"
                  >
                    <div>
                      <PhotoFrame
                        src={cat.photoUrl}
                        alt={cat.name}
                        fallbackLabel={cat.name}
                        aspectClass="aspect-[16/10]"
                      />
                      <div className="mt-4 flex items-center justify-between">
                        <h2 className="font-display text-lg font-bold text-charcoal">
                          {cat.name}
                        </h2>
                        <Badge tone="sand">
                          {Math.round(Number(cat.defaultCommissionRate) * 100)}% fee
                        </Badge>
                      </div>
                      <p className="mt-2 text-sm leading-relaxed text-charcoal-muted">
                        {cat.description}
                      </p>
                    </div>
                    <div className="mt-5 flex items-center justify-between gap-2 border-t border-sand pt-3">
                      <Link
                        to={`/services/${cat.slug}`}
                        className="text-sm font-semibold text-terracotta-dark hover:underline"
                      >
                        View Scope &amp; Pros &rarr;
                      </Link>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          navigate(
                            `/customer/post-job?categoryId=${cat.categoryId}`
                          )
                        }
                      >
                        Hire
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </PublicLayout>
  );
};

/* ============================================================================
 * 2. VERIFIED PROFESSIONALS DIRECTORY & SIDE-BY-SIDE COMPARISON (/pros)
 * ========================================================================== */
export const VerifiedProsDirectoryPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [city, setCity] = useState(searchParams.get('city') || '');
  const [categoryId, setCategoryId] = useState(
    searchParams.get('categoryId') || ''
  );
  const [onlyAvailableNow, setOnlyAvailableNow] = useState(
    searchParams.get('availableNow') === '1'
  );
  const [onlyVerified, setOnlyVerified] = useState(false);

  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [providers, setProviders] = useState<ProviderProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareModalOpen, setCompareModalOpen] = useState(false);

  const fetchMarket = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await hiremeApi.getPublicMarketplace({});
      setCategories(res.categories || []);
      setProviders(res.providers || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load professionals.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchMarket();
  }, []);

  const filteredPros = useMemo(() => {
    return providers.filter((p) => {
      if (categoryId && p.primaryCategoryId !== categoryId) return false;
      const areas = (p.serviceAreas || []).join(' ').toLowerCase();
      if (city.trim() && !areas.includes(city.trim().toLowerCase())) return false;
      const isAvail =
        p.isAvailableNow === true ||
        String(p.isAvailableNow).toUpperCase() === 'TRUE';
      if (onlyAvailableNow && !isAvail) return false;
      if (onlyVerified && p.verificationBadgeStatus !== 'VERIFIED') return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        const hay =
          `${p.displayName} ${p.headline} ${p.bio} ${areas}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [providers, categoryId, city, onlyAvailableNow, onlyVerified, query]);

  const toggleCompare = (providerId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(providerId)) {
        return prev.filter((id) => id !== providerId);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), providerId];
      }
      return [...prev, providerId];
    });
  };

  const comparePros = useMemo(
    () => providers.filter((p) => compareIds.includes(p.providerId)),
    [providers, compareIds]
  );

  return (
    <PublicLayout>
      <div className="mx-auto max-w-container px-4 py-10 sm:px-6">
        <SectionHeading
          eyebrow="Verified Professionals"
          title="Discover and compare skilled professionals"
          subtitle="Filter by city, category, verification badge, or live Available Now status—or compare up to 3 professionals side by side."
          action={
            compareIds.length >= 2 ? (
              <Button
                variant="secondary"
                onClick={() => setCompareModalOpen(true)}
              >
                <Scale className="h-4 w-4" />
                Compare ({compareIds.length})
              </Button>
            ) : (
              <Button
                variant="primary"
                onClick={() => navigate('/customer/post-job')}
              >
                Post a Need
              </Button>
            )
          }
        />

        {/* Filter Bar */}
        <Card className="mt-6 bg-white" padding="sm">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="flex items-center gap-2 rounded-lg border border-sand-dark bg-ivory px-3">
              <Search className="h-4 w-4 shrink-0 text-charcoal-muted" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Skill, name, keyword"
                aria-label="Search keyword"
                className="min-h-[42px] w-full bg-transparent text-sm text-charcoal focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2 rounded-lg border border-sand-dark bg-ivory px-3">
              <MapPin className="h-4 w-4 shrink-0 text-charcoal-muted" />
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="City or service area"
                aria-label="Filter by city"
                className="min-h-[42px] w-full bg-transparent text-sm text-charcoal focus:outline-none"
              />
            </div>

            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              aria-label="Filter by category"
              className="min-h-[44px] rounded-lg border border-sand-dark bg-ivory px-3 text-sm text-charcoal focus:outline-none"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.categoryId} value={c.categoryId}>
                  {c.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setOnlyAvailableNow((v) => !v)}
              className={`flex min-h-[44px] items-center justify-center gap-2 rounded-lg border px-3 text-xs font-semibold transition-colors ${
                onlyAvailableNow
                  ? 'border-forest bg-forest-tint text-forest-dark'
                  : 'border-sand-dark bg-ivory text-charcoal'
              }`}
            >
              <Zap className="h-4 w-4" />
              Available Now Only
            </button>

            <button
              type="button"
              onClick={() => setOnlyVerified((v) => !v)}
              className={`flex min-h-[44px] items-center justify-center gap-2 rounded-lg border px-3 text-xs font-semibold transition-colors ${
                onlyVerified
                  ? 'border-charcoal bg-charcoal text-ivory'
                  : 'border-sand-dark bg-ivory text-charcoal'
              }`}
            >
              Verified Badge Only
            </button>
          </div>
        </Card>

        {/* Results */}
        <div className="mt-6">
          {loading ? (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              <SkeletonCard rows={4} />
              <SkeletonCard rows={4} />
              <SkeletonCard rows={4} />
            </div>
          ) : error ? (
            <ErrorBanner message={error} onRetry={fetchMarket} />
          ) : filteredPros.length === 0 ? (
            <EmptyState
              title="No matching professionals found"
              description="Try clearing a filter or post your need directly so matched professionals can respond with quotations."
              action={
                <Button
                  variant="primary"
                  onClick={() => navigate('/customer/post-job')}
                >
                  Post a Need Instead
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {filteredPros.map((pro) => (
                <ProviderDirectoryCard
                  key={pro.providerId}
                  pro={pro}
                  selectedForCompare={compareIds.includes(pro.providerId)}
                  onToggleCompare={() => toggleCompare(pro.providerId)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Comparison Modal */}
      <Modal
        open={compareModalOpen}
        onClose={() => setCompareModalOpen(false)}
        title="Side-by-Side Professional Comparison"
      >
        {comparePros.length === 0 ? (
          <p className="text-sm text-charcoal-muted">
            Select up to 3 professionals to compare.
          </p>
        ) : (
          <div className="space-y-4">
            {comparePros.map((p) => (
              <div
                key={p.providerId}
                className="rounded-lg border border-sand-border bg-ivory p-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-display text-sm font-bold text-charcoal">
                      {p.displayName}
                    </h4>
                    <p className="text-xs text-charcoal-muted">{p.headline}</p>
                  </div>
                  <VerificationBadge status={p.verificationBadgeStatus} />
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <span className="text-charcoal-muted">Experience</span>
                    <p className="font-semibold text-charcoal">
                      {p.yearsExperience} yrs
                    </p>
                  </div>
                  <div>
                    <span className="text-charcoal-muted">Completed</span>
                    <p className="font-semibold tabular-nums text-charcoal">
                      {p.completedJobsCount} jobs
                    </p>
                  </div>
                  <div>
                    <span className="text-charcoal-muted">Rating</span>
                    <p className="font-semibold tabular-nums text-charcoal">
                      {p.avgRating > 0 ? `${p.avgRating}/5` : 'No reviews yet'}
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex justify-end gap-2">
                  <Link
                    to={`/pro/${p.qrSlug}`}
                    onClick={() => setCompareModalOpen(false)}
                    className="text-xs font-semibold text-terracotta-dark hover:underline"
                  >
                    Open Profile &rarr;
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </PublicLayout>
  );
};

const ProviderDirectoryCard: React.FC<{
  pro: ProviderProfile;
  selectedForCompare?: boolean;
  onToggleCompare?: () => void;
}> = ({ pro, selectedForCompare = false, onToggleCompare }) => {
  const navigate = useNavigate();
  const sampleService = (pro.services || [])[0];

  return (
    <Card className="flex flex-col justify-between bg-white">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <VerificationBadge status={pro.verificationBadgeStatus} />
            <AvailableNowBadge active={pro.isAvailableNow} />
          </div>
          {onToggleCompare && (
            <button
              type="button"
              onClick={onToggleCompare}
              aria-label={`Compare ${pro.displayName}`}
              className="inline-flex items-center gap-1 text-xs font-medium text-charcoal-muted hover:text-charcoal"
            >
              {selectedForCompare ? (
                <CheckSquare className="h-4 w-4 text-terracotta-dark" />
              ) : (
                <Square className="h-4 w-4" />
              )}
              Compare
            </button>
          )}
        </div>

        <h3 className="mt-3 font-display text-lg font-bold text-charcoal">
          {pro.displayName}
        </h3>
        <p className="text-xs font-medium text-charcoal-muted">{pro.headline}</p>

        <p className="mt-2.5 line-clamp-2 text-sm text-charcoal-muted">
          {pro.bio || 'Independent skilled service provider on HIREME™.'}
        </p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {(pro.serviceAreas || []).slice(0, 3).map((area) => (
            <Badge key={area} tone="sand">
              <MapPin className="h-3 w-3" />
              {area}
            </Badge>
          ))}
        </div>
      </div>

      <div className="mt-5 border-t border-sand pt-3.5">
        <div className="flex items-center justify-between text-xs text-charcoal-muted">
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Star className="h-3.5 w-3.5 text-terracotta" />
            {pro.avgRating > 0
              ? `${pro.avgRating.toFixed(1)} (${pro.completedJobsCount} jobs)`
              : `${pro.completedJobsCount} jobs · No reviews yet`}
          </span>
          {sampleService && Number(sampleService.basePrice) > 0 && (
            <span className="font-semibold tabular-nums text-charcoal">
              From {formatCurrency(sampleService.basePrice)}
            </span>
          )}
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate(`/pro/${pro.qrSlug}`)}
          >
            QR Profile
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() =>
              navigate(`/customer/post-job?directProviderId=${pro.providerId}`)
            }
          >
            Hire Direct
          </Button>
        </div>
      </div>
    </Card>
  );
};
