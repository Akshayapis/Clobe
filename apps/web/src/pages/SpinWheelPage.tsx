import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Sparkles } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useToast } from '../components/Toast';
import { formatDateTime } from '../types';

interface Segment {
  index: number;
  label: string;
  type: string;
  value: number;
  color: string;
}

export function SpinWheelPage() {
  const { toast } = useToast();
  const [segments, setSegments] = useState<Segment[]>([]);
  const [remaining, setRemaining] = useState(0);
  const [history, setHistory] = useState<Array<{ id: string; prizeLabel: string; createdAt: string }>>([]);
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);

  const load = useCallback(async () => {
    const res = await apiRequest<{
      segments: Segment[];
      spinsRemainingToday: number;
      history: typeof history;
    }>('/api/billing/spin');
    setSegments(res.segments);
    setRemaining(res.spinsRemainingToday);
    setHistory(res.history);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const handleSpin = async () => {
    if (spinning || remaining <= 0 || segments.length === 0) return;
    setSpinning(true);
    try {
      const res = await apiRequest<{ prize: Segment; spinsRemainingToday: number }>('/api/billing/spin/roll', { method: 'POST' });
      const segAngle = 360 / segments.length;
      const targetAngle = 360 * 5 + (360 - (res.prize.index * segAngle + segAngle / 2));
      setRotation((prev) => prev + targetAngle);
      setTimeout(async () => {
        setSpinning(false);
        setRemaining(res.spinsRemainingToday);
        toast(`Won: ${res.prize.label}!`, res.prize.value > 0 ? 'success' : 'info');
        await load();
      }, 3600);
    } catch (err) {
      setSpinning(false);
      toast(err instanceof Error ? err.message : 'Unable to spin', 'error');
    }
  };

  const count = segments.length || 8;
  const slice = 360 / count;
  const polar = (cx: number, cy: number, r: number, deg: number) => {
    const rad = ((deg - 90) * Math.PI) / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          Spin Wheel <Sparkles className="w-6 h-6 text-guru-600" />
        </h1>
        <p className="text-sm text-slate-500">Win daily API credits &amp; instant wallet cash rewards ({remaining} free spins remaining today)</p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7 guru-card p-8 flex flex-col items-center gap-6">
          <div className="relative w-72 h-72 sm:w-80 sm:h-80">
            {/* Pointer */}
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-10 w-0 h-0 border-l-[12px] border-r-[12px] border-t-[22px] border-l-transparent border-r-transparent border-t-amber-400 drop-shadow" />
            <svg
              viewBox="0 0 300 300"
              className="w-full h-full drop-shadow-xl"
              style={{
                transform: `rotate(${rotation}deg)`,
                transition: spinning ? 'transform 3.5s cubic-bezier(0.17, 0.67, 0.14, 0.99)' : 'none',
              }}
            >
              {segments.map((seg, i) => {
                const start = i * slice;
                const end = start + slice;
                const p1 = polar(150, 150, 140, start);
                const p2 = polar(150, 150, 140, end);
                const mid = start + slice / 2;
                const txtPos = polar(150, 150, 92, mid);
                const d = `M 150 150 L ${p1.x} ${p1.y} A 140 140 0 0 1 ${p2.x} ${p2.y} Z`;
                return (
                  <g key={seg.index}>
                    <path d={d} fill={seg.color} stroke="#ffffff" strokeWidth="2.5" />
                    <text
                      x={txtPos.x}
                      y={txtPos.y}
                      fill="#fff"
                      fontSize="10"
                      fontWeight="800"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      transform={`rotate(${mid}, ${txtPos.x}, ${txtPos.y})`}
                    >
                      {seg.label}
                    </text>
                  </g>
                );
              })}
              <circle cx="150" cy="150" r="24" fill="#071822" stroke="#f59e0b" strokeWidth="4" />
              <text x="150" y="154" textAnchor="middle" fill="#fff" fontSize="10" fontWeight="900">GURU</text>
            </svg>
          </div>
          <button disabled={spinning || remaining <= 0} onClick={handleSpin} className="guru-btn-primary px-8 py-3 text-base">
            <RefreshCw className={`w-4 h-4 ${spinning ? 'animate-spin' : ''}`} />
            {spinning ? 'Spinning...' : remaining > 0 ? 'Spin Now!' : 'Daily Limit Reached'}
          </button>
        </div>

        <div className="lg:col-span-5 guru-card p-5 space-y-3">
          <h2 className="font-bold text-slate-900 dark:text-white">Your Reward History</h2>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {history.map((h) => (
              <div key={h.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 text-xs">
                <span className="font-bold text-guru-600">{h.prizeLabel}</span>
                <span className="text-slate-400">{formatDateTime(h.createdAt)}</span>
              </div>
            ))}
            {history.length === 0 && <div className="py-8 text-center text-xs text-slate-400">No spins yet. Try your luck!</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
