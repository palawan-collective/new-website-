import { timingSafeEqual } from 'node:crypto';
import { neon } from '@neondatabase/serverless';
import type { Request, Response } from 'express';

function authorized(req: Request) {
  const h = Buffer.from(req.headers.authorization || '');
  return [process.env.STORY_PUBLISH_TOKEN, process.env.STORY_ADMIN_PIN].some(s => {
    if (!s) return false;
    const b = Buffer.from('Bearer ' + s);
    return h.length === b.length && timingSafeEqual(h,b);
  });
}
const idPattern = /^[a-zA-Z0-9_-]{1,100}$/;
export default async function handler(req: Request,res: Response) {
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  if (!['GET','POST'].includes(req.method)) return res.status(405).end();
  const admin = authorized(req);
  if ((req.method === 'POST' || req.query.admin === '1') && !admin) return res.status(401).json({error:'Admin authorization required.'});
  if (!process.env.DATABASE_URL) return res.status(503).json({error:'Gallery database unavailable.'});
  const sql = neon(process.env.DATABASE_URL);
  try {
    await sql`CREATE TABLE IF NOT EXISTS public.site_gallery_photos (
      id text PRIMARY KEY, caption text NOT NULL DEFAULT '', collection text NOT NULL DEFAULT '',
      enabled boolean NOT NULL DEFAULT false, featured boolean NOT NULL DEFAULT false,
      position integer NOT NULL DEFAULT 0, thumb bytea NOT NULL, photo bytea NOT NULL
    )`;
    if (req.method === 'GET') {
      if (req.query.photo !== undefined) {
        const id = req.query.photo;
        if (typeof id !== 'string' || !idPattern.test(id)) return res.status(404).end();
        const rows = req.query.full === '1'
          ? await sql`SELECT encode(photo,'base64') AS bytes FROM public.site_gallery_photos WHERE id=${id} AND (enabled OR ${admin})`
          : await sql`SELECT encode(thumb,'base64') AS bytes FROM public.site_gallery_photos WHERE id=${id} AND (enabled OR ${admin})`;
        if (!rows.length) return res.status(404).end();
        res.setHeader('Content-Type','image/webp');
        return res.status(200).send(Buffer.from(rows[0].bytes,'base64'));
      }
      const rows = await sql`SELECT id,caption,collection,enabled,featured,position FROM public.site_gallery_photos WHERE enabled OR ${admin && req.query.admin === '1'} ORDER BY position,id`;
      return res.status(200).json({images:rows.map(p=>({...p,src:'/api/gallery?photo='+p.id,fullSrc:'/api/gallery?photo='+p.id+'&full=1'}))});
    }
    const {action,id,caption,collection,enabled,featured,position,thumb,photo} = req.body || {};
    if (typeof id !== 'string' || !idPattern.test(id)) return res.status(400).json({error:'Invalid photo ID.'});
    if (action === 'delete') {
      await sql`DELETE FROM public.site_gallery_photos WHERE id=${id}`;
      return res.status(200).json({ok:true});
    }
    if (action === 'upload') {
      const valid = (v: unknown, max: number) => {
        if(typeof v !== 'string' || v.length>max || !/^[A-Za-z0-9+/]+={0,2}$/.test(v)) return false;
        const b=Buffer.from(v,'base64'); return b.length>=12 && b.toString('ascii',0,4)==='RIFF' && b.toString('ascii',8,12)==='WEBP';
      };
      if (!valid(thumb,300000) || !valid(photo,3000000)) return res.status(400).json({error:'Invalid or oversized WebP photo.'});
      await sql`INSERT INTO public.site_gallery_photos(id,caption,collection,position,thumb,photo) VALUES(${id},${String(caption||'').slice(0,500)},${String(collection||'').slice(0,100)},(SELECT COALESCE(MAX(position),0)+1 FROM public.site_gallery_photos),decode(${thumb},'base64'),decode(${photo},'base64')) ON CONFLICT(id) DO NOTHING`;
      return res.status(200).json({ok:true});
    }
    if (action === 'update' && typeof enabled==='boolean' && typeof featured==='boolean' && Number.isInteger(position)) {
      const rows=await sql`UPDATE public.site_gallery_photos SET caption=${String(caption||'').slice(0,500)},collection=${String(collection||'').slice(0,100)},enabled=${enabled},featured=${featured},position=${position} WHERE id=${id} RETURNING id`;
      return rows.length?res.status(200).json({ok:true}):res.status(404).json({error:'Photo not found.'});
    }
    return res.status(400).json({error:'Invalid gallery action.'});
  } catch(e) { return res.status(503).json({error:'Gallery database operation failed. Please retry.'}); }
}
