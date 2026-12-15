import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Sparkles, Zap } from 'lucide-react';
import { PRICING_MODEL_DETAILS } from '../../config/constants';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { hiremeApi } from '../../services/apiClient';
import type {
  BusinessLocation,
  PricingModel,
  RecurrenceRule,
  ServiceCategory,
} from '../../types/hireme';
import { WorkspaceLayout } from '../../components/layout/AppShell';
import {
  Badge,
  Button,
  Card,
  ErrorBanner,
  Input,
  Select,
  Textarea,
} from '../../components/ui/Primitives';

export const PostNeedWizardPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const isBusiness = user?.role === 'CUSTOMER_BUSINESS';
  const directProviderId = searchParams.get('directProviderId') || '';

  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [locations, setLocations] = useState<BusinessLocation[]>([]);

  const [categoryId, setCategoryId] = useState(
    searchParams.get('categoryId') || 'cat_plumbing'
  );
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [pricingModel, setPricingModel] = useState<PricingModel>('QUOTATION');
  const [budgetAmount, setBudgetAmount] = useState('');
  const [locationCity, setLocationCity] = useState(
    user?.customerProfile?.primaryCity || ''
  );
  const [locationAddress, setLocationAddress] = useState(
    user?.customerProfile?.defaultAddress || ''
  );
  const [preferredDate, setPreferredDate] = useState('');
  const [isUrgentAvailableNow, setIsUrgentAvailableNow] = useState(false);

  // Business-specific fields
  const [businessLocationId, setBusinessLocationId] = useState('');
  const [workOrderNumber, setWorkOrderNumber] = useState('');
  const [recurrenceRule, setRecurrenceRule] = useState<RecurrenceRule>('NONE');

  // AI Scope Helper state
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState<{
    suggestedPricingModel?: string;
    checklist?: string[];
    safetyNote?: string;
    mode?: string;
  } | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const market = await hiremeApi.getPublicMarketplace({});
        if (market.categories?.length) {
          setCategories(market.categories);
          if (!searchParams.get('categoryId')) {
            setCategoryId(market.categories[0].categoryId);
          }
        }
      } catch {
        // Fallback options used if unconfigured
      }

      if (isBusiness) {
        try {
          const locRes = await hiremeApi.getBusinessLocations();
          setLocations(locRes.locations || []);
          if (locRes.locations?.length) {
            setBusinessLocationId(locRes.locations[0].locationId);
            setLocationCity(locRes.locations[0].city);
            setLocationAddress(locRes.locations[0].streetAddress);
          }
        } catch {
          // Non-blocking
        }
      }
    })();
  }, [isBusiness, searchParams]);

  const handleSelectBusinessSite = (locId: string) => {
    setBusinessLocationId(locId);
    const chosen = locations.find((l) => l.locationId === locId);
    if (chosen) {
      setLocationCity(chosen.city);
      setLocationAddress(chosen.streetAddress);
    }
  };

  const handleAiStructureScope = async () => {
    if (!description.trim()) {
      showToast(
        'Add a brief description first',
        'Type a sentence describing the job before running the scope assistant.',
        'info'
      );
      return;
    }
    setAiLoading(true);
    try {
      const res = await hiremeApi.runAiAssistant('JOB_SCOPE', description);
      let parsed: Record<string, unknown> = {};
      try {
        const cleaned = res.output.replace(/```json|```/g, '').trim();
        parsed = JSON.parse(cleaned);
      } catch {
        parsed = { checklist: [res.output] };
      }
      setAiSuggestions({
        suggestedPricingModel: String(parsed.suggestedPricingModel || ''),
        checklist: Array.isArray(parsed.checklist)
          ? (parsed.checklist as string[])
          : [],
        safetyNote: String(parsed.safetyNote || ''),
        mode: res.mode,
      });
    } catch (err) {
      showToast(
        'Assistant unavailable',
        err instanceof Error ? err.message : 'Unable to structure scope.',
        'error'
      );
    } finally {
      setAiLoading(false);
    }
  };

  const submitJob = async (saveAsDraft: boolean) => {
    setSubmitting(true);
    setError('');
    try {
      const res = await hiremeApi.createJob({
        categoryId,
        title,
        description,
        pricingModel,
        budgetAmount: Number(budgetAmount) || 0,
        locationCity,
        locationAddress,
        preferredDate: preferredDate || new Date().toISOString(),
        isUrgentAvailableNow,
        directProviderId,
        businessLocationId: isBusiness ? businessLocationId : '',
        workOrderNumber: isBusiness ? workOrderNumber : '',
        recurrenceRule: isBusiness ? recurrenceRule : 'NONE',
        saveAsDraft,
      });

      showToast(
        saveAsDraft ? 'Draft Saved' : 'Requirement Published',
        saveAsDraft
          ? `Saved ${res.job.jobCode} in Stage 01 Draft.`
          : directProviderId
          ? `Direct-hire request ${res.job.jobCode} sent.`
          : `Matching & dispatch active for ${res.job.jobCode}.`,
        'success'
      );
      navigate(`/customer/jobs/${res.job.jobId}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to create requirement.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const categoryOptions =
    categories.length > 0
      ? categories.map((c) => ({ value: c.categoryId, label: c.name }))
      : [
          { value: 'cat_plumbing', label: 'Plumbing & Pipework' },
          { value: 'cat_electrical', label: 'Electrical & Wiring' },
          { value: 'cat_hvac', label: 'HVAC & Climate Control' },
          { value: 'cat_carpentry', label: 'Carpentry & Joinery' },
          { value: 'cat_facility', label: 'Commercial & Facility Upkeep' },
          { value: 'cat_tech', label: 'IT, Networking & Digital Pros' },
        ];

  return (
    <WorkspaceLayout
      title={isBusiness ? 'Create Business Work Order' : 'Post a Need'}
      subtitle={
        directProviderId
          ? 'Direct-hire request addressed to your selected professional.'
          : 'Describe your scope, select a pricing model, and match with verified professionals.'
      }
      primaryAction={
        <Button variant="outline" size="sm" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>
      }
    >
      <div className="mx-auto max-w-3xl space-y-6">
        {directProviderId && (
          <Card className="border-forest/40 bg-forest-tint" padding="sm">
            <p className="text-xs font-semibold text-forest-dark">
              Direct Hire Mode Active — This requirement will be dispatched
              directly to your chosen professional ({directProviderId}).
            </p>
          </Card>
        )}

        {error && <ErrorBanner title="Cannot publish requirement" message={error} />}

        <Card className="bg-white" padding="lg">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submitJob(false);
            }}
            className="space-y-6"
          >
            {/* Step 1: Service & Title */}
            <div className="space-y-4">
              <h2 className="font-display text-base font-bold text-charcoal">
                1. Requirement &amp; Trade Category
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Select
                  label="Service Category"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  options={categoryOptions}
                />
                <Input
                  label="Short Requirement Title"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Replace leaking copper shutoff valve"
                />
              </div>

              <Textarea
                label="Detailed Scope & Site Notes"
                rows={4}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the problem, access hours, equipment model, and desired outcome..."
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  loading={aiLoading}
                  onClick={handleAiStructureScope}
                >
                  <Sparkles className="h-4 w-4 text-terracotta-dark" />
                  Suggest Scope Checklist
                </Button>
                <span className="text-[11px] text-charcoal-muted">
                  Emails &amp; phone numbers are stripped automatically before AI assistance.
                </span>
              </div>

              {aiSuggestions && (
                <div className="rounded-lg border border-sand-dark bg-ivory p-4 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-display font-bold text-charcoal">
                      Recommended Scope Checklist
                    </span>
                    <Badge tone="sand">{aiSuggestions.mode}</Badge>
                  </div>
                  {aiSuggestions.suggestedPricingModel && (
                    <p className="mt-1.5 text-charcoal-muted">
                      Suggested Pricing Model:{' '}
                      <strong className="text-charcoal">
                        {aiSuggestions.suggestedPricingModel}
                      </strong>
                    </p>
                  )}
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-charcoal">
                    {(aiSuggestions.checklist || []).map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                  {aiSuggestions.safetyNote && (
                    <p className="mt-2 text-[11px] text-forest-dark">
                      {aiSuggestions.safetyNote}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Step 2: 5 Pricing Models */}
            <div className="space-y-3 border-t border-sand pt-5">
              <h2 className="font-display text-base font-bold text-charcoal">
                2. Select Pricing Model
              </h2>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {Object.values(PRICING_MODEL_DETAILS).map((pm) => {
                  const selected = pricingModel === pm.code;
                  return (
                    <button
                      key={pm.code}
                      type="button"
                      onClick={() => setPricingModel(pm.code)}
                      className={`rounded-lg border p-3 text-left transition-colors ${
                        selected
                          ? 'border-terracotta bg-terracotta-tint'
                          : 'border-sand-border bg-ivory hover:bg-sand/60'
                      }`}
                    >
                      <p className="font-display text-xs font-bold text-charcoal">
                        {pm.label}
                      </p>
                      <p className="mt-1 text-[11px] text-charcoal-muted">
                        {pm.description}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-2">
                <Input
                  label={
                    pricingModel === 'QUOTATION'
                      ? 'Target Budget Estimate (Optional, USD)'
                      : `Proposed ${PRICING_MODEL_DETAILS[pricingModel].shortTag} Rate / Amount (USD)`
                  }
                  type="number"
                  min="0"
                  step="0.01"
                  value={budgetAmount}
                  onChange={(e) => setBudgetAmount(e.target.value)}
                  placeholder="e.g. 150"
                />
                <Input
                  label="Preferred Start Date / Time"
                  type="datetime-local"
                  value={preferredDate}
                  onChange={(e) => setPreferredDate(e.target.value)}
                />
              </div>
            </div>

            {/* Step 3: Location & Urgency / Business Multi-Site */}
            <div className="space-y-4 border-t border-sand pt-5">
              <h2 className="font-display text-base font-bold text-charcoal">
                3. Location, Timing &amp; Dispatch
              </h2>

              {isBusiness && (
                <div className="grid grid-cols-1 gap-4 rounded-lg border border-sand-border bg-ivory p-4 sm:grid-cols-3">
                  <Select
                    label="Work Location"
                    value={businessLocationId}
                    onChange={(e) => handleSelectBusinessSite(e.target.value)}
                    options={[
                      { value: '', label: 'Custom / One-off Site' },
                      ...locations.map((l) => ({
                        value: l.locationId,
                        label: `${l.siteLabel} (${l.city})`,
                      })),
                    ]}
                  />
                  <Input
                    label="Internal Work Order #"
                    value={workOrderNumber}
                    onChange={(e) => setWorkOrderNumber(e.target.value)}
                    placeholder="Auto-generated if blank"
                  />
                  <Select
                    label="Recurring Schedule"
                    value={recurrenceRule}
                    onChange={(e) =>
                      setRecurrenceRule(e.target.value as RecurrenceRule)
                    }
                    options={[
                      { value: 'NONE', label: 'One-Time Work Order' },
                      { value: 'WEEKLY', label: 'Weekly Recurring' },
                      { value: 'BIWEEKLY', label: 'Bi-Weekly Recurring' },
                      { value: 'MONTHLY', label: 'Monthly Recurring' },
                    ]}
                  />
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="City / Service Area"
                  required
                  value={locationCity}
                  onChange={(e) => setLocationCity(e.target.value)}
                  placeholder="Austin"
                />
                <Input
                  label="Site Address (Shared upon booking)"
                  value={locationAddress}
                  onChange={(e) => setLocationAddress(e.target.value)}
                  placeholder="Street address & suite"
                />
              </div>

              <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-sand-border bg-ivory p-3.5">
                <input
                  type="checkbox"
                  checked={isUrgentAvailableNow}
                  onChange={(e) => setIsUrgentAvailableNow(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-sand-dark text-terracotta-dark focus:ring-terracotta"
                />
                <div>
                  <span className="inline-flex items-center gap-1.5 font-display text-sm font-bold text-charcoal">
                    <Zap className="h-4 w-4 text-terracotta-dark" />
                    Urgent &ldquo;Available Now&rdquo; Dispatch
                  </span>
                  <p className="mt-0.5 text-xs text-charcoal-muted">
                    Prioritize verified professionals actively online right now
                    with 20-minute cascading dispatch alerts.
                  </p>
                </div>
              </label>
            </div>

            {/* Submit Actions */}
            <div className="flex flex-col-reverse gap-3 border-t border-sand pt-5 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                loading={submitting}
                onClick={() => void submitJob(true)}
              >
                Save as Draft (Stage 01)
              </Button>
              <Button type="submit" variant="primary" size="lg" loading={submitting}>
                {directProviderId
                  ? 'Send Direct Hire Request'
                  : 'Publish & Dispatch Now'}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </WorkspaceLayout>
  );
};
