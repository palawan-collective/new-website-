import React,{useState} from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {Copy,Check,Terminal,ArrowUpRight} from 'lucide-react';

/** Return a safe embed URL for a YouTube/Vimeo page URL, or undefined for anything else. */
export function videoEmbedUrl(raw:string):string|undefined{
 let url:URL;
 try{url=new URL(raw.trim())}catch{return undefined}
 if(url.protocol!=='https:')return undefined;
 const host=url.hostname.toLowerCase();
 const parts=url.pathname.split('/').filter(Boolean);
 if(host==='youtu.be'){
  const id=parts[0];
  return id&&/^[\w-]{6,20}$/.test(id)?`https://www.youtube-nocookie.com/embed/${id}?rel=0`:undefined;
 }
 if(host==='youtube.com'||host==='www.youtube.com'||host==='m.youtube.com'||host==='www.youtube-nocookie.com'){
  const id=url.searchParams.get('v')||parts[parts.length-1];
  return id&&/^[\w-]{6,20}$/.test(id)&&['watch','shorts','embed','live'].includes(parts[0]??'')?`https://www.youtube-nocookie.com/embed/${id}?rel=0`:undefined;
 }
 if(host==='vimeo.com'||host==='player.vimeo.com'){
  const id=parts[parts.length-1];
  return id&&/^\d{6,12}$/.test(id)?`https://player.vimeo.com/video/${id}`:undefined;
 }
 return undefined;
}

