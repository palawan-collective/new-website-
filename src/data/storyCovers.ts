export const storyCovers: Partial<Record<string, { src: string; alt: string; width: number; height: number }>> = {
  'sovereign-data-and-local-models': { src: '/assets/field-notes/08-own-your-data.webp', alt: 'Crimson network cable plugged into a server', width: 719, height: 768 },
  'laptop-between-palawan-and-vietnam': { src: '/assets/field-notes/07-palawan-to-vietnam.webp', alt: 'Two desks linked by a crimson thread across a notebook', width: 479, height: 295 },
  'hardening-resort-data-security': { src: '/assets/field-notes/06-guest-privacy.webp', alt: 'Crimson redactions across a guest register', width: 270, height: 292 },
  'merqato-digital-island-hospitality': { src: '/assets/field-notes/05-island-commerce.webp', alt: 'A receipt with its subtotal underlined in crimson', width: 365, height: 215 },
  'sec-bir-corporate-execution': { src: '/assets/field-notes/04-sec-and-bir.webp', alt: 'A crimson binder clip holding ledger pages', width: 394, height: 215 },
  'ecc-environmental-compliance-palawan': { src: '/assets/field-notes/03-coastal-clearance.webp', alt: 'Mangrove roots crossed by a crimson survey line', width: 238, height: 290 },
  'community-lgu-partnerships': { src: '/assets/field-notes/02-local-permits.webp', alt: 'Hands reviewing a drainage plan marked in crimson', width: 253, height: 293 },
  'off-grid-solar-resorts-palawan': { src: '/assets/field-notes/01-off-grid-solar.webp', alt: 'Solar panels in the rain with a crimson cable', width: 262, height: 295 },
};

export const storyPath = (id: string) => `/stories/${encodeURIComponent(id)}`;
