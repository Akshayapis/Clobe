export function BrandLogo({
  size = 40,
  showWordmark = true,
  dark = true,
  subtitle = 'GATEWAY',
}: {
  size?: number;
  showWordmark?: boolean;
  dark?: boolean;
  subtitle?: string;
}) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className="rounded-xl overflow-hidden bg-[#071822] ring-1 ring-amber-400/30 shadow-md shrink-0 flex items-center justify-center"
        style={{ width: size, height: size }}
      >
        <img
          src="/assets/guru-logo.png"
          alt="GuruPay Gateway"
          className="w-full h-full object-cover"
          draggable={false}
        />
      </div>
      {showWordmark && (
        <div className="leading-tight">
          <div className={`font-bold tracking-tight text-lg ${dark ? 'text-white' : 'text-slate-900 dark:text-white'}`}>
            Guru Pay
          </div>
          {subtitle && (
            <div className={`text-[10px] font-semibold tracking-[0.22em] ${dark ? 'text-[#2ab8e6]' : 'text-[#0282ad]'}`}>
              {subtitle}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
