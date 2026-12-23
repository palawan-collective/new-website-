// Server-rendered public pages generated from the tool registry:
//   /tools/            free tools hub + agent desk
//   /tools/<slug>/     free tool detail + schema.org SoftwareApplication JSON-LD
//   /solutions/        business solutions index (live records only)
//   /solutions/<slug>/ business solution detail + schema.org Service JSON-LD
//
// Pages are generated on every request, so publishing/unpublishing in Site
// Admin updates them immediately. Drafts and archived records return 404.

import {
  availabilityLabel,
  normalizeTool,
  priceIsPublic,
  priceLabel,
  setupLabel,
  type ToolRecord,
} from '../src/data/tools';
import { publicOrigin } from './agentFiles';
import { listLiveTools, type RegistryEnv } from './registry';

const EMAIL = 'agent@merqato.digital';

function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeImageSrc(value: string): string {
  if (!value) return '';
  if (value.startsWith('/') && !value.startsWith('//')) return value;
  if (/^https?:\/\//i.test(value)) return value;
  return '';
}

function mailto(subject: string, body = ''): string {
  const query = [`subject=${encodeURIComponent(subject)}`];
  if (body) query.push(`body=${encodeURIComponent(body)}`);
  return `mailto:${EMAIL}?${query.join('&')}`;
}

function paragraphs(text: string): string {
  return text
    .split(/\n{2,}/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => `<p>${esc(part).replace(/\n/g, '<br>')}</p>`)
    .join('\n');
}

function jsonLdScript(data: unknown): string {
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
}

const SITE_CSS = `
:root{
  --paper:#F5F0E6;--paper2:#EDE6D6;--ink:#161513;--muted:#3B362F;--soft:#5A5347;
  --rule:#CBBFA8;--rule2:#DED5C3;--crimson:#D6001C;--gold:#785820;--dark:#11100e;
  --chip-free-bg:#EEF6F0;--chip-free-border:#B9D6C2;--chip-free-ink:#1D4B2C;
  --display:"Cormorant Garamond",Georgia,serif;--sans:"Jost",system-ui,-apple-system,sans-serif;--mono:"JetBrains Mono",ui-monospace,SFMono-Regular,monospace;
}
@media (prefers-color-scheme: dark){
  :root{
    --paper:#0C0B0A;--paper2:#14120f;--ink:#E8DFC8;--muted:#C8BEA8;--soft:#A99F8A;
    --rule:#39342b;--rule2:#282520;--crimson:#FF5369;--gold:#DBB96E;--dark:#1a1713;
    --chip-free-bg:#122016;--chip-free-border:#2E5A3C;--chip-free-ink:#B7E4C4;
  }
}
*{box-sizing:border-box}
html,body{margin:0;padding:0}
html{scroll-behavior:smooth}
body{background:var(--paper);color:var(--ink);font-family:var(--sans);-webkit-font-smoothing:antialiased;font-size:16px;line-height:1.5}
a{color:inherit;text-decoration:none}
img{max-width:100%;display:block}
button{font:inherit}
:focus-visible{outline:2px solid var(--crimson);outline-offset:3px}
.wrap{max-width:1200px;margin:0 auto;padding:0 32px}
.skip{position:absolute;left:-9999px;top:0;background:var(--ink);color:var(--paper);padding:10px 14px;z-index:10}
.skip:focus{left:12px;top:12px}
.eyebrow{font-family:var(--mono);font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:var(--gold);margin:0}
.display{font-family:var(--display);font-weight:600;line-height:.98;letter-spacing:-.01em;margin:0}
.it{font-style:italic;color:var(--crimson)}
.mono{font-family:var(--mono)}
.cta{display:inline-flex;align-items:center;justify-content:space-between;gap:1rem;min-height:44px;padding:.65rem .95rem;border:1px solid color-mix(in srgb,currentColor 35%,transparent);border-radius:.4rem;font-size:.875rem;font-weight:550;background:transparent;color:var(--ink);cursor:pointer;transition:border-color .2s ease;text-align:left}
.cta:hover{border-color:currentColor}
.cta.solid{background:var(--crimson);border-color:var(--crimson);color:#fff}
.cta.solid:hover{filter:brightness(1.06)}
.cta .arr{transition:transform .2s ease;flex:none}
.cta:hover .arr{transform:translate(3px,-2px)}
.link-u{text-decoration:underline;text-decoration-color:color-mix(in srgb,currentColor 35%,transparent);text-underline-offset:4px;font-size:14px;display:inline-flex;align-items:center;min-height:44px}
.link-u:hover{text-decoration-color:currentColor}
.preview-banner{background:var(--dark);color:#F5F0E6;font-family:var(--mono);font-size:11px;letter-spacing:.08em;text-transform:uppercase;padding:10px 0;border-bottom:1px solid var(--crimson)}
.preview-banner .wrap{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap}

/* header + footer */
.site-header{border-bottom:1px solid var(--rule2)}
.nav{min-height:68px;display:flex;align-items:center;justify-content:space-between;gap:18px 28px;flex-wrap:wrap;padding-top:10px;padding-bottom:10px}
.brand{display:inline-flex;align-items:center;gap:10px;font-weight:500;letter-spacing:-.01em;font-size:17px;white-space:nowrap}
.brand svg{width:30px;height:18px;flex:none}
.brand b{font-weight:500}
.brand b i{font-style:normal;color:var(--crimson)}
.navlinks{display:flex;align-items:center;gap:14px 26px;font-size:14px;flex-wrap:wrap}
.navlinks a{position:relative;padding:6px 0;white-space:nowrap}
.navlinks a:hover{color:var(--crimson)}
.navlinks a.active{font-weight:600}
.navlinks a.active:after{content:"";position:absolute;left:0;right:0;bottom:-2px;height:2px;background:var(--crimson)}
.site-footer{border-top:1px solid var(--rule);padding:30px 0 38px;margin-top:8px}
.foot{display:flex;justify-content:space-between;gap:28px 40px;align-items:flex-start;flex-wrap:wrap}
.foot .fcol{display:grid;gap:6px;font-size:13px;color:var(--muted);min-width:0}
.foot .fcol b{font-family:var(--mono);font-size:10px;font-weight:500;letter-spacing:.16em;text-transform:uppercase;color:var(--gold);margin-bottom:2px}
.foot .fcol a:hover{text-decoration:underline;text-underline-offset:4px}
.foot .agentlinks{display:flex;flex-wrap:wrap;gap:4px 16px;font-family:var(--mono);font-size:11px;color:var(--muted);max-width:44rem}
.foot .mention{font-size:11px;color:var(--soft);max-width:44rem;line-height:1.55}

/* hero */
.hero{display:grid;grid-template-columns:1.22fr .78fr;gap:48px 64px;align-items:end;padding-top:64px;padding-bottom:48px}
.hero h1{font-family:var(--display);font-weight:600;line-height:.98;letter-spacing:-.01em;margin:16px 0 0;font-size:clamp(44px,7vw,78px)}
.hero-right p{margin:0 0 22px;font-size:17px;line-height:1.65;color:var(--muted);max-width:40ch}
.agent-mini{display:flex;flex-wrap:wrap;gap:8px 18px;font-family:var(--mono);font-size:11px;letter-spacing:.06em;color:var(--muted)}
.agent-mini a{border-bottom:1px solid var(--rule);padding-bottom:2px}
.agent-mini a:hover{border-color:var(--crimson)}
.agent-mini span{color:var(--gold);letter-spacing:.16em;text-transform:uppercase}

/* free tool rows */
.section-rule{border-top:1px solid var(--rule)}
.list-head{display:flex;justify-content:space-between;align-items:baseline;gap:16px;padding:18px 0;flex-wrap:wrap}
.list-head .count{font-family:var(--mono);font-size:11px;color:var(--soft);letter-spacing:.08em}
.tool{display:grid;grid-template-columns:5fr 7fr;gap:40px 64px;padding:40px 0 44px;border-top:1px solid var(--rule2)}
.tool .num{font-family:var(--mono);font-size:11px;color:var(--gold);letter-spacing:.12em;margin-bottom:10px;text-transform:uppercase}
.tool h2{font-family:var(--display);font-weight:600;font-size:clamp(38px,4.2vw,50px);line-height:1;margin:0 0 10px}
.tool .desc{font-size:17px;line-height:1.6;color:var(--muted);margin:0 0 22px;max-width:38ch}
.tool .meta{display:flex;gap:8px;margin:0 0 24px;flex-wrap:wrap}
.chip{font-family:var(--mono);font-size:10px;letter-spacing:.12em;text-transform:uppercase;border:1px solid var(--rule);border-radius:999px;padding:5px 10px;color:var(--muted)}
.chip.free{color:var(--chip-free-ink);border-color:var(--chip-free-border);background:var(--chip-free-bg)}
.chip.dev{color:var(--gold);border-color:var(--rule)}
.tool-actions{display:flex;align-items:center;gap:12px 20px;flex-wrap:wrap}

.editors{display:flex;flex-direction:column;min-width:0}
.editor{display:flex;align-items:center;gap:20px;padding:16px 0;border-bottom:1px solid var(--rule2);min-width:0}
a.editor:hover b{text-decoration:underline;text-underline-offset:4px}
.editor:first-child{padding-top:2px}
.editor:last-child{border-bottom:0;padding-bottom:0}
.editor img{width:64px;height:64px;border-radius:10px;object-fit:cover;flex:none}
.editor b{display:block;font-size:17px;font-weight:600;margin-bottom:2px}
.editor span{font-size:14px;color:var(--muted)}

.free-tools-visual{display:flex;align-items:center;gap:28px;background:linear-gradient(135deg,var(--paper2),var(--paper));border:1px solid var(--rule2);border-radius:10px;padding:24px 28px;min-width:0}
.free-tools-visual img{width:230px;max-width:44%;height:auto;flex:none;mix-blend-mode:multiply;border-radius:6px}
@media (prefers-color-scheme: dark){.free-tools-visual img{mix-blend-mode:normal}}
.statlist{display:grid;gap:6px;min-width:0}
.statlist .big{font-family:var(--display);font-size:46px;font-weight:600;line-height:1}
.statlist .small{font-size:14px;color:var(--muted);line-height:1.5}
.statlist .small b{color:var(--ink);font-weight:600}
.statlist .tags{font-family:var(--mono);font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:var(--gold);margin-top:4px;line-height:1.7}
.empty-note{border:1px dashed var(--rule);border-radius:10px;padding:22px 24px;color:var(--muted);font-size:15px;line-height:1.6}
.empty-note b{color:var(--ink)}

/* desk */
.desk{background:var(--paper2);border-top:1px solid var(--rule);border-bottom:1px solid var(--rule);padding:56px 0 60px;margin-top:8px}
.desk-head{display:grid;grid-template-columns:1.15fr .85fr;gap:24px 48px;align-items:end;margin-bottom:34px}
.desk h2{font-family:var(--display);font-weight:600;font-size:clamp(40px,5.2vw,58px);line-height:.98;margin:10px 0 0}
.desk-head p{margin:0;font-size:16px;line-height:1.65;color:var(--muted);max-width:44ch;justify-self:end}
.desk-grid{display:grid;grid-template-columns:1.38fr .82fr;gap:40px;align-items:start}
.table{width:100%;border-collapse:collapse}
.table th{font-family:var(--mono);font-size:10px;font-weight:500;letter-spacing:.14em;text-transform:uppercase;color:var(--gold);text-align:left;padding:0 12px 10px 0;border-bottom:1.5px solid var(--crimson)}
.table td{padding:14px 12px 14px 0;border-bottom:1px solid var(--rule);vertical-align:top;font-size:15px;line-height:1.4}
.table td:first-child{font-weight:600}
.table td small{display:block;font-weight:400;font-size:12px;color:var(--soft);margin-top:3px}
.table .grouprow td{padding:18px 0 6px;border-bottom:0;font-family:var(--mono);font-weight:500;font-size:10px;letter-spacing:.16em;text-transform:uppercase;color:var(--gold)}
.table .free{font-weight:600}
.table .status{display:inline-block;font-family:var(--mono);font-size:9px;letter-spacing:.1em;text-transform:uppercase;border:1px solid var(--rule);padding:2px 6px;border-radius:999px;color:var(--soft);margin-top:4px;font-weight:500}
.desk-actions{display:flex;flex-wrap:wrap;gap:12px;margin-top:22px}
.desk-actions .cta{min-height:46px}
.desk-note{margin:14px 0 0;font-size:13px;color:var(--soft);line-height:1.55;max-width:56ch}

.agent-panel{background:var(--dark);color:#F5F0E6;padding:26px 26px 22px;border-radius:4px;min-width:0}
.agent-panel .top{display:flex;justify-content:space-between;gap:12px;font-family:var(--mono);font-size:9.5px;letter-spacing:.14em;text-transform:uppercase;color:#D9A38E;margin-bottom:18px}
.agent-panel .top em{font-style:normal;color:#A79B8C;letter-spacing:.08em}
.turn{padding:0 0 14px;margin:0 0 14px;border-bottom:1px solid rgba(245,240,230,.16)}
.turn:last-of-type{border-bottom:0;margin-bottom:4px}
.turn .who{font-family:var(--mono);font-size:9.5px;letter-spacing:.14em;text-transform:uppercase;color:#E08A7A;margin-bottom:5px}
.turn p{margin:0;font-size:16px;line-height:1.45;font-weight:400;color:#F5F0E6}
.agent-panel .foot{font-family:var(--mono);font-size:10px;letter-spacing:.08em;color:#B9AD9C;padding-top:12px;border-top:1px solid rgba(245,240,230,.16);overflow-wrap:anywhere}

/* systems */
.systems{padding-top:52px;padding-bottom:56px}
.systems-top{display:flex;justify-content:space-between;align-items:end;gap:24px 32px;margin-bottom:22px;flex-wrap:wrap}
.systems h2{font-family:var(--display);font-weight:600;font-size:clamp(36px,4.4vw,46px);line-height:1;margin:10px 0 0;max-width:18ch}
.systems p.lead{margin:0;color:var(--muted);font-size:16px;line-height:1.6;max-width:42ch}
.sys{display:grid;grid-template-columns:44px 1.05fr 1.25fr auto;gap:16px 24px;align-items:center;padding:18px 0;border-top:1px solid var(--rule2)}
.sys:last-of-type{border-bottom:1px solid var(--rule2)}
.sys .n{font-family:var(--mono);font-size:11px;color:var(--gold)}
.sys h3{margin:0;font-family:var(--display);font-size:29px;font-weight:600;line-height:1.05}
.sys h3 small{display:block;font-family:var(--sans);font-size:11px;font-weight:500;letter-spacing:.13em;text-transform:uppercase;color:var(--crimson);margin-top:4px}
.sys .what{font-size:15px;line-height:1.5;color:var(--muted);max-width:44ch}
.sys .go{display:flex;align-items:center;gap:14px;justify-self:end;flex-wrap:wrap}
.sys .st{font-family:var(--mono);font-size:9.5px;letter-spacing:.1em;text-transform:uppercase;color:var(--soft);white-space:nowrap}
.more-link{margin-top:22px}

/* detail pages */
.detail{padding-top:44px;padding-bottom:64px}
.crumbs{font-family:var(--mono);font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:var(--soft);margin-bottom:28px}
.crumbs a{border-bottom:1px solid var(--rule);padding-bottom:2px}
.crumbs a:hover{border-color:var(--crimson);color:var(--crimson)}
.detail-hero{display:grid;grid-template-columns:1.28fr .72fr;gap:36px 56px;align-items:center;padding-bottom:36px;border-bottom:1px solid var(--rule)}
.detail h1{font-family:var(--display);font-weight:600;line-height:.98;letter-spacing:-.01em;margin:12px 0 14px;font-size:clamp(42px,6.4vw,72px)}
.detail .lead{font-size:19px;line-height:1.55;color:var(--muted);max-width:48ch;margin:0 0 20px}
.detail .meta{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 22px}
.detail-actions{display:flex;align-items:center;gap:12px 18px;flex-wrap:wrap}
.detail-visual{background:linear-gradient(135deg,var(--paper2),var(--paper));border:1px solid var(--rule2);border-radius:10px;padding:22px;display:grid;gap:14px;justify-items:center;text-align:center;min-width:0}
.detail-visual img{width:100%;max-width:280px;height:auto;border-radius:8px;object-fit:cover}
.detail-visual .big{font-family:var(--display);font-size:clamp(36px,4vw,52px);font-weight:600;line-height:1;overflow-wrap:anywhere}
.detail-visual .sub{font-family:var(--mono);font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:var(--gold)}
.detail-section{padding:34px 0 0}
.detail-section h2{font-family:var(--display);font-size:clamp(28px,3.4vw,36px);font-weight:600;line-height:1.05;margin:0 0 14px}
.detail-section h3{font-size:15px;font-weight:600;margin:0 0 4px}
.prose{max-width:68ch;font-size:17px;line-height:1.7;color:var(--muted)}
.prose p{margin:0 0 14px}
.prose p:last-child{margin-bottom:0}
.detail-grid{display:grid;grid-template-columns:1fr 1fr;gap:28px 48px}
.card-list{display:grid;gap:12px;margin:0;padding:0;list-style:none}
.card-list li{border:1px solid var(--rule2);border-radius:10px;padding:14px 16px;background:color-mix(in srgb,var(--paper) 70%,transparent)}
.card-list b{display:block;font-size:15px;font-weight:600;margin-bottom:2px}
.card-list span{font-size:14px;line-height:1.55;color:var(--muted)}
.child-list{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin:0;padding:0;list-style:none}
.child-list li{border:1px solid var(--rule2);border-radius:10px;background:color-mix(in srgb,var(--paper) 60%,transparent);min-width:0}
.child-list a,.child-list .child{display:flex;gap:14px;align-items:center;padding:14px;height:100%}
.child-list a:hover b{text-decoration:underline;text-underline-offset:4px}
.child-list img{width:56px;height:56px;border-radius:9px;object-fit:cover;flex:none}
.child-list b{display:block;font-size:15px;font-weight:600;margin-bottom:2px}
.child-list span{font-size:13px;line-height:1.5;color:var(--muted)}
.detail-list{display:grid;gap:10px;margin:0;padding:0;list-style:none;max-width:68ch}
.detail-list li{position:relative;padding-left:20px;color:var(--muted);font-size:16px;line-height:1.6}
.detail-list li:before{content:"";position:absolute;left:0;top:.62em;width:8px;height:1.5px;background:var(--crimson)}
.facts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 24px;margin:0;max-width:64ch}
.facts div{border-top:1px solid var(--rule2);padding-top:10px;min-width:0}
.facts dt{font-family:var(--mono);font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:var(--gold);margin-bottom:3px}
.facts dd{margin:0;font-size:16px;line-height:1.5;overflow-wrap:anywhere}
.for-agents{margin-top:40px;background:var(--dark);color:#F5F0E6;border-radius:6px;padding:24px 26px}
.for-agents h2{font-family:var(--display);font-size:30px;font-weight:600;margin:0 0 8px}
.for-agents p{margin:0 0 14px;color:#C9BEAD;font-size:14px;line-height:1.6;max-width:64ch}
.for-agents a{color:#F5E6D8;text-decoration:underline;text-underline-offset:4px;text-decoration-color:rgba(245,240,230,.4)}
.for-agents a:hover{text-decoration-color:#F5F0E6}
.for-agents .mono-links{display:flex;flex-wrap:wrap;gap:6px 18px;font-family:var(--mono);font-size:12px;letter-spacing:.04em;margin-top:12px}
.for-agents code{font-family:var(--mono);font-size:12px;background:rgba(245,240,230,.1);padding:2px 6px;border-radius:4px;overflow-wrap:anywhere}
.prose a,.detail-section a:not(.cta):not(.link-u){text-decoration:underline;text-underline-offset:4px}

/* not found */
.notfound{padding-top:88px;padding-bottom:96px;max-width:56ch}
.notfound h1{font-family:var(--display);font-size:clamp(44px,7vw,72px);font-weight:600;line-height:1;margin:14px 0 14px}
.notfound p{color:var(--muted);font-size:17px;line-height:1.65;margin:0 0 22px}

@media (max-width:900px){
  .hero{grid-template-columns:1fr;gap:22px;padding-top:40px;padding-bottom:32px}
  .hero-right p{max-width:54ch}
  .tool{grid-template-columns:1fr;gap:26px;padding:30px 0 34px}
  .tool .desc{max-width:54ch}
  .desk-head{grid-template-columns:1fr;gap:14px;margin-bottom:24px}
  .desk-head p{justify-self:start}
  .desk-grid{grid-template-columns:1fr;gap:28px}
  .systems-top{flex-direction:column;align-items:flex-start;gap:10px}
  .sys{grid-template-columns:32px 1fr;gap:8px 14px;padding:16px 0}
  .sys .what{grid-column:2}
  .sys .go{grid-column:2;justify-self:start;margin-top:6px}
  .detail-hero{grid-template-columns:1fr;gap:28px}
  .detail-visual{justify-items:start;text-align:left;max-width:420px}
  .child-list{grid-template-columns:1fr}
  .detail-grid{grid-template-columns:1fr;gap:26px}
}
@media (max-width:640px){
  .wrap{padding:0 20px}
  .nav{gap:8px 14px;min-height:60px;padding-top:12px;padding-bottom:12px}
  .brand{font-size:16px}
  .navlinks{gap:4px 18px;font-size:13px;width:100%;justify-content:flex-start}
  .hero h1{font-size:clamp(40px,12vw,52px);line-height:1.02}
  .tool h2{font-size:clamp(34px,10vw,42px)}
  .tool-actions{align-items:flex-start;gap:10px 14px}
  .free-tools-visual{padding:18px;gap:18px;align-items:center}
  .free-tools-visual img{width:110px;max-width:42%}
  .statlist .big{font-size:34px}
  .desk{padding:38px 0 42px}
  .agent-panel{padding:20px 18px}
  .agent-panel .top{flex-direction:column;gap:4px}
  .turn p{font-size:15px}
  /* responsive table -> stacked rows */
  .table thead{display:none}
  .table,.table tbody,.table tr,.table td{display:block;width:100%}
  .table tr{padding:14px 0;border-bottom:1px solid var(--rule)}
  .table td{border:0;padding:3px 0;display:flex;justify-content:space-between;gap:16px;align-items:baseline;font-size:14px;text-align:right}
  .table td:first-child{display:block;font-size:17px;margin-bottom:4px;text-align:left}
  .table td small{text-align:left}
  .table td:not(:first-child):before{content:attr(data-label);font-family:var(--mono);font-size:9.5px;letter-spacing:.12em;text-transform:uppercase;color:var(--gold);white-space:nowrap}
  .table .grouprow{padding:16px 0 2px;border-bottom:0}
  .table .grouprow td{display:block;text-align:left}
  .table .grouprow td:before{display:none}
  .desk-actions .cta{flex:1 1 100%}
  .systems{padding-top:36px;padding-bottom:40px}
  .sys{grid-template-columns:26px 1fr}
  .sys h3{font-size:25px}
  .foot{flex-direction:column;gap:22px}
  .facts{grid-template-columns:1fr}
  .detail{padding-top:30px;padding-bottom:48px}
  .detail-actions .cta{flex:1 1 100%}
  .for-agents{padding:20px 18px}
}
@media (prefers-reduced-motion: reduce){
  *,*:before,*:after{transition-duration:.01ms!important;animation-duration:.01ms!important;scroll-behavior:auto!important}
}
`;

const COPY_SCRIPT = `
<script>
(function(){
  document.querySelectorAll('[data-copy]').forEach(function(btn){
    btn.addEventListener('click', function(){
      var text = btn.getAttribute('data-copy') || '';
      var label = btn.querySelector('.copy-label');
      function done(){
        if(!label) return;
        var old = label.textContent;
        label.textContent = 'Copied';
        setTimeout(function(){ label.textContent = old; }, 1800);
      }
      function fallback(){ window.prompt('Copy this link for your agent:', text); }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, fallback);
      } else { fallback(); }
    });
  });
})();
</script>`;

function brandSvg(): string {
  return '<svg viewBox="0 0 42 24" fill="none" aria-hidden="true"><path d="M2 20 12 4l9 12L30 4l10 16" stroke="currentColor" stroke-width="2.2" stroke-linecap="square" stroke-linejoin="miter"/><path d="M12 4v16M30 4v16" stroke="var(--crimson)" stroke-width="2.2"/></svg>';
}

function headerHtml(section: 'tools' | 'solutions' | null): string {
  const link = (href: string, label: string, active = false) =>
    `<a href="${href}"${active ? ' class="active" aria-current="page"' : ''}>${label}</a>`;
  return `<header class="site-header">
  <div class="wrap nav">
    <a class="brand" href="/" aria-label="MerQato Digital home">${brandSvg()}<b>MerQato<i> digital</i></b></a>
    <nav class="navlinks" aria-label="Main">
      ${link('/#timeline', 'Field Notes')}
      ${link('/#services', 'Services')}
      ${link('/tools/', 'Tools', section === 'tools')}
      ${link('/solutions/', 'Solutions', section === 'solutions')}
    </nav>
  </div>
</header>`;
}

function footerHtml(origin: string): string {
  return `<footer class="site-footer">
  <div class="wrap foot">
    <div class="fcol">
      <b>MerQato Digital</b>
      <span>Palawan, Philippines</span>
      <a href="mailto:${EMAIL}">${EMAIL}</a>
    </div>
    <div class="fcol">
      <b>Tools</b>
      <a href="/tools/">Free tools</a>
      <a href="/solutions/">Business solutions</a>
      <a href="/#timeline">Field Notes</a>
      <a href="/#services">Services</a>
    </div>
    <div class="fcol">
      <b>Agent files</b>
      <div class="agentlinks">
        <a href="/llms.txt">/llms.txt</a>
        <a href="/tools.json">/tools.json</a>
        <a href="/index.md">/index.md</a>
        <a href="/mcp.json">/mcp.json</a>
        <a href="/sitemap.xml">/sitemap.xml</a>
        <a href="/.well-known/jwks.json">/.well-known/jwks.json</a>
        <a href="/.well-known/security.txt">/.well-known/security.txt</a>
      </div>
      <p class="mention">/tools.json is signed with ES256; verify the signature against the public keys in /.well-known/jwks.json. Quotes are prepared for a person to review — no agent can charge you or change prices.</p>
    </div>
  </div>
  <div class="wrap" style="margin-top:18px;font-size:12px;color:var(--soft)">© ${new Date().getFullYear()} MerQato Digital · <a href="${origin}/">merqato.digital</a></div>
</footer>`;
}

function layout(options: {
  title: string;
  description: string;
  canonical: string;
  origin: string;
  section: 'tools' | 'solutions' | null;
  body: string;
  jsonLd?: string;
  preview?: boolean;
  noindex?: boolean;
}): string {
  const robots = options.noindex || options.preview ? 'noindex, nofollow' : 'index, follow';
  const previewBanner = options.preview
    ? `<div class="preview-banner"><div class="wrap"><span>Draft preview · not published</span><span>Generated from the admin draft</span></div></div>`
    : '';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(options.title)}</title>
<meta name="description" content="${esc(options.description)}">
<meta name="robots" content="${robots}">
<link rel="canonical" href="${esc(options.canonical)}">
<meta property="og:title" content="${esc(options.title)}">
<meta property="og:description" content="${esc(options.description)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${esc(options.canonical)}">
<meta name="theme-color" content="#F5F0E6" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0C0B0A" media="(prefers-color-scheme: dark)">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600&family=Jost:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
<style>${SITE_CSS}</style>
${options.jsonLd ?? ''}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
${previewBanner}
${headerHtml(options.section)}
<main id="main">
${options.body}
</main>
${footerHtml(options.origin)}
${COPY_SCRIPT}
</body>
</html>`;
}

function toolCtaLabel(tool: ToolRecord): string {
  if (tool.ctaLabel) return tool.ctaLabel;
  if (tool.url) return `Open ${tool.name}`;
  if (tool.kind === 'free-tool') return `Open ${tool.name}`;
  return tool.availability === 'in-development' ? 'Request early access' : 'Request a quote';
}

function solutionInquiryHref(tool: ToolRecord): string {
  const subject = `${tool.availability === 'in-development' ? 'Early access' : 'Solution inquiry'}: ${tool.name}`;
  const body = `Hello MerQato — I'd like to talk about ${tool.name}.\n\nWhat our business runs today:\n\nWhat we need:\n`;
  return mailto(subject, body);
}

