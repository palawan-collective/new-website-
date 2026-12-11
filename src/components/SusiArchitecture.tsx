import React from 'react';
import { ArrowDown, Database, FileText, Folder, FolderOpen, GitBranch, KeyRound, Layers, Lock, Server } from 'lucide-react';

/**
 * SUSI Books — visual code tree & tech stack.
 * Rendered only on the SUSI Books story (merqato-digital-island-hospitality).
 * Content mirrors the stack described in the story's developer notes:
 * Next.js 16 · React 19 · TypeScript · Tailwind 4 · shadcn/Radix ·
 * PostgreSQL 16 via Drizzle · MinIO/S3 · Auth.js v5 · Docker Compose.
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
    name: 'Browser UI',
    tech: 'React 19 · Tailwind CSS 4 · shadcn/Radix',
    role: 'Dashboard, Sales Book, Purchase Book, invoices, payroll — the screens Aling Nena taps.',
  },
  {
    icon: <Server size={16} aria-hidden="true" />,
    name: 'App server',
    tech: 'Next.js 16 (App Router) · Node 22 · pnpm',
    role: 'Server components, route handlers and /api/health. One Docker image, no vendor cloud in the middle.',
  },
  {
    icon: <KeyRound size={16} aria-hidden="true" />,
    name: 'Sign-in',
    tech: 'Auth.js v5',
    role: 'Session login. AUTH_SECRET is the only secret the core app requires.',
  },
  {
    icon: <Database size={16} aria-hidden="true" />,
    name: 'Data layer',
    tech: 'PostgreSQL 16 via Drizzle ORM',
    role: 'Your books live here — pgdata volume locally, or your own Neon project in the cloud option.',
  },
  {
    icon: <FileText size={16} aria-hidden="true" />,
    name: 'File storage',
    tech: 'MinIO or any S3-compatible bucket',
    role: 'Receipts and uploads go to miniodata — or your own Cloudflare R2 bucket. Never a third party’s.',
  },
];

const OPTIONAL: Layer[] = [
  {
    icon: <Lock size={16} aria-hidden="true" />,
    name: 'Optional — off by default',
    tech: 'Stripe · Resend · Trigger.dev · PDF renderer',
    role: 'Billing, email receipts, background jobs. All can stay switched off forever; core bookkeeping needs none of them.',
    optional: true,
  },
];

/** [path, annotation] — annotation column kept aligned like `tree` output. */
const TREE: Array<[string, string]> = [
  ['palawan-books/  (branch: bir-compliance)', ''],
  ['├── app/', 'Next.js App Router — routes & server components'],
  ['│   ├── (auth)/', 'Sign-in screens (Auth.js v5)'],
  ['│   │   └── login/', ''],
  ['│   ├── (dashboard)/', 'The bookkeeping workspace'],
  ['│   │   ├── page.tsx', 'Overview — VAT due, cash on hand'],
  ['│   │   ├── sales/', 'Sales Book (BIR-ready)'],
  ['│   │   ├── purchases/', 'Purchase Book (BIR-ready)'],
  ['│   │   ├── invoices/', 'Sequential numbering · Form 2303'],
  ['│   │   ├── expenses/', ''],
  ['│   │   ├── payroll/', 'GCash fields · employee records'],
  ['│   │   ├── inventory/', ''],
  ['│   │   └── reports/', 'Quarterly VAT Form 2550Q in one click'],
  ['│   ├── api/', 'Route handlers'],
  ['│   │   └── health/route.ts', 'GET /api/health → status ok'],
  ['│   ├── layout.tsx', ''],
  ['│   └── globals.css', 'Tailwind CSS 4'],
  ['├── components/', 'UI — shadcn built on Radix primitives'],
  ['│   └── ui/', 'Buttons, dialogs, tables, forms'],
  ['├── lib/', 'Shared server code'],
  ['│   ├── db/', 'Drizzle ORM'],
  ['│   │   ├── schema.ts', 'PostgreSQL 16 schema — the books themselves'],
  ['│   │   └── index.ts', 'Connection via DATABASE_URL'],
  ['│   ├── auth.ts', 'Auth.js v5 configuration'],
  ['│   └── storage.ts', 'MinIO / S3 client — receipts & uploads'],
  ['├── drizzle/', 'Database migrations (pnpm db:migrate)'],
  ['├── public/', 'Static assets'],
  ['├── docker-compose.yml', 'Base services'],
  ['├── docker-compose.prod.yml', 'Production compose'],
  ['├── docker-compose.local.yml', 'Option A — fully local overlay'],
  ['├── .env.example', 'Copy → .env.production, fill 3 values'],
  ['├── next.config.ts', ''],
  ['├── package.json', 'pnpm · Node 22'],
  ['└── tsconfig.json', 'TypeScript'],
];

export const SusiArchitecture: React.FC<{ paperMode?: boolean }> = ({ paperMode = true }) => {
  const card = paperMode ? 'border-[#161513]/20 bg-[#F5F0E6]' : 'border-[#E8DFC8]/20 bg-[#0D1117]';
  const muted = paperMode ? 'text-[#494238]' : 'text-[#C8BEA8]';
  const faint = paperMode ? 'text-[#8B8172]' : 'text-[#A99C82]';

  return (
    <section id="code-tree" aria-labelledby="susi-code-tree-title" className="my-10 max-w-[72ch]">
      <h2 id="susi-code-tree-title" className="font-display text-2xl sm:text-3xl font-semibold mt-8 mb-2">
        Code tree &amp; tech stack
      </h2>
      <p className={`text-sm leading-relaxed ${muted}`}>
        How SUSI Books is put together — the running system first, then the repository it lives in.
        No vendor cloud in the middle: your data sits in your own Postgres database.
      </p>

      {/* ---------- Layered stack diagram ---------- */}
      <div className="mt-6 space-y-0" role="list" aria-label="SUSI Books runtime layers, top to bottom">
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
          <span className="font-mono">palawan-books</span>
          <span className={faint}>— repository structure, branch <span className="font-mono">bir-compliance</span></span>
        </div>
        <div className="overflow-x-auto">
          <pre className="p-4 font-mono text-[11px] sm:text-xs leading-[1.7]" aria-label="Repository file tree for SUSI Books">
            {TREE.map(([path, note]) => (
              <div key={path} className="whitespace-pre">
                <span>{note ? path.padEnd(44) : path}</span>
                {note ? <span className={faint}>{note}</span> : null}
              </div>
            ))}
          </pre>
        </div>
        <div className={`flex items-center gap-4 border-t px-4 py-2.5 text-[11px] ${paperMode ? 'border-[#161513]/15' : 'border-[#E8DFC8]/15'} ${faint}`}>
          <span className="inline-flex items-center gap-1.5"><Folder size={12} aria-hidden="true" /> folder</span>
          <span className="inline-flex items-center gap-1.5"><FolderOpen size={12} aria-hidden="true" /> route group</span>
          <span>annotations = what lives there</span>
        </div>
      </div>

      <p className={`mt-3 text-xs leading-relaxed ${faint}`}>
        Run it fully local with Docker (Option A), or against free-tier Neon + Cloudflare R2 (Option B) — the tree stays the same, only <span className="font-mono">DATABASE_URL</span> and the S3 values change.
      </p>
    </section>
  );
};
