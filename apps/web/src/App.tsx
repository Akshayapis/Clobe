import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './components/Toast';
import { ErrorBoundary } from './components/ErrorBoundary';
import { DashboardLayout } from './components/Layout';

import { LandingPage } from './pages/LandingPage';
import { DocsPage } from './pages/DocsPage';
import { LegalPage } from './pages/LegalPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { StaticCheckoutPage } from './pages/StaticCheckoutPage';
import { SubscriptionRequiredView } from './pages/SubscriptionRequiredView';

import { DashboardPage } from './pages/DashboardPage';
import { TransactionsPage } from './pages/TransactionsPage';
import { PaymentLinksPage } from './pages/PaymentLinksPage';
import { StaticPaylinksPage } from './pages/StaticPaylinksPage';
import { ConnectAccountsPage } from './pages/ConnectAccountsPage';
import { CashiersPage } from './pages/CashiersPage';
import { WebhooksPage } from './pages/WebhooksPage';
import { CustomizePage } from './pages/CustomizePage';
import { ApiKeysPage } from './pages/ApiKeysPage';
import { LiveLogsPage } from './pages/LiveLogsPage';
import { WalletPage } from './pages/WalletPage';
import { SubscriptionPage } from './pages/SubscriptionPage';
import { ReferPage } from './pages/ReferPage';
import { SpinWheelPage } from './pages/SpinWheelPage';
import { SettingsPage } from './pages/SettingsPage';
import { TutorialsPage } from './pages/TutorialsPage';
import { SupportTicketsPage } from './pages/SupportTicketsPage';
import { ManageStaffPage } from './pages/ManageStaffPage';
import { SoundBoxPage } from './pages/SoundBoxPage';
import { RechargeNewPage } from './pages/RechargeNewPage';
import { RechargeHistoryPage } from './pages/RechargeHistoryPage';
import { RechargePortalPage } from './pages/RechargePortalPage';

function ProtectedPage({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f3f8fb] dark:bg-[#051018] text-sm text-slate-500">
        Loading GuruPay Gateway...
      </div>
    );
  }
  if (!user) return <Navigate to="/auth/login" replace />;
  return <DashboardLayout>{children}</DashboardLayout>;
}

export function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/docs" element={<DocsPage />} />
              <Route path="/legal/:doc" element={<LegalPage />} />
              <Route path="/auth/login" element={<LoginPage />} />
              <Route path="/auth/register" element={<RegisterPage />} />
              <Route path="/pay/static/:slug" element={<StaticCheckoutPage />} />
              <Route path="/pay/:token" element={<CheckoutPage />} />

              {/* Authenticated Merchant Console (All 22 Sidebar Routes + Gate View) */}
              <Route path="/subscription-required" element={<ProtectedPage><SubscriptionRequiredView /></ProtectedPage>} />
              <Route path="/dashboard" element={<ProtectedPage><DashboardPage /></ProtectedPage>} />
              <Route path="/transactions" element={<ProtectedPage><TransactionsPage /></ProtectedPage>} />
              <Route path="/payment-links" element={<ProtectedPage><PaymentLinksPage /></ProtectedPage>} />
              <Route path="/static-paylinks" element={<ProtectedPage><StaticPaylinksPage /></ProtectedPage>} />
              <Route path="/connect-accounts" element={<ProtectedPage><ConnectAccountsPage /></ProtectedPage>} />
              <Route path="/cashiers" element={<ProtectedPage><CashiersPage /></ProtectedPage>} />
              <Route path="/webhooks" element={<ProtectedPage><WebhooksPage /></ProtectedPage>} />
              <Route path="/customize" element={<ProtectedPage><CustomizePage /></ProtectedPage>} />
              <Route path="/api-keys" element={<ProtectedPage><ApiKeysPage /></ProtectedPage>} />
              <Route path="/live-logs" element={<ProtectedPage><LiveLogsPage /></ProtectedPage>} />
              <Route path="/wallet" element={<ProtectedPage><WalletPage /></ProtectedPage>} />
              <Route path="/subscription" element={<ProtectedPage><SubscriptionPage /></ProtectedPage>} />
              <Route path="/refer" element={<ProtectedPage><ReferPage /></ProtectedPage>} />
              <Route path="/spin-wheel" element={<ProtectedPage><SpinWheelPage /></ProtectedPage>} />
              <Route path="/settings" element={<ProtectedPage><SettingsPage /></ProtectedPage>} />
              <Route path="/tutorials" element={<ProtectedPage><TutorialsPage /></ProtectedPage>} />
              <Route path="/support-tickets" element={<ProtectedPage><SupportTicketsPage /></ProtectedPage>} />
              <Route path="/manage-staff" element={<ProtectedPage><ManageStaffPage /></ProtectedPage>} />
              <Route path="/soundbox" element={<ProtectedPage><SoundBoxPage /></ProtectedPage>} />
              <Route path="/gururecharge/new" element={<ProtectedPage><RechargeNewPage /></ProtectedPage>} />
              <Route path="/gururecharge/history" element={<ProtectedPage><RechargeHistoryPage /></ProtectedPage>} />
              <Route path="/gururecharge/portal" element={<ProtectedPage><RechargePortalPage /></ProtectedPage>} />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
export default App;