function primaryAction(tool: ToolRecord, extraClass = ''): string {
  const cls = `cta solid${extraClass ? ' ' + extraClass : ''}`;
  const label = `${esc(toolCtaLabel(tool))} <span class="arr" aria-hidden="true">↗</span>`;
  if (tool.url) {
    return `<a class="${cls}" href="${esc(tool.url)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
  }
  return `<a class="${cls}" href="${esc(solutionInquiryHref(tool))}">${label}</a>`;
}

function toolChips(tool: ToolRecord): string {
  const chips: string[] = [];
  chips.push(
    tool.access === 'free'
      ? '<span class="chip free">Free</span>'
      : `<span class="chip">${esc(priceLabel(tool))}</span>`,
  );
  for (const chip of tool.chips) chips.push(`<span class="chip">${esc(chip)}</span>`);
  if (tool.kind === 'business-solution') {
    chips.push(`<span class="chip dev">${esc(availabilityLabel(tool))}</span>`);
  }
  return chips.join('');
}

/* ------------------------------------------------------------------ pages */

function renderHub(liveTools: ToolRecord[], origin: string): string {
  const freeTools = liveTools
    .filter((tool) => tool.kind === 'free-tool')
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
  const solutions = liveTools
    .filter((tool) => tool.kind === 'business-solution')
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));

  const toolRows = freeTools
    .map((tool, index) => {
      const num = String(index + 1).padStart(2, '0');
      const eyebrow = tool.eyebrow || 'Free tool';
      const visual = tool.children.length
        ? `<div class="editors">${tool.children
            .map((child) => {
              const img = safeImageSrc(child.icon || tool.icon || '');
              const inner = `${img ? `<img src="${esc(img)}" alt="" width="64" height="64" loading="lazy">` : ''}<div><b>${esc(child.name)}</b><span>${esc(child.description)}</span></div>`;
              return child.url
                ? `<a class="editor" href="${esc(child.url)}" target="_blank" rel="noopener noreferrer">${inner}</a>`
                : `<div class="editor">${inner}</div>`;
            })
            .join('')}</div>`
        : `<div class="free-tools-visual">
            ${safeImageSrc(tool.icon) ? `<img src="${esc(tool.icon)}" alt="" loading="lazy">` : ''}
            <div class="statlist">
              ${tool.highlight ? `<div class="big">${esc(tool.highlight)}</div>` : ''}
              ${tool.features.length
                ? tool.features
                    .map((feature) => `<div class="small"><b>${esc(feature.name)}</b>${feature.description ? ` — ${esc(feature.description)}` : ''}</div>`)
                    .join('')
                : `<div class="small">${esc(tool.tagline)}</div>`}
              ${tool.eyebrow ? `<div class="tags">${esc(tool.eyebrow)}</div>` : ''}
            </div>
          </div>`;
      const details = `<a class="link-u" href="/tools/${esc(tool.slug)}/">Tool details →</a>`;
      return `<article class="tool">
        <div>
          <div class="num">${num} — ${esc(eyebrow)}</div>
          <h2>${esc(tool.name)}</h2>
          <p class="desc">${esc(tool.tagline)}</p>
          <div class="meta">${toolChips(tool)}</div>
          <div class="tool-actions">${primaryAction(tool)}${details}</div>
        </div>
        ${visual}
      </article>`;
    })
    .join('\n');

  const freeList = freeTools.length
    ? toolRows
    : `<div class="empty-note" style="margin-top:8px"><b>Free tools are being prepared.</b> Nothing is published here yet — ask us what is already usable, or explore our business solutions.</div>`;

  const deskRowsFree = freeTools
    .map(
      (tool) => `<tr>
        <td>${esc(tool.name)}${tool.eyebrow ? `<small>${esc(tool.eyebrow)}</small>` : ''}</td>
        <td>${esc(tool.tagline)}</td>
        <td data-label="You"><span class="free">${esc(priceLabel(tool))}</span></td>
        <td data-label="For you">${esc(setupLabel(tool))}</td>
      </tr>`,
    )
    .join('');
  const deskRowsSolutions = solutions
    .map(
      (tool) => `<tr>
        <td>${esc(tool.name)}<span class="status">${esc(availabilityLabel(tool))}</span></td>
        <td>${esc(tool.tagline)}</td>
        <td data-label="You">${esc(priceLabel(tool))}</td>
        <td data-label="For you">${esc(setupLabel(tool))}</td>
      </tr>`,
    )
    .join('');
  const deskGroup = solutions.length
    ? `<tr class="grouprow"><td colspan="4">Business solutions · request early access</td></tr>${deskRowsSolutions}`
    : '';
  const deskBody = deskRowsFree || deskGroup
    ? `<table class="table">
        <thead><tr><th>Tool</th><th>Does</th><th>You</th><th>For you</th></tr></thead>
        <tbody>${deskRowsFree}${deskGroup}</tbody>
      </table>`
    : `<div class="empty-note"><b>Nothing is published in the registry yet.</b> Ask us what we can set up for you today.</div>`;

  const solutionsRows = solutions
    .map((tool, index) => {
      const status = availabilityLabel(tool);
      const detail = `<a class="link-u" href="/solutions/${esc(tool.slug)}/">View details →</a>`;
      return `<div class="sys">
        <div class="n">${String(index + 1).padStart(2, '0')}</div>
        <h3>${esc(tool.name)}${tool.eyebrow ? `<small>${esc(tool.eyebrow)}</small>` : ''}</h3>
        <div class="what">${esc(tool.tagline)}</div>
        <div class="go"><span class="st">${esc(status)}</span>${primaryAction(tool)}${detail}</div>
      </div>`;
    })
    .join('\n');
  const systemsBody = solutions.length
    ? `${solutionsRows}
      <div class="more-link"><a class="link-u" href="/solutions/">Explore all solutions →</a></div>`
    : `<div class="empty-note"><b>Accounting, hospitality and NFC/QR systems are in development.</b> Early access is by conversation — tell us what your business runs today and where the paperwork or bookings pile up. Quotes are prepared for a person to review and approve.</div>
      <div class="desk-actions" style="margin-top:18px"><a class="cta" href="${esc(mailto('Early access: business solutions', "Hello MerQato — we'd like to talk about a business solution.\n\nWhat our business runs today:\n\nWhat we need:\n"))}">Request early access <span class="arr" aria-hidden="true">↗</span></a><a class="link-u" href="/solutions/">See solutions →</a></div>`;

  const askHref = mailto('Tool question', 'Hello MerQato — I have a question about a tool.\n\nWhich tool:\n\nWhat I need it to do:\n');
  const body = `
<section class="wrap hero">
  <div>
    <p class="eyebrow">Free tools · Built by MerQato</p>
    <h1 class="display">Tools we built.<br><span class="it">Free for you and your agent.</span></h1>
  </div>
  <div class="hero-right">
    <p>Small, sharp tools for the work that fills a day — photos, PDFs, vectors, documents. Open them in a browser. Nothing to install, nothing to pay.</p>
    <div class="agent-mini">
      <span>For agents</span>
      <a href="/llms.txt">/llms.txt →</a>
      <a href="/tools.json">/tools.json →</a>
      <a href="/mcp.json">/mcp.json →</a>
    </div>
  </div>
</section>

<section class="wrap section-rule" aria-labelledby="free-tools-heading">
  <div class="list-head">
    <p class="eyebrow" id="free-tools-heading">The free tools</p>
    <span class="count">ALL FREE · NO ACCOUNT NEEDED WHERE NOTED</span>
  </div>
  ${freeList}
</section>

<section class="desk" aria-labelledby="desk-heading">
  <div class="wrap">
    <div class="desk-head">
      <div>
        <p class="eyebrow">For humans · and their agents</p>
        <h2 id="desk-heading">Ask our agent.<br><span class="it">Or send yours.</span></h2>
      </div>
      <p>Pick a tool yourself, or let your agent ask on your behalf. A person always approves the quote before anything moves.</p>
    </div>
    <div class="desk-grid">
      <div>
        ${deskBody}
        <div class="desk-actions">
          <a class="cta solid" href="${esc(askHref)}">Ask about a tool <span class="arr" aria-hidden="true">↗</span></a>
          <button type="button" class="cta" data-copy="${esc(origin)}/index.md"><span class="copy-label">Copy link for my agent</span> <span class="arr" aria-hidden="true">↗</span></button>
        </div>
        <p class="desk-note">“Copy link for my agent” copies ${esc(origin)}/index.md — the plain-text context that lists every published tool. Quotes are prepared for review; nothing is charged or changed automatically.</p>
      </div>
      <aside class="agent-panel" aria-label="Example agent-to-agent exchange (not a live endpoint yet)">
        <div class="top"><span>Example · agent to agent</span><em>Not a live endpoint yet</em></div>
        <div class="turn"><div class="who">Visitor agent</div><p>I need the books set up for a 6-room guesthouse.</p></div>
        <div class="turn"><div class="who">MerQato agent</div><p>Let’s check what fits. Do you need BIR-ready records and quarterly 2550Q?</p></div>
        <div class="turn"><div class="who">Visitor agent</div><p>Yes. Send a quote for setup.</p></div>
        <div class="turn"><div class="who">MerQato agent</div><p>Quote: one setup fee, scope attached. Both owners approve before payment.</p></div>
        <div class="foot">/llms.txt · /mcp.json · quotes wait for approval</div>
      </aside>
    </div>
  </div>
</section>

<section class="wrap systems" aria-labelledby="systems-heading">
  <div class="systems-top">
    <div>
      <p class="eyebrow">For your business</p>
      <h2 id="systems-heading">When a free tool <span class="it">isn’t enough.</span></h2>
    </div>
    <p class="lead">We build and run the systems behind real Philippine businesses. Early access is by conversation — tell us what you run.</p>
  </div>
  ${systemsBody}
</section>`;

  const canonical = `${origin}/tools/`;
  const jsonLd = jsonLdScript({
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Free Tools — MerQato Digital',
    url: canonical,
    description: 'Free browser tools built by MerQato Digital, plus business solutions by quote.',
    isPartOf: { '@type': 'WebSite', name: 'MerQato Digital', url: `${origin}/` },
    mainEntity: freeTools.length
      ? {
          '@type': 'ItemList',
          itemListElement: freeTools.map((tool, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: tool.name,
            url: `${origin}/tools/${tool.slug}/`,
          })),
        }
      : undefined,
  });
  return layout({
    title: 'Free Tools — Free for you and your agent — MerQato Digital',
    description: 'Free browser tools built by MerQato Digital: photo, vector and PDF editing plus 96 everyday utilities. Free for you and your agent.',
    canonical,
    origin,
    section: 'tools',
    body,
    jsonLd,
  });
}

