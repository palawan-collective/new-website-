import { timingSafeEqual } from 'node:crypto';
import { neon } from '@neondatabase/serverless';
import type { Request, Response } from 'express';
const keys=['header','clock','timeline','techStack','gallery','footer'];
function authorized(req:Request){
 const actual=Buffer.from(req.headers.authorization||'');
 return [process.env.STORY_PUBLISH_TOKEN,process.env.STORY_ADMIN_PIN].some(s=>{
 if(!s)return false;const expected=Buffer.from('Bearer '+s);return actual.length===expected.length&&timingSafeEqual(actual,expected);
 });
}
export default async function handler(req:Request,res:Response){
 res.setHeader('Cache-Control','no-store');
 res.setHeader('X-Content-Type-Options','nosniff');
 if(!['GET','POST'].includes(req.method))return res.status(405).end();
 if(req.method==='POST'&&!authorized(req))return res.status(401).json({error:'Admin authorization required'});
 if(!process.env.DATABASE_URL)return res.status(503).json({error:'Database unavailable'});
 const sql=neon(process.env.DATABASE_URL);
 try{
 if(req.method==='GET'){
 const rows=await sql`SELECT id,content FROM public.site_configuration`;
 return res.status(200).json({config:Object.fromEntries(rows.map(r=>[r.id,r.content]))});
 }
 const patch=req.body?.config;
 if(!patch||typeof patch!=='object'||Array.isArray(patch))return res.status(400).json({error:'Invalid configuration'});
 const entries=Object.entries(patch);
 if(!entries.length||entries.some(([k,v])=>!keys.includes(k)||!v||typeof v!=='object'||Array.isArray(v)))return res.status(400).json({error:'Invalid section'});
 if(JSON.stringify(patch).length>3500000)return res.status(413).json({error:'Configuration too large; reduce custom logo sizes'});
 const cleaned=entries.map(([id,value])=>[id,id==='gallery'?{kicker:(value as any).kicker,heading:(value as any).heading,images:[]}:value]);
 await sql.transaction(cleaned.map(([id,value])=>sql`INSERT INTO public.site_configuration(id,content) VALUES(${id},${JSON.stringify(value)}::jsonb) ON CONFLICT(id) DO UPDATE SET content=EXCLUDED.content,updated_at=now()`));
 return res.status(200).json({ok:true});
 }catch(e){console.error('Site configuration failed',e instanceof Error?e.message:String(e));return res.status(503).json({error:'Site configuration could not be saved or loaded'});}
}
