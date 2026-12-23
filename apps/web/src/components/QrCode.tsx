import { useEffect, useRef } from 'react';
import QRCode from 'qrcode';

export function QrCode({
  value,
  size = 188,
  color = '#071822',
  bg = '#ffffff',
  className = '',
}: {
  value: string;
  size?: number;
  color?: string;
  bg?: string;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!canvasRef.current || !value) return;
    QRCode.toCanvas(canvasRef.current, value, {
      width: size,
      margin: 1,
      color: { dark: color, light: bg },
      errorCorrectionLevel: 'M',
    }).catch(() => {});
  }, [value, size, color, bg]);

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      className={`rounded-xl border border-slate-200/80 bg-white ${className}`}
    />
  );
}
