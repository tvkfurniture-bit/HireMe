import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CalendarCheck2,
  CheckCircle2,
  ChevronDown,
  MapPin,
  QrCode,
  Search,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Wrench,
  Zap,
} from 'lucide-react';
import {
  EDITORIAL_PHOTOS,
  PRICING_MODEL_DETAILS,
} from '../../config/constants';
import { hiremeApi } from '../../services/apiClient';
import type { ProviderProfile, ServiceCategory } from '../../types/hireme';
import { PublicLayout } from '../../components/layout/AppShell';
import {
  AvailableNowBadge,
  Badge,
  Button,
  Card,
  PhotoFrame,
  SectionHeading,
  VerificationBadge,
} from '../../components/ui/Primitives';

const HOMEPAGE_FAQS = [
  {
    q: 'How is HIREME™ different from traditional service aggregators?',
    a: 'Traditional platforms hide worker identities and charge steep fees while controlling client relationships. HIREME™ gives every verified professional a portable QR digital profile, transparent 10–15% commissions on platform jobs, and direct repeat-hiring freedom.',
  },
  {
    q: 'What are the five supported pricing models?',
    a: 'Customers and businesses can hire using Fixed-Price Jobs, Hourly Rates, Daily Rates, Quotation-Based Projects, or Negotiated Pricing—ensuring the pricing structure matches the actual scope of work.',
  },
  {
    q: 'How does the 15-stage job lifecycle protect both parties?',
    a: 'Every job moves through structured, timestamped stages from submission and matching to booking confirmation, on-site check-in, completion proof, customer inspection, and verified settlement—eliminating guesswork and disputes.',
  },
  {
    q: 'Can businesses manage multiple offices or recurring maintenance?',
    a: 'Yes. Business accounts include dedicated Work Locations management, internal Work-Order codes, side-by-side quote comparison matrices, recurring weekly/biweekly/monthly schedules, and location-level spend reporting.',
  },
];

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchCity, setSearchCity] = useState('');
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [featuredPros, setFeaturedPros] = useState<ProviderProfile[]>([]);
  const [loadingMarket, setLoadingMarket] = useState(true);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await hiremeApi.getPublicMarketplace({});
        if (!active) return;
        setCategories(data.categories || []);
        setFeaturedPros((data.providers || []).slice(0, 3));
      } catch {
        // Backend may not be configured yet during initial static preview
      } finally {
        if (active) setLoadingMarket(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleDiscoverySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    if (searchCity.trim()) params.set('city', searchCity.trim());
    navigate(`/pros?${params.toString()}`);
  };

  return (
    <PublicLayout>
      {/* 1. HERO SECTION — LOCATION-AWARE DISCOVERY & REAL PRODUCT VALUE */}
      <section className="border-b border-sand-border bg-ivory">
        <div className="mx-auto grid max-w-container grid-cols-1 items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:py-20">
          <div className="lg:col-span-7">
            <Badge tone="forest" className="mb-4">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Direct-First Skilled Services Marketplace
            </Badge>

            <h1 className="font-display text-3xl font-extrabold tracking-tight text-charcoal sm:text-5xl lg:leading-[1.12]">
              Hire Direct. Work Smart.{' '}
              <span className="text-terracotta-dark">Earn More.</span>
            </h1>

            <p className="mt-4 max-w-2xl text-base leading-relaxed text-charcoal-muted sm:text-lg">
              Connect directly with verified tradespeople, independent
              professionals, and freelancers. Choose from five transparent
              pricing models, dispatch urgent{' '}
              <strong className="font-semibold text-charcoal">
                Available Now
              </strong>{' '}
              help, and track every project through a clear 15-stage lifecycle.
            </p>

            {/* Location-Aware Search Bar */}
            <form
              onSubmit={handleDiscoverySubmit}
              className="mt-7 rounded-card border border-sand-dark bg-white p-2 shadow-card sm:flex sm:items-center sm:gap-2"
            >
              <div className="flex flex-1 items-center gap-2 border-b border-sand px-3 py-2 sm:border-b-0 sm:border-r">
                <Search className="h-4 w-4 shrink-0 text-charcoal-muted" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Plumber, electrician, facility upkeep..."
                  aria-label="Search service or professional"
                  className="w-full bg-transparent text-sm text-charcoal placeholder:text-charcoal-muted/75 focus:outline-none"
                />
              </div>
              <div className="flex items-center gap-2 px-3 py-2 sm:w-48">
                <MapPin className="h-4 w-4 shrink-0 text-charcoal-muted" />
                <input
                  type="text"
                  value={searchCity}
                  onChange={(e) => setSearchCity(e.target.value)}
                  placeholder="City or area"
                  aria-label="Service city or area"
                  className="w-full bg-transparent text-sm text-charcoal placeholder:text-charcoal-muted/75 focus:outline-none"
                />
              </div>
              <Button type="submit" variant="primary" className="mt-2 w-full sm:mt-0 sm:w-auto">
                Find Pros
              </Button>
            </form>

            {/* Primary & Secondary Action Row */}
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Button
                variant="secondary"
                size="lg"
                onClick={() => navigate('/register?role=CUSTOMER_HOUSEHOLD')}
              >
                Post a Need
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="lg"
                onClick={() => navigate('/pros?availableNow=1')}
              >
                <Zap className="h-4 w-4 text-terracotta-dark" />
                Available Now Dispatch
              </Button>
              <Link
                to="/register?role=PROVIDER"
                className="px-2 py-2 text-sm font-semibold text-forest hover:underline"
              >
                Join as a Skilled Pro &rarr;
              </Link>
            </div>
          </div>

          {/* Editorial Photography + Authentic Product Mechanics Card */}
          <div className="lg:col-span-5">
            <div className="relative rounded-modal border border-sand-border bg-white p-3 shadow-card">
              <PhotoFrame
                src={EDITORIAL_PHOTOS.heroTradesperson}
                alt="Skilled tradesperson inspecting residential and commercial equipment"
                fallbackLabel="HIREME™ Verified Skilled Services"
                aspectClass="aspect-[4/3]"
              />
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <div className="rounded-lg bg-sand p-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-charcoal-muted">
                    Commission Model
                  </p>
                  <p className="mt-0.5 font-display text-sm font-bold text-charcoal">
                    10% – 15% Transparent
                  </p>
                </div>
                <div className="rounded-lg bg-forest-tint p-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-forest-dark">
                    Portable Identity
                  </p>
                  <p className="mt-0.5 font-display text-sm font-bold text-charcoal">
                    QR Digital Profile
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. TRUST PILLARS BAND */}
      <section className="border-b border-sand-border bg-sand/60 py-8">
        <div className="mx-auto grid max-w-container grid-cols-1 gap-4 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          {[
            {
              icon: <ShieldCheck className="h-5 w-5 text-forest" />,
              title: 'Verified Credentials',
              desc: 'Admin-reviewed IDs, trade licenses, and insurance badges.',
            },
            {
              icon: <QrCode className="h-5 w-5 text-terracotta-dark" />,
              title: 'QR-Shareable Profiles',
              desc: 'Workers own portable reputations beyond single jobs.',
            },
            {
              icon: <CalendarCheck2 className="h-5 w-5 text-charcoal" />,
              title: '15-Stage Accountability',
              desc: 'Timestamped milestones from quote to verified completion.',
            },
            {
              icon: <Zap className="h-5 w-5 text-terracotta-dark" />,
              title: 'Available Now Dispatch',
              desc: 'Urgent requirements matched instantly to active pros nearby.',
            },
          ].map((pillar) => (
            <div key={pillar.title} className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-sand-border bg-white">
                {pillar.icon}
              </div>
              <div>
                <h2 className="font-display text-sm font-bold text-charcoal">
                  {pillar.title}
                </h2>
                <p className="mt-0.5 text-xs leading-relaxed text-charcoal-muted">
                  {pillar.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. DIRECT-FIRST COMPARISON (PROBLEM VS SOLUTION) */}
      <section className="py-14 sm:py-16">
        <div className="mx-auto max-w-container px-4 sm:px-6">
          <SectionHeading
            eyebrow="Why HIREME™"
            title="Built for direct relationships, not aggregator lock-in"
            subtitle="Customers get clearer pricing and reliable delivery; skilled professionals keep control of their brand and earnings."
          />

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
            <Card className="bg-sand/50">
              <p className="text-xs font-bold uppercase tracking-wider text-charcoal-muted">
                Traditional Service Aggregators
              </p>
              <ul className="mt-4 space-y-3 text-sm text-charcoal-muted">
                <li>• Opaque 25–35% fees or pay-per-lead charges with no guarantees</li>
                <li>• Workers barred from building independent repeat client lists</li>
                <li>• Slow quote turnaround and unclear job execution milestones</li>
                <li>• Rigid single-price templates unsuitable for real-world trades</li>
              </ul>
            </Card>

            <Card className="border-forest/30 bg-white">
              <p className="text-xs font-bold uppercase tracking-wider text-forest">
                The HIREME™ Direct-First Ecosystem
              </p>
              <ul className="mt-4 space-y-3 text-sm text-charcoal">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-forest" />
                  <span>Transparent 10%–15% commission only on verified completed jobs</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-forest" />
                  <span>Every professional owns a QR-shareable digital profile &amp; portfolio</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-forest" />
                  <span>5 pricing models &amp; structured 15-stage lifecycle accountability</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-forest" />
                  <span>Dedicated Business workspace for multi-site &amp; recurring work orders</span>
                </li>
              </ul>
            </Card>
          </div>
        </div>
      </section>

      {/* 4. SERVICE CATEGORIES (LIVE FROM GOOGLE SHEETS WHEN CONNECTED) */}
      <section className="border-y border-sand-border bg-white py-14 sm:py-16">
        <div className="mx-auto max-w-container px-4 sm:px-6">
          <SectionHeading
            eyebrow="Service Directory"
            title="Explore skilled trades and specialist services"
            subtitle="Browse verified professionals by trade, service area, or immediate availability."
            action={
              <Button variant="outline" onClick={() => navigate('/services')}>
                View All Services
              </Button>
            }
          />

          {loadingMarket ? (
            <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <Card key={i} className="animate-pulse">
                  <div className="aspect-[4/3] rounded-lg bg-sand" />
                  <div className="mt-4 h-4 w-1/2 rounded bg-sand" />
                  <div className="mt-2 h-3 w-full rounded bg-sand" />
                </Card>
              ))}
            </div>
          ) : categories.length === 0 ? (
            <Card className="mt-8 bg-ivory text-center" padding="lg">
              <Wrench className="mx-auto h-8 w-8 text-terracotta-dark" />
              <h3 className="mt-3 font-display text-base font-bold text-charcoal">
                Live Marketplace Directory Ready to Connect
              </h3>
              <p className="mx-auto mt-1 max-w-lg text-sm text-charcoal-muted">
                Connect <code className="rounded bg-sand px-1.5 py-0.5 text-xs">VITE_GAS_API_URL</code> to your deployed Google Apps Script Web App to load live categories and verified professionals from the 25-table Google Sheet.
              </p>
            </Card>
          ) : (
            <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {categories.map((cat) => (
                <Link
                  key={cat.categoryId}
                  to={`/services/${cat.slug}`}
                  className="group block rounded-card border border-sand-border bg-ivory p-4 transition-shadow hover:shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
                >
                  <PhotoFrame
                    src={cat.photoUrl}
                    alt={cat.name}
                    fallbackLabel={cat.name}
                    aspectClass="aspect-[16/10]"
                  />
                  <div className="mt-4 flex items-center justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-charcoal group-hover:text-terracotta-dark">
                      {cat.name}
                    </h3>
                    <span className="text-xs font-medium text-charcoal-muted">
                      {Math.round(Number(cat.defaultCommissionRate) * 100)}% fee
                    </span>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-charcoal-muted">
                    {cat.description}
                  </p>
                </Link>
              ))}
            </div>
          )}

          {/* Verified Live Professionals (Shown only when real pros exist in DB) */}
          {featuredPros.length > 0 && (
            <div className="mt-12 border-t border-sand pt-10">
              <div className="mb-5 flex items-center justify-between">
                <h3 className="font-display text-lg font-bold text-charcoal">
                  Active Verified Professionals
                </h3>
                <Link
                  to="/pros"
                  className="text-sm font-semibold text-terracotta-dark hover:underline"
                >
                  Browse Directory &rarr;
                </Link>
              </div>
              <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                {featuredPros.map((pro) => (
                  <Card key={pro.providerId} className="flex flex-col justify-between bg-ivory">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <VerificationBadge status={pro.verificationBadgeStatus} />
                        <AvailableNowBadge active={pro.isAvailableNow} />
                      </div>
                      <h4 className="mt-3 font-display text-base font-bold text-charcoal">
                        {pro.displayName}
                      </h4>
                      <p className="mt-0.5 text-xs font-medium text-charcoal-muted">
                        {pro.headline}
                      </p>
                      <p className="mt-2 line-clamp-2 text-xs text-charcoal-muted">
                        {pro.bio || 'Independent skilled professional on HIREME™.'}
                      </p>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-sand-border pt-3">
                      <span className="text-xs text-charcoal-muted">
                        {pro.completedJobsCount} completed jobs
                      </span>
                      <Link
                        to={`/pro/${pro.qrSlug}`}
                        className="text-xs font-semibold text-terracotta-dark hover:underline"
                      >
                        View QR Profile &rarr;
                      </Link>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 5. FIVE FLEXIBLE PRICING MODELS */}
      <section className="py-14 sm:py-16">
        <div className="mx-auto max-w-container px-4 sm:px-6">
          <SectionHeading
            eyebrow="Flexible Commerce"
            title="Five pricing models tailored to real-world work"
            subtitle="Whether you need an urgent hourly fix or an itemized commercial quote, agree on terms clearly before work begins."
          />

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {Object.values(PRICING_MODEL_DETAILS).map((pm) => (
              <Card key={pm.code} className="flex flex-col justify-between bg-white" padding="sm">
                <div>
                  <Badge tone="sand">{pm.shortTag}</Badge>
                  <h3 className="mt-3 font-display text-base font-bold text-charcoal">
                    {pm.label}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-charcoal-muted">
                    {pm.description}
                  </p>
                </div>
                <p className="mt-4 border-t border-sand pt-2.5 text-[11px] font-medium text-forest-dark">
                  Best for: {pm.bestFor}
                </p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* 6. FOUR DEDICATED EXPERIENCES */}
      <section className="border-y border-sand-border bg-sand/50 py-14 sm:py-16">
        <div className="mx-auto max-w-container px-4 sm:px-6">
          <SectionHeading
            eyebrow="Role-Tailored Experiences"
            title="One platform, four purpose-built workspaces"
          />

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: <UserCheck className="h-5 w-5 text-terracotta-dark" />,
                role: 'Households',
                desc: 'Post needs, dispatch Available Now pros, compare itemized quotes, and verify work before release.',
                cta: 'Hire for Home',
                to: '/register?role=CUSTOMER_HOUSEHOLD',
              },
              {
                icon: <Wrench className="h-5 w-5 text-forest" />,
                role: 'Skilled Pros',
                desc: 'Build a QR-shareable digital profile, toggle Available Now, send quotes, and track net payouts.',
                cta: 'Join as Pro',
                to: '/register?role=PROVIDER',
              },
              {
                icon: <Building2 className="h-5 w-5 text-charcoal" />,
                role: 'Businesses',
                desc: 'Manage multiple work locations, recurring maintenance orders, quote matrices, and consolidated invoices.',
                cta: 'Business Account',
                to: '/register?role=CUSTOMER_BUSINESS',
              },
              {
                icon: <Sparkles className="h-5 w-5 text-terracotta-dark" />,
                role: 'Lean Operations',
                desc: 'Backed by automated matching, Calendar booking sync, human-verified settlements, and immutable audit logs.',
                cta: 'How It Works',
                to: '/how-it-works',
              },
            ].map((item) => (
              <Card key={item.role} className="flex flex-col justify-between bg-white">
                <div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-ivory border border-sand-border">
                    {item.icon}
                  </div>
                  <h3 className="mt-4 font-display text-lg font-bold text-charcoal">
                    {item.role}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-charcoal-muted">
                    {item.desc}
                  </p>
                </div>
                <Link
                  to={item.to}
                  className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-terracotta-dark hover:underline"
                >
                  {item.cta}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* 7. VERIFIED CUSTOMER FEEDBACK PLACEHOLDER (ZERO FABRICATED TESTIMONIALS) */}
      <section className="py-14 sm:py-16">
        <div className="mx-auto max-w-container px-4 sm:px-6">
          <SectionHeading
            eyebrow="Verified Reviews Only"
            title="Genuine feedback tied to completed Stage-15 jobs"
            subtitle="HIREME™ never publishes unverified or fabricated testimonials. Every public rating is cryptographically tied to a verified completed job."
          />

          <Card className="mt-6 border-dashed bg-white text-center" padding="lg">
            <p className="font-display text-base font-bold text-charcoal">
              Verified Customer Reviews Feed
            </p>
            <p className="mx-auto mt-1.5 max-w-xl text-sm text-charcoal-muted">
              Placeholder notice: Genuine customer reviews appear automatically on professional QR profiles and marketplace listings once jobs complete Stage 14 verification and Stage 15 rating.
            </p>
          </Card>
        </div>
      </section>

      {/* 8. FAQS & FINAL CTA */}
      <section className="border-t border-sand-border bg-white py-14 sm:py-16">
        <div className="mx-auto grid max-w-container grid-cols-1 gap-10 px-4 sm:px-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <SectionHeading eyebrow="Questions" title="Frequently asked questions" />
            <div className="mt-6 space-y-3">
              {HOMEPAGE_FAQS.map((faq, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div
                    key={faq.q}
                    className="rounded-card border border-sand-border bg-ivory"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-display text-sm font-bold text-charcoal"
                    >
                      <span>{faq.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="border-t border-sand-border px-5 py-3.5 text-sm leading-relaxed text-charcoal-muted">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5">
            <Card className="bg-charcoal text-ivory" padding="lg">
              <p className="text-xs font-bold uppercase tracking-wider text-terracotta">
                Start Today
              </p>
              <h3 className="mt-2 font-display text-2xl font-extrabold text-ivory">
                Ready for direct, transparent hiring?
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-ivory/80">
                Create a free Household, Business, or Skilled Professional
                account in under two minutes.
              </p>
              <div className="mt-6 flex flex-col gap-3">
                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  onClick={() => navigate('/register')}
                >
                  Create Free Account
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  fullWidth
                  onClick={() => navigate('/pricing')}
                >
                  Calculate Commissions (10–15%)
                </Button>
              </div>
            </Card>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};
