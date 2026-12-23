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

export type AuthMethodType = 'otp' | 'token' | 'google_session' | 'direct_vpa' | 'api_key';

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
  authMethod: AuthMethodType;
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
  sameMerchantLimit: number; // -1 for unlimited
  sameMerchantLabel: string;
  staticPaylinksLimit: number; // -1 for unlimited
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

export interface NotificationPrefs {
  telegramEnabled: boolean;
  telegramBotToken: string;
  telegramChatId: string;
  emailAlerts: boolean;
  expiryWarnings: boolean;
  soundboxAutoAnnounce: boolean;
}

export interface User {
  id: string;
  name: string;
  companyName: string;
  mobile: string;
  email: string;
  passwordHash: string;
  passwordSalt: string;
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
  referredBy: string | null;
  primaryWebhookUrl: string;
  webhookSecret: string;
  webhookSigningEnabled: boolean;
  routingMode: 'round_robin' | 'least_load' | 'priority' | 'failover';
  clashAvoidanceEnabled: boolean;
  paymentWindowMinutes: number;
  twoFactorEnabled: boolean;
  themePreference: 'light' | 'dark' | 'system';
  branding: CheckoutBranding;
  notifications: NotificationPrefs;
  createdAt: string;
  updatedAt: string;
}

export interface SessionRecord {
  id: string;
  tokenHash: string;
  userId: string;
  deviceLabel: string;
  ip: string;
  createdAt: string;
  expiresAt: string;
  lastActiveAt: string;
}

export interface ConnectedCashier {
  id: string;
  userId: string;
  providerId: CashierProviderId;
  displayName: string;
  mobile: string;
  upiId: string;
  merchantId: string;
  credentialMasked: string;
  authMethod: AuthMethodType;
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
  createdAt: string;
}

export interface OtpChallenge {
  id: string;
  userId: string;
  providerId: CashierProviderId;
  mobile: string;
  otpHash: string;
  otpSalt: string;
  demoCode: string; // Local sandbox adapter display code
  verified: boolean;
  expiresAt: string;
  createdAt: string;
}

export type OrderStatus = 'Pending' | 'Success' | 'Failed' | 'Timeout' | 'Refunded';

