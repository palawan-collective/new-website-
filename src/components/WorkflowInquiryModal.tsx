import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  CalendarClock,
  Check,
  CircleHelp,
  FileSpreadsheet,
  LoaderCircle,
  Mail,
  Megaphone,
  MessageSquare,
  ReceiptText,
  ShieldCheck,
  Sparkles,
  X,
  type LucideIcon,
} from 'lucide-react';
import {
  submitWorkflowInquiry,
  workflowInquiry,
  workflowTasks,
  type SentWorkflowInquiry,
  type WorkflowTask,
} from '../data/workflowInquiry';
import { trackEvent } from '../analytics';

interface Props {
  open: boolean;
  email: string;
  onClose: () => void;
  onSuccess: (result: SentWorkflowInquiry) => void;
}

const TASK_ICONS: Record<string, LucideIcon> = {
  'inquiries-bookings': MessageSquare,
  'inbox-followups': Mail,
  'quotes-invoices': ReceiptText,
  'content-social': Megaphone,
  'reports-watchlists': BarChart3,
  'data-documents': FileSpreadsheet,
  'scheduling-reminders': CalendarClock,
  'something-else': Sparkles,
};

const fieldBase =
  'w-full min-h-11 rounded-md border bg-[#FFFDF8] px-3.5 py-2.5 text-sm text-[#161513] placeholder:text-[#8A8172] transition-colors focus:outline-none focus:ring-2 dark:bg-[#12100F] dark:text-[#E8DFC8] dark:placeholder:text-[#7E7567]';
const fieldIdle =
  'border-[#CBBFA8] focus:border-[#D6001C] focus:ring-[#D6001C]/20 dark:border-[#34302A] dark:focus:border-[#FF5369] dark:focus:ring-[#FF5369]/20';
const fieldInvalid =
  'border-[#D6001C] focus:border-[#D6001C] focus:ring-[#D6001C]/20 dark:border-[#FF5369] dark:focus:border-[#FF5369] dark:focus:ring-[#FF5369]/20';
const labelClass = 'block text-sm font-medium text-[#161513] dark:text-[#E8DFC8]';
const errorClass = 'mt-1.5 text-xs text-[#B00017] dark:text-[#FF7B8C]';
const stepTitle = 'font-mono text-[11px] font-medium uppercase tracking-[0.15em] text-[#5A5347] dark:text-[#A89E8A]';

function taskIcon(task: WorkflowTask) {
  return TASK_ICONS[task.id] ?? (task.id === 'something-else' ? CircleHelp : Sparkles);
}

