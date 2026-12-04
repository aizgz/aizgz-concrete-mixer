import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { parseLocalizedTranslations } from './lib/product-translations.js';

const OWNER = 'aizgz';
const REPO = 'aizgz-concrete-mixer';
const BRANCH = process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_GIT_COMMIT_REF === 'cms-test' ? 'cms-test' : 'main';
const SITE = 'https://aizgz.com';
const LANG = {
  en:{html:'en',dir:'ltr',locale:'en_US',home:'Home',products:'Products',inquiry:'Request a quotation',back:'Back to product catalogue',footer:'Product information and configuration are subject to confirmation.'},
  es:{html:'es',dir:'ltr',locale:'es_ES',home:'Inicio',products:'Productos',inquiry:'Solicitar presupuesto',back:'Volver al catálogo de productos',footer:'La información y configuración del producto están sujetas a confirmación.'},
  ar:{html:'ar',dir:'rtl',locale:'ar_AR',home:'الرئيسية',products:'المنتجات',inquiry:'طلب عرض سعر',back:'العودة إلى كتالوج المنتجات',footer:'تخضع معلومات المنتج وتكوينه للتأكيد.'},
  ru:{html:'ru',dir:'ltr',locale:'ru_RU',home:'Главная',products:'Продукция',inquiry:'Запросить предложение',back:'Вернуться в каталог продукции',footer:'Информация о продукте и его конфигурация подлежат подтверждению.'}
};
const FIELDS = [['model','Model'],['category','Category'],['capacity','Capacity / Throughput'],['batch_quantity','Batch Quantity'],['bagging_rate','Bagging Rate'],['weighing_accuracy','Weighing Accuracy'],['air_pressure','Air Pressure'],['air_consumption','Air Consumption'],['dimensions','Dimensions'],['operating_temperature','Operating Temperature'],['operator_count','Operating Personnel'],['internal_capacity','Internal Material Capacity'],['voltage','Voltage'],['frequency','Frequency'],['motor_power','Motor Power'],['packaging_range','Packaging Range'],['mixing_volume','Mixing Volume'],['mixing_time','Mixing Time'],['power_type','Power / Control Type'],['supply_status','Supply Status'],['application','Application'],['optional_components','Optional Components']];
const LABELS = {
 es:{model:'Modelo',category:'Categoría',capacity:'Capacidad / producción',batch_quantity:'Cantidad por lote',bagging_rate:'Velocidad de envasado',weighing_accuracy:'Precisión de pesaje',air_pressure:'Presión de aire',air_consumption:'Consumo de aire',dimensions:'Dimensiones',operating_temperature:'Temperatura de funcionamiento',operator_count:'Personal de operación',internal_capacity:'Capacidad interna',voltage:'Tensión',frequency:'Frecuencia',motor_power:'Potencia del motor',packaging_range:'Rango de envasado',mixing_volume:'Volumen de mezcla',mixing_time:'Tiempo de mezcla',power_type:'Tipo de potencia / control',supply_status:'Disponibilidad',application:'Aplicación',optional_components:'Componentes opcionales'},
 ar:{model:'الطراز',category:'الفئة',capacity:'الطاقة الإنتاجية',batch_quantity:'كمية الدفعة',bagging_rate:'سرعة التعبئة',weighing_accuracy:'دقة الوزن',air_pressure:'ضغط الهواء',air_consumption:'استهلاك الهواء',dimensions:'الأبعاد',operating_temperature:'درجة حرارة التشغيل',operator_count:'عدد المشغلين',internal_capacity:'السعة الداخلية',voltage:'الجهد الكهربائي',frequency:'التردد',motor_power:'قدرة المحرك',packaging_range:'نطاق التعبئة',mixing_volume:'حجم الخلط',mixing_time:'زمن الخلط',power_type:'نوع الطاقة / التحكم',supply_status:'حالة التوريد',application:'الاستخدام',optional_components:'المكونات الاختيارية'},
 ru:{model:'Модель',category:'Категория',capacity:'Производительность',batch_quantity:'Размер партии',bagging_rate:'Скорость фасовки',weighing_accuracy:'Точность взвешивания',air_pressure:'Давление воздуха',air_consumption:'Расход воздуха',dimensions:'Габариты',operating_temperature:'Рабочая температура',operator_count:'Количество операторов',internal_capacity:'Внутренняя вместимость',voltage:'Напряжение',frequency:'Частота',motor_power:'Мощность двигателя',packaging_range:'Диапазон фасовки',mixing_volume:'Объём смешивания',mixing_time:'Время смешивания',power_type:'Тип питания / управления',supply_status:'Статус поставки',application:'Применение',optional_components:'Дополнительные компоненты'}
};
const esc = v => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function parseDoc(src) {
 const m=src.replace(/^\uFEFF/,'').match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
 if(!m) throw new Error('Invalid product front matter');
 const lines=m[1].split(/\r?\n/), meta={};
 for(let i=0;i<lines.length;i++){
  const f=lines[i].match(/^([A-Za-z0-9_-]+):(?:\s*(.*))?$/); if(!f) continue;
  const key=f[1], raw=f[2]||'';
  if(!raw && lines[i+1] && /^  [A-Za-z0-9_-]+:/.test(lines[i+1])){
   const obj={};
   while(lines[i+1] && /^  [A-Za-z0-9_-]+:/.test(lines[i+1])){
    const n=lines[++i].match(/^  ([A-Za-z0-9_-]+):(?:\s*(.*))?$/); let val=n[2]||'';
    if(['|','|-','>','>-'].includes(val)){const b=[];while(lines[i+1]!==undefined&&(/^    /.test(lines[i+1])||!lines[i+1].trim()))b.push(lines[++i].replace(/^ {4}/,''));val=b.join(val.startsWith('>')?' ':'\n').trim();}
    obj[n[1]]=scalar(val);
   }
   meta[key]=obj; continue;
  }
  if(['|','|-','>','>-'].includes(raw)){const b=[];while(lines[i+1]!==undefined&&(/^\s+/.test(lines[i+1])||!lines[i+1].trim()))b.push(lines[++i].replace(/^ {1,2}/,''));meta[key]=b.join(raw.startsWith('>')?' ':'\n').trim();}
  else meta[key]=scalar(raw);
 }
 return {meta,body:src.slice(m[0].length).trim()};
}
function scalar(v){v=String(v||'').trim();if(!v)return '';if((v[0]==='"'&&v.at(-1)==='"')||(v[0]==="'"&&v.at(-1)==="'"))return v.slice(1,-1);if(v==='true')return true;if(v==='false')return false;if(v==='null'||v==='~')return '';return v.replace(/\s+#.*$/,'').trim();}
function inline(s){return esc(s).replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/\*([^*]+)\*/g,'<em>$1</em>').replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g,'<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');}
function renderMarkdown(src){
 const lines=String(src||'').replace(/\r\n/g,'\n').split('\n'),out=[];let p=[],list=[],table=[];
 const fp=()=>{if(p.length)out.push('<p>'+p.map(inline).join('<br>')+'</p>');p=[];};
 const fl=()=>{if(list.length)out.push('<ul>'+list.map(x=>'<li>'+inline(x)+'</li>').join('')+'</ul>');list=[];};
 const cells=s=>s.trim().replace(/^\|/,'').replace(/\|$/,'').split(/(?<!\\)\|/).map(x=>x.replace(/\\\|/g,'|').trim());
 const sep=s=>cells(s).every(x=>/^:?-{3,}:?$/.test(x.replace(/\s/g,'')));
 const ft=()=>{if(!table.length)return;const rows=table.map(cells),has=rows.length>1&&sep(table[1]);const head=has?'<thead><tr>'+rows[0].map(x=>'<th scope="col">'+inline(x)+'</th>').join('')+'</tr></thead>':'';const body=has?rows.slice(2):rows;out.push('<div class="table-scroll"><table>'+head+'<tbody>'+body.map(r=>'<tr>'+r.map(x=>'<td>'+inline(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>');table=[];};
 for(let i=0;i<lines.length;i++){const line=lines[i],next=lines[i+1]||'',start=line.includes('|')&&next.includes('|')&&sep(next),cont=table.length&&line.includes('|');if(start||cont){fp();fl();table.push(line);continue;}if(table.length)ft();const h=line.match(/^(#{1,4})\s+(.+)$/),li=line.match(/^\s*[-*+]\s+(.+)$/);if(!line.trim()){fp();fl();}else if(h){fp();fl();const n=Math.min(h[1].length+1,6);out.push('<h'+n+'>'+inline(h[2])+'</h'+n+'>');}else if(li){fp();list.push(li[1]);}else{fl();p.push(line.trim());}}
 fp();fl();ft();return out.join('\n');
}
async function loadProducts(){
 const api='https://api.github.com/repos/'+OWNER+'/'+REPO+'/git/trees/'+BRANCH+'?recursive=1';
 const r=await fetch(api,{headers:{Accept:'application/vnd.github+json','User-Agent':'AIZGZ-product-pages'}});if(!r.ok)throw new Error('GitHub tree HTTP '+r.status);
 const tree=await r.json();if(!Array.isArray(tree.tree)||tree.truncated)throw new Error('Invalid GitHub content tree');
 const revision=tree.sha, prefix='content/products/';
 const assetPaths=new Set(tree.tree.filter(x=>x.type==='blob').map(x=>x.path));
 const entries=tree.tree.filter(x=>x.type==='blob'&&x.path.startsWith(prefix)&&/\.md$/i.test(x.path));
 const files=await Promise.all(entries.map(async e=>{const raw=await fetch('https://raw.githubusercontent.com/'+OWNER+'/'+REPO+'/'+BRANCH+'/'+e.path+'?v='+revision);if(!raw.ok)throw new Error('Product source unavailable');return {slug:path.basename(e.path,'.md'),source:await raw.text()};}));
 return {files,revision,assetPaths};
}
export default async function handler(req,res){
 if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).send('Method not allowed');}
 const slug=String(req.query.slug||''),language=String(req.query.language||'en');
 if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)||!LANG[language])return res.status(400).send('Invalid product route');
 try{
  const [live,template]=await Promise.all([loadProducts(),readFile(path.join(process.cwd(),'templates','product.html'),'utf8')]);
  const translationsResponse=await fetch('https://raw.githubusercontent.com/'+OWNER+'/'+REPO+'/'+BRANCH+'/content/product-translations.json?v='+live.revision);
  if(!translationsResponse.ok)throw new Error('Product translations unavailable');
  const translations=await translationsResponse.json();
  const file=live.files.find(x=>x.slug===slug);if(!file)return res.status(404).send('Product not found');
  const parsed=parseDoc(file.source),meta={...parsed.meta,...(parsed.meta.specifications||{})};
  meta.translations=parseLocalizedTranslations(file.source);
  if(meta.catalog_visible===false)return res.status(404).send('Product not found');
  const t=language==='en'?null:(meta.translations?.[language]||translations[slug]?.[language]);
  if(language!=='en'&&(!t?.title||!t?.summary||!t?.body))return res.status(404).send('Product translation not found');
  const available=['en',...['es','ar','ru'].filter(l=>{
   const current=meta.translations?.[l]||{},legacy=translations[slug]?.[l]||{};
   return Boolean((current.title||legacy.title)&&(current.summary||legacy.summary)&&(current.body||legacy.body));
  })];
  const cfg=LANG[language],title=String(language==='en'?meta.title:t.title),body=language==='en'?parsed.body:t.body;
  const summary=String(language==='en'?(meta.summary||'Product details and specifications from AIZGZ Machinery.'):t.summary);
  const desc=summary.length>160?summary.slice(0,157).trimEnd()+'...':summary;
  const canonical=SITE+(language==='en'?'':'/'+language)+'/products/'+slug+'/',img=String(meta.image||'').trim();
  const image=img.startsWith('/uploads/')&&!img.includes('..')&&!img.includes('\\')?img:'';
  const labels=LABELS[language]||{};
  const specs=FIELDS.filter(([k])=>meta[k]!==undefined&&meta[k]!==null&&String(meta[k]).trim()).map(([k,l])=>'<div class="spec"><dt>'+esc(labels[k]||l)+'</dt><dd>'+esc(meta[k])+'</dd></div>').join('\n');
  const alternates=available.map(l=>'<link rel="alternate" hreflang="'+LANG[l].html+'" href="'+SITE+(l==='en'?'':'/'+l)+'/products/'+slug+'/">');alternates.push('<link rel="alternate" hreflang="x-default" href="'+SITE+'/products/'+slug+'/">');
  const rawImage=image?'https://raw.githubusercontent.com/'+OWNER+'/'+REPO+'/'+BRANCH+image+'?v='+live.revision:'';
  const hasResponsiveVariants=image&&live.assetPaths.has(image.slice(1)+'.400.webp')&&live.assetPaths.has(image.slice(1)+'.800.webp');
  const responsiveSource=hasResponsiveVariants?'<source type="image/webp" srcset="'+esc(rawImage.replace('?v=','.400.webp?v='))+' 400w, '+esc(rawImage.replace('?v=','.800.webp?v='))+' 800w" sizes="(min-width: 1132px) 1100px, calc(100vw - 32px)">':'';
  const imageHtml=image?'<picture class="product-picture">'+responsiveSource+'<img class="product-image" src="'+esc(rawImage)+'" alt="'+esc(title)+'" loading="eager" fetchpriority="high" decoding="async"></picture>':'';
  const json=JSON.stringify({'@context':'https://schema.org','@graph':[{'@type':'Product','@id':canonical+'#product',name:title,description:desc,url:canonical,mainEntityOfPage:canonical,...(image?{image:SITE+image}:{}),...(meta.model?{sku:String(meta.model)}:{}),...(meta.category?{category:String(meta.category)}:{}),brand:{'@type':'Brand',name:'AIZGZ Machinery'}},{'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:cfg.home,item:SITE+(language==='en'?'/':'/'+language+'/')},{'@type':'ListItem',position:2,name:cfg.products,item:SITE+(language==='en'?'/':'/'+language+'/')+'#products'},{'@type':'ListItem',position:3,name:title}]}]}).replace(/</g,'\\u003c');
  const values={HTML_LANG:cfg.html,OG_LOCALE:cfg.locale,DIR:cfg.dir,TITLE:esc(title+' | AIZGZ'),DESCRIPTION:esc(desc),CANONICAL:canonical,ALTERNATES:alternates.join('\n  '),OG_TITLE:esc(title),OG_DESCRIPTION:esc(desc),OG_URL:canonical,OG_IMAGE:image?'<meta property="og:image" content="'+esc(SITE+image)+'">':'',TWITTER_IMAGE:image?'<meta name="twitter:image" content="'+esc(SITE+image)+'">':'',PRODUCT_TITLE:esc(title),PRODUCT_IMAGE:imageHtml,SUMMARY:summary?'<p class="summary">'+esc(summary)+'</p>':'',SPECS:specs,BODY:renderMarkdown(body),LANGUAGE_LINKS:available.map(l=>'<a href="'+(l==='en'?'':'/'+l)+'/products/'+slug+'/"'+(l===language?' aria-current="page"':'')+'>'+({en:'English',es:'Español',ar:'العربية',ru:'Русский'}[l])+'</a>').join('\n'),HOME_URL:language==='en'?SITE:SITE+'/'+language,HOME_LABEL:cfg.home,PRODUCTS_LABEL:cfg.products,INQUIRY_LABEL:cfg.inquiry,BACK_LABEL:cfg.back,FOOTER_NOTE:cfg.footer,INQUIRY_URL:SITE+'/#contact',PRODUCT_JSON:json};
  const html=template.replace(/\{\{([A-Z_]+)\}\}/g,(_,k)=>values[k]??'');
  res.setHeader('Cache-Control','public, s-maxage=20, stale-while-revalidate=40');res.setHeader('X-Content-Revision',live.revision);res.setHeader('Content-Type','text/html; charset=utf-8');res.setHeader('X-Content-Type-Options','nosniff');
  return res.status(200).send(html);
 }catch(error){console.error('Dynamic product page failed:',error);res.setHeader('Cache-Control','no-store');return res.status(503).send('Product information is temporarily unavailable. Please try again shortly.');}
}
