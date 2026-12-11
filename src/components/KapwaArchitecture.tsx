import React from 'react';
import { ArrowDown, Database, Folder, FolderOpen, GitBranch, Laptop, Layers, MessagesSquare, Server, ShieldCheck } from 'lucide-react';

/**
 * KAPWA OS — visual code tree & tech stack.
 * Rendered only on the KAPWA OS story (kapwa-your-own-operating-system).
 * Content mirrors the pilot architecture and README:
 * React 18 + Vite + TypeScript · Supabase (PostgreSQL + RLS) · 24 Edge Functions ·
 * Node.js server/ (optional local helper) · Python + LiveKit voice-agent/ (optional).
 */

interface Layer {
  icon: React.ReactNode;
  name: string;
  tech: string;
  role: string;
  optional?: boolean;
}

const LAYERS: Layer[] = [
  {
    icon: <Layers size={16} aria-hidden="true" />,
    name: 'Property screens',
    tech: 'Vite + React 18 · TypeScript · Tailwind · shadcn/ui',
    role: 'Guest portal, front desk, kitchen and bar boards, housekeeping, cashier, admin — one web app, rooms for every door.',
  },
  {
    icon: <Database size={16} aria-hidden="true" />,
    name: 'Property database',
    tech: 'Supabase · PostgreSQL + row-level security',
    role: 'One database per property: bookings, orders, rooms, staff, billing history. Your data under your own domain.',
  },
  {
    icon: <Server size={16} aria-hidden="true" />,
    name: 'Backend services',
    tech: 'Supabase Edge Functions · 24 + _shared',
    role: 'Day summaries, guest requests, order feeds, webhooks, staff alerts. Secrets stay server-side; the browser only gets the public anon key.',
  },
  {
    icon: <ShieldCheck size={16} aria-hidden="true" />,
    name: 'Operator agent',
    tech: 'Scheduled loop · deterministic planner + AI triage',
    role: 'Watches resort state, opens cases, queues sensitive work for approval, verifies, retries, escalates. Rules first — AI only adds a priority line.',
  },
  {
    icon: <MessagesSquare size={16} aria-hidden="true" />,
    name: 'Guest concierge (TALA)',
    tech: 'Chat + WhatsApp/Telegram channels',
    role: 'Answers guests from live resort information; prepares staff replies. No hallucinated menus — facts come from the database.',
  },
];

const OPTIONAL: Layer[] = [
  {
    icon: <Laptop size={16} aria-hidden="true" />,
    name: 'Optional — local helper program',
    tech: 'Node.js + Express (server/)',
    role: 'A small optional program that runs on the property’s own computer — the resort operator helper and AI guide, using OpenRouter or a local Ollama model. Core operations run without it.',
    optional: true,
  },
];

