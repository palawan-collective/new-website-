import React,{useRef,useState} from 'react';
import {ImagePlus,Eye,Link2,Code,Table,Heading2,List,Terminal,Video} from 'lucide-react';
import {StoryMarkdown} from './StoryMarkdown';

export async function uploadInline(file:File,key:string){
 const bitmap=await createImageBitmap(file);
 try{
 let max=1800,q=.82;
 for(let attempt=0;attempt<7;attempt++){
 const ratio=Math.min(1,max/Math.max(bitmap.width,bitmap.height));
 const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*ratio));canvas.height=Math.max(1,Math.round(bitmap.height*ratio));
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('Image processing unavailable');
 ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
 const data=canvas.toDataURL('image/webp',q);
 if(!data.startsWith('data:image/webp;base64,'))throw Error('WebP encoding is not available in this browser');
 const bytes=data.split(',')[1];
 if(bytes.length<=3500000){
 const res=await fetch('/api/stories',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},body:JSON.stringify({action:'inline-image',upload:{mime:'image/webp',bytes}})});
 const result=await res.json().catch(()=>({}));if(!res.ok||!result.url)throw Error(result.error||'Image upload failed');return result.url as string;
 }
 max=Math.floor(max*.8);q=Math.max(.55,q-.07);
 }
 throw Error('Image is too large to optimize');
 }finally{bitmap.close()}
}
interface Props {value:string;onChange:(value:string)=>void;adminKey:string;label:string;optional?:boolean;onBusy?:(busy:boolean)=>void;hint?:string}
export function StoryBodyEditor({value,onChange,adminKey,label,optional,onBusy,hint}:Props){
 const area=useRef<HTMLTextAreaElement>(null);
 const fileInput=useRef<HTMLInputElement>(null);
 const [preview,setPreview]=useState(false),[busy,setBusy]=useState(false),[status,setStatus]=useState('');
 const insert=(content:string,selection=false)=>{
 const el=area.current;const start=el?.selectionStart??value.length,end=el?.selectionEnd??start;
 const selected=value.slice(start,end);const text=selection?content.replace('SELECTED',selected||'Text'):content;
 onChange(value.slice(0,start)+text+value.slice(end));requestAnimationFrame(()=>{el?.focus();el?.setSelectionRange(start+text.length,start+text.length)});
 };
 const upload=async(files:File[])=>{
 if(!files.length)return;setBusy(true);onBusy?.(true);setStatus('');
 const start=area.current?.selectionStart??value.length,end=area.current?.selectionEnd??start;
 const results:string[]=[],errors:string[]=[];
 try{for(const file of files){try{const url=await uploadInline(file,adminKey);const caption=file.name.replace(/\.[^.]+$/,'').replace(/[\[\]\\]/g,'').replace(/[-_]+/g,' ');results.push('!['+caption+']('+url+')')}catch(e){errors.push(file.name+': '+(e instanceof Error?e.message:'unsupported image'))}}
 if(results.length)onChange(value.slice(0,start)+'\n\n'+results.join('\n\n')+'\n\n'+value.slice(end));
 setStatus(results.length+' image(s) inserted.'+(errors.length?' Failed: '+errors.join('; '):''));
 }finally{setBusy(false);onBusy?.(false)}
 };
 const control='inline-flex min-h-10 items-center gap-1.5 px-2.5 text-xs border border-[#2D3340] rounded hover:border-[#C4A35A] disabled:opacity-40';
 const tools=[{icon:Heading2,label:'Heading',text:'\n\n## SELECTED\n\n',selection:true},{icon:Link2,label:'Link',text:'[SELECTED](https://example.com)',selection:true},{icon:List,label:'List',text:'\n\n- First item\n- Second item\n\n'},{icon:Table,label:'Table',text:'\n\n| Option | Cost | Where your data lives |\n| --- | --- | --- |\n| Example | Free | Your own database |\n\n'},{icon:Code,label:'Code',text:'\n\n```bash\nSELECTED\n```\n\n',selection:true}];
 const insertVideo=()=>{
 const el=area.current;const start=el?.selectionStart??value.length,end=el?.selectionEnd??start;
 const text='\n\n![Watch demo](https://www.youtube.com/watch?v=VIDEO_ID)\n\n';
 onChange(value.slice(0,start)+text+value.slice(end));requestAnimationFrame(()=>{el?.focus();const at=start+text.indexOf('VIDEO_ID');el?.setSelectionRange(at,at+'VIDEO_ID'.length)});
 };
 return <section className="space-y-2">
 <div className="flex flex-wrap justify-between items-center gap-2"><label className="text-sm font-medium">{label}{optional?' (optional)':''}</label><button type="button" className={control} onClick={()=>setPreview(v=>!v)} disabled={busy}><Eye size={14}/>{preview?'Edit':'Preview'}</button></div>
 <div className="flex flex-wrap gap-1.5">{tools.map(({icon:Icon,label,text,selection})=><button key={label} type="button" className={control} disabled={preview||busy} onClick={()=>insert(text,selection)}><Icon size={14}/>{label}</button>)}<button type="button" disabled={preview||busy} className={control} onClick={()=>fileInput.current?.click()}><ImagePlus size={14}/>{busy?'Uploading…':'Insert images'}</button><button type="button" disabled={preview||busy} className={control} onClick={insertVideo}><Video size={14}/>Video</button></div>
 <input ref={fileInput} type="file" accept="image/*" multiple className="hidden" onChange={e=>{const files=Array.from(e.target.files||[]);e.target.value='';void upload(files)}}/>
 {preview?<div className="bg-[#F5F0E6] text-[#161513] rounded p-4 sm:p-6 max-h-[70vh] overflow-auto"><StoryMarkdown text={value}/></div>:<textarea ref={area} aria-label={label} rows={optional?10:18} value={value} disabled={busy} placeholder="Paste Markdown from OpenCode or any LLM, or write here. URLs, tables and code blocks are supported. Paste a YouTube or Vimeo link on its own line to embed a video player." onChange={e=>onChange(e.target.value)} onPaste={e=>{const files=Array.from(e.clipboardData.files).filter(f=>f.type.startsWith('image/'));if(files.length){e.preventDefault();void upload(files)}}} className="w-full rounded-md border border-[#262B36] bg-[#080808] px-3 py-3 text-sm leading-relaxed resize-y"/>}
 {hint&&<p className="text-xs text-[#C4A35A]">{hint}</p>}
 <p className="text-xs text-[#9E9482]">{value.trim().split(/\s+/).filter(Boolean).length.toLocaleString()} words · Paste directly from your LLM. Insert photos at the cursor. Do not include real credentials in published code.</p>
 {status&&<p role="status" className="text-xs">{status}</p>}
 </section>
}
