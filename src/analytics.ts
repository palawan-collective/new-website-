import posthog from 'posthog-js';

const POSTHOG_KEY = import.meta.env.VITE_POSTHOG_KEY as string | undefined;
const POSTHOG_HOST =
  (import.meta.env.VITE_POSTHOG_HOST as string | undefined) || 'https://us.i.posthog.com';

let started = false;

export function initAnalytics(): void {
  if (started || !POSTHOG_KEY || typeof window === 'undefined') return;

  posthog.init(POSTHOG_KEY, {
    api_host: POSTHOG_HOST,
    // No feature flags or surveys on this site yet; skipping /flags keeps the
    // first load light. Re-enable when you add flags or remote config.
    advanced_disable_flags: true,
    // The site is a set of full page loads, so one initial pageview per load is enough.
    capture_pageview: true,
    // Click events are captured explicitly below. Autocapture would also record
    // form values, including the admin PIN, so it stays off.
    autocapture: false,
    // The admin backoffice asks for a 4-digit PIN; do not record sessions.
    disable_session_recording: true,
    persistence: 'localStorage+cookie',
    debug: import.meta.env.DEV,
  });

  posthog.register({ site: 'merqato-digital' });
  started = true;
}

export function trackEvent(event: string, properties?: Record<string, unknown>): void {
  if (!started) return;
  posthog.capture(event, properties);
}

function placementFor(element: Element | null): string {
  const direct = (element as HTMLElement | null)?.dataset.analyticsPlacement;
  if (direct) return direct;
  const section = element?.closest<HTMLElement>('[data-analytics-section]');
  return section?.dataset.analyticsSection || 'other';
}

/** Call from a delegated click listener for every anchor click. */
export function trackAnchorClick(anchor: HTMLAnchorElement): void {
  const placement = placementFor(anchor);
  const label = (anchor.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 160);

  if (anchor.href.startsWith('mailto:')) {
    trackEvent('contact_cta_click', { placement, label });
    return;
  }

  const isExternal = anchor.target === '_blank' || anchor.origin !== window.location.origin;
  if (!isExternal) return;

  let host = '';
  try {
    host = new URL(anchor.href).host;
  } catch {
    host = anchor.hostname;
  }

  trackEvent('outbound_link_click', {
    url: anchor.href,
    host,
    label,
    placement,
  });
}