/** [path, annotation] — annotation column kept aligned like `tree` output. */
const TREE: Array<[string, string]> = [
  ['kapwa-hospitality-os/', ''],
  ['├── src/', 'The resort screens (Vite + React 18)'],
  ['│   ├── pages/', '25 screens — Admin, Reception, Guest Portal, Kitchen, Bar, Housekeeper, Maintenance, Resort Operator, employee & service pages'],
  ['│   ├── components/', 'Reusable pieces by job'],
  ['│   │   ├── admin/', 'Dashboards, reports, settings'],
  ['│   │   ├── reception/', 'Front desk calendar & reservations'],
  ['│   │   ├── rooms/', 'Room billing, checkouts, payments'],
  ['│   │   ├── service/', 'F&B boards, cashier, tours, waitstaff'],
  ['│   │   ├── guest/', 'Guest portal & TALA chat pieces'],
  ['│   │   ├── staff/', 'Shared staff home screens'],
  ['│   │   ├── employee/', 'Employee portal pieces'],
  ['│   │   ├── cashier/', 'Cashier pieces'],
  ['│   │   ├── housekeeping/', 'Housekeeping pieces'],
  ['│   │   ├── integration/', 'Integration readiness dashboard'],
  ['│   │   ├── luxury/', 'Premium presentation pieces'],
  ['│   │   └── ui/', 'shadcn/ui primitives (Radix)'],
  ['│   ├── hooks/', 'Shared helpers (billing, rooms, permissions…)'],
  ['│   ├── lib/', 'Business logic (orders, invoices, Telegram…)'],
  ['│   ├── integrations/supabase/', 'Connection to the online database'],
  ['│   ├── App.tsx', 'All routes'],
  ['│   └── main.tsx', 'Entry point'],
  ['├── supabase/', 'Online database + helper functions'],
  ['│   ├── migrations/', '81 dated database change files'],
  ['│   ├── functions/', '24 online helper functions + _shared'],
  ['│   │   ├── concierge-ai/', 'TALA guest concierge (AI)'],
  ['│   │   ├── guest-chat/', 'Guest chat'],
  ['│   │   ├── guest-whatsapp/', 'Guest WhatsApp'],
  ['│   │   ├── guest-requests-api/', 'Guest requests'],
  ['│   │   ├── resort-operator/', 'Operator agent backend'],
  ['│   │   ├── resort-agent-loop/', 'Operator background loop'],
  ['│   │   ├── resort-operator-execute/', 'Operator actions'],
  ['│   │   ├── employee-auth/', 'Employee sign-in'],
  ['│   │   ├── scan-receipt/', 'Receipt scanning'],
  ['│   │   ├── telegram-webhook/', 'Telegram incoming messages'],
  ['│   │   ├── send-telegram/', 'Telegram outgoing messages'],
  ['│   │   └── + 13 more', 'admin-summary · configure-telegram-webhook · forecast-7day · frontdesk-today · guest-search · housekeeping · integration-webhook · ops-coordinator · orders-today · process-webhook-queue · reservations-ai · today-ops · tours-today'],
  ['│   ├── ALL_MIGRATIONS_COMBINED.sql', 'All migrations in one file'],
  ['│   ├── ALL_MIGRATIONS_COMBINED.guarded.sql', 'Safety-checked combined file (Dec 11)'],
  ['│   └── config.toml', ''],
  ['├── voice-agent/', 'Voice program (Python + LiveKit)'],
  ['│   ├── agent/', 'livekit_agent · orchestrator · persona'],
  ['│   │   ├── loops/', 'Planner → execution → repair → verification'],
  ['│   │   ├── tools/', 'Booking, discovery, info, ops tools'],
  ['│   │   └── memory/', 'Guest memory'],
  ['│   ├── frontend/', 'Small voice screen (own Vite app)'],
  ['│   └── docker/', 'Dockerfile.agent · Dockerfile.frontend'],
  ['├── server/', 'Optional local helper (Node.js + Express)'],
  ['│   ├── index.js', 'Local server'],
  ['│   ├── agent/resort-operator.js', 'Resort operator helper'],
  ['│   └── lib/model-runtime.js', 'AI connection (OpenRouter / Ollama)'],
  ['├── docs/', 'Guides: onboarding, operator runtime, pilot plan'],
  ['│   └── security/', 'Database lock-down (RLS) + rollback scripts'],
  ['├── .github/workflows/ci.yml', 'Automated checks on every push'],
  ['├── public/', 'Logos, favicon, robots.txt'],
  ['├── migration-report.json', 'Database check report (Dec 11)'],
  ['└── README.md', 'This repository explained'],
];

