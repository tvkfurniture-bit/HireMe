import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calculator,
  CheckCircle2,
  Mail,
  Send,
  ShieldCheck,
} from 'lucide-react';
import {
  APP_ENV,
  calculateClientCommissionPreview,
  EDITORIAL_PHOTOS,
  formatCurrency,
  JOB_STAGE_META,
  ORDERED_LIFECYCLE_STAGES,
  PLATFORM_PLANS,
} from '../../config/constants';
import { useToast } from '../../context/ToastContext';
import { hiremeApi } from '../../services/apiClient';
import { PublicLayout } from '../../components/layout/AppShell';
import {
  Badge,
  Button,
  Card,
  Input,
  PhotoFrame,
  SectionHeading,
  Select,
  Textarea,
} from '../../components/ui/Primitives';

/* ============================================================================
 * 1. HOW IT WORKS (/how-it-works)
 * ========================================================================== */
export const HowItWorksPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <PublicLayout>
      <div className="mx-auto max-w-container space-y-12 px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <Badge tone="forest">Structured 15-Stage Execution</Badge>
            <h1 className="mt-3 font-display text-3xl font-extrabold text-charcoal sm:text-4xl">
              From urgent need to verified payout in 15 transparent stages
            </h1>
            <p className="mt-3 text-base leading-relaxed text-charcoal-muted">
              HIREME™ removes informal guesswork from skilled hiring. Every job
              records timestamped handoffs between customer, professional, and
              operations—backed by Google Calendar scheduling and deterministic
              settlement checks.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button variant="primary" onClick={() => navigate('/register')}>
                Get Started Free
              </Button>
              <Button variant="outline" onClick={() => navigate('/pricing')}>
                Explore Commissions
              </Button>
            </div>
          </div>
          <div className="lg:col-span-5">
            <PhotoFrame
              src={EDITORIAL_PHOTOS.craftsmanship}
              alt="Precision carpentry and skilled craftwork in progress"
              fallbackLabel="15-Stage Skilled Execution"
              aspectClass="aspect-[4/3]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ORDERED_LIFECYCLE_STAGES.map((code) => {
            const meta = JOB_STAGE_META[code];
            return (
              <Card key={code} className="bg-white" padding="sm">
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-charcoal font-display text-xs font-bold tabular-nums text-ivory">
                    {meta.stepNumber}
                  </span>
                  <Badge tone={meta.tone}>{meta.milestone}</Badge>
                </div>
                <h2 className="mt-3 font-display text-base font-bold text-charcoal">
                  {meta.label}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-charcoal-muted">
                  {meta.description}
                </p>
              </Card>
            );
          })}
        </div>
      </div>
    </PublicLayout>
  );
};

/* ============================================================================
 * 2. PRICING & DETERMINISTIC COMMISSION CALCULATOR (/pricing)
 * ========================================================================== */
