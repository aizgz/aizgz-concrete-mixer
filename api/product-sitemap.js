import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { parseLocalizedTranslations } from './lib/product-translations.js';

const OWNER='aizgz', REPO='aizgz-concrete-mixer', BRANCH='main', SITE='https://www.aizgz.com';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
async function liveProducts(){
 const api='https://api.github.com/repos/'+OWNER+'/'+REPO+'/git/trees/'+BRANCH+'?recursive=1';
 const r=await fetch(api,{headers:{Accept:'application/vnd.github+json','User-Agent':'AIZGZ-product-sitemap'}});
 if(!r.ok)throw new Error('GitHub tree HTTP '+r.status);
 const tree=await r.json();if(!Array.isArray(tree.tree)||tree.truncated)throw new Error('Invalid GitHub content tree');
 const revision=tree.sha,prefix='content/products/';
 return {revision,products:tree.tree.filter(x=>x.type==='blob'&&x.path.startsWith(prefix)&&/\.md$/i.test(x.path)).map(x=>({slug:path.basename(x.path,'.md'),file:x.path,sha:revision}))};
}
export default async function handler(req,res){
 if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).send('Method not allowed');}
 try{
  const [live,oldSitemap]=await Promise.all([liveProducts(),readFile(path.join(process.cwd(),'sitemap.xml'),'utf8')]);
  const translationsResponse=await fetch('https://raw.githubusercontent.com/'+OWNER+'/'+REPO+'/'+BRANCH+'/content/product-translations.json?v='+live.revision);
  if(!translationsResponse.ok)throw new Error('Product translations unavailable');
  const translations=await translationsResponse.json();
  const products=live.products;
  const staticEntries=[...oldSitemap.matchAll(/<url>[\s\S]*?<\/url>/g)].map(m=>m[0]).filter(entry=>!/<loc>[^<]*\/products\/[^<]*<\/loc>/.test(entry));
  const productEntries=[];
  for(const p of products){
   const raw=await fetch('https://raw.githubusercontent.com/'+OWNER+'/'+REPO+'/'+BRANCH+'/'+p.file+'?v='+p.sha);
   if(!raw.ok)throw new Error('Product document unavailable');
   const source=await raw.text();
   if(/^catalog_visible:\s*false\s*$/m.test(source))continue;
   const currentTranslations=parseLocalizedTranslations(source);
   const available=['en',...['es','ar','ru'].filter(l=>{
    const current=currentTranslations[l]||{},legacy=translations[p.slug]?.[l]||{};
    return Boolean((current.title||legacy.title)&&(current.summary||legacy.summary)&&(current.body||legacy.body));
   })];
   const alternates=available.map(l=>({lang:l==='en'?'en':l,url:SITE+(l==='en'?'':'/'+l)+'/products/'+p.slug+'/'}));
   alternates.push({lang:'x-default',url:SITE+'/products/'+p.slug+'/'});
   for(const l of available){
    const loc=SITE+(l==='en'?'':'/'+l)+'/products/'+p.slug+'/';
    productEntries.push('<url><loc>'+esc(loc)+'</loc>'+alternates.map(a=>'<xhtml:link rel="alternate" hreflang="'+esc(a.lang)+'" href="'+esc(a.url)+'" />').join('')+'</url>');
   }
  }
  const xml='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'+staticEntries.join('\n')+'\n'+productEntries.join('\n')+'\n</urlset>\n';
  res.setHeader('Content-Type','application/xml; charset=utf-8');res.setHeader('Cache-Control','public, s-maxage=20, stale-while-revalidate=40');return res.status(200).send(xml);
 }catch(error){console.error('Dynamic product sitemap failed:',error);res.setHeader('Cache-Control','no-store');return res.status(503).send('Sitemap temporarily unavailable');}
}
