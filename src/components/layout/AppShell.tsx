import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  Briefcase,
  Building2,
  ClipboardCheck,
  Compass,
  DollarSign,
  FileBarChart2,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  PlusCircle,
  QrCode,
  ShieldCheck,
  SlidersHorizontal,
  UserCheck,
  X,
  Zap,
} from 'lucide-react';
import { APP_ENV, ROLE_HOME_ROUTES } from '../../config/constants';
import { useAuth } from '../../context/AuthContext';
import type { UserRole } from '../../types/hireme';
import { Badge, Button } from '../ui/Primitives';

/* ============================================================================
 * BRAND MARK
 * ========================================================================== */
export const HiremeLogo: React.FC<{ light?: boolean }> = ({ light = false }) => (
  <Link
    to="/"
    className="inline-flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
  >
    <span className="relative flex h-9 w-9 items-center justify-center rounded-lg bg-charcoal font-display text-lg font-extrabold text-ivory shadow-subtle">
      H
      <span
        className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-ivory bg-terracotta"
        aria-hidden="true"
      />
    </span>
    <span className="flex flex-col leading-none">
      <span
        className={`font-display text-lg font-extrabold tracking-tight ${
          light ? 'text-ivory' : 'text-charcoal'
        }`}
      >
        HIREME<sup className="ml-0.5 text-[10px] font-semibold">™</sup>
      </span>
      <span
        className={`text-[10px] font-medium tracking-wide ${
          light ? 'text-ivory/70' : 'text-charcoal-muted'
        }`}
      >
        Direct Skilled Marketplace
      </span>
    </span>
  </Link>
);

/* ============================================================================
 * ROLE-AWARE NAVIGATION ITEMS (4 INDEPENDENT EXPERIENCES)
 * ========================================================================== */
interface NavItem {
  label: string;
  shortLabel: string;
  to: string;
  icon: React.ReactNode;
}

function getWorkspaceNavItems(role: UserRole): NavItem[] {
  switch (role) {
    case 'CUSTOMER_HOUSEHOLD':
      return [
        {
          label: 'My Jobs & Overview',
          shortLabel: 'Overview',
          to: '/customer/dashboard',
          icon: <LayoutDashboard className="h-4 w-4" />,
        },
        {
          label: 'Post a Need',
          shortLabel: 'Post Need',
          to: '/customer/post-job',
          icon: <PlusCircle className="h-4 w-4" />,
        },
        {
          label: 'Find Verified Pros',
          shortLabel: 'Find Pros',
          to: '/pros',
          icon: <UserCheck className="h-4 w-4" />,
        },
        {
          label: 'Browse Services',
          shortLabel: 'Services',
          to: '/services',
          icon: <Compass className="h-4 w-4" />,
        },
      ];

    case 'CUSTOMER_BUSINESS':
      return [
        {
          label: 'Business Overview',
          shortLabel: 'Overview',
          to: '/business/dashboard',
          icon: <Building2 className="h-4 w-4" />,
        },
        {
          label: 'Work Locations',
          shortLabel: 'Locations',
          to: '/business/locations',
          icon: <MapPin className="h-4 w-4" />,
        },
        {
          label: 'Work Orders & Quotes',
          shortLabel: 'Work Orders',
          to: '/business/work-orders',
          icon: <Briefcase className="h-4 w-4" />,
        },
        {
          label: 'Invoices & Reports',
          shortLabel: 'Reports',
          to: '/business/reports',
          icon: <FileBarChart2 className="h-4 w-4" />,
        },
      ];

    case 'PROVIDER':
      return [
        {
          label: 'Dispatch & Jobs',
          shortLabel: 'Dispatch',
          to: '/pro-portal/dashboard',
          icon: <Zap className="h-4 w-4" />,
        },
        {
          label: 'Profile, Portfolio & QR',
          shortLabel: 'QR Studio',
          to: '/pro-portal/profile-builder',
          icon: <QrCode className="h-4 w-4" />,
        },
        {
          label: 'Earnings & Commissions',
          shortLabel: 'Earnings',
          to: '/pro-portal/earnings',
          icon: <DollarSign className="h-4 w-4" />,
        },
        {
          label: 'Marketplace View',
          shortLabel: 'Explore',
          to: '/pros',
          icon: <Compass className="h-4 w-4" />,
        },
      ];

    case 'MODERATOR':
    case 'ADMIN':
      return [
        {
          label: 'Ops Command Center',
          shortLabel: 'Ops',
          to: '/admin/dashboard',
          icon: <LayoutDashboard className="h-4 w-4" />,
        },
        {
          label: 'Finance & Governance',
          shortLabel: 'Finance',
          to: '/admin/finance',
          icon: <SlidersHorizontal className="h-4 w-4" />,
        },
        {
          label: 'Pro Directory',
          shortLabel: 'Pros',
          to: '/pros',
          icon: <ShieldCheck className="h-4 w-4" />,
        },
        {
          label: 'Platform Pricing',
          shortLabel: 'Pricing',
          to: '/pricing',
          icon: <ClipboardCheck className="h-4 w-4" />,
        },
      ];
  }
}