export const WorkflowInquiryModal: React.FC<Props> = ({ open, email, onClose, onSuccess }) => {
  const [tasks, setTasks] = useState<string[]>([]);
  const [description, setDescription] = useState('');
  const [name, setName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [website, setWebsite] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  const selectedTasks = workflowTasks.filter((item) => tasks.includes(item.id));
    const selected = selectedTasks[selectedTasks.length - 1];

    useEffect(() => {
      if (open) trackEvent('contact_modal_open', { placement: 'footer-workflow' });
    }, [open]);

    // Keep the visitor exactly where they were: lock the page without moving it
  // and restore the scroll position and trigger button when the modal closes.
  useEffect(() => {
    if (!open) return;
    const scrollY = window.scrollY;
    const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    triggerRef.current = active;
    const previousOverflow = document.body.style.overflow;
    const html = document.documentElement;
    const previousBehavior = html.style.scrollBehavior;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
      html.style.scrollBehavior = 'auto';
      window.scrollTo(0, scrollY);
      html.style.scrollBehavior = previousBehavior;
      triggerRef.current?.focus?.({ preventScroll: true });
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    setFormError('');
    setErrors({});
    panelRef.current?.focus({ preventScroll: true });
  }, [open]);

  if (!open) return null;

  const dismiss = () => {
    if (busy) return;
    onClose();
  };

  const onDialogKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape' && !busy) {
      event.preventDefault();
      onClose();
      return;
    }
    if (event.key !== 'Tab') return;
    const panel = panelRef.current;
    if (!panel) return;
    const focusable = Array.from(panel.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    )).filter((element) => element.offsetParent !== null || element.getAttribute('type') === 'radio');
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const toggleTask = (id: string) => {
    setTasks((previous) => (previous.includes(id) ? previous.filter((item) => item !== id) : [...previous, id]));
    clearError('task');
  };

  const validate = () => {
    const next: Record<string, string> = {};
    if (!selectedTasks.length) next.task = 'Pick at least one task so we know where to start.';
    if (description.trim().length < 2) next.description = 'Add a short sentence about what you want to hand off.';
    if (!name.trim()) next.name = 'Add your name so we know who we’re replying to.';
    const trimmedEmail = contactEmail.trim();
    if (!trimmedEmail) next.email = 'Add your email so we can reply.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail) || trimmedEmail.length > 254) {
      next.email = 'Check the email address.';
    }
    const trimmedWhatsapp = whatsapp.trim();
    const digits = trimmedWhatsapp.replace(/\D/g, '');
    if (trimmedWhatsapp && (!/^[+\d][\d\s().-]{5,29}$/.test(trimmedWhatsapp) || digits.length < 6 || digits.length > 15)) {
      next.whatsapp = 'Check the WhatsApp number, or leave it blank.';
    }
    return next;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      setFormError('Please check the highlighted fields.');
      return;
    }
    setBusy(true);
    setFormError('');
    try {
      await submitWorkflowInquiry({
        tasks,
        description: description.trim(),
        name: name.trim(),
        email: contactEmail.trim(),
        whatsapp: whatsapp.trim() || undefined,
        website,
      });
      const result = { name: name.trim(), email: contactEmail.trim(), whatsapp: Boolean(whatsapp.trim()) };
      setTasks([]);
      setDescription('');
      setName('');
      setContactEmail('');
      setWhatsapp('');
      setWebsite('');
      setErrors({});
      onSuccess(result);
    } catch (cause) {
      setFormError(cause instanceof Error ? cause.message : 'Could not send your request. Please try again or email us directly.');
    } finally {
      setBusy(false);
    }
  };

  const clearError = (key: string) => {
    setErrors((previous) => (previous[key] ? { ...previous, [key]: '' } : previous));
    setFormError('');
  };

  const fallbackHref = `mailto:${email}?subject=${encodeURIComponent(workflowInquiry.subject)}`;

  return (
    <div
      className="fixed inset-0 z-[130] flex items-start justify-center overflow-y-auto bg-black/65 p-0 backdrop-blur-xs sm:p-5"
      onClick={dismiss}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="workflow-inquiry-title"
        tabIndex={-1}
        onKeyDown={onDialogKeyDown}
        onClick={(event) => event.stopPropagation()}
        className="relative my-auto min-h-dvh w-full max-w-2xl min-w-0 border-b border-[#D4CBB8] bg-[#F5F0E6] p-5 text-[#161513] shadow-2xl outline-none sm:min-h-0 sm:rounded-xl sm:border sm:p-7 dark:border-[#2E2B26] dark:bg-[#0C0B0A] dark:text-[#E8DFC8]"
      >
        <button
          type="button"
          onClick={dismiss}
          disabled={busy}
          aria-label="Close workflow inquiry"
          className="absolute right-3 top-3 grid h-11 w-11 cursor-pointer place-items-center rounded-md text-[#3B362F] transition-colors hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D6001C] disabled:cursor-not-allowed disabled:opacity-50 sm:right-5 sm:top-5 dark:text-[#C8BEA8] dark:hover:bg-white/10 dark:focus-visible:outline-[#FF5369]"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        <form onSubmit={handleSubmit} noValidate className="min-w-0">
          <header className="border-b border-[#DED5C3] pr-9 pb-4 sm:pb-5 dark:border-[#282520]">
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-[#785820] dark:text-[#DBB96E]">
              Workflow inquiry
            </p>
            <h2 id="workflow-inquiry-title" className="mt-2 font-display text-[1.9rem] font-semibold leading-[1.04] tracking-tight sm:text-4xl">
              {workflowInquiry.title}
            </h2>
            <p className="mt-2 max-w-[54ch] text-sm leading-relaxed text-[#3B362F] sm:text-[15px] dark:text-[#C8BEA8]">
              Pick one or more tasks, add a sentence, and leave your name and email or WhatsApp. We’ll reply with what can run in the background and what needs your review.
            </p>
          </header>

          <div className="space-y-5 pt-4 sm:pt-5">
            <fieldset aria-describedby={errors.task ? 'task-error' : undefined}>
              <legend className={`${stepTitle} mb-2.5`}>
                <span className="text-[#D6001C] dark:text-[#FF5369]">01</span> · Pick the tasks you want off your plate
                <span className="ml-2 font-sans text-[11px] font-normal normal-case tracking-normal text-[#5A5347] dark:text-[#A89E8A]">
                  select all that apply{tasks.length > 0 ? ` · ${tasks.length} selected` : ''}
                </span>
              </legend>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {workflowTasks.map((item) => {
                  const Icon = taskIcon(item);
                  const active = tasks.includes(item.id);
                  return (
                    <label
                      key={item.id}
                      className={`flex h-full min-h-[68px] cursor-pointer items-start gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors focus-within:ring-2 focus-within:ring-[#D6001C] focus-within:ring-offset-2 focus-within:ring-offset-[#F5F0E6] dark:focus-within:ring-[#FF5369] dark:focus-within:ring-offset-[#0C0B0A] ${
                        active
                          ? 'border-[#D6001C] bg-[#FBECEE] dark:border-[#FF5369] dark:bg-[#22171A]'
                          : 'border-[#D4CBB8] bg-[#FBF7EF] hover:border-[#8A6820] dark:border-[#2D2B27] dark:bg-[#131110] dark:hover:border-[#C4A35A]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        name="workflow-tasks"
                        value={item.id}
                        checked={active}
                        disabled={busy}
                        onChange={() => toggleTask(item.id)}
                        className="sr-only"
                      />
                      <span
                        aria-hidden="true"
                        className={`mt-0.5 grid h-8 w-8 flex-none place-items-center rounded-md border ${
                          active
                            ? 'border-[#D6001C] bg-[#D6001C] text-white dark:border-[#FF5369] dark:bg-[#FF5369] dark:text-[#1A0B0E]'
                            : 'border-[#D4CBB8] bg-[#F5F0E6] text-[#785820] dark:border-[#34302A] dark:bg-[#1A1715] dark:text-[#DBB96E]'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold leading-snug">{item.label}</span>
                        <span className="mt-0.5 block text-xs leading-relaxed text-[#5A5347] dark:text-[#A89E8A]">
                          {item.summary}
                        </span>
                      </span>
                      <span
                        aria-hidden="true"
                        className={`mt-0.5 grid h-5 w-5 flex-none place-items-center rounded-[5px] border ${
                          active
                            ? 'border-[#D6001C] bg-[#D6001C] text-white dark:border-[#FF5369] dark:bg-[#FF5369] dark:text-[#1A0B0E]'
                            : 'border-[#CBBFA8] bg-transparent text-transparent dark:border-[#3A3630]'
                        }`}
                      >
                        <Check className="h-3 w-3" strokeWidth={3} />
                      </span>
                    </label>
                  );
                })}
              </div>
              {errors.task && <p id="task-error" role="alert" className={errorClass}>{errors.task}</p>}
            </fieldset>

            <div>
              <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <label htmlFor="workflow-description" className={stepTitle}>
                  <span className="text-[#D6001C] dark:text-[#FF5369]">02</span> · In your own words
                </label>
                <span className="text-xs text-[#5A5347] dark:text-[#A89E8A]">One or two sentences is plenty</span>
              </div>
              <textarea
                id="workflow-description"
                value={description}
                onChange={(event) => {
                  setDescription(event.target.value);
                  clearError('description');
                }}
                disabled={busy}
                rows={3}
                maxLength={2000}
                placeholder={selected?.placeholder ?? 'What should happen, and when? Example: When a guest messages us, reply with rates and hold the room…'}
                aria-invalid={Boolean(errors.description)}
                aria-describedby={errors.description ? 'description-error' : undefined}
                className={`${fieldBase} resize-y leading-relaxed ${errors.description ? fieldInvalid : fieldIdle}`}
              />
              {errors.description && <p id="description-error" role="alert" className={errorClass}>{errors.description}</p>}
            </div>

            <div>
              <p className={`${stepTitle} mb-2`}>
                <span className="text-[#D6001C] dark:text-[#FF5369]">03</span> · Where should we reply?
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="min-w-0">
                  <label htmlFor="workflow-name" className={labelClass}>Name</label>
                  <input
                    id="workflow-name"
                    type="text"
                    value={name}
                    onChange={(event) => {
                      setName(event.target.value);
                      clearError('name');
                    }}
                    disabled={busy}
                    autoComplete="name"
                    maxLength={120}
                    placeholder="Your name"
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? 'name-error' : undefined}
                    className={`mt-1.5 ${fieldBase} ${errors.name ? fieldInvalid : fieldIdle}`}
                  />
                  {errors.name && <p id="name-error" role="alert" className={errorClass}>{errors.name}</p>}
                </div>
                <div className="min-w-0">
                  <label htmlFor="workflow-email" className={labelClass}>Email</label>
                  <input
                    id="workflow-email"
                    type="email"
                    inputMode="email"
                    value={contactEmail}
                    onChange={(event) => {
                      setContactEmail(event.target.value);
                      clearError('email');
                    }}
                    disabled={busy}
                    autoComplete="email"
                    maxLength={254}
                    placeholder="you@yourbusiness.com"
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? 'email-error' : undefined}
                    className={`mt-1.5 ${fieldBase} ${errors.email ? fieldInvalid : fieldIdle}`}
                  />
                  {errors.email && <p id="email-error" role="alert" className={errorClass}>{errors.email}</p>}
                </div>
              </div>
              <div className="mt-3">
                <label htmlFor="workflow-whatsapp" className={`${labelClass} flex items-baseline gap-2`}>
                  <span>WhatsApp</span>
                  <span className="text-xs font-normal text-[#5A5347] dark:text-[#A89E8A]">optional</span>
                </label>
                <input
                  id="workflow-whatsapp"
                  type="tel"
                  inputMode="tel"
                  value={whatsapp}
                  onChange={(event) => {
                    setWhatsapp(event.target.value);
                    clearError('whatsapp');
                  }}
                  disabled={busy}
                  autoComplete="tel"
                  maxLength={40}
                  placeholder="+63 900 000 0000"
                  aria-invalid={Boolean(errors.whatsapp)}
                  aria-describedby={errors.whatsapp ? 'whatsapp-error' : undefined}
                  className={`mt-1.5 ${fieldBase} ${errors.whatsapp ? fieldInvalid : fieldIdle}`}
                />
                {errors.whatsapp && <p id="whatsapp-error" role="alert" className={errorClass}>{errors.whatsapp}</p>}
              </div>
            </div>

            {/* Honeypot: hidden from people and assistive technology; bots fill it. */}
            <div className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden" aria-hidden="true">
              <label htmlFor="workflow-website">Website</label>
              <input
                id="workflow-website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={website}
                onChange={(event) => setWebsite(event.target.value)}
              />
            </div>

            {formError && (
              <div role="alert" className="rounded-md border border-[#D6001C]/35 bg-[#FBECEE] px-3.5 py-3 text-sm text-[#8F0014] dark:border-[#FF5369]/40 dark:bg-[#22171A] dark:text-[#FF9AA8]">
                {formError}
              </div>
            )}

            <div className="flex flex-col-reverse gap-3 border-t border-[#DED5C3] pt-4 sm:flex-row sm:items-center sm:justify-between dark:border-[#282520]">
              <p className="flex items-start gap-2 text-xs leading-relaxed text-[#5A5347] dark:text-[#A89E8A]">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 flex-none text-[#785820] dark:text-[#DBB96E]" aria-hidden="true" />
                <span>
                  Goes straight to{' '}
                  <a href={fallbackHref} className="underline decoration-current/35 underline-offset-4 hover:decoration-current">
                    {email}
                  </a>
                  . No account needed.
                </span>
              </p>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-[#161513] px-5 py-3 text-sm font-medium text-[#F5F0E6] transition-colors hover:bg-[#2C2822] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D6001C] disabled:cursor-wait disabled:opacity-70 sm:w-auto sm:min-w-[178px] dark:bg-[#C4A35A] dark:text-[#080808] dark:hover:bg-[#D4B36A] dark:focus-visible:outline-[#FF5369]"
              >
                {busy ? (
                  <>
                    <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Sending…</span>
                  </>
                ) : (
                  <>
                    <span>Send my request</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
