import { useCallback, useEffect, useState } from 'react';
import { MessageSquarePlus, Send, Ticket } from 'lucide-react';
import { apiRequest } from '../api/client';
import { Modal } from '../components/Modal';
import { useToast } from '../components/Toast';
import { formatDateTime } from '../types';

interface TicketItem {
  id: string;
  subject: string;
  category: string;
  priority: string;
  status: string;
  messages: Array<{ id: string; senderRole: string; senderName: string; message: string; createdAt: string }>;
  createdAt: string;
}

export function SupportTicketsPage() {
  const { toast } = useToast();
  const [tickets, setTickets] = useState<TicketItem[]>([]);
  const [active, setActive] = useState<TicketItem | null>(null);
  const [reply, setReply] = useState('');
  const [open, setOpen] = useState(false);
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('cashier');
  const [priority, setPriority] = useState('medium');
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    const res = await apiRequest<{ tickets: TicketItem[] }>('/api/ops/tickets');
    setTickets(res.tickets);
    setActive((prev) => (prev ? res.tickets.find((t) => t.id === prev.id) || res.tickets[0] || null : res.tickets[0] || null));
  }, []);

  useEffect(() => { void load(); }, [load]);

  const createTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/ops/tickets', {
        method: 'POST',
        body: JSON.stringify({ subject, category, priority, message }),
      });
      toast('Support ticket opened!', 'success');
      setOpen(false);
      setSubject('');
      setMessage('');
      await load();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Unable to create ticket', 'error');
    }
  };

  const sendReply = async () => {
    if (!active || !reply.trim()) return;
    await apiRequest(`/api/ops/tickets/${active.id}/reply`, {
      method: 'POST',
      body: JSON.stringify({ message: reply }),
    });
    setReply('');
    toast('Reply sent!', 'success');
    await load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            Support Tickets <Ticket className="w-6 h-6 text-guru-600" />
          </h1>
          <p className="text-sm text-slate-500">Raise merchant support requests &amp; track threaded responses</p>
        </div>
        <button onClick={() => setOpen(true)} className="guru-btn-primary">
          <MessageSquarePlus className="w-4 h-4" /> New Ticket
        </button>
      </div>

      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 space-y-2.5">
          {tickets.map((t) => (
            <button
              key={t.id}
              onClick={() => setActive(t)}
              className={`w-full text-left guru-card p-4 space-y-1.5 transition ${active?.id === t.id ? 'ring-2 ring-guru-600' : ''}`}
            >
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-mono font-bold text-guru-600">{t.id}</span>
                <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 uppercase font-bold text-[10px]">{t.status}</span>
              </div>
              <div className="font-bold text-sm text-slate-900 dark:text-white">{t.subject}</div>
              <div className="text-[11px] text-slate-400 capitalize">{t.category} · {t.priority} priority</div>
            </button>
          ))}
        </div>

        <div className="lg:col-span-7 guru-card p-5 flex flex-col gap-4 min-h-[380px]">
          {active ? (
            <>
              <div className="border-b border-slate-100 dark:border-slate-800 pb-3 flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-bold text-slate-900 dark:text-white">{active.subject}</h2>
                  <div className="text-xs text-slate-400">{active.id} · {active.category}</div>
                </div>
                <button
                  onClick={async () => {
                    await apiRequest(`/api/ops/tickets/${active.id}`, {
                      method: 'PATCH',
                      body: JSON.stringify({ status: active.status === 'resolved' ? 'open' : 'resolved' }),
                    });
                    await load();
                  }}
                  className="guru-btn-secondary py-1.5 px-3 text-xs"
                >
                  {active.status === 'resolved' ? 'Reopen' : 'Mark Resolved'}
                </button>
              </div>
              <div className="flex-1 space-y-3 overflow-y-auto max-h-72">
                {active.messages.map((m) => (
                  <div key={m.id} className={`p-3 rounded-xl text-xs max-w-[88%] ${m.senderRole === 'merchant' ? 'ml-auto bg-guru-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100'}`}>
                    <div className="font-bold mb-0.5 text-[11px] opacity-85">{m.senderName}</div>
                    <div>{m.message}</div>
                    <div className="text-[10px] opacity-70 mt-1">{formatDateTime(m.createdAt)}</div>
                  </div>
                ))}
              </div>
              <div className="flex gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <input value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Type your reply..." className="guru-input flex-1 text-xs" />
                <button onClick={sendReply} className="guru-btn-primary py-2 text-xs"><Send className="w-3.5 h-3.5" /> Send</button>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-sm text-slate-400">Select or create a support ticket.</div>
          )}
        </div>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Open Support Ticket">
        <form onSubmit={createTicket} className="space-y-3.5">
          <input required value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject" className="guru-input" />
          <div className="grid grid-cols-2 gap-3">
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="guru-input">
              <option value="cashier">Cashier</option>
              <option value="api">API</option>
              <option value="webhook">Webhook</option>
              <option value="billing">Billing</option>
              <option value="recharge">GuruRecharge</option>
              <option value="general">General</option>
            </select>
            <select value={priority} onChange={(e) => setPriority(e.target.value)} className="guru-input">
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
          <textarea required rows={4} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Describe the issue..." className="guru-input" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="guru-btn-secondary">Cancel</button>
            <button type="submit" className="guru-btn-primary">Submit Ticket</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