export const KapwaArchitecture: React.FC<{ paperMode?: boolean }> = ({ paperMode = true }) => {
  const card = paperMode ? 'border-[#161513]/20 bg-[#F5F0E6]' : 'border-[#E8DFC8]/20 bg-[#0D1117]';
  const muted = paperMode ? 'text-[#494238]' : 'text-[#C8BEA8]';
  const faint = paperMode ? 'text-[#8B8172]' : 'text-[#A99C82]';

  return (
    <section id="code-tree" aria-labelledby="kapwa-code-tree-title" className="my-10 max-w-[72ch]">
      <h2 id="kapwa-code-tree-title" className="font-display text-2xl sm:text-3xl font-semibold mt-8 mb-2">
        Code tree &amp; tech stack
      </h2>
      <p className={`text-sm leading-relaxed ${muted}`}>
        How KAPWA OS is put together — the running system first, then the repository it lives in.
        One property, one database, one domain. Your data stays in your own database, never a vendor&apos;s cloud.
      </p>

      {/* ---------- Layered stack diagram ---------- */}
      <div className="mt-6 space-y-0" role="list" aria-label="KAPWA OS runtime layers, top to bottom">
        {LAYERS.map((layer, i) => (
          <React.Fragment key={layer.name}>
            <div role="listitem" className={`flex items-start gap-3 border px-4 py-3 ${card}`}>
              <span className="mt-0.5 text-[#D6001C] dark:text-[#FF5468]">{layer.icon}</span>
              <div className="min-w-0">
                <p className="text-sm font-semibold leading-snug">
                  {layer.name}
                  <span className={`ml-2 font-mono text-[11px] font-normal uppercase tracking-wide ${faint}`}>{layer.tech}</span>
                </p>
                <p className={`mt-1 text-sm leading-relaxed ${muted}`}>{layer.role}</p>
              </div>
            </div>
            {i < LAYERS.length - 1 && (
              <div className="flex justify-center py-1 text-[#D6001C] dark:text-[#FF5468]" aria-hidden="true">
                <ArrowDown size={16} />
              </div>
            )}
          </React.Fragment>
        ))}

        {OPTIONAL.map((layer) => (
          <div key={layer.name} className="mt-3">
            <div className="flex justify-center py-1 text-[#D6001C] dark:text-[#FF5468]" aria-hidden="true">
              <ArrowDown size={16} />
            </div>
            <div role="listitem" className={`flex items-start gap-3 border border-dashed px-4 py-3 ${card}`} aria-label={`${layer.name}: ${layer.tech}`}>
              <span className={`mt-0.5 ${muted}`}>{layer.icon}</span>
              <div className="min-w-0">
                <p className="text-sm font-semibold leading-snug">
                  {layer.name}
                  <span className={`ml-2 font-mono text-[11px] font-normal uppercase tracking-wide ${faint}`}>{layer.tech}</span>
                </p>
                <p className={`mt-1 text-sm leading-relaxed ${muted}`}>{layer.role}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* ---------- Repository tree ---------- */}
      <div className={`mt-8 border ${card}`}>
        <div className={`flex items-center gap-2 border-b px-4 py-2.5 text-xs font-medium ${paperMode ? 'border-[#161513]/15' : 'border-[#E8DFC8]/15'}`}>
          <GitBranch size={14} className="text-[#D6001C] dark:text-[#FF5468]" aria-hidden="true" />
          <span className="font-mono">kapwa-hospitality-os</span>
          <span className={faint}>— repository structure</span>
        </div>
        <div className="px-4 py-4 font-mono text-[11px] sm:text-xs leading-[1.8]" role="group" aria-label="Repository file tree for KAPWA OS">
          {TREE.map(([path, note]) => (
            <div key={path} className="grid grid-cols-1 sm:grid-cols-[max-content_minmax(0,1fr)] sm:gap-x-6">
              <span className="min-w-0 whitespace-pre-wrap [overflow-wrap:anywhere]">{path}</span>
              {note ? <span className={`min-w-0 pl-7 sm:pl-0 ${faint}`}>{note}</span> : null}
            </div>
          ))}
        </div>
        <div className={`flex items-center gap-4 border-t px-4 py-2.5 text-[11px] ${paperMode ? 'border-[#161513]/15' : 'border-[#E8DFC8]/15'} ${faint}`}>
          <span className="inline-flex items-center gap-1.5"><Folder size={12} aria-hidden="true" /> folder</span>
          <span className="inline-flex items-center gap-1.5"><FolderOpen size={12} aria-hidden="true" /> page group</span>
          <span>annotations = what lives there</span>
        </div>
      </div>

      <p className={`mt-3 text-xs leading-relaxed ${faint}`}>
        A pilot property gets its own Supabase project, its own domain, and its own branding — the tree stays the same, only <span className="font-mono">.env</span> values and the resort&apos;s name on the door change.
      </p>
    </section>
  );
};
