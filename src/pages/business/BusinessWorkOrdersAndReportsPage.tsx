import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Briefcase,
  CalendarClock,
  Download,
  FileBarChart2,
  PlusCircle,
  Star,
} from 'lucide-react';
import { formatCurrency } from '../../config/constants';
import { useToast } from '../../context/ToastContext';
import { hiremeApi } from '../../services/apiClient';
import type {
  BusinessQuoteMatrixRow,
  BusinessSpendReport,
  CustomerDashboardData,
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
  Select,
  SkeletonCard,
  StageBadge,
  VerificationBadge,
} from '../../components/ui/Primitives';

/* ============================================================================
 * 1. WORK ORDERS & QUOTATION COMPARISON MATRIX (/business/work-orders)
 * ========================================================================== */
export const BusinessWorkOrdersPage: React.FC = () => {
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [dash, setDash] = useState<CustomerDashboardData | null>(null);
  const [quotesMatrix, setQuotesMatrix] = useState<BusinessQuoteMatrixRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [recurrenceOnly, setRecurrenceOnly] = useState(false);
  const [acceptingQuoteId, setAcceptingQuoteId] = useState('');

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [d, qm] = await Promise.all([
        hiremeApi.getCustomerDashboard(),
        hiremeApi.getBusinessQuotesMatrix(),
      ]);
      setDash(d);
      setQuotesMatrix(qm.quotesMatrix || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load work orders.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const filteredJobs = useMemo(() => {
    return (dash?.jobs || []).filter((j) => {
      if (locationFilter && j.businessLocationId !== locationFilter) return false;
      if (recurrenceOnly && j.recurrenceRule === 'NONE') return false;
      return true;
    });
  }, [dash, locationFilter, recurrenceOnly]);

  const handleAcceptFromMatrix = async (jobId: string, quoteId: string) => {
    setAcceptingQuoteId(quoteId);
    try {
      await hiremeApi.acceptQuotation(jobId, quoteId);
      showToast(
        'Provider Selected',
        'Work order moved to Stage 05. Confirm schedule next.',
        'success'
      );
      await loadAll();
      navigate(`/business/jobs/${jobId}`);
    } catch (err) {
      showToast(
        'Selection Error',
        err instanceof Error ? err.message : 'Unable to accept quotation.',
        'error'
      );
    } finally {
      setAcceptingQuoteId('');
    }
  };

  return (
    <WorkspaceLayout
      title="Work Orders & Quotation Comparison"
      subtitle="Filter orders by work location, track recurring schedules, and compare incoming vendor quotes side by side."
      primaryAction={
        <Button
          variant="primary"
          onClick={() => navigate('/customer/post-job')}
        >
          <PlusCircle className="h-4 w-4" />
          New Work Order
        </Button>
      }
    >
      {loading ? (
        <SkeletonCard rows={5} />
      ) : error ? (
        <ErrorBanner message={error} onRetry={loadAll} />
      ) : (
        <div className="space-y-8">
          {/* Filters */}
          <Card className="bg-white" padding="sm">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="sm:w-72">
                <Select
                  label="Filter by Work Location"
                  value={locationFilter}
                  onChange={(e) => setLocationFilter(e.target.value)}
                  options={[
                    { value: '', label: 'All Work Locations' },
                    ...(dash?.businessLocations || []).map((l) => ({
                      value: l.locationId,
                      label: `${l.siteLabel} (${l.city})`,
                    })),
                  ]}
                />
              </div>
              <button
                type="button"
                onClick={() => setRecurrenceOnly((v) => !v)}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-4 text-xs font-semibold ${
                  recurrenceOnly
                    ? 'border-forest bg-forest-tint text-forest-dark'
                    : 'border-sand-dark bg-ivory text-charcoal'
                }`}
              >
                <CalendarClock className="h-4 w-4" />
                Recurring Maintenance Only
              </button>
            </div>
          </Card>

          {/* Work Orders List */}
          <div className="space-y-3">
            <h2 className="font-display text-lg font-bold text-charcoal">
              Work Orders ({filteredJobs.length})
            </h2>
            {filteredJobs.length === 0 ? (
              <EmptyState
                icon={<Briefcase className="h-5 w-5" />}
                title="No matching work orders"
                description="Adjust your site filters or create a new one-off or recurring work order."
              />
            ) : (
              filteredJobs.map((job) => (
                <Card key={job.jobId} className="bg-white" padding="sm">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-charcoal">
                          {job.workOrderNumber || job.jobCode}
                        </span>
                        <StageBadge stage={job.currentStage} />
                        {job.recurrenceRule !== 'NONE' && (
                          <Badge tone="forest">{job.recurrenceRule}</Badge>
                        )}
                      </div>
                      <h3 className="mt-1 font-display text-base font-bold text-charcoal">
                        {job.title}
                      </h3>
                      <p className="text-xs text-charcoal-muted">
                        {job.locationCity} · {job.pricingModel}{' '}
                        {Number(job.agreedAmount) > 0 &&
                          `· ${formatCurrency(job.agreedAmount)}`}
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => navigate(`/business/jobs/${job.jobId}`)}
                    >
                      Manage Order
                    </Button>
                  </div>
                </Card>
              ))
            )}
          </div>

          {/* Quotation Comparison Matrix */}
          <Card className="bg-white">
            <h2 className="font-display text-lg font-bold text-charcoal">
              Vendor Quotation Comparison Matrix ({quotesMatrix.length})
            </h2>
            {quotesMatrix.length === 0 ? (
              <p className="mt-2 text-sm text-charcoal-muted">
                Submitted professional quotations for your work orders will
                appear here for side-by-side selection.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {quotesMatrix.map((row) => (
                  <div
                    key={row.quote.quoteId}
                    className="flex flex-col justify-between gap-3 rounded-lg border border-sand-border bg-ivory p-4 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-charcoal">
                          {row.workOrderNumber || row.jobCode}
                        </span>
                        <span className="text-xs font-semibold text-charcoal">
                          {row.jobTitle}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-sm font-bold text-charcoal">
                          {row.providerName}
                        </span>
                        <VerificationBadge status={row.providerBadge} />
                        <span className="inline-flex items-center gap-1 text-xs text-charcoal-muted">
                          <Star className="h-3.5 w-3.5 text-terracotta" />
                          {row.providerRating > 0
                            ? `${row.providerRating.toFixed(1)}/5`
                            : 'No reviews'}
                        </span>
                      </div>
                      <p className="text-xs text-charcoal-muted">
                        Duration: {row.quote.estimatedDuration} ·{' '}
                        {row.quote.scopeNotes}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-3">
                      <div className="text-right">
                        <p className="font-display text-lg font-extrabold tabular-nums text-charcoal">
                          {formatCurrency(row.quote.totalAmount)}
                        </p>
                        <Badge tone="sand">{row.quote.status}</Badge>
                      </div>
                      {row.quote.status === 'SUBMITTED' && (
                        <Button
                          variant="trust"
                          size="sm"
                          loading={acceptingQuoteId === row.quote.quoteId}
                          onClick={() =>
                            void handleAcceptFromMatrix(
                              row.quote.jobId,
                              row.quote.quoteId
                            )
                          }
                        >
                          Select Vendor
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </WorkspaceLayout>
  );
};

/* ============================================================================
 * 2. BUSINESS INVOICES, LOCATION SPEND & REPORTING (/business/reports)
 * ========================================================================== */
export const BusinessReportsPage: React.FC = () => {
  const { showToast } = useToast();
  const [report, setReport] = useState<BusinessSpendReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [bizPayRef, setBizPayRef] = useState('');
  const [upgrading, setUpgrading] = useState(false);

  const loadReport = async () => {
    setLoading(true);
    setError('');
    try {
      setReport(await hiremeApi.getBusinessSpendReport());
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load business report.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadReport();
  }, []);

  const exportCsv = () => {
    if (!report?.invoices.length) return;
    const headers = [
      'InvoiceNumber',
      'Type',
      'GrossAmount',
      'Status',
      'PaymentRef',
      'CreatedAt',
    ];
    const lines = [
      headers.join(','),
      ...report.invoices.map((tx) =>
        [
          tx.invoiceNumber,
          tx.transactionType,
          tx.grossAmount,
          tx.settlementStatus,
          `"${String(tx.paymentMethodRef || '').replace(/"/g, '""')}"`,
          tx.createdAt,
        ].join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `HIREME_Business_Invoices_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleRequestBizPackage = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpgrading(true);
    try {
      await hiremeApi.requestSubscription('BIZ_STARTER', bizPayRef);
      setBizPayRef('');
      showToast(
        'Package Requested',
        'Business Operations Starter submitted for Admin confirmation.',
        'success'
      );
      await loadReport();
    } catch (err) {
      showToast(
        'Error',
        err instanceof Error ? err.message : 'Could not request package.',
        'error'
      );
    } finally {
      setUpgrading(false);
    }
  };

  return (
    <WorkspaceLayout
      title="Invoices & Business Reporting"
      subtitle="Consolidated spend by work location, settlement status tracking, and accounting CSV exports."
      primaryAction={
        report?.invoices.length ? (
          <Button variant="outline" onClick={exportCsv}>
            <Download className="h-4 w-4" />
            Export Invoices CSV
          </Button>
        ) : undefined
      }
    >
      {loading ? (
        <SkeletonCard rows={5} />
      ) : error ? (
        <ErrorBanner message={error} onRetry={loadReport} />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <KpiMetricTile
              label="Total Locations"
              value={report?.summary.totalLocations || 0}
            />
            <KpiMetricTile
              label="Total Work Orders"
              value={report?.summary.totalWorkOrders || 0}
            />
            <KpiMetricTile
              label="Verified Spend"
              value={formatCurrency(report?.summary.totalVerifiedSpend || 0)}
              accent="forest"
            />
            <KpiMetricTile
              label="Pending Settlement"
              value={formatCurrency(report?.summary.totalPendingSpend || 0)}
              accent="terracotta"
            />
          </div>

          <Card className="bg-white">
            <h2 className="font-display text-lg font-bold text-charcoal">
              Spend Breakdown by Work Location
            </h2>
            {!report?.spendByLocation.length ? (
              <p className="mt-2 text-sm text-charcoal-muted">
                No location spend data recorded yet.
              </p>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {report.spendByLocation.map((loc) => (
                  <div
                    key={loc.locationId}
                    className="rounded-lg border border-sand-border bg-ivory p-4"
                  >
                    <p className="font-display text-sm font-bold text-charcoal">
                      {loc.siteLabel}
                    </p>
                    <p className="text-xs text-charcoal-muted">{loc.city}</p>
                    <div className="mt-3 flex items-baseline justify-between border-t border-sand pt-2">
                      <span className="text-xs text-charcoal-muted">
                        {loc.jobCount} work orders
                      </span>
                      <span className="font-display text-base font-bold tabular-nums text-charcoal">
                        {formatCurrency(loc.totalSpend)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="bg-white">
            <div className="flex items-center gap-2">
              <FileBarChart2 className="h-5 w-5 text-terracotta-dark" />
              <h2 className="font-display text-lg font-bold text-charcoal">
                Consolidated Invoices ({report?.invoices.length || 0})
              </h2>
            </div>
            {!report?.invoices.length ? (
              <div className="mt-4">
                <EmptyState
                  title="No invoices generated yet"
                  description="Invoices appear automatically as work orders enter Stage 12 Payment Pending."
                />
              </div>
            ) : (
              <div className="mt-4 space-y-2.5">
                {report.invoices.map((inv) => (
                  <div
                    key={inv.transactionId}
                    className="flex flex-col justify-between gap-2 rounded-lg border border-sand-border bg-ivory p-3.5 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-charcoal">
                          {inv.invoiceNumber}
                        </span>
                        <Badge
                          tone={
                            inv.settlementStatus === 'VERIFIED'
                              ? 'forest'
                              : 'terracotta'
                          }
                        >
                          {inv.settlementStatus}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-charcoal-muted">
                        {inv.transactionType} · Ref:{' '}
                        {inv.paymentMethodRef || 'Pending'} ·{' '}
                        {new Date(inv.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <span className="font-display text-base font-bold tabular-nums text-charcoal">
                      {formatCurrency(inv.grossAmount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="bg-white">
            <h2 className="font-display text-base font-bold text-charcoal">
              Business Service Package (BIZ_STARTER · $49/mo)
            </h2>
            <p className="mt-1 text-xs text-charcoal-muted">
              Submit payment reference to request Business Operations Starter
              activation.
            </p>
            <form
              onSubmit={handleRequestBizPackage}
              className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end"
            >
              <div className="flex-1">
                <Input
                  label="Payment Reference"
                  required
                  value={bizPayRef}
                  onChange={(e) => setBizPayRef(e.target.value)}
                  placeholder="Wire / ACH / Invoice reference"
                />
              </div>
              <Button type="submit" variant="secondary" loading={upgrading}>
                Request Package Activation
              </Button>
            </form>
          </Card>
        </div>
      )}
    </WorkspaceLayout>
  );
};
