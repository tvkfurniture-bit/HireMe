import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  CalendarClock,
  MapPin,
  PlusCircle,
} from 'lucide-react';
import { formatCurrency } from '../../config/constants';
import { useToast } from '../../context/ToastContext';
import { hiremeApi } from '../../services/apiClient';
import type {
  BusinessLocation,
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
  Modal,
  SkeletonCard,
  StageBadge,
  Textarea,
} from '../../components/ui/Primitives';

/* ============================================================================
 * 1. BUSINESS OVERVIEW DASHBOARD (/business/dashboard)
 * ========================================================================== */
export const BusinessDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [data, setData] = useState<CustomerDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      setData(await hiremeApi.getCustomerDashboard());
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load business overview.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const metrics = useMemo(() => {
    const jobs = data?.jobs || [];
    const active = jobs.filter(
      (j) =>
        !['14_COMPLETED', '15_RATED_ARCHIVED', 'CANCELLED'].includes(
          j.currentStage
        )
    ).length;
    const recurring = jobs.filter(
      (j) => j.recurrenceRule && j.recurrenceRule !== 'NONE'
    ).length;
    const verifiedSpend = (data?.transactions || [])
      .filter((t) => t.settlementStatus === 'VERIFIED')
      .reduce((sum, t) => sum + Number(t.grossAmount || 0), 0);

    return { active, recurring, verifiedSpend };
  }, [data]);

  return (
    <WorkspaceLayout
      title={data?.profile?.companyName || 'Business Operations Overview'}
      subtitle="Manage multi-location work orders, recurring maintenance, and vendor quotations."
      primaryAction={
        <Button
          variant="primary"
          onClick={() => navigate('/customer/post-job')}
        >
          <PlusCircle className="h-4 w-4" />
          Create Work Order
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
        <ErrorBanner message={error} onRetry={loadData} />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <KpiMetricTile
              label="Active Work Orders"
              value={metrics.active}
              accent="terracotta"
            />
            <KpiMetricTile
              label="Work Locations"
              value={data?.businessLocations.length || 0}
              accent="forest"
            />
            <KpiMetricTile
              label="Recurring Schedules"
              value={metrics.recurring}
            />
            <KpiMetricTile
              label="Verified Spend"
              value={formatCurrency(metrics.verifiedSpend)}
            />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Recent Work Orders */}
            <div className="space-y-3 lg:col-span-8">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-charcoal">
                  Recent Work Orders
                </h2>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate('/business/work-orders')}
                >
                  View All &amp; Quotes &rarr;
                </Button>
              </div>

              {!data?.jobs.length ? (
                <EmptyState
                  icon={<Building2 className="h-5 w-5" />}
                  title="No business work orders yet"
                  description="Add your branch or facility locations and dispatch one-off or recurring skilled trades work orders."
                  action={
                    <Button
                      variant="primary"
                      onClick={() => navigate('/customer/post-job')}
                    >
                      Create First Work Order
                    </Button>
                  }
                />
              ) : (
                data.jobs.slice(0, 6).map((job) => (
                  <Card key={job.jobId} className="bg-white" padding="sm">
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-charcoal">
                            {job.workOrderNumber || job.jobCode}
                          </span>
                          <StageBadge stage={job.currentStage} />
                          {job.recurrenceRule !== 'NONE' && (
                            <Badge tone="forest">
                              <CalendarClock className="h-3 w-3" />
                              {job.recurrenceRule}
                            </Badge>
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
                        Open Work Order
                      </Button>
                    </div>
                  </Card>
                ))
              )}
            </div>

            {/* Locations Snapshot */}
            <div className="space-y-3 lg:col-span-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-charcoal">
                  Sites ({data?.businessLocations.length || 0})
                </h2>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate('/business/locations')}
                >
                  Manage &rarr;
                </Button>
              </div>
              {!data?.businessLocations.length ? (
                <Card className="bg-ivory" padding="sm">
                  <p className="text-xs text-charcoal-muted">
                    No saved branches yet. Add work locations for faster
                    work-order dispatching.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-3"
                    onClick={() => navigate('/business/locations')}
                  >
                    Add Work Location
                  </Button>
                </Card>
              ) : (
                data.businessLocations.map((loc) => (
                  <Card key={loc.locationId} className="bg-white" padding="sm">
                    <div className="flex items-start gap-2">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-terracotta-dark" />
                      <div>
                        <p className="font-display text-sm font-bold text-charcoal">
                          {loc.siteLabel}
                        </p>
                        <p className="text-xs text-charcoal-muted">
                          {loc.streetAddress}, {loc.city}
                        </p>
                      </div>
                    </div>
                  </Card>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </WorkspaceLayout>
  );
};

/* ============================================================================
 * 2. BUSINESS MULTIPLE WORK LOCATIONS MANAGER (/business/locations)
 * ========================================================================== */
export const BusinessLocationsPage: React.FC = () => {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [locations, setLocations] = useState<BusinessLocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState('');
  const [siteLabel, setSiteLabel] = useState('');
  const [city, setCity] = useState('');
  const [streetAddress, setStreetAddress] = useState('');
  const [siteContactName, setSiteContactName] = useState('');
  const [siteContactPhone, setSiteContactPhone] = useState('');
  const [accessInstructions, setAccessInstructions] = useState('');
  const [saving, setSaving] = useState(false);

  const loadLocations = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await hiremeApi.getBusinessLocations();
      setLocations(res.locations || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load work locations.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadLocations();
  }, []);

  const openEditor = (loc?: BusinessLocation) => {
    if (loc) {
      setEditingId(loc.locationId);
      setSiteLabel(loc.siteLabel);
      setCity(loc.city);
      setStreetAddress(loc.streetAddress);
      setSiteContactName(loc.siteContactName || '');
      setSiteContactPhone(loc.siteContactPhone || '');
      setAccessInstructions(loc.accessInstructions || '');
    } else {
      setEditingId('');
      setSiteLabel('');
      setCity('');
      setStreetAddress('');
      setSiteContactName('');
      setSiteContactPhone('');
      setAccessInstructions('');
    }
    setModalOpen(true);
  };

  const handleSaveLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await hiremeApi.saveBusinessLocation({
        locationId: editingId || undefined,
        siteLabel,
        city,
        streetAddress,
        siteContactName,
        siteContactPhone,
        accessInstructions,
      });
      setModalOpen(false);
      showToast('Location Saved', `${siteLabel} updated.`, 'success');
      await loadLocations();
    } catch (err) {
      showToast(
        'Save Failed',
        err instanceof Error ? err.message : 'Could not save location.',
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <WorkspaceLayout
      title="Work Locations"
      subtitle="Manage multiple offices, warehouses, retail branches, or client sites."
      primaryAction={
        <Button variant="primary" onClick={() => openEditor()}>
          <PlusCircle className="h-4 w-4" />
          Add Work Location
        </Button>
      }
    >
      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <SkeletonCard rows={3} />
          <SkeletonCard rows={3} />
        </div>
      ) : error ? (
        <ErrorBanner message={error} onRetry={loadLocations} />
      ) : locations.length === 0 ? (
        <EmptyState
          icon={<MapPin className="h-5 w-5" />}
          title="No work locations configured"
          description="Add each physical site once so team members can assign work orders and access instructions cleanly."
          action={
            <Button variant="primary" onClick={() => openEditor()}>
              Add First Site
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {locations.map((loc) => (
            <Card key={loc.locationId} className="bg-white">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-bold text-charcoal">
                    {loc.siteLabel}
                  </h2>
                  <p className="mt-1 text-sm text-charcoal-muted">
                    {loc.streetAddress}, {loc.city}
                  </p>
                </div>
                <Badge tone="forest">Active Site</Badge>
              </div>
              {(loc.siteContactName || loc.siteContactPhone) && (
                <p className="mt-3 text-xs text-charcoal-muted">
                  Site Contact: {loc.siteContactName} {loc.siteContactPhone}
                </p>
              )}
              {loc.accessInstructions && (
                <p className="mt-1.5 rounded bg-ivory p-2.5 text-xs text-charcoal-muted">
                  Access: {loc.accessInstructions}
                </p>
              )}
              <div className="mt-4 flex gap-2 border-t border-sand pt-3">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => openEditor(loc)}
                >
                  Edit Site
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => navigate('/customer/post-job')}
                >
                  New Work Order
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Work Location' : 'Add Work Location'}
      >
        <form onSubmit={handleSaveLocation} className="space-y-4">
          <Input
            label="Site Label"
            required
            value={siteLabel}
            onChange={(e) => setSiteLabel(e.target.value)}
            placeholder="e.g. North Warehouse, Downtown Café"
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="City"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />
            <Input
              label="Site Contact Name"
              value={siteContactName}
              onChange={(e) => setSiteContactName(e.target.value)}
            />
          </div>
          <Input
            label="Street Address"
            required
            value={streetAddress}
            onChange={(e) => setStreetAddress(e.target.value)}
          />
          <Input
            label="Site Contact Phone"
            value={siteContactPhone}
            onChange={(e) => setSiteContactPhone(e.target.value)}
          />
          <Textarea
            label="Access & Check-In Instructions"
            rows={2}
            value={accessInstructions}
            onChange={(e) => setAccessInstructions(e.target.value)}
            placeholder="Loading dock hours, security desk check-in..."
          />
          <Button type="submit" variant="primary" fullWidth loading={saving}>
            Save Work Location
          </Button>
        </form>
      </Modal>
    </WorkspaceLayout>
  );
};
