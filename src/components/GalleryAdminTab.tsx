import React, {useEffect,useState} from 'react';
import {ImagePlus,Trash2,ChevronUp,ChevronDown} from 'lucide-react';
import type {GalleryConfig} from '../types/site';

interface Photo {id:string;src:string;fullSrc:string;caption:string;collection:string;enabled:boolean;featured:boolean;position:number}
interface Props {gallery:GalleryConfig;onChange:(next:GalleryConfig)=>void;onNotify:(msg:string)=>void;adminKey:string}
async function optimize(file:File,max:number,q:number):Promise<string>{
  const bitmap=await createImageBitmap(file);
  try {
    const scale=Math.min(1,max/Math.max(bitmap.width,bitmap.height));
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
    const ctx=canvas.getContext('2d');if(!ctx)throw Error('Image processing unavailable');
    ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
    const url=canvas.toDataURL('image/webp',q);
    if(!url.startsWith('data:image/webp;base64,'))throw Error('WebP not supported');
    return url.split(',')[1];
  }finally{bitmap.close()}
}
export const GalleryAdminTab:React.FC<Props>=({onNotify,adminKey})=>{
 const [photos,setPhotos]=useState<Photo[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState(''),[progress,setProgress]=useState(''),[collection,setCollection]=useState(''),[page,setPage]=useState(0);
 const headers={Authorization:'Bearer '+adminKey,'Content-Type':'application/json'};
 const request=async(body?:object)=>{
   const res=await fetch('/api/gallery?admin=1',{headers,method:body?'POST':'GET',...(body?{body:JSON.stringify(body)}:{})});
   const data=await res.json();if(!res.ok)throw Error(data.error||'Gallery request failed');return data;
 };
 const reload=async()=>{const data=await request();setPhotos(data.images)};
 useEffect(()=>{if(adminKey)reload().catch(e=>setError(e.message))},[adminKey]);
 const run=async(fn:()=>Promise<void>)=>{setBusy(true);setError('');try{await fn();await reload();}catch(e){setError(e instanceof Error?e.message:'Gallery operation failed');}finally{setBusy(false);setProgress('')}};
 const upload=(files:File[])=>run(async()=>{
   let done=0;const failed:string[]=[];
   for(let i=0;i<files.length;i++){
      const f=files[i];setProgress('Uploading '+(i+1)+' / '+files.length);
      try{const [thumb,photo]=await Promise.all([optimize(f,480,.76),optimize(f,1800,.82)]);
      await request({action:'upload',id:crypto.randomUUID(),caption:f.name.replace(/\.[^.]+$/,'').replace(/[-_]+/g,' '),collection,thumb,photo});done++}catch{failed.push(f.name)}
   }
   onNotify(done+' photos uploaded to Neon as private drafts.');
   if(failed.length)setError('Failed: '+failed.join(', '));
 });
 const save=(p:Photo)=>run(async()=>{await request({action:'update',...p});onNotify('Photo saved to gallery.')});
 const patch=(id:string,values:Partial<Photo>)=>setPhotos(old=>old.map(p=>p.id===id?{...p,...values}:p));
 const move=(p:Photo,d:number)=>run(async()=>{const i=photos.findIndex(x=>x.id===p.id),other=photos[i+d];if(!other)return;await request({action:'update',...p,position:other.position});await request({action:'update',...other,position:p.position})});
 const publishAll=()=>run(async()=>{for(const p of photos.filter(x=>!x.enabled))await request({action:'update',...p,enabled:true});onNotify('All photos published.')});
 return <div className="space-y-5">
 <h3 className="font-display text-2xl">Gallery — Photo archive</h3>
 <p className="text-sm text-[#9E9482]">Upload multiple photos. Files are optimized and saved permanently; publish when ready.</p>
 <div className="flex flex-wrap gap-3 items-center">
 <input className="rounded border border-[#2D3340] bg-[#080808] p-2 text-sm" placeholder="Collection (optional)" value={collection} onChange={e=>setCollection(e.target.value)}/>
 <label className="inline-flex items-center gap-2 px-4 py-2 rounded bg-[#C4A35A] text-[#080808] cursor-pointer"><ImagePlus className="w-4 h-4"/>Upload photos<input type="file" multiple accept="image/*" disabled={busy} className="hidden" onChange={e=>{const files=Array.from(e.target.files||[]);e.target.value='';if(files.length)void upload(files)}}/></label>
 <button type="button" disabled={busy||!photos.some(p=>!p.enabled)} onClick={()=>{if(confirm('Publish all hidden photos?'))void publishAll()}} className="border border-[#2D3340] px-3 py-2 rounded">Publish all</button>
 </div>
 {progress&&<p role="status">{progress}</p>}{error&&<p role="alert" className="text-[#FF6678]">{error}</p>}
 <p className="text-sm">{photos.length} photos · {photos.filter(p=>p.enabled).length} public</p>
 <div className="grid grid-cols-1 md:grid-cols-2 gap-3">{photos.slice(page*24,page*24+24).map(p=><div key={p.id} className="border border-[#2D3340] rounded p-3 space-y-2">
 <img src={p.src} alt={p.caption} loading="lazy" className="w-full h-32 object-cover bg-[#161C26]" onError={e=>{e.currentTarget.style.opacity='0.35'}}/>
 <input aria-label="Caption" value={p.caption} onChange={e=>patch(p.id,{caption:e.target.value})} className="w-full bg-[#080808] border border-[#2D3340] p-2 rounded"/>
 <input aria-label="Collection" value={p.collection} onChange={e=>patch(p.id,{collection:e.target.value})} className="w-full bg-[#080808] border border-[#2D3340] p-2 rounded"/>
 <div className="flex flex-wrap gap-3 text-sm"><label><input type="checkbox" checked={p.enabled} onChange={e=>patch(p.id,{enabled:e.target.checked})}/> Public</label><label><input type="checkbox" checked={p.featured} onChange={e=>patch(p.id,{featured:e.target.checked})}/> Featured</label></div>
 <div className="flex gap-2"><button disabled={busy} onClick={()=>void save(p)} className="px-3 py-1 bg-[#C4A35A] text-black rounded">Save photo</button><button disabled={busy} aria-label="Move up" onClick={()=>void move(p,-1)}><ChevronUp size={18}/></button><button disabled={busy} aria-label="Move down" onClick={()=>void move(p,1)}><ChevronDown size={18}/></button><button disabled={busy} aria-label="Delete photo" onClick={()=>{if(confirm('Permanently delete this photo?'))void run(async()=>{await request({action:'delete',id:p.id})})}}><Trash2 size={18}/></button></div>
 </div>)}</div>
 <div className="flex gap-4 items-center"><button disabled={page===0} onClick={()=>setPage(x=>Math.max(0,x-1))}>Previous</button><span>Page {page+1} / {Math.max(1,Math.ceil(photos.length/24))}</span><button disabled={(page+1)*24>=photos.length} onClick={()=>setPage(x=>x+1)}>Next</button></div>
 </div>
};
