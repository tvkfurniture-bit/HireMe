import React from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ROLE_HOME_ROUTES } from './config/constants';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import type { UserRole } from './types/hireme';

import { HomePage } from './pages/public/HomePage';
import {
  ServicesDirectoryPage,
  VerifiedProsDirectoryPage,
} from './pages/public/DiscoveryAndComparePages';
import { ProviderQrProfilePage } from './pages/public/ProviderQrProfilePage';
import {
  AboutPage,
  ContactAndSupportPage,
  HowItWorksPage,
  LegalDocumentPage,
  PricingCalculatorPage,
} from './pages/public/InfoPricingLegalPages';
import { LoginPage, RegisterPage } from './pages/public/AuthPages';

import { CustomerDashboardPage } from './pages/customer/CustomerDashboardPage';
import { PostNeedWizardPage } from './pages/customer/PostNeedWizardPage';
import { JobLifecycleWorkspacePage } from './pages/shared/JobLifecycleWorkspacePage';

import { ProviderDashboardPage } from './pages/provider/ProviderDashboardPage';
import {
  ProviderEarningsPage,
  ProviderProfileBuilderPage,
} from './pages/provider/ProviderProfileAndEarningsPage';

import {
  BusinessDashboardPage,
  BusinessLocationsPage,
} from './pages/business/BusinessDashboardAndLocationsPage';
import {
  BusinessReportsPage,
  BusinessWorkOrdersPage,
} from './pages/business/BusinessWorkOrdersAndReportsPage';

import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminFinanceAndGovernancePage } from './pages/admin/AdminFinanceAndGovernancePage';

const ProtectedRoute: React.FC<{
  allowedRoles: UserRole[];
  children: React.ReactElement;
}> = ({ allowedRoles, children }) => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory text-sm font-medium text-charcoal-muted">
        Loading workspace...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to={ROLE_HOME_ROUTES[user.role]} replace />;
  }

  return children;
};

export const App: React.FC = () => (
  <ToastProvider>
    <AuthProvider>
      <HashRouter>
        <Routes>
          {/* Public Marketplace */}
          <Route path="/" element={<HomePage />} />
          <Route path="/services" element={<ServicesDirectoryPage />} />
          <Route path="/services/:slug" element={<ServicesDirectoryPage />} />
          <Route path="/pros" element={<VerifiedProsDirectoryPage />} />
          <Route path="/pro/:slug" element={<ProviderQrProfilePage />} />
          <Route path="/how-it-works" element={<HowItWorksPage />} />
          <Route path="/pricing" element={<PricingCalculatorPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route
            path="/contact"
            element={<ContactAndSupportPage mode="contact" />}
          />
          <Route
            path="/support"
            element={<ContactAndSupportPage mode="support" />}
          />
          <Route
            path="/legal/terms"
            element={<LegalDocumentPage doc="terms" />}
          />
          <Route
            path="/legal/privacy"
            element={<LegalDocumentPage doc="privacy" />}
          />
          <Route
            path="/legal/cookies"
            element={<LegalDocumentPage doc="cookies" />}
          />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Experience A: Household Customer */}
          <Route
            path="/customer/dashboard"
            element={
              <ProtectedRoute allowedRoles={['CUSTOMER_HOUSEHOLD']}>
                <CustomerDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/customer/post-job"
            element={
              <ProtectedRoute
                allowedRoles={['CUSTOMER_HOUSEHOLD', 'CUSTOMER_BUSINESS']}
              >
                <PostNeedWizardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/customer/jobs/:id"
            element={
              <ProtectedRoute
                allowedRoles={[
                  'CUSTOMER_HOUSEHOLD',
                  'CUSTOMER_BUSINESS',
                  'ADMIN',
                  'MODERATOR',
                ]}
              >
                <JobLifecycleWorkspacePage />
              </ProtectedRoute>
            }
          />

          {/* Experience B: Skilled Professional & Freelancer */}
          <Route
            path="/pro-portal/dashboard"
            element={
              <ProtectedRoute allowedRoles={['PROVIDER']}>
                <ProviderDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/pro-portal/dispatch"
            element={
              <ProtectedRoute allowedRoles={['PROVIDER']}>
                <ProviderDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/pro-portal/profile-builder"
            element={
              <ProtectedRoute allowedRoles={['PROVIDER']}>
                <ProviderProfileBuilderPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/pro-portal/earnings"
            element={
              <ProtectedRoute allowedRoles={['PROVIDER']}>
                <ProviderEarningsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/pro-portal/jobs/:id"
            element={
              <ProtectedRoute allowedRoles={['PROVIDER', 'ADMIN', 'MODERATOR']}>
                <JobLifecycleWorkspacePage />
              </ProtectedRoute>
            }
          />

          {/* Experience C: Business Customer */}
          <Route
            path="/business/dashboard"
            element={
              <ProtectedRoute allowedRoles={['CUSTOMER_BUSINESS']}>
                <BusinessDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/business/locations"
            element={
              <ProtectedRoute allowedRoles={['CUSTOMER_BUSINESS']}>
                <BusinessLocationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/business/work-orders"
            element={
              <ProtectedRoute allowedRoles={['CUSTOMER_BUSINESS']}>
                <BusinessWorkOrdersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/business/reports"
            element={
              <ProtectedRoute allowedRoles={['CUSTOMER_BUSINESS']}>
                <BusinessReportsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/business/jobs/:id"
            element={
              <ProtectedRoute
                allowedRoles={['CUSTOMER_BUSINESS', 'ADMIN', 'MODERATOR']}
              >
                <JobLifecycleWorkspacePage />
              </ProtectedRoute>
            }
          />

          {/* Experience D: Platform Administrator & Moderator */}
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute allowedRoles={['ADMIN', 'MODERATOR']}>
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/finance"
            element={
              <ProtectedRoute allowedRoles={['ADMIN', 'MODERATOR']}>
                <AdminFinanceAndGovernancePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/jobs/:id"
            element={
              <ProtectedRoute allowedRoles={['ADMIN', 'MODERATOR']}>
                <JobLifecycleWorkspacePage />
              </ProtectedRoute>
            }
          />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </HashRouter>
    </AuthProvider>
  </ToastProvider>
);

export default App;