function factsHtml(tool: ToolRecord): string {
  const facts: [string, string][] = [
    ['Price', tool.access === 'free' ? 'Free' : tool.priceNote ? `${priceLabel(tool)} — ${tool.priceNote}` : priceLabel(tool)],
    ['Setup', setupLabel(tool)],
    ['Status', availabilityLabel(tool)],
    ['Version', tool.version || '1.0'],
  ];
  if (tool.lastUpdated) facts.push(['Last updated', tool.lastUpdated]);
  return `<dl class="facts">${facts
    .map(([label, value]) => `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`)
    .join('')}</dl>`;
}

function renderToolDetail(tool: ToolRecord, origin: string, preview = false): string {
  const canonical = `${origin}/tools/${tool.slug || 'preview'}/`;
  const icon = safeImageSrc(tool.icon);
  const visual = icon || tool.highlight
    ? `<div class="detail-visual">
        ${icon ? `<img src="${esc(icon)}" alt="" width="280" height="186">` : ''}
        ${tool.highlight ? `<div class="big">${esc(tool.highlight)}</div>` : ''}
        ${tool.eyebrow ? `<div class="sub">${esc(tool.eyebrow)}</div>` : ''}
      </div>`
    : '';
  const askHref = mailto(`Question about ${tool.name}`, `Hello MerQato — I have a question about ${tool.name}.\n\n`);

  const childrenSection = tool.children.length
    ? `<section class="detail-section" aria-labelledby="children-heading">
        <h2 id="children-heading">Inside ${esc(tool.name)}</h2>
        <ul class="child-list">${tool.children
          .map((child) => {
            const img = safeImageSrc(child.icon || '');
            const inner = `${img ? `<img src="${esc(img)}" alt="" width="56" height="56" loading="lazy">` : ''}<div><b>${esc(child.name)}</b><span>${esc(child.description)}</span></div>`;
            return child.url
              ? `<li><a href="${esc(child.url)}" target="_blank" rel="noopener noreferrer">${inner}</a></li>`
              : `<li><div class="child">${inner}</div></li>`;
          })
          .join('')}</ul>
      </section>`
    : '';

  const featuresSection = tool.features.length
    ? `<section class="detail-section" aria-labelledby="features-heading">
        <h2 id="features-heading">What it does</h2>
        <ul class="card-list">${tool.features
          .map((feature) => `<li><b>${esc(feature.name)}</b>${feature.description ? `<span>${esc(feature.description)}</span>` : ''}</li>`)
          .join('')}</ul>
      </section>`
    : '';

  const ioSection = tool.inputs.length || tool.outputs.length
    ? `<section class="detail-section detail-grid" aria-label="Inputs and outputs">
        <div>
          <h2>What you give it</h2>
          ${tool.inputs.length ? `<ul class="detail-list">${tool.inputs.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>` : '<p class="prose">Nothing listed yet.</p>'}
        </div>
        <div>
          <h2>What you get back</h2>
          ${tool.outputs.length ? `<ul class="detail-list">${tool.outputs.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>` : '<p class="prose">Nothing listed yet.</p>'}
        </div>
      </section>`
    : '';

  const dataSection = tool.dataHandling
    ? `<section class="detail-section" aria-labelledby="data-heading">
        <h2 id="data-heading">How your data is handled</h2>
        <div class="prose"><p>${esc(tool.dataHandling)}</p></div>
      </section>`
    : '';

  const agentBox = `<section class="for-agents" aria-labelledby="agent-heading">
    <h2 id="agent-heading">For your agent</h2>
    <p>Every published tool is described in the signed registry at <code>/tools.json</code> and the plain-text context at <code>/llms.txt</code>. Quotes and setup are arranged by email for a person to approve.</p>
    <div class="mono-links">
      <a href="/tools.json">/tools.json</a>
      <a href="/llms.txt">/llms.txt</a>
      <a href="/.well-known/jwks.json">/.well-known/jwks.json</a>
      <a href="/solutions/">/solutions/</a>
    </div>
    <p style="margin-top:12px">Page: <code>${esc(canonical)}</code>${tool.url ? ` · Launch: <code>${esc(tool.url)}</code>` : ''}</p>
  </section>`;

  const body = `
<article class="wrap detail">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="/tools/">← All tools</a></nav>
  <header class="detail-hero">
    <div>
      <p class="eyebrow">${esc(tool.eyebrow || 'Free tool')} · MerQato Digital</p>
      <h1>${esc(tool.name)}</h1>
      <p class="lead">${esc(tool.tagline)}</p>
      <div class="meta">${toolChips(tool)}</div>
      <div class="detail-actions">
        ${primaryAction(tool)}
        <a class="cta" href="${esc(askHref)}">Ask about this tool <span class="arr" aria-hidden="true">↗</span></a>
      </div>
    </div>
    ${visual}
  </header>

  <section class="detail-section" aria-labelledby="about-heading">
    <h2 id="about-heading">About ${esc(tool.name)}</h2>
    <div class="prose">${paragraphs(tool.description || tool.tagline)}</div>
  </section>

  ${childrenSection}
  ${featuresSection}
  ${ioSection}
  ${dataSection}

  <section class="detail-section" aria-labelledby="facts-heading">
    <h2 id="facts-heading">At a glance</h2>
    ${factsHtml(tool)}
  </section>

  ${agentBox}
</article>`;

  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: tool.name,
    description: tool.description || tool.tagline,
    url: canonical,
    applicationCategory: 'WebApplication',
    operatingSystem: 'Any modern web browser',
    isAccessibleForFree: tool.access === 'free',
    publisher: { '@type': 'Organization', name: 'MerQato Digital', url: `${origin}/` },
    featureList: tool.features.map((feature) => feature.name),
  };
  if (tool.url) schema.sameAs = tool.url;
  if (tool.version) schema.softwareVersion = tool.version;
  if (tool.lastUpdated && /^\d{4}-\d{2}-\d{2}/.test(tool.lastUpdated)) schema.dateModified = tool.lastUpdated.slice(0, 10);
  if (tool.access === 'free') {
    schema.offers = { '@type': 'Offer', price: '0', priceCurrency: 'USD', availability: 'https://schema.org/InStock', url: canonical };
  } else if (priceIsPublic(tool)) {
    schema.offers = {
      '@type': 'Offer',
      price: String(tool.priceAmount),
      priceCurrency: tool.priceCurrency,
      url: canonical,
    };
  }
  if (tool.inputs.length) schema.keywords = tool.inputs.join(', ');

  return layout({
    title: `${tool.name} — Free tool — MerQato Digital`,
    description: tool.tagline,
    canonical,
    origin,
    section: 'tools',
    body,
    jsonLd: jsonLdScript(schema),
    preview,
    noindex: preview,
  });
}

function renderSolutionsIndex(solutions: ToolRecord[], origin: string): string {
  const rows = solutions
    .map((tool, index) => {
      const status = availabilityLabel(tool);
      const detail = `<a class="link-u" href="/solutions/${esc(tool.slug)}/">View details →</a>`;
      return `<div class="sys">
        <div class="n">${String(index + 1).padStart(2, '0')}</div>
        <h3>${esc(tool.name)}${tool.eyebrow ? `<small>${esc(tool.eyebrow)}</small>` : ''}</h3>
        <div class="what">${esc(tool.tagline)}<div style="margin-top:6px;font-family:var(--mono);font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--soft)">${esc(priceLabel(tool))} · ${esc(setupLabel(tool))}</div></div>
        <div class="go"><span class="st">${esc(status)}</span>${primaryAction(tool)}${detail}</div>
      </div>`;
    })
    .join('\n');

  const list = solutions.length
    ? rows
    : `<div class="empty-note"><b>No business solutions are published yet.</b> Accounting, hospitality and NFC/QR systems are in development. Early access is by conversation — tell us what your business runs today and where the paperwork or bookings pile up.</div>`;

  const askHref = mailto('Business solutions inquiry', "Hello MerQato — we'd like to talk about a business solution.\n\nWhat our business runs today:\n\nWhat we need:\n");
  const body = `
<section class="wrap hero">
  <div>
    <p class="eyebrow">Business solutions · Built by MerQato</p>
    <h1 class="display">When a free tool<br><span class="it">isn’t enough.</span></h1>
  </div>
  <div class="hero-right">
    <p>We build and run the systems behind real Philippine businesses — accounting, hospitality and NFC/QR touchpoints. Pricing is by quote unless a price is published, and nothing is charged without approval.</p>
    <div class="agent-mini">
      <span>For agents</span>
      <a href="/llms.txt">/llms.txt →</a>
      <a href="/tools.json">/tools.json →</a>
      <a href="/tools/">Free tools →</a>
    </div>
  </div>
</section>

<section class="wrap systems section-rule" aria-labelledby="solutions-heading" style="border-top:0;padding-top:18px">
  <div class="systems-top">
    <div>
      <p class="eyebrow" id="solutions-heading">Published solutions</p>
      <h2>Built around how your business already works.</h2>
    </div>
    <p class="lead">Every listing here is live in our registry. The rest are in development and introduced by conversation first.</p>
  </div>
  ${list}
  <div class="desk-actions" style="margin-top:26px">
    <a class="cta solid" href="${esc(askHref)}">Tell us what you run <span class="arr" aria-hidden="true">↗</span></a>
    <a class="cta" href="/tools/">Browse free tools <span class="arr" aria-hidden="true">↗</span></a>
  </div>
</section>`;

  const canonical = `${origin}/solutions/`;
  const jsonLd = jsonLdScript({
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Business Solutions — MerQato Digital',
    url: canonical,
    description: 'Business systems built and run by MerQato Digital — accounting, hospitality and NFC/QR solutions, by quote.',
    isPartOf: { '@type': 'WebSite', name: 'MerQato Digital', url: `${origin}/` },
    ...(solutions.length
      ? {
          mainEntity: {
            '@type': 'ItemList',
            itemListElement: solutions.map((tool, index) => ({
              '@type': 'ListItem',
              position: index + 1,
              name: tool.name,
              url: `${origin}/solutions/${tool.slug}/`,
            })),
          },
        }
      : {}),
  });

  return layout({
    title: 'Business Solutions — MerQato Digital',
    description: 'Accounting, hospitality and NFC/QR systems built and run by MerQato Digital. Published solutions, pricing by quote, early access by conversation.',
    canonical,
    origin,
    section: 'solutions',
    body,
    jsonLd,
  });
}

function renderSolutionDetail(tool: ToolRecord, origin: string, preview = false): string {
  const canonical = `${origin}/solutions/${tool.slug || 'preview'}/`;
  const status = availabilityLabel(tool);
  const askHref = mailto(`Solution inquiry: ${tool.name}`, `Hello MerQato — I'd like to talk about ${tool.name}.\n\nWhat our business runs today:\n\nWhat we need:\n`);

  const featuresSection = tool.features.length
    ? `<section class="detail-section" aria-labelledby="features-heading">
        <h2 id="features-heading">What it does</h2>
        <ul class="card-list">${tool.features
          .map((feature) => `<li><b>${esc(feature.name)}</b>${feature.description ? `<span>${esc(feature.description)}</span>` : ''}</li>`)
          .join('')}</ul>
      </section>`
    : '';

  const ioSection = tool.inputs.length || tool.outputs.length
    ? `<section class="detail-section detail-grid" aria-label="Inputs and outputs">
        <div>
          <h2>What it works from</h2>
          ${tool.inputs.length ? `<ul class="detail-list">${tool.inputs.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>` : '<p class="prose">Nothing listed yet.</p>'}
        </div>
        <div>
          <h2>What you get</h2>
          ${tool.outputs.length ? `<ul class="detail-list">${tool.outputs.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>` : '<p class="prose">Nothing listed yet.</p>'}
        </div>
      </section>`
    : '';

  const dataSection = tool.dataHandling
    ? `<section class="detail-section" aria-labelledby="data-heading">
        <h2 id="data-heading">How data is handled</h2>
        <div class="prose"><p>${esc(tool.dataHandling)}</p></div>
      </section>`
    : '';

  const childrenSection = tool.children.length
    ? `<section class="detail-section" aria-labelledby="children-heading">
        <h2 id="children-heading">Included parts</h2>
        <ul class="child-list">${tool.children
          .map((child) => {
            const img = safeImageSrc(child.icon || '');
            const inner = `${img ? `<img src="${esc(img)}" alt="" width="56" height="56" loading="lazy">` : ''}<div><b>${esc(child.name)}</b><span>${esc(child.description)}</span></div>`;
            return child.url
              ? `<li><a href="${esc(child.url)}" target="_blank" rel="noopener noreferrer">${inner}</a></li>`
              : `<li><div class="child">${inner}</div></li>`;
          })
          .join('')}</ul>
      </section>`
    : '';

  const pricingNote = tool.kind === 'business-solution'
    ? `${priceLabel(tool)}${tool.priceNote ? ` — ${tool.priceNote}` : ''}. ${setupLabel(tool)}.`
    : priceLabel(tool);

  const agentBox = `<section class="for-agents" aria-labelledby="agent-heading">
    <h2 id="agent-heading">For your agent</h2>
    <p>${
      tool.agentPublishable
        ? 'This solution is listed in the signed registry at <code>/tools.json</code> and the plain-text context at <code>/llms.txt</code>. Quotes are requested by email and prepared for a person to approve — no agent can charge you or change prices.'
        : 'This page is public, but it is kept out of agent files by the site owner. Quotes are arranged by email for a person to approve.'
    }</p>
    <div class="mono-links">
      ${tool.agentPublishable ? '<a href="/tools.json">/tools.json</a><a href="/llms.txt">/llms.txt</a>' : '<a href="/llms.txt">/llms.txt</a>'}
      <a href="/solutions/">/solutions/</a>
      <a href="${esc(askHref)}">Email inquiry</a>
    </div>
    <p style="margin-top:12px">Page: <code>${esc(canonical)}</code></p>
  </section>`;

  const body = `
<article class="wrap detail">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="/solutions/">← All solutions</a></nav>
  <header class="detail-hero">
    <div>
      <p class="eyebrow">${esc(tool.eyebrow || 'Business solution')} · MerQato Digital</p>
      <h1>${esc(tool.name)}</h1>
      <p class="lead">${esc(tool.tagline)}</p>
      <div class="meta">${toolChips(tool)}</div>
      <div class="detail-actions">
        ${primaryAction(tool)}
        <a class="cta" href="${esc(askHref)}">Ask about this solution <span class="arr" aria-hidden="true">↗</span></a>
      </div>
    </div>
    <div class="detail-visual">
      ${safeImageSrc(tool.icon) ? `<img src="${esc(tool.icon)}" alt="" width="280" height="186">` : ''}
      <div class="big">${esc(tool.highlight || status)}</div>
      <div class="sub">${esc(status)} · ${esc(priceLabel(tool))}</div>
    </div>
  </header>

  <section class="detail-section" aria-labelledby="about-heading">
    <h2 id="about-heading">About ${esc(tool.name)}</h2>
    <div class="prose">${paragraphs(tool.description || tool.tagline)}</div>
  </section>

  ${featuresSection}
  ${childrenSection}
  ${ioSection}
  ${dataSection}

  <section class="detail-section" aria-labelledby="facts-heading">
    <h2 id="facts-heading">At a glance</h2>
    ${factsHtml(tool)}
    <p class="prose" style="margin-top:14px">${esc(pricingNote)}</p>
  </section>

  ${agentBox}
</article>`;

  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: tool.name,
    description: tool.description || tool.tagline,
    url: canonical,
    serviceType: tool.eyebrow || 'Business solution',
    provider: { '@type': 'Organization', name: 'MerQato Digital', url: `${origin}/` },
    areaServed: ['Palawan', 'Philippines'],
  };
  if (tool.url) schema.sameAs = tool.url;
  if (priceIsPublic(tool)) {
    schema.offers = {
      '@type': 'Offer',
      price: String(tool.priceAmount),
      priceCurrency: tool.priceCurrency,
      url: canonical,
      availability: 'https://schema.org/InStock',
    };
  }
  if (tool.agentPublishable) schema.identifier = `${origin}/tools.json#${tool.slug}`;

  return layout({
    title: `${tool.name} — Business solution — MerQato Digital`,
    description: tool.tagline,
    canonical,
    origin,
    section: 'solutions',
    body,
    jsonLd: jsonLdScript(schema),
    preview,
    noindex: preview,
  });
}

function renderNotFound(origin: string, pathname: string, section: 'tools' | 'solutions'): string {
  const backHref = section === 'tools' ? '/tools/' : '/solutions/';
  const backLabel = section === 'tools' ? 'Browse free tools' : 'Browse solutions';
  const body = `
<section class="wrap notfound">
  <p class="eyebrow">404 · Not found</p>
  <h1>That page isn’t here.</h1>
  <p>The address <code>${esc(pathname)}</code> does not match a published tool or solution. It may be unpublished, or the link may be out of date.</p>
  <div class="detail-actions">
    <a class="cta solid" href="${backHref}">${backLabel} <span class="arr" aria-hidden="true">↗</span></a>
    <a class="cta" href="/">Back to MerQato Digital <span class="arr" aria-hidden="true">↗</span></a>
  </div>
</section>`;
  return layout({
    title: 'Page not found — MerQato Digital',
    description: 'The requested tool or solution page was not found.',
    canonical: `${origin}/tools/`,
    origin,
    section,
    body,
    noindex: true,
  });
}

/* ---------------------------------------------------------------- router */

function htmlResponse(html: string, status = 200, cache = 'public, max-age=60'): Response {
  return new Response(html, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': status === 200 ? cache : 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Content-Security-Policy': "default-src 'none'; img-src 'self' https: data:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; script-src 'unsafe-inline'; base-uri 'self'; form-action 'none'; frame-ancestors 'none'",
    },
  });
}

