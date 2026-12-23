import type { CashierProviderId } from '../types';

/**
 * Crisp localized SVG brand tiles for ALL 17 GuruPay supported UPI cashiers.
 * Zero external image hotlinks.
 */
export function MerchantIcon({
  providerId,
  size = 40,
  className = '',
}: {
  providerId: CashierProviderId;
  size?: number;
  className?: string;
}) {
  const s = { width: size, height: size };

  const renderGlyph = () => {
    switch (providerId) {
      case 'phonepe_business':
        return (
          <svg viewBox="0 0 40 40" className="w-full h-full">
            <rect width="40" height="40" rx="10" fill="#16a34a" />
            <text x="20" y="27" textAnchor="middle" fill="#fff" fontSize="20" fontWeight="800" fontFamily="sans-serif">
              पे
            </text>
          </svg>
        );
      case 'phonepe_app':
        return (
          <svg viewBox="0 0 40 40" className="w-full h-full">
            <rect width="40" height="40" rx="10" fill="#5f259f" />
            <text x="20" y="27" textAnchor="middle" fill="#fff" fontSize="19" fontWeight="800" fontFamily="sans-serif">
              पे
            </text>
          </svg>
        );
      case 'paytm':
        return (
          <svg viewBox="0 0 40 40" className="w-full h-full">
            <rect width="40" height="40" rx="10" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.5" />
            <circle cx="20" cy="20" r="14" fill="#00baf2" />
            <text x="20" y="22.5" textAnchor="middle" fill="#002e6e" fontSize="8" fontWeight="900" fontFamily="sans-serif">
              paytm
            </text>
          </svg>
        );
      case 'paytm_business':
        return (
          <svg viewBox="0 0 40 40" className="w-full h-full">
            <rect width="40" height="40" rx="10" fill="#002e6e" />
            <text x="20" y="19" textAnchor="middle" fill="#00baf2" fontSize="8.5" fontWeight="900" fontFamily="sans-serif">
              paytm
            </text>
            <text x="20" y="29" textAnchor="middle" fill="#ffffff" fontSize="7" fontWeight="700" fontFamily="sans-serif">
              BIZ
            </text>
          </svg>
        );
      case 'paytm_for_business':
        return (
          <svg viewBox="0 0 40 40" className="w-full h-full">
            <rect width="40" height="40" rx="10" fill="#ffffff" stroke="#bae6fd" strokeWidth="1.5" />
            <text x="20" y="16" textAnchor="middle" fill="#002e6e" fontSize="7.5" fontWeight="900" fontFamily="sans-serif">
              paytm
            </text>
            <rect x="7" y="19" width="26" height="1" fill="#00baf2" />
            <text x="20" y="26" textAnchor="middle" fill="#0369a1" fontSize="5.2" fontWeight="700" fontFamily="sans-serif">
              for
            </text>
            <text x="20" y="32" textAnchor="middle" fill="#002e6e" fontSize="5.5" fontWeight="800" fontFamily="sans-serif">
              Business
            </text>
          </svg>
        );
      case 'google_pay_business':
        return (
          <svg viewBox="0 0 40 40" className="w-full h-full">
            <rect width="40" height="40" rx="10" fill="#ffffff" stroke="#dbeafe" strokeWidth="1.5" />
            <path d="M9 17 L12 10 H28 L31 17 Z" fill="#4285f4" />
            <path d="M10 17 H30 V29 A2 2 0 0 1 28 31 H12 A2 2 0 0 1 10 29 Z" fill="#1d4ed8" opacity="0.14" />
            <rect x="13" y="21" width="6" height="6" rx="1.5" fill="#ea4335" />
            <rect x="21" y="21" width="6" height="6" rx="1.5" fill="#34a853" />
            <circle cx="20" cy="14" r="2.2" fill="#fbbc05" />
          </svg>
        );
      case 'bharatpe_business':
        return (
          <svg viewBox="0 0 40 40" className="w-full h-full">
            <rect width="40" height="40" rx="10" fill="#0e7490" />
            <circle cx="20" cy="20" r="14" fill="#0891b2" stroke="#ffffff" strokeWidth="1.4" />
            <rect x="13" y="12" width="14" height="3" rx="1" fill="#f97316" />
            <rect x="13" y="15.5" width="14" height="2.5" rx="0.5" fill="#ffffff" />
            <rect x="13" y="18.5" width="14" height="2.5" rx="1" fill="#22c55e" />
            <text x="20" y="28.5" textAnchor="middle" fill="#fff" fontSize="4.9" fontWeight="800" fontFamily="sans-serif">
              BUSINESS
            </text>
          </svg>
        );
      case 'mobikwik':
        return (
          <svg viewBox="0 0 40 40" className="w-full h-full">
            <rect width="40" height="40" rx="10" fill="#1d4ed8" />
            <path d="M9 28 L13 12 H17 L19.5 22 L23.5 12 H27.5 L31 28 H26.5 L24.8 19 L21.2 28 H17.8 L15.5 19 L13.5 28 Z" fill="#fff" />
          </svg>
        );
      case 'navi':
        return (
          <svg viewBox="0 0 40 40" className="w-full h-full">
            <rect width="40" height="40" rx="10" fill="#1e1240" />
            <path d="M13 24 V14 C13 11 16 10 19 10 H24 C26 10 27 12 27 14 V24 H22.5 V15 C22.5 14 21.5 13.5 20 13.5 C18.5 13.5 17.5 14 17.5 15 V24 Z" fill="#22c55e" />
            <text x="20" y="33" textAnchor="middle" fill="#fff" fontSize="7" fontWeight="700" fontFamily="sans-serif">
              navi
            </text>
          </svg>
        );
      case 'airtel_merchant':
        return (
          <svg viewBox="0 0 40 40" className="w-full h-full">
            <rect width="40" height="40" rx="10" fill="#dc2626" />
            <path d="M12 26 C11 16 20 9 27 13 C31 15 28 22 23 22 C19 22 18 18 21 16 C23 15 25 17 24 19" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" />
            <text x="20" y="34" textAnchor="middle" fill="#fee2e2" fontSize="5.5" fontWeight="800" fontFamily="sans-serif">
              AIRTEL
            </text>
          </svg>
        );
      case 'freecharge':
        return (
          <svg viewBox="0 0 40 40" className="w-full h-full">
            <rect width="40" height="40" rx="10" fill="#f97316" />
            <path d="M23 8 L12 22 H20 L17 32 L28 18 H20 Z" fill="#fff" />
          </svg>
        );
      case 'amazon_pay':
        return (
          <svg viewBox="0 0 40 40" className="w-full h-full">
            <rect width="40" height="40" rx="10" fill="#ffffff" stroke="#e5e7eb" strokeWidth="1.5" />
            <text x="20" y="25" textAnchor="middle" fill="#111827" fontSize="22" fontWeight="800" fontFamily="sans-serif">
              a
            </text>
            <path d="M10 29 Q20 35 30 28" fill="none" stroke="#f59e0b" strokeWidth="2.6" strokeLinecap="round" />
            <path d="M27.5 27.5 L30.8 27.5 L29.5 31" fill="none" stroke="#f59e0b" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
        );
      case 'famapp_fampay':
        return (
          <svg viewBox="0 0 40 40" className="w-full h-full">
            <rect width="40" height="40" rx="10" fill="#f59e0b" />
            <text x="20" y="23" textAnchor="middle" fill="#111827" fontSize="11" fontWeight="900" fontFamily="sans-serif">
              fam
            </text>
            <rect x="9" y="27" width="22" height="3" rx="1.5" fill="#111827" />
          </svg>
        );
      case 'famapp_google':
        return (
          <svg viewBox="0 0 40 40" className="w-full h-full">
            <rect width="40" height="40" rx="10" fill="#ca8a04" />
            <text x="17" y="24" textAnchor="middle" fill="#fff" fontSize="10.5" fontWeight="900" fontFamily="sans-serif">
              fam
            </text>
            <circle cx="30" cy="14" r="6" fill="#fff" />
            <text x="30" y="17" textAnchor="middle" fill="#4285f4" fontSize="8.5" fontWeight="900" fontFamily="sans-serif">
              G
            </text>
          </svg>
        );
      case 'slice':
        return (
          <svg viewBox="0 0 40 40" className="w-full h-full">
            <rect width="40" height="40" rx="10" fill="#6d28d9" />
            <path d="M12 26 C12 18 20 12 28 12 C28 20 22 26 12 26 Z" fill="#fff" opacity="0.92" />
            <path d="M12 26 L28 12" stroke="#6d28d9" strokeWidth="2.2" />
          </svg>
        );
      case 'all_bank_npci':
        return (
          <svg viewBox="0 0 40 40" className="w-full h-full">
            <rect width="40" height="40" rx="10" fill="#0f766e" />
            <path d="M20 9 L31 15 H9 Z" fill="#fff" />
            <rect x="12" y="17" width="3" height="10" fill="#ccfbf1" />
            <rect x="18.5" y="17" width="3" height="10" fill="#ccfbf1" />
            <rect x="25" y="17" width="3" height="10" fill="#ccfbf1" />
            <rect x="9" y="28.5" width="22" height="3" rx="1" fill="#fff" />
          </svg>
        );
      case 'quintuspay':
        return (
          <svg viewBox="0 0 40 40" className="w-full h-full">
            <rect width="40" height="40" rx="10" fill="#1e293b" />
            <circle cx="20" cy="19" r="9" fill="none" stroke="#38bdf8" strokeWidth="3.2" />
            <line x1="24" y1="23" x2="30" y2="29" stroke="#f59e0b" strokeWidth="3.2" strokeLinecap="round" />
          </svg>
        );
      default:
        return (
          <svg viewBox="0 0 40 40" className="w-full h-full">
            <rect width="40" height="40" rx="10" fill="#0282ad" />
            <text x="20" y="25" textAnchor="middle" fill="#fff" fontSize="13" fontWeight="800" fontFamily="sans-serif">
              UPI
            </text>
          </svg>
        );
    }
  };

  return (
    <div style={s} className={`shrink-0 rounded-xl overflow-hidden shadow-sm ${className}`}>
      {renderGlyph()}
    </div>
  );
}