/** A YouTube/Vimeo URL pasted on its own line becomes an embeddable image-syntax line. Code fences are left alone. */
export function normalizeVideoLines(text:string){
 let fence=false;return text.split('\n').map(line=>{
  if(/^\s*(?:```|~~~)/.test(line)){fence=!fence;return line}
  if(fence)return line;
  const trimmed=line.trim();
  return videoEmbedUrl(trimmed)?`![Watch demo](${trimmed})`:line;
 }).join('\n');
}

function CodePanel({children}:{children:React.ReactNode}){
 const [copied,setCopied]=useState(false);
 const code=React.isValidElement<{children?:React.ReactNode}>(children)?String(children.props.children??''):String(children??'');
 return <div className="my-6 rounded-md overflow-hidden border border-[#35332F] bg-[#171614] text-[#F5F0E6]">
 <div className="flex justify-between items-center px-4 py-2 border-b border-white/15 text-xs"><span className="inline-flex items-center gap-2"><Terminal size={14}/> Code / terminal</span><button type="button" onClick={async()=>{try{await navigator.clipboard.writeText(code);setCopied(true);setTimeout(()=>setCopied(false),1800)}catch{setCopied(false)}}} className="inline-flex items-center gap-2 min-h-9">{copied?<Check size={14}/>:<Copy size={14}/>} {copied?'Copied':'Copy'}</button></div>
 <pre className="overflow-x-auto p-4 text-xs sm:text-sm leading-relaxed font-mono">{children}</pre></div>;
}
function normalizeLinks(text:string){
 // GFM recognizes www and HTTP links. Also recognize common bare domains outside code.
 let fence=false;return text.split('\n').map(line=>{
 if(/^\s*(?:```|~~~)/.test(line)){fence=!fence;return line}
 if(fence||/^\s{4}/.test(line))return line;
 return line.split(/(`[^`]*`|!\[[^\]]*\]\([^)]*\)|\[[^\]]*\]\([^)]*\)|https?:\/\/[^\s<>]+)/g).map((part,i)=>i%2?part:part.replace(/(^|[\s(])((?:[a-z0-9-]+\.)+(?:com|org|net|io|dev|app|digital|ph|ai|co|tech|cloud|xyz)(?:\/[^\s<>()\]]*)?)(?=$|[\s),.!?;:])/gi,(_,prefix,domain)=>prefix+'<https://'+domain.replace(/[.,;!?]+$/,'')+'>'+domain.slice(domain.replace(/[.,;!?]+$/,'').length))).join('');
 }).join('\n');
}
export function StoryMarkdown({text,paperMode=true}:{text:string;paperMode?:boolean}){
 const linkColor=paperMode?'text-[#B90019]':'text-[#FF8493]';
 return <div className="min-w-0 max-w-full break-words space-y-5 text-[16px] leading-[1.75]">
 <ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml components={{
 a:({node,...p})=><a {...p} target={p.href?.startsWith('/')?undefined:'_blank'} rel="noopener noreferrer" className={linkColor+' underline underline-offset-4 [overflow-wrap:anywhere]'}/>,
 h1:({node,...p})=><h2 {...p} className="font-display text-3xl font-semibold mt-9 mb-3 leading-tight"/>,
 h2:({node,...p})=><h2 {...p} className="font-display text-2xl sm:text-3xl font-semibold mt-8 mb-3 leading-tight"/>,
 h3:({node,...p})=><h3 {...p} className="font-display text-xl sm:text-2xl font-semibold mt-6 mb-2"/>,
 p:({node,...p})=><p {...p} className="leading-[1.75] [overflow-wrap:anywhere]"/>,
 ul:({node,...p})=><ul {...p} className="list-disc pl-6 space-y-2"/>,
 ol:({node,...p})=><ol {...p} className="list-decimal pl-6 space-y-2"/>,
 blockquote:({node,...p})=><blockquote {...p} className="border-l-2 border-[#D6001C] pl-4 my-6 italic font-display text-xl"/>,
 hr:()=> <hr className="border-current/20 my-8"/>,
 pre:({node,children})=><CodePanel>{children}</CodePanel>,
 code:({node,className,children,...p})=><code {...p} className={(className||'')+' font-mono text-[.85em]'}>{children}</code>,
 table:({node,...p})=><div className="overflow-x-auto max-w-full my-6 border border-current/20 rounded-sm"><table {...p} className="w-full text-sm border-collapse"/></div>,
 th:({node,...p})=><th {...p} className="text-left p-3 border-b border-current/25 font-semibold"/>,
 td:({node,...p})=><td {...p} className="p-3 border-b border-current/15 align-top [overflow-wrap:anywhere]"/>,
 img:({node,src,alt,title})=>{
  const embed=typeof src==='string'?videoEmbedUrl(src):undefined;
  if(embed)return <span className="block my-5"><span className="relative block w-full aspect-video overflow-hidden rounded-sm bg-black"><iframe src={embed} title={title||alt||'Story video'} loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" className="absolute inset-0 h-full w-full border-0"/></span>{(title||alt)&&<span className="block text-center text-xs mt-2 opacity-75">{title||alt}</span>}</span>;
  return <span className="block my-5"><img src={src} alt={alt||'Field photograph'} loading="lazy" decoding="async" className="block max-w-full w-auto mx-auto max-h-[75vh] object-contain rounded-sm"/>{(title||alt)&&<span className="block text-center text-xs mt-2 opacity-75">{title||alt}</span>}</span>;
 }
 }}>{normalizeLinks(normalizeVideoLines(text))}</ReactMarkdown>
 </div>;
}
export function StoryDeveloperNotes({text,paperMode=true}:{text:string;paperMode?:boolean}){
 if(!text.trim())return null;
 return <details id="developer-notes" className="my-9 border-y border-current/25 py-4">
 <summary className="cursor-pointer font-display text-2xl font-semibold"><span className="inline-flex items-center gap-2"><Terminal size={19} className="text-[#D6001C]"/> Technical &amp; Developer Notes</span></summary>
 <div className="mt-5"><StoryMarkdown text={text} paperMode={paperMode}/></div></details>;
}
export function StoryActionLinks({links,paperMode=true}:{links:{label:string;url:string}[];paperMode?:boolean}){
 const safe=links.filter(l=>l.label.trim()&&/^https?:\/\/[^\s]+$/i.test(l.url));
 if(!safe.length)return null;
 return <div className="flex flex-wrap gap-2 my-6" data-analytics-section="story-links">{safe.map((l,i)=><a key={i} href={l.url} target="_blank" rel="noopener noreferrer" className={i===0?'inline-flex items-center gap-2 px-4 py-3 bg-[#D6001C] text-white font-medium text-sm rounded-sm':'inline-flex items-center gap-2 px-4 py-3 border border-current/25 text-sm rounded-sm'}>{l.label}<ArrowUpRight size={15}/></a>)}</div>;
}
