import { useCallback, useEffect, useState } from 'react';
import { Activity, Download, Pause, Play, RefreshCw, Search } from 'lucide-react';
import { apiRequest, getAuthToken } from '../api/client';
import { formatDateTime } from '../types';

interface LogEntry {
  id: string;
  level: 'info' | 'success' | 'warn' | 'error';
  category: string;
  message: string;
  meta: Record<string, unknown>;
  createdAt: string;
}

export function LiveLogsPage() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [level, setLevel] = useState('all');
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [paused, setPaused] = useState(false);

  const load = useCallback(async () => {
    const qs = new URLSearchParams({ level, category, search }).toString();
    const res = await apiRequest<{ logs: LogEntry[] }>(`/api/api-keys/logs?${qs}`);
    setLogs(res.logs);
  }, [level, category, search]);

  useEffect(() => { void load(); }, [load]);

  // Live polling fallback + SSE-ready updates
  useEffect(() => {
    if (paused) return;
    const token = getAuthToken();
    const iv = setInterval(() => {
      if (token) void load();
    }, 5000);
    return () => clearInterval(iv);
  }, [paused, load]);

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(logs, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'gurupay-live-logs.json';
    a.click();
  };

  const badge = (lvl: string) => {
    if (lvl === 'success') return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30';
    if (lvl === 'warn') return 'bg-amber-500/20 text-amber-300 border-amber-500/30';
    if (lvl === 'error') return 'bg-rose-500/20 text-rose-300 border-rose-500/30';
    return 'bg-sky-500/20 text-sky-300 border-sky-500/30';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            Live Logs <Activity className="w-6 h-6 text-guru-600" />
          </h1>
          <p className="text-sm text-slate-500">Real-time tail of API requests, Smart Route matches, webhooks, OTPs, SoundBox &amp; worker sweeps</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setPaused((p) => !p)} className="guru-btn-secondary py-2 text-xs">
            {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />} {paused ? 'Resume' : 'Pause'}
          </button>
          <button onClick={() => void load()} className="guru-btn-secondary py-2 text-xs"><RefreshCw className="w-3.5 h-3.5" /></button>
          <button onClick={exportJson} className="guru-btn-primary py-2 text-xs"><Download className="w-3.5 h-3.5" /> Export JSON</button>
        </div>
      </div>

      <div className="guru-card p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search log messages..." className="guru-input pl-9" />
        </div>
        <select value={level} onChange={(e) => setLevel(e.target.value)} className="guru-input sm:w-36">
          <option value="all">All Levels</option>
          <option value="info">Info</option>
          <option value="success">Success</option>
          <option value="warn">Warn</option>
          <option value="error">Error</option>
        </select>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="guru-input sm:w-40">
          <option value="all">All Categories</option>
          <option value="api">API</option>
          <option value="routing">Routing</option>
          <option value="webhook">Webhook</option>
          <option value="cashier">Cashier</option>
          <option value="soundbox">SoundBox</option>
          <option value="wallet">Wallet</option>
          <option value="recharge">Recharge</option>
          <option value="worker">Worker</option>
        </select>
      </div>

      <div className="rounded-2xl bg-[#071620] text-slate-100 border border-cyan-500/20 p-4 font-mono text-xs space-y-2 max-h-[65vh] overflow-y-auto">
        {logs.map((l) => (
          <div key={l.id} className="flex flex-col sm:flex-row sm:items-start gap-2 border-b border-white/5 pb-2">
            <span className="text-slate-500 shrink-0 w-36">{formatDateTime(l.createdAt)}</span>
            <span className={`px-1.5 py-0.5 rounded border text-[10px] font-bold uppercase w-16 text-center shrink-0 ${badge(l.level)}`}>{l.level}</span>
            <span className="text-cyan-400 uppercase text-[10px] w-20 shrink-0 pt-0.5">[{l.category}]</span>
            <span className="flex-1 text-slate-200 break-words">{l.message}</span>
          </div>
        ))}
        {logs.length === 0 && <div className="py-10 text-center text-slate-500">No events recorded matching your filter.</div>}
      </div>
    </div>
  );
}