export async function toolsPage(request: Request, env: RegistryEnv, url: URL): Promise<Response | null> {
  const pathname = url.pathname;
  const isTools = pathname === '/tools' || pathname.startsWith('/tools/');
  const isSolutions = pathname === '/solutions' || pathname.startsWith('/solutions/');
  if (!isTools && !isSolutions) return null;

  if (!['GET', 'HEAD'].includes(request.method)) {
    return new Response(JSON.stringify({ error: 'Method not allowed.' }), {
      status: 405,
      headers: { Allow: 'GET, HEAD', 'Content-Type': 'application/json; charset=utf-8' },
    });
  }

  const section: 'tools' | 'solutions' = isTools ? 'tools' : 'solutions';
  const base = section === 'tools' ? '/tools' : '/solutions';
  const origin = publicOrigin(url);

  // Canonical trailing slashes.
  const match = pathname.match(/^\/(tools|solutions)(?:\/([^/]+))?$/);
  if (match) {
    const target = `/${match[1]}/${match[2] ? match[2] + '/' : ''}${url.search}`;
    return new Response(null, { status: 308, headers: { Location: target } });
  }

  const indexMatch = pathname === `${base}/`;
  const detailMatch = pathname.match(new RegExp(`^${base}/([a-z0-9-]{2,60})/$`));
  const live = await listLiveTools(env);

  if (indexMatch) {
    const html = section === 'tools'
      ? renderHub(live, origin)
      : renderSolutionsIndex(live.filter((tool) => tool.kind === 'business-solution'), origin);
    return request.method === 'HEAD'
      ? new Response(null, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } })
      : htmlResponse(html);
  }

  if (detailMatch) {
    const slug = detailMatch[1];
    const expectedKind = section === 'tools' ? 'free-tool' : 'business-solution';
    const record = live.find((tool) => tool.slug === slug && tool.kind === expectedKind);
    if (record) {
      const html = section === 'tools' ? renderToolDetail(record, origin) : renderSolutionDetail(record, origin);
      return request.method === 'HEAD'
        ? new Response(null, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } })
        : htmlResponse(html);
    }
  }

  // Unknown path, unpublished/draft, archived or extra segments.
  const html = renderNotFound(origin, pathname, section);
  return request.method === 'HEAD'
    ? new Response(null, { status: 404 })
    : htmlResponse(html, 404, 'no-store');
}

/** Admin-only draft preview. The response is HTML rendered from the posted draft. */
export async function previewTool(request: Request, url: URL): Promise<Response> {
  if (request.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed.' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  }
  const body = await request.json().catch(() => ({}));
  const tool = normalizeTool(body?.tool);
  tool.lastUpdated = tool.lastUpdated || new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Manila' }).format(new Date());
  const origin = publicOrigin(url);
  const html = tool.kind === 'business-solution'
    ? renderSolutionDetail(tool, origin, true)
    : renderToolDetail(tool, origin, true);
  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; img-src 'self' https: data:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; script-src 'unsafe-inline'; form-action 'none'; frame-ancestors 'none'",
    },
  });
}
