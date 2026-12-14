/* Oscar Garage site: içerik yönetim panelinden gelir (/api/content), yoksa data/content.json */
{
const $=s=>document.querySelector(s);
const PAGE=document.body.dataset.page||'home';
const BASE=document.body.dataset.base||'';
const ICON={
  shield:'<path d="M12 3l8 3v6c0 5-3.5 8.3-8 9-4.5-.7-8-4-8-9V6l8-3z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  matte:'<rect x="3" y="7" width="18" height="10" rx="3"/><path d="M7 7v10M11 7v10M15 7v10"/>',
  palette:'<path d="M12 3a9 9 0 1 0 0 18c1.2 0 1.6-1 1-1.8-.6-.9 0-2.2 1.2-2.2H17a4 4 0 0 0 4-4c0-5.5-4-10-9-10z"/><circle cx="7.5" cy="11" r="1.3"/><circle cx="10.5" cy="7.5" r="1.3"/><circle cx="15" cy="8" r="1.3"/>',
  front:'<path d="M3 15l2-6h14l2 6v3H3v-3z"/><circle cx="7.5" cy="15.5" r="1.2"/><circle cx="16.5" cy="15.5" r="1.2"/><path d="M5 9l1.5-3h11L19 9"/>',
  parts:'<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
  sparkle:'<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15z"/>',
  pin:'<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  phone:'<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
  mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  ig:'<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1"/>'
};
const svg=(n,s=22)=>'<svg width="'+s+'" height="'+s+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(ICON[n]||ICON.shield)+'</svg>';
function h(tag,attrs,...kids){const e=document.createElement(tag);if(attrs)for(const k in attrs){const v=attrs[k];if(v==null||v===false)continue;if(k==='text')e.textContent=v;else if(k==='html')e.innerHTML=v;else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else e.setAttribute(k,v===true?'':v)}for(const c of kids.flat()){if(c==null)continue;e.append(c.nodeType?c:document.createTextNode(String(c)))}return e}
const get=(o,p)=>p.split('.').reduce((a,k)=>a&&a[k],o);
const imgSrc=p=>!p?'':/^(https?:)?\//.test(p)?p:BASE+p;
const safeUrl=u=>/^https:\/\//.test(u||'')?u:'#';
let C=null;

async function load(){
  try{const r=await fetch('/api/content',{cache:'no-store'});if(r.ok&&(r.headers.get('content-type')||'').includes('json')){const j=await r.json();if(j&&j.site)return j}}catch(_){}
  const r=await fetch(BASE+'data/content.json',{cache:'no-store'});return r.json();
}
// WhatsApp numarası: 0544..., 544..., +90 544... hepsi 905441832020 biçimine çevrilir
const waNum=()=>{let d=String(C.site.whatsapp||C.site.phone||'').split(/[-–,/]/)[0].replace(/\D/g,'');if(d.startsWith('00'))d=d.slice(2);if(d.startsWith('0'))d='9'+d;if(d.length===10&&d[0]==='5')d='90'+d;return d};
const wa=t=>'https://wa.me/'+waNum()+(t?'?text='+encodeURIComponent(t):'');
// Telefonda (Instagram içi tarayıcı dahil) WhatsApp uygulamasını doğrudan aç
document.addEventListener('click',e=>{
  const a=e.target.closest&&e.target.closest('a[href^="https://wa.me/"]');if(!a)return;
  const ua=navigator.userAgent,android=/Android/i.test(ua),ios=/iPhone|iPad|iPod/i.test(ua);if(!android&&!ios)return;
  e.preventDefault();const u=new URL(a.href),num=u.pathname.replace(/\D/g,''),txt=u.searchParams.get('text')||'';
  if(android){location.href='intent://send/?phone='+num+'&text='+encodeURIComponent(txt)+'#Intent;scheme=whatsapp;S.browser_fallback_url='+encodeURIComponent(a.href)+';end';return}
  const t0=Date.now();location.href='whatsapp://send?phone='+num+'&text='+encodeURIComponent(txt);
  setTimeout(()=>{if(!document.hidden&&Date.now()-t0<2500)location.href=a.href},1400);
});
function stars(n){n=Math.max(0,Math.min(5,Math.round(+n||0)));return h('span',{class:'stars','aria-label':n+' / 5 yıldız'},'★'.repeat(n),h('span',{class:'off','aria-hidden':'true'},'★'.repeat(5-n)))}

/* açık mı: "Pazartesi – Cumartesi" / "08:30 – 18:30" satırlarından */
const DAYS=['pazar','pazartesi','salı','çarşamba','perşembe','cuma','cumartesi'];
function openNow(){
  try{const p=new Intl.DateTimeFormat('tr-TR',{timeZone:'Europe/Istanbul',weekday:'long',hour:'2-digit',minute:'2-digit',hour12:false}).formatToParts(new Date());
    const wd=p.find(x=>x.type==='weekday').value.toLocaleLowerCase('tr'),mins=(+p.find(x=>x.type==='hour').value)*60+(+p.find(x=>x.type==='minute').value),di=DAYS.indexOf(wd);
    for(const row of C.site.hours||[]){const ds=String(row.days||'').toLocaleLowerCase('tr').split(/\s*[–-]\s*/).map(d=>DAYS.indexOf(d.trim()));
      let hit=false;if(ds.length===2&&ds[0]>=0&&ds[1]>=0){const a=ds[0],b=ds[1];hit=a<=b?di>=a&&di<=b:(di>=a||di<=b)}else if(ds.length===1)hit=ds[0]===di;
      if(!hit)continue;const t=String(row.time||'').match(/(\d{1,2})[:.](\d{2})\s*[–-]\s*(\d{1,2})[:.](\d{2})/);if(!t)return false;
      return mins>=t[1]*60+ +t[2]&&mins<t[3]*60+ +t[4]}
    return false}catch(_){return null}}

function facts(el,full){
  const s=C.site,o=openNow();
  const hoursTxt=(s.hours||[]).map(r=>r.days+': '+r.time).join(' · ');
  el.replaceChildren(...[
    h('div',{class:'fact',html:svg('pin')},h('div',null,h('b',{text:'Adres'}),h('span',{text:s.address}),full?h('div',null,h('a',{href:safeUrl(s.mapsUrl),target:'_blank',rel:'noopener',text:'Yol tarifi al'})):null)),
    full?h('div',{class:'fact',html:svg('clock')},h('div',null,h('b',null,'Çalışma saatleri',o==null?null:h('span',{class:'open-now'+(o?'':' closed'),text:o?'Şu an açık':'Şu an kapalı'})),h('table',{class:'hours'},h('tbody',null,(s.hours||[]).map(r=>h('tr',null,h('td',{text:r.days}),h('td',{text:r.time}))))))):
      h('div',{class:'fact',html:svg('clock')},h('div',null,h('b',null,'Çalışma saatleri',o==null?null:h('span',{class:'open-now'+(o?'':' closed'),text:o?'Şu an açık':'Şu an kapalı'})),h('span',{text:hoursTxt}))),
    h('div',{class:'fact',html:svg('phone')},h('div',null,h('b',{text:'Telefon ve WhatsApp'}),h('a',{href:'tel:+'+String(s.whatsapp||'').replace(/\D/g,''),text:s.phone}))),
    full?h('div',{class:'fact',html:svg('mail')},h('div',null,h('b',{text:'E-posta'}),h('a',{href:'mailto:'+s.email,text:s.email}))):null,
    full?h('div',{class:'fact',html:svg('ig')},h('div',null,h('b',{text:'Instagram'}),h('a',{href:safeUrl(s.instagram),target:'_blank',rel:'noopener',text:s.instagramHandle||'Instagram'}))):null
  ].filter(Boolean));
}
function bind(){
  document.querySelectorAll('[data-c]').forEach(e=>{const v=get(C,e.dataset.c);if(v!=null&&v!=='')e.textContent=v});
  document.querySelectorAll('[data-wa]').forEach(a=>{a.href=wa(a.dataset.wa)});
  const s=C.site;
  if(s.announcement&&s.announcement.on&&s.announcement.text){$('#ann').textContent=s.announcement.text;$('#ann').hidden=false}
  if($('#ftIg'))$('#ftIg').href=safeUrl(s.instagram);
  if($('#ftCopy'))$('#ftCopy').textContent='© '+new Date().getFullYear()+' '+s.name+' · '+s.address;
  if($('#ftSig'))$('#ftSig').textContent=s.footerNote||'';
  if(PAGE==='home'){if(s.seoTitle)document.title=s.seoTitle;const m=document.querySelector('meta[name=description]');if(m&&s.seoDescription)m.content=s.seoDescription}
}
function layers(el){
  const cols=['linear-gradient(90deg,rgba(220,235,255,.25),rgba(220,235,255,.1))','linear-gradient(90deg,#f6f9ff,#bcd3f2)','linear-gradient(90deg,#6c7b8d,#a7b3c2)','linear-gradient(90deg,#d6dee8,#eef3f8)','linear-gradient(90deg,#c2a14a,#e3c26a)','linear-gradient(90deg,rgba(220,235,255,.25),rgba(220,235,255,.1))'];
  el.replaceChildren(...(C.ppf.layers||[]).map((l,i)=>h('div',{class:'layer'},h('div',{class:'slab',style:'background:'+cols[i%cols.length]}),h('div',null,h('b',{text:l.title}),h('span',{text:l.text})))),
    h('div',{class:'layer paint'},h('div',{class:'slab'}),h('div',null,h('b',{text:'Aracınızın boyası'}),h('span',{text:'Film altında olduğu gibi korunur.'}))));
}
function products(el){
  el.replaceChildren(...(C.products||[]).map(p=>h('article',{class:'prod'},
    p.img?h('img',{src:imgSrc(p.img),alt:p.name+' ürün afişi',loading:'lazy','data-zoom':imgSrc(p.img)}):null,
    h('div',{class:'in'},h('h3',{text:p.name}),
      h('table',{class:'spec'},h('tbody',null,[['Görünüm',p.finish],['Ana malzeme',p.base],['Yapışkan',p.adhesive],['Kalınlık (mikron)',p.micron],['Kalınlık (mil)',p.thickness]].filter(r=>r[1]).map(r=>h('tr',null,h('th',{text:r[0]}),h('td',{text:r[1]}))))),
      (p.features||[]).length?h('ul',null,p.features.map(f=>h('li',{text:f}))):null))));
}
function mascot(){
  const m=C.mascot||{},tips=(m.tips||[]).filter(Boolean),tip=$('#mascTip'),o=$('#mascOscar'),stage=$('.masc-stage');
  if(!tip)return;
  if(!tips.length){tip.hidden=true;}
  let i=-1,timer=0;
  const next=()=>{if(!tips.length)return;i=(i+1)%tips.length;tip.classList.remove('in');void tip.offsetWidth;tip.textContent=tips[i];tip.classList.add('in')};
  const hop=()=>{o.classList.remove('hop');void o.getBoundingClientRect();o.classList.add('hop');next();restart()};
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const restart=()=>{clearInterval(timer);if(!reduce&&vis)timer=setInterval(next,7000)};
  let vis=false;
  new IntersectionObserver(es=>{vis=es[0].isIntersecting;stage.classList.toggle('play',vis);if(vis&&i<0)next();restart()},{threshold:.25}).observe(stage);
  $('#mascBtn').addEventListener('click',hop);$('#mascHit').addEventListener('click',hop);
  // gözler imleci takip eder
  const look=$('.m-look');
  if(!reduce)stage.addEventListener('pointermove',e=>{const r=stage.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.2,y=(e.clientY-r.top)/r.height-.35;look.style.transform=`translate(${Math.max(-6,Math.min(6,x*14))}px,${Math.max(-5,Math.min(5,y*12))}px)`});
  stage.addEventListener('pointerleave',()=>{look.style.transform=''});
}
let siteReviews=[];
function reviews(){
  const g=C.google||{},gb=$('#gbox');
  gb.replaceChildren(...[
    g.rating?h('div',{class:'score',text:String(g.rating).replace('.',',')}):null,
    h('div',null,g.rating?stars(+String(g.rating).replace(',','.')):null,h('div',{style:'color:var(--mute);font-size:14px',text:g.count?g.count+' Google yorumu':'Google yorumlarımız'})),
    h('a',{class:'btn line',href:safeUrl(C.site.googleReviewsUrl),target:'_blank',rel:'noopener',text:'Google’da gör ve yorum yaz'})].filter(Boolean));
  const all=[...(g.reviews||[]).map(r=>({...r,src:'Google yorumu'})),...siteReviews.map(r=>({...r,src:'Sitemizden'}))];
  const list=$('#rvs');
  if(!all.length){list.replaceChildren(h('p',{class:'empty',text:'Henüz yorum yok. İlk yorumu siz yazın ya da Google’daki yorumlarımıza göz atın.'}));return}
  let n=6;const draw=()=>{list.replaceChildren(...all.slice(0,n).map(r=>h('article',{class:'rv'},h('div',{class:'who'},h('b',{text:r.name||'Müşterimiz'}),h('small',{text:[r.car,r.date].filter(Boolean).join(' · ')})),stars(r.rating),h('p',{text:r.text}),h('span',{class:'src',text:r.src}))));
    if(all.length>n)list.append(h('button',{class:'btn line',type:'button',style:'grid-column:1/-1;justify-self:center',onclick:()=>{n+=6;draw()},text:'Daha fazla yorum'}))};draw();
}
async function loadSiteReviews(){try{const r=await fetch('/api/reviews',{cache:'no-store'});if(r.ok&&(r.headers.get('content-type')||'').includes('json')){const j=await r.json();siteReviews=Array.isArray(j.reviews)?j.reviews:[]}}catch(_){}reviews()}
function forms(){
  const rate=$('#rate');let val=5;
  for(let i=1;i<=5;i++){const lb=h('label',{title:i+' yıldız'},h('input',{type:'radio',name:'rating',value:i,'aria-label':i+' yıldız',checked:i===5}),h('span',{'aria-hidden':'true',text:'★'}));rate.append(lb)}
  const paint=()=>rate.querySelectorAll('label').forEach((l,k)=>l.classList.toggle('on',k<val));paint();
  rate.addEventListener('change',e=>{val=+e.target.value;paint()});
  $('#rvForm').addEventListener('submit',async e=>{e.preventDefault();const f=e.target,m=$('#rvMsg');m.className='msg';
    const d={name:f.name.value.trim(),car:f.car.value.trim(),text:f.text.value.trim(),rating:val,website:f.website.value};
    if(!d.name||d.text.length<5){m.textContent='Lütfen adınızı ve yorumunuzu yazın.';m.classList.add('err');return}
    if(!f.ok.checked){m.textContent='Yayınlanma iznini işaretlemeniz gerekiyor.';m.classList.add('err');return}
    const b=f.querySelector('button');b.disabled=true;
    try{const r=await fetch('/api/reviews',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(d)});
      if(r.ok&&(r.headers.get('content-type')||'').includes('json')){m.textContent='Teşekkürler! Yorumunuz onaylandıktan sonra yayınlanacak.';m.classList.add('ok');f.reset();val=5;paint()}
      else if(r.status===429){m.textContent='Çok sık gönderim yapıldı, biraz sonra tekrar deneyin.';m.classList.add('err')}
      else{m.textContent='Yorum gönderilemedi. Bu önizlemede yorum kaydı çalışmıyor olabilir; canlı sitede tekrar deneyin.';m.classList.add('err')}}
    catch(_){m.textContent='Bağlantı hatası, tekrar deneyin.';m.classList.add('err')}
    b.disabled=false});
  const sel=$('#rdSvc');sel.replaceChildren(...(C.services||[]).map(s=>h('option',{text:s.title})),h('option',{text:'Diğer / emin değilim'}));
  const d=$('#randevu').date;const t=new Date();d.min=t.toISOString().slice(0,10);
  $('#randevu').addEventListener('submit',e=>{e.preventDefault();const f=e.target,m=$('#rdMsg');m.className='msg';
    if(!f.name.value.trim()||!f.phone.value.trim()||!f.car.value.trim()){m.textContent='Lütfen ad, telefon ve araç bilgisini doldurun.';m.classList.add('err');return}
    let date='';if(f.date.value){const [y,mo,da]=f.date.value.split('-');date=da+'.'+mo+'.'+y}
    const txt='Merhaba, randevu almak istiyorum.\nAd: '+f.name.value.trim()+'\nTelefon: '+f.phone.value.trim()+'\nAraç: '+f.car.value.trim()+'\nHizmet: '+f.svc.value+(date?'\nTercih: '+date+' '+f.time.value:'')+(f.note.value.trim()?'\nNot: '+f.note.value.trim():'');
    const a=h('a',{href:wa(txt),target:'_blank',rel:'noopener'});document.body.append(a);a.click();a.remove();
    m.textContent='WhatsApp açılıyor. Mesajı gönderdiğinizde randevu talebiniz bize ulaşır.';m.classList.add('ok')});
}
function contact(){
  facts($('#cfacts'),true);
  const map=$('#map'),u=C.site.mapsEmbed;
  map.replaceChildren(h('a',{class:'btn line',href:safeUrl(C.site.mapsUrl),target:'_blank',rel:'noopener',text:'Haritada aç'}));
  if(/^https:\/\/(www\.)?google\.[a-z.]+\/maps/.test(u||'')){const f=h('iframe',{src:u,title:'Oscar Garage konumu, Google Haritalar',loading:'lazy',referrerpolicy:'no-referrer-when-downgrade',allowfullscreen:true});map.replaceChildren(f)}
}
function jsonld(){
  const s=C.site,ld=PAGE==='ppf'?{'@context':'https://schema.org','@type':'FAQPage',mainEntity:(C.ppf.faq||[]).map(f=>({'@type':'Question',name:f.q,acceptedAnswer:{'@type':'Answer',text:f.a}}))}:
    {'@context':'https://schema.org','@type':'AutoBodyShop',name:s.name,description:s.seoDescription,telephone:'+'+String(s.whatsapp).replace(/\D/g,''),email:s.email,url:'https://'+String(s.web||'').replace(/^https?:\/\//,''),image:location.origin+'/assets/intro/v1.jpg',
     address:{'@type':'PostalAddress',streetAddress:'Sümer, İzmir Blv. No:26',addressLocality:'Merkezefendi',addressRegion:'Denizli',postalCode:'20100',addressCountry:'TR'},
     openingHours:'Mo-Sa 08:30-18:30',sameAs:[s.instagram].filter(Boolean)};
  const sc=document.createElement('script');sc.type='application/ld+json';sc.textContent=JSON.stringify(ld).replace(/</g,'\\u003c');document.head.append(sc);
}
function home(){
  facts($('#facts'),false);
  $('#why').replaceChildren(...(C.why||[]).map(w=>h('div',null,h('b',{text:w.title}),h('p',{text:w.text}))));
  $('#svc').replaceChildren(...(C.services||[]).map(s=>h('article',{class:'card',id:'hizmet-'+String(s.id||'').replace(/[^a-z0-9-]/gi,'')},
    h('div',{class:'ic',html:svg(s.icon,24)}),h('h3',{text:s.title}),h('p',{text:s.short}),
    s.body?h('details',null,h('summary',{text:'Detaylar'}),h('p',{text:s.body})):null,
    s.price?h('p',{class:'price',text:s.price}):null,
    h('a',{class:'btn wa',href:wa('Merhaba, "'+s.title+'" hizmeti için fiyat almak istiyorum. Aracım: '),target:'_blank',rel:'noopener',text:'Fiyat sor'}))));
  $('#protects').replaceChildren(...(C.ppf.protects||[]).map(p=>h('li',{text:p})));
  layers($('#layers'));products($('#prods'));
  const w=C.warranty||{};if(w.img)$('#warrImg').src=imgSrc(w.img);else $('#warrImg').hidden=true;
  mascot();forms();contact();loadSiteReviews();
  document.addEventListener('click',e=>{const z=e.target.closest('[data-zoom]');if(z)lightbox(z.dataset.zoom,z.alt)});
  const fl=$('#waFloat'),stg=$('#stage');if(stg&&'IntersectionObserver'in window){new IntersectionObserver(([en])=>fl.classList.toggle('hide',en.isIntersecting),{threshold:.15}).observe(stg)}else fl.classList.remove('hide');
}
function ppfPage(){
  $('#protects').replaceChildren(...(C.ppf.protects||[]).map(p=>h('li',{text:p})));
  layers($('#layers'));
  $('#steps').replaceChildren(...(C.ppf.steps||[]).map(s=>h('li',null,h('b',{text:s.title}),h('p',{text:s.text}))));
  $('#care').replaceChildren(...(C.ppf.care||[]).map(c=>h('li',{text:c})));
  $('#faq').replaceChildren(...(C.ppf.faq||[]).map((f,i)=>h('details',{open:i===0},h('summary',{text:f.q}),h('p',{text:f.a}))));
  products($('#prods'));facts($('#cfacts'),false);
  document.addEventListener('click',e=>{const z=e.target.closest('[data-zoom]');if(z)lightbox(z.dataset.zoom,z.alt)});
  $('#waFloat').classList.remove('hide');
}
const mb=$('#menuBtn');if(mb)mb.addEventListener('click',()=>{const o=$('#menu').classList.toggle('open');mb.setAttribute('aria-expanded',String(o))});
document.querySelectorAll('#menu a').forEach(a=>a.addEventListener('click',()=>{$('#menu').classList.remove('open');mb&&mb.setAttribute('aria-expanded','false')}));
load().then(c=>{C=c;window.OG_CONTENT=c;dispatchEvent(new CustomEvent('og:content',{detail:c}));bind();(PAGE==='ppf'?ppfPage:home)();jsonld()})
  .catch(()=>{const m=document.createElement('p');m.className='wrap empty';m.textContent='İçerik yüklenemedi. Sayfayı yenileyin.';document.querySelector('main').prepend(m)});
}