export interface OrderRecord {
  id: string;
  token: string;
  userId: string;
  orderId: string;
  amount: number;
  routedAmount: number; // May carry +0.01 offset for clash avoidance
  currency: 'INR';
  status: OrderStatus;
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
  paymentLinkId: string | null;
  staticPaylinkId: string | null;
  successUrl: string;
  failedUrl: string;
  timeoutUrl: string;
  source: 'api' | 'payment_link' | 'static_paylink' | 'wallet_topup' | 'recharge' | 'manual';
  mode: 'live' | 'sandbox';
  refundReason?: string;
  refundedAt?: string;
  expiresAt: string;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentLink {
  id: string;
  userId: string;
  title: string;
  description: string;
  amount: number;
  customerMobile: string;
  remark: string;
  reusable: boolean;
  cashierId: string | null;
  successUrl: string;
  failedUrl: string;
  timeoutUrl: string;
  orderToken: string;
  active: boolean;
  paidCount: number;
  totalCollected: number;
  expiresAt: string | null;
  createdAt: string;
}

export interface StaticPaylink {
  id: string;
  userId: string;
  slug: string;
  title: string;
  description: string;
  amountMode: 'fixed' | 'custom';
  fixedAmount: number;
  minAmount: number;
  maxAmount: number;
  collectEmail: boolean;
  collectMobile: boolean;
  collectNote: boolean;
  active: boolean;
  views: number;
  paidCount: number;
  totalCollected: number;
  createdAt: string;
}

export interface WebhookEndpoint {
  id: string;
  userId: string;
  label: string;
  url: string;
  events: Array<'payment.success' | 'payment.failed' | 'payment.timeout' | 'refund.processed'>;
  signingEnabled: boolean;
  secret: string;
  active: boolean;
  createdAt: string;
}

export interface WebhookDelivery {
  id: string;
  userId: string;
  endpointId: string | null;
  url: string;
  event: string;
  orderId: string;
  requestBody: Record<string, unknown>;
  signature: string;
  statusCode: number;
  responseBody: string;
  latencyMs: number;
  success: boolean;
  attempt: number;
  createdAt: string;
}

export interface SystemLog {
  id: string;
  userId: string;
  level: 'info' | 'success' | 'warn' | 'error';
  category: 'api' | 'routing' | 'webhook' | 'auth' | 'cashier' | 'soundbox' | 'wallet' | 'recharge' | 'worker';
  message: string;
  meta: Record<string, unknown>;
  createdAt: string;
}

export interface WalletTransaction {
  id: string;
  userId: string;
  type: 'credit' | 'debit';
  category: 'topup' | 'withdrawal' | 'addon_credits' | 'subscription' | 'referral' | 'spin_reward' | 'recharge' | 'commission';
  amount: number;
  balanceAfter: number;
  description: string;
  reference: string;
  status: 'completed' | 'pending' | 'failed';
  createdAt: string;
}

export interface SubscriptionInvoice {
  id: string;
  userId: string;
  planId: PlanId;
  planName: string;
  billing: 'monthly' | '48-month';
  amount: number;
  status: 'paid' | 'active';
  paymentMethod: 'wallet' | 'demo_upi';
  periodStart: string;
  periodEnd: string;
  createdAt: string;
}

export interface ReferralEntry {
  id: string;
  referrerUserId: string;
  referredName: string;
  referredMobileMasked: string;
  planName: string;
  commissionAmount: number;
  status: 'pending' | 'claimable' | 'claimed';
  createdAt: string;
}

export interface SpinHistoryEntry {
  id: string;
  userId: string;
  prizeLabel: string;
  prizeType: 'wallet' | 'api_credits' | 'plan_boost' | 'none';
  prizeValue: number;
  createdAt: string;
}

export interface TicketMessage {
  id: string;
  senderRole: 'merchant' | 'support';
  senderName: string;
  message: string;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  userId: string;
  subject: string;
  category: 'cashier' | 'api' | 'webhook' | 'billing' | 'recharge' | 'general';
  priority: 'low' | 'medium' | 'high';
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  messages: TicketMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface StaffMember {
  id: string;
  userId: string;
  name: string;
  mobile: string;
  email: string;
  role: 'admin' | 'manager' | 'cashier_operator' | 'viewer';
  permissions: string[];
  active: boolean;
  lastActiveAt: string;
  createdAt: string;
}

export interface SoundBoxDevice {
  id: string;
  userId: string;
  name: string;
  pairingCode: string;
  language: 'en-IN' | 'hi-IN' | 'hinglish';
  volume: number;
  rate: number;
  template: string;
  online: boolean;
  batteryPct: number;
  lastSpokeAt: string | null;
  createdAt: string;
}

export interface SoundBoxEvent {
  id: string;
  userId: string;
  deviceId: string | null;
  orderId: string;
  amount: number;
  cashierName: string;
  spokenText: string;
  language: string;
  createdAt: string;
}

export interface RechargeOperator {
  id: string;
  name: string;
  service: 'prepaid' | 'postpaid' | 'dth' | 'electricity' | 'fastag' | 'broadband';
  commissionPct: number;
  color: string;
  shortCode: string;
}

export interface RechargePlan {
  id: string;
  operatorId: string;
  category: 'popular' | 'data' | 'unlimited' | 'annual';
  amount: number;
  validity: string;
  data: string;
  description: string;
}

export interface RechargeOrder {
  id: string;
  userId: string;
  service: RechargeOperator['service'];
  operatorId: string;
  operatorName: string;
  targetNumber: string;
  amount: number;
  commission: number;
  netDebited: number;
  paymentSource: 'wallet' | 'upi';
  status: 'Success' | 'Pending' | 'Failed';
  operatorRef: string;
  createdAt: string;
}

export interface TutorialItem {
  id: string;
  title: string;
  category: 'Getting Started' | 'Cashiers' | 'Developers' | 'Webhooks' | 'Plugins' | 'GuruRecharge' | 'SoundBox';
  duration: string;
  summary: string;
  steps: Array<{ title: string; detail: string; code?: string }>;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  category: string;
}

export interface AppDatabase {
  meta: {
    version: number;
    createdAt: string;
    updatedAt: string;
    lastWorkerRunAt: string | null;
    roundRobinCursor: Record<string, number>;
  };
  users: User[];
  sessions: SessionRecord[];
  cashierCatalog: CashierCatalogItem[];
  plans: SubscriptionPlan[];
  connectedCashiers: ConnectedCashier[];
  otpChallenges: OtpChallenge[];
  orders: OrderRecord[];
  paymentLinks: PaymentLink[];
  staticPaylinks: StaticPaylink[];
  webhookEndpoints: WebhookEndpoint[];
  webhookDeliveries: WebhookDelivery[];
  logs: SystemLog[];
  walletTransactions: WalletTransaction[];
  invoices: SubscriptionInvoice[];
  referrals: ReferralEntry[];
  spinHistory: SpinHistoryEntry[];
  tickets: SupportTicket[];
  staff: StaffMember[];
  soundboxDevices: SoundBoxDevice[];
  soundboxEvents: SoundBoxEvent[];
  rechargeOperators: RechargeOperator[];
  rechargePlans: RechargePlan[];
  rechargeOrders: RechargeOrder[];
  tutorials: TutorialItem[];
  faqs: FaqItem[];
  usedUtrs: Record<string, string>; // key: `${userId}:${utr.toUpperCase()}` -> orderId
}
