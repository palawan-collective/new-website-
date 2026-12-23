export const workflowInquiry = {
  title: 'What’s one task you’d hand off every week?',
  description: 'Tell us how it works today. We’ll help you figure out what can run in the background and what needs your review.',
  subject: 'Workflow inquiry',
  recipient: 'agent@merqato.digital',
  prompts: ['What repeats?', 'Which tools are involved?', 'What needs approval?'],
};

export interface WorkflowTask {
  id: string;
  label: string;
  summary: string;
  placeholder: string;
}

export const workflowTasks: WorkflowTask[] = [
  {
    id: 'inquiries-bookings',
    label: 'Answer inquiries & bookings',
    summary: 'Reply to customers, qualify leads, hold reservations',
    placeholder: 'When a guest messages us on Facebook or WhatsApp, I want a reply within minutes with room rates and availability…',
  },
  {
    id: 'inbox-followups',
    label: 'Inbox, email & follow-ups',
    summary: 'Sort mail, draft replies, chase unanswered messages',
    placeholder: 'Every morning I want my inbox sorted, three replies drafted, and a reminder for anyone who hasn’t answered…',
  },
  {
    id: 'quotes-invoices',
    label: 'Quotes, invoices & payments',
    summary: 'Send quotes, invoice, remind, receipt',
    placeholder: 'When a job is approved, create the quote and invoice, then send a polite payment reminder after 7 days…',
  },
  {
    id: 'content-social',
    label: 'Content & social posts',
    summary: 'Draft posts, repurpose, schedule',
    placeholder: 'Turn one guest story or photo set into a week of social posts in our voice, ready for my approval…',
  },
  {
    id: 'reports-watchlists',
    label: 'Reports & watchlists',
    summary: 'Daily brief, competitor or market watch',
    placeholder: 'Every morning send me a short brief on bookings, revenue, reviews, and what local competitors changed…',
  },
  {
    id: 'data-documents',
    label: 'Data entry & documents',
    summary: 'Receipts, PDFs, spreadsheets, filing',
    placeholder: 'Log receipts and PDFs into a monthly spreadsheet and flag anything that needs my approval…',
  },
  {
    id: 'scheduling-reminders',
    label: 'Scheduling & reminders',
    summary: 'Appointments, no-shows, renewals',
    placeholder: 'Confirm appointments by message, send reminders the day before, and follow up on no-shows…',
  },
  {
    id: 'something-else',
    label: 'Something else / not sure yet',
    summary: 'Tell us the task in your own words',
    placeholder: 'Describe the task you keep coming back to. We’ll help you figure out what can run in the background…',
  },
];

export interface WorkflowInquiryPayload {
  tasks: string[];
  description: string;
  name: string;
  email: string;
  whatsapp?: string;
  website?: string;
}

export interface SentWorkflowInquiry {
  name: string;
  email: string;
  whatsapp: boolean;
}

export async function submitWorkflowInquiry(payload: WorkflowInquiryPayload): Promise<{ ok: true; id: string }> {
  const response = await fetch('/api/workflow-inquiry', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || !body.ok) {
    throw new Error(typeof body.error === 'string' ? body.error : 'Could not send your request. Please try again or email us directly.');
  }
  return { ok: true, id: String(body.id ?? '') };
}

export const siteResources = [
  { path: '/llms.txt', label: 'Agent entry point', type: 'text/plain' },
  { path: '/index.md', label: 'ICM context', type: 'text/markdown' },
  { path: '/tools.json', label: 'Signed tool registry', type: 'application/json' },
  { path: '/mcp.json', label: 'Capabilities manifest', type: 'application/json' },
  { path: '/rss.xml', label: 'RSS feed', type: 'application/rss+xml' },
  { path: '/sitemap.xml', label: 'Sitemap', type: 'application/xml' },
  { path: '/robots.txt', label: 'Robots', type: 'text/plain' },
  { path: '/.well-known/security.txt', label: 'Security contact', type: 'text/plain' },
] as const;
