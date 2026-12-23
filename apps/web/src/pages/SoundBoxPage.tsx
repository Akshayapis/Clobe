import { useCallback, useEffect, useState } from 'react';
import { Battery, Plus, Radio, Volume2 } from 'lucide-react';
import { apiRequest } from '../api/client';
import { Modal } from '../components/Modal';
import { useToast } from '../components/Toast';
import { formatDateTime, formatINR } from '../types';

interface Device {
  id: string;
  name: string;
  pairingCode: string;
  language: 'en-IN' | 'hi-IN' | 'hinglish';
  volume: number;
  rate: number;
  template: string;
  online: boolean;
  batteryPct: number;
  lastSpokeAt: string | null;
}

interface EventItem {
  id: string;
  orderId: string;
  amount: number;
  cashierName: string;
  spokenText: string;
  language: string;
  createdAt: string;
}

export function SoundBoxPage() {
  const { toast } = useToast();
  const [devices, setDevices] = useState<Device[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [open, setOpen] = useState(false);
  const [testAmt, setTestAmt] = useState('499');
  const [speaking, setSpeaking] = useState(false);

  const [devName, setDevName] = useState('');
  const [devLang, setDevLang] = useState<'en-IN' | 'hi-IN' | 'hinglish'>('hinglish');
  const [devTemplate, setDevTemplate] = useState('GuruPay par {amount} rupaye prapt hue on {cashier}. Dhanyawad!');

  const load = useCallback(async () => {
    const res = await apiRequest<{ devices: Device[]; events: EventItem[] }>('/api/ops/soundbox');
    setDevices(res.devices);
    setEvents(res.events);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const speakBrowser = (text: string, lang: string, rate = 0.95) => {
    setSpeaking(true);
    try {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utt = new SpeechSynthesisUtterance(text);
        utt.lang = lang === 'hi-IN' ? 'hi-IN' : 'en-IN';
        utt.rate = rate;
        utt.onend = () => setSpeaking(false);
        utt.onerror = () => setSpeaking(false);
        window.speechSynthesis.speak(utt);
      } else {
        setTimeout(() => setSpeaking(false), 1800);
      }
    } catch {
      setTimeout(() => setSpeaking(false), 1500);
    }
  };

  const testAnnounce = async (device?: Device) => {
    const res = await apiRequest<{ event: EventItem }>('/api/ops/soundbox/test', {
      method: 'POST',
      body: JSON.stringify({ amount: Number(testAmt || 499), deviceId: device?.id, cashierName: 'PhonePe Biz Primary' }),
    });
    speakBrowser(res.event.spokenText, res.event.language, device?.rate || 0.95);
    toast(`SoundBox: "${res.event.spokenText}"`, 'success');
    await load();
  };

  const pairDevice = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/api/ops/soundbox/devices', {
      method: 'POST',
      body: JSON.stringify({ name: devName, language: devLang, template: devTemplate }),
    });
    toast('Virtual SoundBox paired!', 'success');
    setOpen(false);
    setDevName('');
    await load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            SoundBox <Volume2 className={`w-6 h-6 text-guru-600 ${speaking ? 'animate-bounce' : ''}`} />
          </h1>
          <p className="text-sm text-slate-500">Zero-hardware virtual UPI voice announcer using your browser speech engine</p>
        </div>
        <button onClick={() => setOpen(true)} className="guru-btn-primary"><Plus className="w-4 h-4" /> Pair SoundBox</button>
      </div>

      {/* Test Banner */}
      <div className="guru-card p-5 flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-[#071822] to-[#0d354a] text-white">
        <div className="flex items-center gap-3">
          <Radio className={`w-8 h-8 text-cyan-300 ${speaking ? 'animate-ping' : ''}`} />
          <div>
            <div className="font-bold">Live Voice Test</div>
            <div className="text-xs text-cyan-100/80">Announces in English (India), Hindi, or Hinglish via Web Speech API</div>
          </div>
        </div>
        <div className="flex gap-2">
          <input type="number" value={testAmt} onChange={(e) => setTestAmt(e.target.value)} className="w-24 rounded-xl bg-white/10 border border-white/20 px-3 py-2 text-sm text-white" />
          <button onClick={() => testAnnounce()} className="guru-btn-primary py-2 text-xs">
            <Volume2 className="w-4 h-4" /> Play Test Alert
          </button>
        </div>
      </div>

      {/* Devices */}
      <div className="grid md:grid-cols-2 gap-4">
        {devices.map((d) => (
          <div key={d.id} className="guru-card p-5 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white">{d.name}</h3>
                <div className="text-xs font-mono text-guru-600">Pairing Code: {d.pairingCode} · {d.language.toUpperCase()}</div>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full">
                <Battery className="w-3.5 h-3.5" /> {d.batteryPct}%
              </span>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 text-xs font-mono text-slate-600 dark:text-slate-300">
              "{d.template}"
            </div>
            <div className="flex gap-2">
              <button onClick={() => testAnnounce(d)} className="guru-btn-primary py-2 text-xs">Speak Test</button>
              <button
                onClick={async () => {
                  await apiRequest(`/api/ops/soundbox/devices/${d.id}`, { method: 'PATCH', body: JSON.stringify({ online: !d.online }) });
                  await load();
                }}
                className="guru-btn-secondary py-2 text-xs"
              >
                {d.online ? 'Mute Device' : 'Set Online'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Announcement History */}
      <div className="guru-card p-5 space-y-3">
        <h2 className="font-bold text-slate-900 dark:text-white">Announcement Log</h2>
        <div className="space-y-2">
          {events.map((e) => (
            <div key={e.id} className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 text-xs">
              <div>
                <div className="font-semibold text-slate-800 dark:text-slate-100">"{e.spokenText}"</div>
                <div className="text-[11px] text-slate-400">{e.orderId} · {formatINR(e.amount)} · {formatDateTime(e.createdAt)}</div>
              </div>
              <button onClick={() => speakBrowser(e.spokenText, e.language)} className="guru-btn-secondary py-1 px-2.5 text-[11px]">Replay</button>
            </div>
          ))}
        </div>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Pair Virtual SoundBox">
        <form onSubmit={pairDevice} className="space-y-3.5">
          <input required value={devName} onChange={(e) => setDevName(e.target.value)} placeholder="Counter 2 Speaker" className="guru-input" />
          <select value={devLang} onChange={(e) => setDevLang(e.target.value as typeof devLang)} className="guru-input">
            <option value="hinglish">Hinglish</option>
            <option value="hi-IN">Hindi</option>
            <option value="en-IN">English (India)</option>
          </select>
          <textarea rows={2} value={devTemplate} onChange={(e) => setDevTemplate(e.target.value)} className="guru-input text-xs font-mono" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="guru-btn-secondary">Cancel</button>
            <button type="submit" className="guru-btn-primary">Pair Device</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
