import { useEffect, useState } from 'react';
import { BookOpen, ChevronDown, Download, PlayCircle, Search } from 'lucide-react';
import { apiRequest } from '../api/client';
import { Modal } from '../components/Modal';

interface Tutorial {
  id: string;
  title: string;
  category: string;
  duration: string;
  summary: string;
  steps: Array<{ title: string; detail: string; code?: string }>;
}

interface Faq {
  id: string;
  question: string;
  answer: string;
  category: string;
}

export function TutorialsPage() {
  const [tutorials, setTutorials] = useState<Tutorial[]>([]);
  const [faqs, setFaqs] = useState<Faq[]>([]);
  const [search, setSearch] = useState('');
  const [active, setActive] = useState<Tutorial | null>(null);
  const [openFaq, setOpenFaq] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<{ tutorials: Tutorial[]; faqs: Faq[] }>('/api/ops/tutorials')
      .then((res) => {
        setTutorials(res.tutorials);
        setFaqs(res.faqs);
      })
      .catch(() => {});
  }, []);

  const filtered = tutorials.filter(
    (t) => !search || t.title.toLowerCase().includes(search.toLowerCase()) || t.category.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            Tutorials &amp; Help <BookOpen className="w-6 h-6 text-guru-600" />
          </h1>
          <p className="text-sm text-slate-500">Interactive walkthroughs, FAQs &amp; downloadable CMS plugins</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href="/downloads/gurupay-woocommerce.zip" className="guru-btn-secondary py-2 text-xs"><Download className="w-3.5 h-3.5" /> WooCommerce</a>
          <a href="/downloads/gurupay-wordpress.zip" className="guru-btn-secondary py-2 text-xs"><Download className="w-3.5 h-3.5" /> WordPress</a>
          <a href="/downloads/gurupay-whmcs.zip" className="guru-btn-secondary py-2 text-xs"><Download className="w-3.5 h-3.5" /> WHMCS</a>
        </div>
      </div>

      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search guides..." className="guru-input pl-9" />
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((t) => (
          <button
            key={t.id}
            onClick={() => setActive(t)}
            className="text-left guru-card p-5 space-y-3 hover:border-guru-600 transition flex flex-col"
          >
            <div className="flex items-center justify-between text-[10px] font-bold">
              <span className="px-2 py-0.5 rounded-full bg-cyan-50 text-cyan-700 border border-cyan-200 uppercase">{t.category}</span>
              <span className="text-slate-400">{t.duration}</span>
            </div>
            <h3 className="font-bold text-slate-900 dark:text-white leading-snug">{t.title}</h3>
            <p className="text-xs text-slate-500 flex-1">{t.summary}</p>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-guru-600">
              <PlayCircle className="w-4 h-4" /> Open Step-by-Step Guide
            </span>
          </button>
        ))}
      </div>

      <div className="guru-card p-6 space-y-3">
        <h2 className="font-bold text-lg text-slate-900 dark:text-white">Frequently Asked Questions</h2>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {faqs.map((f) => (
            <div key={f.id} className="py-3">
              <button
                onClick={() => setOpenFaq(openFaq === f.id ? null : f.id)}
                className="w-full flex items-center justify-between text-left text-sm font-semibold text-slate-800 dark:text-slate-100"
              >
                <span>{f.question}</span>
                <ChevronDown className={`w-4 h-4 transition ${openFaq === f.id ? 'rotate-180' : ''}`} />
              </button>
              {openFaq === f.id && <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">{f.answer}</p>}
            </div>
          ))}
        </div>
      </div>

      <Modal open={Boolean(active)} onClose={() => setActive(null)} title={active?.title || ''} subtitle={active ? `${active.category} · ${active.duration}` : ''} maxWidth="max-w-xl">
        {active && (
          <div className="space-y-4">
            {active.steps.map((s, idx) => (
              <div key={idx} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800 space-y-2">
                <div className="font-bold text-sm text-guru-600">Step {idx + 1}: {s.title}</div>
                <p className="text-xs text-slate-600 dark:text-slate-300">{s.detail}</p>
                {s.code && <pre className="p-2.5 rounded-lg bg-[#071822] text-cyan-200 font-mono text-[11px] overflow-x-auto">{s.code}</pre>}
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