export const PricingCalculatorPage: React.FC = () => {
  const navigate = useNavigate();
  const [grossInput, setGrossInput] = useState('500');
  const [selectedRate, setSelectedRate] = useState('0.12');

  const breakdown = useMemo(() => {
    const num = Number(grossInput);
    const rate = Number(selectedRate);
    return calculateClientCommissionPreview(
      Number.isFinite(num) && num > 0 ? num : 0,
      Number.isFinite(rate) ? rate : 0.12
    );
  }, [grossInput, selectedRate]);

  return (
    <PublicLayout>
      <div className="mx-auto max-w-container space-y-12 px-4 py-12 sm:px-6">
        <SectionHeading
          eyebrow="Transparent Economics"
          title="10%–15% commission only on completed platform jobs"
          subtitle="Zero pay-per-lead gambling. Customers post needs free; professionals pay a predictable commission only after Stage 13 settlement verification."
        />

        {/* Interactive Deterministic Calculator */}
        <Card className="bg-white" padding="lg">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-6">
              <div className="flex items-center gap-2">
                <Calculator className="h-5 w-5 text-terracotta-dark" />
                <h2 className="font-display text-lg font-bold text-charcoal">
                  Deterministic Commission Calculator
                </h2>
              </div>
              <Input
                label="Agreed Job Value (USD)"
                type="number"
                min="1"
                step="1"
                value={grossInput}
                onChange={(e) => setGrossInput(e.target.value)}
              />
              <Select
                label="Applicable Commission Tier (10%–15%)"
                value={selectedRate}
                onChange={(e) => setSelectedRate(e.target.value)}
                options={[
                  { value: '0.10', label: '10% — Verified Pro Annual / Enterprise' },
                  { value: '0.11', label: '11% — Verified Pro Monthly' },
                  { value: '0.12', label: '12% — Standard Trade Category / Business Starter' },
                  { value: '0.14', label: '14% — Standard Independent (Free Tier)' },
                  { value: '0.15', label: '15% — Maximum Marketplace Cap' },
                ]}
              />
            </div>

            <div className="flex flex-col justify-center rounded-card border border-sand-border bg-ivory p-6 lg:col-span-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-charcoal-muted">
                Exact Ledger Breakdown
              </p>
              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <dt className="text-charcoal-muted">Gross Job Amount</dt>
                  <dd className="font-display font-bold tabular-nums text-charcoal">
                    {formatCurrency(breakdown.grossAmount)}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-charcoal-muted">
                    Platform Commission ({Math.round(breakdown.commissionRate * 100)}%)
                  </dt>
                  <dd className="font-display font-semibold tabular-nums text-terracotta-dark">
                    - {formatCurrency(breakdown.commissionAmount)}
                  </dd>
                </div>
                <div className="flex items-center justify-between border-t border-sand-dark pt-3">
                  <dt className="font-display font-bold text-charcoal">
                    Net Professional Payout
                  </dt>
                  <dd className="font-display text-xl font-extrabold tabular-nums text-forest">
                    {formatCurrency(breakdown.netProviderPayout)}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </Card>

        {/* Plans */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
          {PLATFORM_PLANS.map((plan) => (
            <Card key={plan.code} className="flex flex-col justify-between bg-white">
              <div>
                <Badge tone={plan.code.startsWith('PRO') ? 'forest' : 'sand'}>
                  {plan.audience}
                </Badge>
                <h3 className="mt-3 font-display text-lg font-bold text-charcoal">
                  {plan.name}
                </h3>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="font-display text-3xl font-extrabold tabular-nums text-charcoal">
                    {formatCurrency(plan.price)}
                  </span>
                  <span className="text-xs text-charcoal-muted">/{plan.cycle}</span>
                </div>
                <ul className="mt-4 space-y-2 text-xs text-charcoal-muted">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-forest" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Button
                variant={plan.code === 'PRO_MONTHLY' ? 'primary' : 'outline'}
                fullWidth
                className="mt-6"
                onClick={() => navigate('/register')}
              >
                Select {plan.name}
              </Button>
            </Card>
          ))}
        </div>
      </div>
    </PublicLayout>
  );
};

/* ============================================================================
 * 3. ABOUT PAGE (/about)
 * ========================================================================== */
export const AboutPage: React.FC = () => (
  <PublicLayout>
    <div className="mx-auto max-w-container space-y-10 px-4 py-12 sm:px-6">
      <SectionHeading
        eyebrow="About HIREME™"
        title="Creating a fairer, direct-first service economy"
        subtitle="Hire Direct. Work Smart. Earn More."
      />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-4 text-base leading-relaxed text-charcoal-muted lg:col-span-7">
          <p>
            HIREME™ was architected to eliminate the friction between people who
            need skilled, reliable work done and the independent professionals who
            do it best.
          </p>
          <p>
            Instead of locking skilled workers behind hidden contact walls, every
            verified tradesperson and freelancer receives a portable QR-shareable
            digital profile. Meanwhile, households and multi-site businesses get
            predictable 15-stage tracking, five flexible pricing models, and
            verified credentials.
          </p>
          <p>
            Under the hood, HIREME™ runs on a lean 25-table Google Workspace
            operational engine designed to keep platform overhead low so
            commissions remain transparent at 10%–15%.
          </p>
        </div>
        <div className="lg:col-span-5">
          <PhotoFrame
            src={EDITORIAL_PHOTOS.businessSite}
            alt="Modern commercial workspace managed through HIREME Business Work Orders"
            fallbackLabel="HIREME™ Direct Economy"
            aspectClass="aspect-[4/3]"
          />
        </div>
      </div>
    </div>
  </PublicLayout>
);

/* ============================================================================
 * 4. CONTACT & SUPPORT TICKET PAGE (/contact & /support)
 * ========================================================================== */
export const ContactAndSupportPage: React.FC<{ mode: 'contact' | 'support' }> = ({
  mode,
}) => {
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedTicketId, setSubmittedTicketId] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = (await hiremeApi.createPublicSupportTicket({
        email,
        subject,
        description,
      })) as { ticketId?: string };
      setSubmittedTicketId(res.ticketId || 'RECEIVED');
      setSubject('');
      setDescription('');
      showToast('Ticket Submitted', 'Our operations team has logged your request.', 'success');
    } catch (err) {
      showToast(
        'Submission Error',
        err instanceof Error ? err.message : 'Unable to submit ticket.',
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <div className="mx-auto max-w-container px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <SectionHeading
              eyebrow={mode === 'contact' ? 'Contact Us' : 'Help & Support'}
              title={
                mode === 'contact'
                  ? 'Partner or get in touch'
                  : 'Submit a support enquiry'
              }
              subtitle="Requests are logged directly into our operations ticket queue for human review."
            />
            <Card className="bg-sand/60" padding="sm">
              <div className="flex items-center gap-2.5 text-sm text-charcoal">
                <Mail className="h-4 w-4 text-terracotta-dark" />
                <span>{APP_ENV.SUPPORT_EMAIL}</span>
              </div>
            </Card>
          </div>

          <div className="lg:col-span-7">
            <Card className="bg-white" padding="lg">
              {submittedTicketId ? (
                <div className="space-y-3 text-center py-6">
                  <ShieldCheck className="mx-auto h-10 w-10 text-forest" />
                  <h2 className="font-display text-xl font-bold text-charcoal">
                    Enquiry Logged
                  </h2>
                  <p className="text-sm text-charcoal-muted">
                    Reference ID:{' '}
                    <code className="rounded bg-sand px-2 py-0.5 font-semibold text-charcoal">
                      {submittedTicketId}
                    </code>
                  </p>
                  <Button
                    variant="outline"
                    onClick={() => setSubmittedTicketId('')}
                  >
                    Send Another Enquiry
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <Input
                    label="Your Email Address"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                  />
                  <Input
                    label="Subject"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Verification enquiry, business onboarding, or job help"
                  />
                  <Textarea
                    label="Details"
                    rows={5}
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe your question or include a job code (e.g. HM-2026-0001)..."
                  />
                  <Button type="submit" variant="primary" loading={submitting}>
                    <Send className="h-4 w-4" />
                    Submit Enquiry
                  </Button>
                </form>
              )}
            </Card>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
};

/* ============================================================================
 * 5. LEGAL PAGES (/legal/terms, /legal/privacy, /legal/cookies)
 * ========================================================================== */
export const LegalDocumentPage: React.FC<{
  doc: 'terms' | 'privacy' | 'cookies';
}> = ({ doc }) => {
  const titles = {
    terms: 'Terms & Conditions',
    privacy: 'Privacy & Data Protection Policy',
    cookies: 'Cookie & Local Storage Notice',
  };

  return (
    <PublicLayout>
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <Card className="bg-white" padding="lg">
          <Badge tone="sand">Legal Governance</Badge>
          <h1 className="mt-3 font-display text-3xl font-extrabold text-charcoal">
            {titles[doc]}
          </h1>
          <div className="mt-6 space-y-4 text-sm leading-relaxed text-charcoal-muted">
            {doc === 'terms' && (
              <>
                <p>
                  HIREME™ operates as a direct-first skilled services marketplace.
                  Professionals act as independent contractors or businesses and
                  remain responsible for trade licensing, insurance, and workmanship.
                </p>
                <p>
                  Platform commissions of 10%–15% apply strictly to completed
                  platform-generated jobs verified through Stage 13 settlement.
                  High-impact administrative actions (verifications, settlement
                  approvals, dispute resolutions) are logged in an immutable audit
                  trail.
                </p>
              </>
            )}
            {doc === 'privacy' && (
              <>
                <p>
                  Account data, job records, and verification documents are stored
                  in the operator&apos;s Google Workspace environment (Google Sheets
                  and private Google Drive folders). Public QR profiles expose only
                  approved professional details and verified completed-job reviews.
                </p>
                <p>
                  Optional AI scope and bio assistance strips emails and phone
                  numbers before calling Google Gemini free-tier APIs.
                </p>
              </>
            )}
            {doc === 'cookies' && (
              <>
                <p>
                  HIREME™ uses zero third-party advertising cookies. Browser{' '}
                  <code>localStorage</code> is used solely to persist your signed
                  HMAC-SHA256 authentication session token so you stay signed in
                  across page refreshes.
                </p>
              </>
            )}
          </div>
        </Card>
      </div>
    </PublicLayout>
  );
};
