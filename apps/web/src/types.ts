export type PlanId =
  | 'basic'
  | 'premium'
  | 'business'
  | 'enterprise_elite'
  | 'enterprise_pro'
  | 'enterprise_ultimate'
  | 'enterprise_max'
  | 'enterprise_ultra'
  | 'enterprise_infinity';

export type CashierProviderId =
  | 'phonepe_business'
  | 'phonepe_app'
  | 'paytm'
  | 'paytm_business'
  | 'paytm_for_business'
  | 'mobikwik'
  | 'airtel_merchant'
  | 'freecharge'
  | 'navi'
  | 'famapp_fampay'
  | 'famapp_google'
  | 'slice'
  | 'all_bank_npci'
  | 'bharatpe_business'
  | 'google_pay_business'
  | 'quintuspay'
  | 'amazon_pay';

export interface CashierFieldSpec {
  key: string;
  label: string;
  placeholder: string;
  type: 'text' | 'tel' | 'email' | 'password';
  required: boolean;
  hint?: string;
}

export interface CashierCatalogItem {
  id: CashierProviderId;
  name: string;
  shortName: string;
  tagline: string;
  authMethod: 'otp' | 'token' | 'google_session' | 'direct_vpa' | 'api_key';
  authBadge: string;
  supportsOtp: boolean;
  supportsIntent: boolean;
  intentLabel?: string;
  color: string;
  accentColor: string;
  defaultVpaSuffix: string;
  minPlanId: PlanId;
  fields: CashierFieldSpec[];
  setupSteps: string[];
}

export interface SubscriptionPlan {
  id: PlanId;
  name: string;
  monthlyPrice: number;
  longTermMonthlyPrice: number;
  longTermLabel: string;
  recommended?: boolean;
  apiRequestsFree: number;
  apiRequestsLabel: string;
  addonCreditCost: number;
  differentMerchantsLimit: number;
  sameMerchantLimit: number;
  sameMerchantLabel: string;
  staticPaylinksLimit: number;
  txFeeLabel: string;
  appSupport: boolean;
  smartRoute: boolean;
  thousandUpiApps: boolean;
  extensionSupport: boolean;
  hideBranding: boolean;
  intentApps: string[];
  supportedMerchants: CashierProviderId[];
  features: string[];
}

export interface CheckoutBranding {
  companyName: string;
  logoUrl: string;
  logoSize: 'small' | 'medium' | 'large';
  themeColor: string;
  themePreset: 'cyan' | 'blue' | 'purple' | 'green' | 'dark' | 'custom';
  supportNumber: string;
  footerNote: string;
  showUpiApps: boolean;
  showQrCode: boolean;
  hideGuruPayBranding: boolean;
  enabledIntentApps: string[];
}

export interface UserProfile {
  id: string;
  name: string;
  companyName: string;
  mobile: string;
  email: string;
  role: 'owner' | 'admin';
  planId: PlanId;
  subscriptionStatus: 'active' | 'none' | 'expired';
  subscriptionBilling: 'monthly' | '48-month';
  subscriptionRenewAt: string | null;
  apiKey: string;
  sandboxApiKey: string;
  apiMode: 'live' | 'sandbox';
  apiRequestsUsed: number;
  apiAddonCredits: number;
  walletBalance: number;
  referralCode: string;
  primaryWebhookUrl: string;
  webhookSecret: string;
  webhookSigningEnabled: boolean;
  routingMode: 'round_robin' | 'least_load' | 'priority' | 'failover';
  clashAvoidanceEnabled: boolean;
  paymentWindowMinutes: number;
  twoFactorEnabled: boolean;
  themePreference: 'light' | 'dark' | 'system';
  branding: CheckoutBranding;
  notifications: {
    telegramEnabled: boolean;
    telegramChatId: string;
    emailAlerts: boolean;
    expiryWarnings: boolean;
    soundboxAutoAnnounce: boolean;
  };
  createdAt: string;
}

export interface ConnectedCashier {
  id: string;
  providerId: CashierProviderId;
  displayName: string;
  mobile: string;
  upiId: string;
  merchantId: string;
  credentialMasked: string;
  authMethod: string;
  status: 'connected' | 'paused' | 'expiring_soon' | 'needs_reauth';
  isActive: boolean;
  isPrimary: boolean;
  priority: number;
  weight: number;
  dailyLimit: number;
  todayCollected: number;
  todayOrderCount: number;
  totalCollected: number;
  successRate: number;
  telegramAlerts: boolean;
  sessionExpiresAt: string;
  lastVerifiedAt: string;
}

export interface OrderRecord {
  id: string;
  token: string;
  orderId: string;
  amount: number;
  routedAmount: number;
  currency: string;
  status: 'Pending' | 'Success' | 'Failed' | 'Timeout' | 'Refunded';
  utr: string;
  customerMobile: string;
  customerName: string;
  customerEmail: string;
  remark: string;
  cashierId: string | null;
  cashierProviderId: CashierProviderId | null;
  cashierName: string;
  upiUri: string;
  upiVpa: string;
  source: string;
  mode: string;
  refundReason?: string;
  expiresAt: string;
  paidAt: string | null;
  createdAt: string;
}

export function formatINR(value: number, decimals?: number): string {
  const frac = decimals !== undefined ? decimals : value % 1 === 0 ? 0 : 2;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: frac,
    maximumFractionDigits: frac,
  }).format(value || 0);
}

export function formatDateTime(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function copyText(text: string): Promise<boolean> {
  if (navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(text).then(() => true).catch(() => false);
  }
  const el = document.createElement('textarea');
  el.value = text;
  document.body.appendChild(el);
  el.select();
  const ok = document.execCommand('copy');
  document.body.removeChild(el);
  return Promise.resolve(ok);
}