function getRoleBadgeLabel(role: UserRole): string {
  switch (role) {
    case 'CUSTOMER_HOUSEHOLD':
      return 'Customer';
    case 'CUSTOMER_BUSINESS':
      return 'Business';
    case 'PROVIDER':
      return 'Professional';
    case 'MODERATOR':
      return 'Moderator';
    case 'ADMIN':
      return 'Admin';
  }
}

/* ============================================================================
 * NOTIFICATION BELL DROPDOWN
 * ========================================================================== */
const NotificationPopover: React.FC = () => {
  const { notifications, unreadCount, markNotificationRead } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={`Notifications (${unreadCount} unread)`}
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-lg border border-sand-border bg-white text-charcoal hover:bg-sand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-terracotta-dark px-1 text-[10px] font-bold tabular-nums text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-30"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div className="absolute right-0 z-40 mt-2 w-80 max-w-[90vw] rounded-card border border-sand-border bg-white p-3 shadow-elevated">
            <div className="flex items-center justify-between border-b border-sand pb-2">
              <p className="font-display text-sm font-bold text-charcoal">
                Notifications
              </p>
              <span className="text-xs text-charcoal-muted">
                {unreadCount} unread
              </span>
            </div>
            <div className="mt-2 max-h-72 space-y-1.5 overflow-y-auto">
              {notifications.length === 0 ? (
                <p className="py-6 text-center text-xs text-charcoal-muted">
                  No notifications yet.
                </p>
              ) : (
                notifications.slice(0, 12).map((n) => {
                  const isRead =
                    n.isRead === true || String(n.isRead).toUpperCase() === 'TRUE';
                  return (
                    <button
                      key={n.notificationId}
                      type="button"
                      onClick={() => {
                        void markNotificationRead(n.notificationId);
                        setOpen(false);
                        if (n.linkRoute) navigate(n.linkRoute);
                      }}
                      className={`w-full rounded-lg p-2.5 text-left text-xs transition-colors hover:bg-sand ${
                        isRead ? 'bg-white text-charcoal-muted' : 'bg-ivory font-medium text-charcoal'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-charcoal">
                          {n.title}
                        </span>
                        {!isRead && (
                          <span className="h-2 w-2 shrink-0 rounded-full bg-terracotta-dark" />
                        )}
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-[11px] text-charcoal-muted">
                        {n.message}
                      </p>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

/* ============================================================================
 * PUBLIC MARKETPLACE HEADER & FOOTER SHELL
 * ========================================================================== */
export const PublicLayout: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { user, isAuthenticated, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  const publicLinks = [
    { label: 'Services', to: '/services' },
    { label: 'Find Pros', to: '/pros' },
    { label: 'How It Works', to: '/how-it-works' },
    { label: 'Pricing', to: '/pricing' },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-ivory text-charcoal">
      <header className="sticky top-0 z-30 border-b border-sand-border bg-ivory/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-container items-center justify-between gap-4 px-4 sm:px-6">
          <HiremeLogo />

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-6 md:flex"
          >
            {publicLinks.map((lnk) => (
              <NavLink
                key={lnk.to}
                to={lnk.to}
                className={({ isActive }) =>
                  `text-sm font-medium transition-colors ${
                    isActive
                      ? 'text-terracotta-dark'
                      : 'text-charcoal-soft hover:text-charcoal'
                  }`
                }
              >
                {lnk.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-2.5 md:flex">
            {isAuthenticated && user ? (
              <>
                <NotificationPopover />
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => navigate(ROLE_HOME_ROUTES[user.role])}
                >
                  Open {getRoleBadgeLabel(user.role)} Hub
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={logout}
                  aria-label="Sign out"
                >
                  <LogOut className="h-4 w-4" />
                </Button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="inline-flex min-h-[40px] items-center rounded-lg px-3.5 text-sm font-medium text-charcoal hover:bg-sand"
                >
                  Sign In
                </Link>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => navigate('/register')}
                >
                  Post a Need
                </Button>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-sand-border bg-white text-charcoal md:hidden"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-sand-border bg-white px-4 py-4 md:hidden">
            <nav className="flex flex-col gap-1">
              {publicLinks.map((lnk) => (
                <NavLink
                  key={lnk.to}
                  to={lnk.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-charcoal hover:bg-sand"
                >
                  {lnk.label}
                </NavLink>
              ))}
              <NavLink
                to="/support"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-charcoal hover:bg-sand"
              >
                Support &amp; FAQs
              </NavLink>
            </nav>
            <div className="mt-4 flex flex-col gap-2 border-t border-sand pt-4">
              {isAuthenticated && user ? (
                <>
                  <Button
                    variant="secondary"
                    fullWidth
                    onClick={() => {
                      setMobileMenuOpen(false);
                      navigate(ROLE_HOME_ROUTES[user.role]);
                    }}
                  >
                    Go to {getRoleBadgeLabel(user.role)} Workspace
                  </Button>
                  <Button
                    variant="outline"
                    fullWidth
                    onClick={() => {
                      setMobileMenuOpen(false);
                      logout();
                    }}
                  >
                    Sign Out
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    variant="outline"
                    fullWidth
                    onClick={() => {
                      setMobileMenuOpen(false);
                      navigate('/login');
                    }}
                  >
                    Sign In
                  </Button>
                  <Button
                    variant="primary"
                    fullWidth
                    onClick={() => {
                      setMobileMenuOpen(false);
                      navigate('/register');
                    }}
                  >
                    Get Started Free
                  </Button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-charcoal-soft bg-charcoal text-ivory">
        <div className="mx-auto max-w-container px-4 py-12 sm:px-6">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-3">
              <HiremeLogo light />
              <p className="text-sm leading-relaxed text-ivory/75">
                {APP_ENV.TAGLINE} A direct-first skilled services marketplace
                built for households, businesses, and independent professionals.
              </p>
            </div>

            <div>
              <h3 className="font-display text-sm font-bold uppercase tracking-wider text-ivory">
                Marketplace
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-ivory/80">
                <li>
                  <Link to="/services" className="hover:text-terracotta">
                    Browse Services
                  </Link>
                </li>
                <li>
                  <Link to="/pros" className="hover:text-terracotta">
                    Find Verified Pros
                  </Link>
                </li>
                <li>
                  <Link to="/how-it-works" className="hover:text-terracotta">
                    15-Stage Job Lifecycle
                  </Link>
                </li>
                <li>
                  <Link to="/pricing" className="hover:text-terracotta">
                    Pricing &amp; 10–15% Commissions
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-display text-sm font-bold uppercase tracking-wider text-ivory">
                Company &amp; Help
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-ivory/80">
                <li>
                  <Link to="/about" className="hover:text-terracotta">
                    About HIREME™
                  </Link>
                </li>
                <li>
                  <Link to="/support" className="hover:text-terracotta">
                    FAQs &amp; Support
                  </Link>
                </li>
                <li>
                  <Link to="/contact" className="hover:text-terracotta">
                    Contact Us
                  </Link>
                </li>
                <li>
                  <Link to="/register" className="hover:text-terracotta">
                    Join as a Professional
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-display text-sm font-bold uppercase tracking-wider text-ivory">
                Trust &amp; Legal
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-ivory/80">
                <li>
                  <Link to="/legal/terms" className="hover:text-terracotta">
                    Terms &amp; Conditions
                  </Link>
                </li>
                <li>
                  <Link to="/legal/privacy" className="hover:text-terracotta">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link to="/legal/cookies" className="hover:text-terracotta">
                    Cookie &amp; Storage Notice
                  </Link>
                </li>
              </ul>
              <div className="mt-4 flex flex-wrap gap-2">
                {Object.entries(APP_ENV.SOCIAL_LINKS).map(([network, url]) => (
                  <a
                    key={network}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-md border border-ivory/20 px-2.5 py-1 text-xs capitalize text-ivory/85 hover:border-terracotta hover:text-terracotta"
                  >
                    {network}
                  </a>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-col justify-between gap-3 border-t border-ivory/15 pt-6 text-xs text-ivory/65 sm:flex-row sm:items-center">
            <p>
              &copy; {new Date().getFullYear()} {APP_ENV.APP_NAME}. All rights
              reserved.
            </p>
            <p>Powered by a lean 25-table Google Workspace operational engine.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

/* ============================================================================
 * AUTHENTICATED 4-ROLE WORKSPACE SHELL (DESKTOP SIDEBAR + MOBILE BOTTOM NAV)
 * ========================================================================== */
export const WorkspaceLayout: React.FC<{
  title: string;
  subtitle?: string;
  primaryAction?: React.ReactNode;
  children: React.ReactNode;
}> = ({ title, subtitle, primaryAction, children }) => {
  const { user, logout } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const navigate = useNavigate();

  if (!user) return null;
  const navItems = getWorkspaceNavItems(user.role);

  return (
    <div className="min-h-screen bg-ivory text-charcoal pb-20 md:pb-0">
      {/* Top Operational Bar */}
      <header className="sticky top-0 z-30 border-b border-sand-border bg-white">
        <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen((v) => !v)}
              aria-label="Open workspace menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-sand-border text-charcoal hover:bg-sand lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <HiremeLogo />
            <Badge tone="sand" className="hidden sm:inline-flex">
              {getRoleBadgeLabel(user.role)} Workspace
            </Badge>
          </div>

          <div className="flex items-center gap-2.5">
            <NotificationPopover />
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                logout();
                navigate('/');
              }}
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Sign Out</span>
            </Button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-container">
        {/* Desktop Persistent Sidebar */}
        <aside
          aria-label="Workspace sidebar"
          className="hidden w-60 shrink-0 border-r border-sand-border bg-white/70 p-4 lg:block"
        >
          <div className="mb-4 rounded-lg bg-sand/70 p-3">
            <p className="truncate text-xs font-semibold text-charcoal">
              {user.customerProfile?.companyName ||
                user.customerProfile?.displayName ||
                user.providerProfile?.displayName ||
                user.email}
            </p>
            <p className="truncate text-[11px] text-charcoal-muted">{user.email}</p>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex min-h-[44px] items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-charcoal text-ivory'
                      : 'text-charcoal-soft hover:bg-sand hover:text-charcoal'
                  }`
                }
              >
                {item.icon}
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="mt-6 border-t border-sand pt-4">
            <Link
              to="/support"
              className="block rounded-lg px-3 py-2 text-xs font-medium text-charcoal-muted hover:bg-sand hover:text-charcoal"
            >
              Support &amp; Help Center
            </Link>
            <Link
              to="/"
              className="block rounded-lg px-3 py-2 text-xs font-medium text-charcoal-muted hover:bg-sand hover:text-charcoal"
            >
              Public Marketplace
            </Link>
          </div>
        </aside>

        {/* Tablet / Mobile Slide Drawer */}
        {drawerOpen && (
          <div className="fixed inset-0 z-40 flex lg:hidden">
            <div
              className="fixed inset-0 bg-charcoal/40"
              onClick={() => setDrawerOpen(false)}
              aria-hidden="true"
            />
            <aside className="relative z-50 flex w-72 flex-col bg-white p-5 shadow-elevated">
              <div className="flex items-center justify-between border-b border-sand pb-3">
                <span className="font-display text-base font-bold text-charcoal">
                  {getRoleBadgeLabel(user.role)} Menu
                </span>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close drawer"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg hover:bg-sand"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="mt-4 space-y-1">
                {navItems.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setDrawerOpen(false)}
                    className={({ isActive }) =>
                      `flex min-h-[44px] items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${
                        isActive
                          ? 'bg-charcoal text-ivory'
                          : 'text-charcoal-soft hover:bg-sand'
                      }`
                    }
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </NavLink>
                ))}
              </nav>
            </aside>
          </div>
        )}

        {/* Main Operational Content */}
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mb-6 flex flex-col gap-3 border-b border-sand-border pb-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="font-display text-2xl font-extrabold tracking-tight text-charcoal">
                {title}
              </h1>
              {subtitle && (
                <p className="mt-1 text-sm text-charcoal-muted">{subtitle}</p>
              )}
            </div>
            {primaryAction && <div className="shrink-0">{primaryAction}</div>}
          </div>

          {children}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation (Strict >=44px touch targets) */}
      <nav
        aria-label="Mobile workspace navigation"
        className="fixed bottom-0 left-0 right-0 z-30 grid h-16 grid-cols-4 border-t border-sand-border bg-white md:hidden"
      >
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex min-h-[44px] flex-col items-center justify-center gap-1 px-1 text-[11px] font-medium ${
                isActive ? 'text-terracotta-dark' : 'text-charcoal-muted'
              }`
            }
          >
            {item.icon}
            <span className="truncate">{item.shortLabel}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
};
