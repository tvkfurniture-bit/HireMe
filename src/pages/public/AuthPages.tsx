import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Building2, Shield, User, Wrench } from 'lucide-react';
import { ROLE_HOME_ROUTES } from '../../config/constants';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { hiremeApi } from '../../services/apiClient';
import type { ServiceCategory, UserRole } from '../../types/hireme';
import { PublicLayout } from '../../components/layout/AppShell';
import {
  Button,
  Card,
  ErrorBanner,
  Input,
  Select,
} from '../../components/ui/Primitives';

/* ============================================================================
 * 1. LOGIN PAGE (/login)
 * ========================================================================== */
export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const user = await login(email, password, rememberMe);
      showToast('Welcome back', `Signed in as ${user.email}`, 'success');
      const redirect = searchParams.get('redirect');
      navigate(redirect || ROLE_HOME_ROUTES[user.role]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PublicLayout>
      <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
        <Card className="bg-white" padding="lg">
          <h1 className="font-display text-2xl font-extrabold text-charcoal">
            Sign in to HIREME™
          </h1>
          <p className="mt-1 text-sm text-charcoal-muted">
            Access your Customer, Business, Professional, or Operations workspace.
          </p>

          {error && (
            <div className="mt-4">
              <ErrorBanner title="Sign-in failed" message={error} />
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <Input
              label="Email Address"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
            />
            <Input
              label="Password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
            />

            <label className="flex cursor-pointer items-center gap-2 text-xs text-charcoal-muted">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 rounded border-sand-dark text-terracotta-dark focus:ring-terracotta"
              />
              Keep me signed in for 7 days
            </label>

            <Button type="submit" variant="primary" fullWidth loading={loading}>
              Sign In
            </Button>
          </form>

          <p className="mt-6 border-t border-sand pt-4 text-center text-sm text-charcoal-muted">
            New to HIREME™?{' '}
            <Link
              to="/register"
              className="font-semibold text-terracotta-dark hover:underline"
            >
              Create a free account
            </Link>
          </p>
        </Card>
      </div>
    </PublicLayout>
  );
};

/* ============================================================================
 * 2. ROLE-AWARE REGISTRATION PAGE (/register)
 * ========================================================================== */
export const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialRoleParam = searchParams.get('role') as UserRole | null;
  const [role, setRole] = useState<UserRole>(
    initialRoleParam &&
      ['CUSTOMER_HOUSEHOLD', 'CUSTOMER_BUSINESS', 'PROVIDER', 'ADMIN'].includes(
        initialRoleParam
      )
      ? initialRoleParam
      : 'CUSTOMER_HOUSEHOLD'
  );

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [city, setCity] = useState('');
  const [phone, setPhone] = useState('');

  // Business onboarding fields
  const [companyName, setCompanyName] = useState('');
  const [businessTaxId, setBusinessTaxId] = useState('');
  const [siteLabel, setSiteLabel] = useState('Headquarters');
  const [address, setAddress] = useState('');

  // Professional onboarding fields
  const [primaryCategoryId, setPrimaryCategoryId] = useState('cat_plumbing');
  const [headline, setHeadline] = useState('');
  const [yearsExperience, setYearsExperience] = useState('3');
  const [categories, setCategories] = useState<ServiceCategory[]>([]);

  // Referral & UTM tracking
  const [referredByCode, setReferredByCode] = useState(
    searchParams.get('ref') || ''
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const res = await hiremeApi.getPublicMarketplace({});
        if (res.categories?.length) {
          setCategories(res.categories);
          setPrimaryCategoryId(res.categories[0].categoryId);
        }
      } catch {
        // Fallback options rendered below if backend URL not set yet
      }
    })();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const user = await register({
        role,
        displayName,
        email,
        password,
        city,
        phone,
        companyName,
        businessTaxId,
        siteLabel,
        address,
        primaryCategoryId,
        headline,
        yearsExperience: Number(yearsExperience) || 1,
        referredByCode,
        utmSource: searchParams.get('utm_source') || '',
        utmCampaign: searchParams.get('utm_campaign') || '',
      });
      showToast('Account Created', 'Welcome to HIREME™.', 'success');
      navigate(ROLE_HOME_ROUTES[user.role]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const roleCards: Array<{
    value: UserRole;
    title: string;
    desc: string;
    icon: React.ReactNode;
  }> = [
    {
      value: 'CUSTOMER_HOUSEHOLD',
      title: 'Household Customer',
      desc: 'Hire verified trades & services for home projects.',
      icon: <User className="h-4 w-4" />,
    },
    {
      value: 'CUSTOMER_BUSINESS',
      title: 'Business Customer',
      desc: 'Multi-location work orders, recurring upkeep & invoices.',
      icon: <Building2 className="h-4 w-4" />,
    },
    {
      value: 'PROVIDER',
      title: 'Skilled Professional',
      desc: 'Get QR profile, Available Now pings, and direct payouts.',
      icon: <Wrench className="h-4 w-4" />,
    },
  ];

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
    <PublicLayout>
      <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <Card className="bg-white" padding="lg">
          <h1 className="font-display text-2xl font-extrabold text-charcoal">
            Create your HIREME™ account
          </h1>
          <p className="mt-1 text-sm text-charcoal-muted">
            Select your account experience to begin onboarding.
          </p>

          {/* Role Selection */}
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {roleCards.map((rc) => {
              const active = role === rc.value;
              return (
                <button
                  key={rc.value}
                  type="button"
                  onClick={() => setRole(rc.value)}
                  className={`rounded-card border p-3.5 text-left transition-colors ${
                    active
                      ? 'border-terracotta bg-terracotta-tint'
                      : 'border-sand-border bg-ivory hover:bg-sand/60'
                  }`}
                >
                  <div className="flex items-center gap-2 font-display text-sm font-bold text-charcoal">
                    {rc.icon}
                    <span>{rc.title}</span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-charcoal-muted">
                    {rc.desc}
                  </p>
                </button>
              );
            })}
          </div>

          {error && (
            <div className="mt-4">
              <ErrorBanner title="Could not create account" message={error} />
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Full Name / Display Name"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Alex Rivera"
              />
              <Input
                label="Email Address"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="alex@example.com"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Input
                label="Password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 8 characters"
              />
              <Input
                label="Primary City"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Austin"
              />
              <Input
                label="Phone Number"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 555 0100"
              />
            </div>

            {role === 'CUSTOMER_BUSINESS' && (
              <div className="space-y-4 rounded-lg border border-sand-border bg-ivory p-4">
                <p className="font-display text-xs font-bold uppercase tracking-wider text-charcoal">
                  Business Organization Setup
                </p>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Input
                    label="Company / Organization Name"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Northside Hospitality Group"
                  />
                  <Input
                    label="Tax / Registration ID (Optional)"
                    value={businessTaxId}
                    onChange={(e) => setBusinessTaxId(e.target.value)}
                    placeholder="EIN / VAT"
                  />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Input
                    label="First Work Location Label"
                    value={siteLabel}
                    onChange={(e) => setSiteLabel(e.target.value)}
                    placeholder="Main Office"
                  />
                  <Input
                    label="Primary Site Street Address"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="420 Congress Ave"
                  />
                </div>
              </div>
            )}

            {role === 'PROVIDER' && (
              <div className="space-y-4 rounded-lg border border-sand-border bg-ivory p-4">
                <p className="font-display text-xs font-bold uppercase tracking-wider text-forest-dark">
                  Professional Trade &amp; QR Profile Setup
                </p>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Select
                    label="Primary Service Category"
                    value={primaryCategoryId}
                    onChange={(e) => setPrimaryCategoryId(e.target.value)}
                    options={categoryOptions}
                  />
                  <Input
                    label="Years of Experience"
                    type="number"
                    min="0"
                    max="60"
                    value={yearsExperience}
                    onChange={(e) => setYearsExperience(e.target.value)}
                  />
                </div>
                <Input
                  label="Professional Headline"
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  placeholder="Licensed Master Plumber & Pipefitter"
                />
              </div>
            )}

            {role === 'ADMIN' && (
              <div className="rounded-lg border border-terracotta/40 bg-terracotta-tint p-3 text-xs text-charcoal">
                <strong>Initial Platform Admin Bootstrap:</strong> Allowed only when
                zero Admin accounts exist in the database.
              </div>
            )}

            <Input
              label="Referral Code (Optional)"
              value={referredByCode}
              onChange={(e) => setReferredByCode(e.target.value)}
              placeholder="e.g. ALEX-9X2K1"
            />

            <Button type="submit" variant="primary" size="lg" fullWidth loading={loading}>
              Create {role === 'PROVIDER' ? 'Professional' : role === 'CUSTOMER_BUSINESS' ? 'Business' : ''} Account
            </Button>
          </form>

          <div className="mt-6 flex flex-col items-center justify-between gap-2 border-t border-sand pt-4 text-xs text-charcoal-muted sm:flex-row">
            <span>
              Already registered?{' '}
              <Link
                to="/login"
                className="font-semibold text-terracotta-dark hover:underline"
              >
                Sign in
              </Link>
            </span>
            <button
              type="button"
              onClick={() => setRole('ADMIN')}
              className="inline-flex items-center gap-1 text-[11px] text-charcoal-muted hover:text-charcoal"
            >
              <Shield className="h-3 w-3" />
              First-Time Admin Setup
            </button>
          </div>
        </Card>
      </div>
    </PublicLayout>
  );
};
