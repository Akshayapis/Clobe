import { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2, Users } from 'lucide-react';
import { apiRequest } from '../api/client';
import { Modal } from '../components/Modal';
import { useToast } from '../components/Toast';

interface Staff {
  id: string;
  name: string;
  mobile: string;
  email: string;
  role: string;
  permissions: string[];
  active: boolean;
}

const ALL_PERMS = [
  { id: 'view_transactions', label: 'View Transactions' },
  { id: 'manage_links', label: 'Manage Links' },
  { id: 'manage_cashiers', label: 'Manage Cashiers' },
  { id: 'view_logs', label: 'View Live Logs' },
  { id: 'view_api_keys', label: 'View API Keys' },
  { id: 'issue_refunds', label: 'Issue Refunds' },
];

export function ManageStaffPage() {
  const { toast } = useToast();
  const [staff, setStaff] = useState<Staff[]>([]);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'admin' | 'manager' | 'cashier_operator' | 'viewer'>('cashier_operator');
  const [perms, setPerms] = useState<string[]>(['view_transactions', 'manage_links']);

  const load = useCallback(async () => {
    const res = await apiRequest<{ staff: Staff[] }>('/api/ops/staff');
    setStaff(res.staff);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const togglePerm = (id: string) =>
    setPerms((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const addStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/ops/staff', {
        method: 'POST',
        body: JSON.stringify({ name, mobile, email, role, permissions: perms }),
      });
      toast('Staff member added!', 'success');
      setOpen(false);
      setName('');
      setMobile('');
      setEmail('');
      await load();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Add failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            Manage Staff <Users className="w-6 h-6 text-guru-600" />
          </h1>
          <p className="text-sm text-slate-500">Invite operators, managers &amp; auditors with granular RBAC permissions</p>
        </div>
        <button onClick={() => setOpen(true)} className="guru-btn-primary"><Plus className="w-4 h-4" /> Add Staff Member</button>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {staff.map((m) => (
          <div key={m.id} className="guru-card p-5 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white">{m.name}</h3>
                <div className="text-xs text-slate-500">{m.email} · {m.mobile}</div>
                <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-cyan-50 text-cyan-700 text-[10px] font-bold uppercase">{m.role.replace('_', ' ')}</span>
              </div>
              <button
                onClick={async () => {
                  await apiRequest(`/api/ops/staff/${m.id}`, { method: 'PATCH', body: JSON.stringify({ active: !m.active }) });
                  await load();
                }}
                className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${m.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}
              >
                {m.active ? 'Active' : 'Suspended'}
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {m.permissions.map((p) => (
                <span key={p} className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-mono">{p}</span>
              ))}
            </div>
            <div className="flex justify-end">
              <button
                onClick={async () => {
                  await apiRequest(`/api/ops/staff/${m.id}`, { method: 'DELETE' });
                  toast('Removed staff member', 'info');
                  await load();
                }}
                className="text-xs text-rose-500 hover:underline inline-flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" /> Remove
              </button>
            </div>
          </div>
        ))}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Add Team Member">
        <form onSubmit={addStaff} className="space-y-3.5">
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Full Name" className="guru-input" />
          <div className="grid grid-cols-2 gap-3">
            <input required value={mobile} onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="10-digit Mobile" className="guru-input" />
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="guru-input" />
          </div>
          <select value={role} onChange={(e) => setRole(e.target.value as typeof role)} className="guru-input">
            <option value="admin">Admin</option>
            <option value="manager">Manager</option>
            <option value="cashier_operator">Cashier Operator</option>
            <option value="viewer">Viewer</option>
          </select>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {ALL_PERMS.map((p) => (
              <label key={p.id} className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={perms.includes(p.id)} onChange={() => togglePerm(p.id)} /> {p.label}
              </label>
            ))}
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="guru-btn-secondary">Cancel</button>
            <button type="submit" className="guru-btn-primary">Invite Staff</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
