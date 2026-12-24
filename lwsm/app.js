(()=>{
const $=id=>document.getElementById(id);
const KM='lwsm.memos',KC='lwsm.cur';
const ed=$('ed'),pv=$('pv'),sw=$('bSw'),bg=$('bg'),bar=$('bar'),box=$('content');
const dF=$('dFind'),kw=$('kw'),rp=$('rp'),all=$('all'),cs=$('cs'),rx=$('rx'),st=$('st');
const dS=$('dSet'),fsr=$('fs');
/* Build label at the bottom of Settings. Raise it together with the cache version in sw.js ('lwsm-vNN') on every release; the date is the day the build was made. */
const BUILD='89 · 2026-12-24';$('build').textContent='Build '+BUILD;
const hitBox=$('hit'),clearHit=()=>{hitBox.textContent='';hit=null};
const dDis=$('dDis'),dGr=$('dGrep'),dD=$('dData'),dG=$('dTags'),gc=$('gc'),gs=$('gs'),gi=$('gi'),dM=$('dMng'),mg=$('mg'),dR=$('dRest'),tl=$('tl');
const dT=$('dTitle'),ti=$('ti'),tt=$('ttl');
const dL=$('dList'),fl=$('fl'),ul=$('ul');
let ly=0,barOff=false,noHideUntil=0,syncOn=false,hit=null,memos=[],cur,tagSel=new Set(),rest=null,preview=true,timer,sel=0,view=[];
/* Damaged storage must not stop the app: a value that is not a list, or entries that are not memos, are left out. The raw text is kept once, under lwsm.memos.damaged. */
{let raw=null,bad=false;try{raw=localStorage.getItem(KM);memos=JSON.parse(raw||'[]')}catch(e){memos=[];bad=raw!=null&&raw!==''}
  if(!Array.isArray(memos)){memos=[];bad=true}
  const good=memos.filter(m=>m&&typeof m==='object'&&m.id!=null&&typeof m.text==='string');if(good.length!==memos.length)bad=true;memos=good;
  for(const m of memos)if(!Number.isFinite(m.edited))m.edited=Number.isFinite(m.updated)?m.updated:Date.now();   /* data from before 'edited' existed */
  if(bad){try{if(localStorage.getItem(KM+'.damaged')===null)localStorage.setItem(KM+'.damaged',raw||'')}catch(e){}}}
/* Remember the tag filter (Settings, off by default): the selected tags are saved whenever they change, and restored when the app opens.
   Tags that no longer exist are dropped by the first drawFlt. */
const FKK='lwsm.fltkeep',FK='lwsm.flt';let fltKeep=false,fltSaved='';
try{fltKeep=localStorage.getItem(FKK)==='1';if(fltKeep){const a=JSON.parse(localStorage.getItem(FK)||'[]');
  if(Array.isArray(a))a.filter(x=>typeof x==='string'&&x&&x.length<=100).slice(0,50).forEach(x=>tagSel.add(x.toLowerCase()));fltSaved=JSON.stringify([...tagSel])}}catch(e){}
const saveFlt=()=>{if(!fltKeep)return;const s=JSON.stringify([...tagSel]);if(s===fltSaved)return;fltSaved=s;try{localStorage.setItem(FK,s)}catch(e){}};   /* only when it changed */

/* Two times per memo: 'updated' = last used (opened, left, saved; it orders the list) and 'edited' = last edited (the text really changed, or tags, name or background were changed; opening does not count).
   Restore > Merge compares 'edited'. A memo that has no 'edited' (older data, older backups) is taken to have been edited when it was last updated. */
const newMemo=()=>{const t=Date.now();return{id:crypto.randomUUID?crypto.randomUUID():t+'-'+Math.random().toString(36).slice(2),text:'',bg:'',updated:t,edited:t}};
const editedOf=m=>Number.isFinite(m.edited)?m.edited:m.updated;
let baseText='';   /* the text of the current memo as it was when it was opened / last saved: save() compares with it to see whether it was edited */
const strip=l=>l.replace(/<[^>]*>/g,'').replace(/^[\s#>*\-+`_~|=]+/,'').trim();
const title=t=>{const n=t.length;for(let p=0;p<=n;){let e=t.indexOf('\n',p);if(e<0)e=n;const s=strip(t.slice(p,Math.min(e,p+20000)));if(s)return s.slice(0,80);p=e+1}return''};  /* reads only up to the first line with visible text (no full split) */
const ttl=m=>m.name||title(m.text);
const BASE='Light Weight Simple Memo';
const setTitle=()=>{const t=cur&&ttl(cur);const lab=(preview?'👁️':'✏️')+' ';document.title=lab+(t?t+' - '+BASE:BASE);const h=$('ttl');h.textContent=t||'Untitled';h.title=t?t+'\n(Double-click or Alt+R to rename)':'';h.style.opacity=t?'':'.5';
  const g=$('tgs'),tg=(cur&&cur.tags)||[];g.textContent=tg.map(x=>'#'+x).join(' ');g.title=tg.length?'Tags: '+tg.join(', ')+' (click to edit)':'';drawFlt()};
const isHtml=t=>/^\s*<(!doctype|html|head|body|[a-z][\w-]*)[\s>\/]/i.test(t);
const fg=c=>{const n=parseInt(c.slice(1),16);return((n>>16)*299+(n>>8&255)*587+(n&255)*114)/1000>150?'#111':'#f2f2f2'};
const esc=t=>t.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));

const persist=()=>{try{localStorage.setItem(KM,JSON.stringify(memos));localStorage.setItem(KC,cur.id)}catch(e){alert('Storage is full or unavailable.')}};
const touch=()=>{cur.edited=Date.now()};   /* tags, name or background changed */
const save=()=>{clearTimeout(timer);if(!title(cur.text))return false;const now=Date.now();cur.updated=now;if(cur.text!==baseText){cur.edited=now;baseText=cur.text}if(!memos.includes(cur)){const i=memos.findIndex(m=>m.id===cur.id);i<0?memos.push(cur):memos[i]=cur}persist();return true};
const changed=()=>{cur.text=ed.value;clearHit();setTitle();clearTimeout(timer);timer=setTimeout(save,400)};

const YT=['www.youtube.com','youtube.com','www.youtube-nocookie.com','youtube-nocookie.com'];
/* CodePen embed (iframe code): https://codepen.io/[editor/]<user>/embed/[preview/]<id>[?default-tab=..&theme-id=..&editable=true]. Only that address form is accepted (editor/ = CodePen 2.0, whose ids are UUIDs).
   The frame is rebuilt: nothing is copied from the pasted tag except the title and the height (100-1000 px, default 300). */
const codepenFrame=(e,u,d)=>{
  if(!u||u.protocol!=='https:'||!['codepen.io','www.codepen.io'].includes(u.hostname)||u.username||u.password||u.port)return null;
  const m=/^(\/editor)?\/([A-Za-z0-9_-]{1,60})\/embed\/(preview\/)?([A-Za-z0-9-]{3,40})\/?$/.exec(u.pathname);if(!m)return null;
  const q=new URL('https://codepen.io'+(m[1]||'')+'/'+m[2]+'/embed/'+(m[3]||'')+m[4]);
  const tab=u.searchParams.get('default-tab');if(tab&&/^(?:html|css|js|result)(?:,(?:html|css|js|result)){0,3}$/.test(tab))q.searchParams.set('default-tab',tab);
  const th=u.searchParams.get('theme-id');if(th&&/^[\w-]{1,20}$/.test(th))q.searchParams.set('theme-id',th);
  if(u.searchParams.get('editable')==='true')q.searchParams.set('editable','true');
  const hs=e.getAttribute('height')||'';let h=/^\s*\d+(?:px)?\s*$/.test(hs)?parseInt(hs,10):300;h=Math.max(100,Math.min(1000,h));
  const n=d.createElement('iframe');n.src=q.href;
  n.title=(e.getAttribute('title')||'CodePen embed').slice(0,100);
  n.setAttribute('loading','lazy');n.setAttribute('referrerpolicy','strict-origin-when-cross-origin');
  n.setAttribute('sandbox','allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms allow-modals');   /* no top navigation */
  n.setAttribute('data-embed','codepen');n.setAttribute('style','height:'+h+'px');
  return n};

/* Google Maps embed (the iframe code of "Share > Embed a map" and of My Maps "Embed on my site"):
     https://www.google.com/maps/embed?pb=<value>
     https://www.google.com/maps/d/embed?mid=<id>[&hl=..&ehbc=..&ll=..&z=..]   (also .../maps/d/u/0/embed?mid=...)
   Only these addresses are accepted and the frame is rebuilt: from the pasted tag only the validated address, the title and the height (150-1000 px, default 450) are used. */
/* draw.io viewer (iframe code of draw.io: Share > Embed > Iframe): https://viewer.diagrams.net/?<options>#<what to show>. Only that host is accepted, and only two kinds of '#...' part:
   #R<data>  = the diagram itself, packed into the address (it is not sent to any server) ("Include a copy of my diagram");
   #W<id>/<id>!<number> = a file in OneDrive (the viewer asks for a sign-in when the file needs one).
   Any other kind (#U<address>, #G, #H ...) is refused. The frame is rebuilt: of the options only the ones the viewer's embed code uses are kept, and of the pasted tag only the title and the height
   (from the height attribute or the style, 100-1000 px, default 300). The width is always the width of the memo. */
const DIO_OPT=[['tags',v=>v.length<=200&&/^[\w\s{}\[\]",:.-]*$/.test(v)],['lightbox',v=>/^[01]$/.test(v)],['highlight',v=>/^[0-9A-Fa-f]{6}$/.test(v)],['edit',v=>v==='_blank'],['layers',v=>/^[01]$/.test(v)],['nav',v=>/^[01]$/.test(v)],
  ['page-id',v=>/^[\w-]{1,40}$/.test(v)],['dark',v=>/^(?:auto|0|1)$/.test(v)],['page',v=>/^\d{1,4}$/.test(v)]];
const DIO_MAX=65536;
const drawioFrame=(e,u,d)=>{
  if(!u||u.protocol!=='https:'||u.hostname!=='viewer.diagrams.net'||u.username||u.password||u.port||u.pathname!=='/')return null;
  const h=u.hash;
  const okR=/^#R[A-Za-z0-9+\/=%_-]+$/.test(h)&&h.length<=DIO_MAX+2&&!/%(?![0-9A-Fa-f]{2})/.test(h);
  const okW=/^#W[0-9A-Fa-f]{8,32}(?:%2F|%2f|\/)[0-9A-Fa-f]{8,32}(?:!|%21)\d{1,12}$/.test(h);
  if(!okR&&!okW)return null;
  const q=new URL('https://viewer.diagrams.net/');
  for(const [k,ok] of DIO_OPT){const v=u.searchParams.get(k);if(v!==null&&ok(v))q.searchParams.set(k,v)}
  const hs=e.getAttribute('height')||'',st=/(?:^|;)\s*height\s*:\s*(\d{1,4})px\s*(?:;|$)/i.exec(e.getAttribute('style')||'');
  let ht=/^\s*\d+(?:px)?\s*$/.test(hs)?parseInt(hs,10):(st?parseInt(st[1],10):300);ht=Math.max(100,Math.min(1000,ht));
  const n=d.createElement('iframe');n.src=q.href+h;
  n.title=(e.getAttribute('title')||'draw.io diagram').slice(0,100);
  n.setAttribute('loading','lazy');n.setAttribute('referrerpolicy','strict-origin-when-cross-origin');n.setAttribute('allowfullscreen','');
  n.setAttribute('sandbox','allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms allow-modals');   /* no top navigation */
  n.setAttribute('data-embed','drawio');n.setAttribute('style','height:'+ht+'px');
  return n};
/* Google Sheets published to the web (File > Share > Publish to web > Embed): a table (.../pubhtml) or a chart (.../pubchart). Both are public pages that need no sign-in.
   https://docs.google.com/spreadsheets/d/e/2PACX-<id>/pubhtml?gid=0&single=true&widget=true&headers=false
   https://docs.google.com/spreadsheets/d/e/2PACX-<id>/pubchart?oid=<number>&format=interactive
   Only those two addresses are accepted (not the edit / share address of a sheet, not output=csv and the like); of the options only the known ones with a valid value are kept, in a fixed order;
   of the pasted tag only the title and the height are used (height attribute or style, 100-1000 px; default 400 for a table and 371 for a chart). The width is always the width of the memo. */
const SHEET_OPT={pubhtml:[['gid',v=>/^\d{1,12}$/.test(v)],['single',v=>/^(?:true|false)$/.test(v)],['widget',v=>/^(?:true|false)$/.test(v)],['headers',v=>/^(?:true|false)$/.test(v)],['chrome',v=>/^(?:true|false)$/.test(v)],
    ['range',v=>/^[A-Za-z]{1,3}\d{1,7}(?::[A-Za-z]{1,3}\d{1,7})?$/.test(v)],['rm',v=>v==='minimal']],
  pubchart:[['oid',v=>/^\d{1,12}$/.test(v)],['format',v=>/^(?:interactive|image)$/.test(v)]]};
const sheetsFrame=(e,u,d)=>{
  if(!u||u.protocol!=='https:'||u.hostname!=='docs.google.com'||u.username||u.password||u.port)return null;
  const m=/^\/spreadsheets\/d\/e\/(2PACX-[\w-]{20,200})\/(pubhtml|pubchart)$/.exec(u.pathname);if(!m)return null;
  const kind=m[2],q=new URL('https://docs.google.com/spreadsheets/d/e/'+m[1]+'/'+kind);
  for(const [k,ok] of SHEET_OPT[kind]){const v=u.searchParams.get(k);if(v!==null&&ok(v))q.searchParams.set(k,v)}
  if(kind==='pubchart'&&!q.searchParams.has('oid'))return null;                      /* a chart needs its number */
  const hs=e.getAttribute('height')||'',st=/(?:^|;)\s*height\s*:\s*(\d{1,4})px\s*(?:;|$)/i.exec(e.getAttribute('style')||'');
  let ht=/^\s*\d+(?:px)?\s*$/.test(hs)?parseInt(hs,10):(st?parseInt(st[1],10):(kind==='pubchart'?371:400));ht=Math.max(100,Math.min(1000,ht));
  const n=d.createElement('iframe');n.src=q.href;
  n.title=(e.getAttribute('title')||(kind==='pubchart'?'Google Sheets chart':'Google Sheets')).slice(0,100);
  n.setAttribute('loading','lazy');n.setAttribute('referrerpolicy','strict-origin-when-cross-origin');
  n.setAttribute('sandbox','allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms allow-modals');   /* no top navigation */
  n.setAttribute('data-embed','gsheet');n.setAttribute('style','height:'+ht+'px');
  return n};
const mapsFrame=(e,u,d)=>{
  if(!u||u.protocol!=='https:'||!['www.google.com','google.com'].includes(u.hostname)||u.username||u.password||u.port)return null;
  let src;
  if(u.pathname==='/maps/embed'){                                                   /* the value is kept exactly as it is (URLSearchParams would re-encode it) */
    const m=/^\?pb=([A-Za-z0-9!%_.~-]{10,2000})$/.exec(u.search);if(!m)return null;
    let dec;try{dec=decodeURIComponent(m[1])}catch(x){return null}
    if(/[\s"'<>`\\\x00-\x1f\x7f]/.test(dec))return null;                         /* what the value means once decoded: no space, quote, angle bracket, backslash or control character */
    src='https://www.google.com/maps/embed?pb='+m[1]}
  else if(/^\/maps\/d\/(?:u\/\d{1,2}\/)?embed$/.test(u.pathname)){                  /* with or without the account part ("Embed on my site" gives /maps/d/u/0/embed); the frame is rebuilt without it */
    const p=u.searchParams,mid=p.get('mid');if(!mid||!/^[A-Za-z0-9_-]{10,80}$/.test(mid))return null;
    const q=new URL('https://www.google.com/maps/d/embed');q.searchParams.set('mid',mid);
    const hl=p.get('hl');if(hl&&/^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,4})?$/.test(hl))q.searchParams.set('hl',hl);
    const eh=p.get('ehbc');if(eh&&/^[0-9A-Fa-f]{6}$/.test(eh))q.searchParams.set('ehbc',eh);
    const ll=p.get('ll');if(ll&&/^-?\d{1,3}(?:\.\d{1,12})?,-?\d{1,3}(?:\.\d{1,12})?$/.test(ll))q.searchParams.set('ll',ll);
    const z=p.get('z');if(z&&/^\d{1,2}$/.test(z))q.searchParams.set('z',z);
    src=q.href}
  else return null;
  const hs=e.getAttribute('height')||'';let h=/^\s*\d+(?:px)?\s*$/.test(hs)?parseInt(hs,10):450;h=Math.max(150,Math.min(1000,h));
  const n=d.createElement('iframe');n.src=src;
  n.title=(e.getAttribute('title')||'Google Map').slice(0,100);
  n.setAttribute('loading','lazy');n.setAttribute('referrerpolicy','strict-origin-when-cross-origin');n.setAttribute('allowfullscreen','');
  n.setAttribute('sandbox','allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox');      /* no top navigation, no forms */
  n.setAttribute('data-embed','gmap');n.setAttribute('style','height:'+h+'px');
  return n};
/* Link / image addresses. Browsers ignore tabs, newlines and control characters inside a URL, so the address is normalised first;
   then script-type schemes are refused (any other scheme, e.g. obsidian://, mailto:, https:, still works). data:image/... is allowed for pictures only. */
const BAD_SCHEMES=['javascript','vbscript','data','blob','file'];
const schemeOf=v=>{const m=/^([a-z][a-z0-9+.\-]*):/i.exec(String(v).replace(/[\u0000-\u0020\u007f-\u009f\u00ad\u200b-\u200f\u2028\u2029\ufeff]/g,''));return m?m[1].toLowerCase():''};
const okImgData=v=>/^data:image\/(png|jpe?g|gif|webp|avif|bmp|svg\+xml)[;,]/i.test(String(v).replace(/[\u0000-\u0020]/g,''));
const urlBlocked=(v,img)=>{const sc=schemeOf(v);return BAD_SCHEMES.includes(sc)&&!(img&&sc==='data'&&okImgData(v))};
const URL_ATTRS=/^(href|src|xlink:href|action|formaction|poster|background|data|longdesc|cite)$/;
/* draw.io SVG with "edit on click": such a diagram carries an onclick that opens viewer.diagrams.net and sends the diagram to it.
   That script is NEVER run (onclick stays removed, and the CSP forbids inline handlers). Instead only the viewer's address is read from it,
   checked strictly (https, host viewer.diagrams.net, client=1, harmless parameters), and the app itself opens the viewer when the diagram is clicked. */
const DIO='https://viewer.diagrams.net';
const drawioUrl=u=>{try{const x=new URL(String(u).replace(/&amp;/g,'&'));if(x.protocol!=='https:'||x.host!=='viewer.diagrams.net'||x.username||x.password)return'';
  const p=x.searchParams,ed=p.get('edit')||'_blank',pg=p.get('page')||'1';
  if(p.get('client')!=='1'||!/^[A-Za-z0-9_]{1,20}$/.test(ed)||!/^\d{1,4}$/.test(pg))return'';
  return DIO+'/?client=1&page='+pg+'&edit='+ed}catch(e){return''}};
let dioWin=null,dioXml='';
const openDrawio=sv=>{const url=drawioUrl(sv.getAttribute('data-drawio-viewer')||''),raw=sv.getAttribute('content')||'';
  if(!url||!raw||raw.length>2e6)return;
  let xml;try{xml=decodeURIComponent(raw)}catch(x){xml=raw}
  if(dioWin&&!dioWin.closed&&dioXml===xml){dioWin.focus();return}
  const win=window.open(url,'_blank');if(!win)return;dioWin=win;dioXml=xml;      /* no "noopener": the viewer answers its opener */
  const onMsg=ev=>{if(ev.source!==win||ev.origin!==DIO||ev.data!=='ready')return;win.postMessage(xml,DIO);removeEventListener('message',onMsg)};
  addEventListener('message',onMsg);setTimeout(()=>removeEventListener('message',onMsg),60000)};
/* Inline style="" attributes: only harmless properties are kept. Everything else (position, top/left, z-index, transform, filter, mask, animation, content,
   custom properties ...) and every value that could load something (url() other than a #fragment or a data:image, image-set(), expression() ...) is dropped.
   position:fixed and the like could otherwise cover the whole app with a fake screen. Declarations that were dropped are listed in the console. */
const STYLE_OK=new RegExp('^(?:'+[
 'color','opacity','visibility','display','overflow(?:-[xy])?','text-overflow','box-sizing',
 'background(?:-(?:color|image|position(?:-[xy])?|size|repeat|clip|origin|attachment))?',
 '(?:min-|max-)?(?:width|height)','aspect-ratio','(?:margin|padding)(?:-(?:top|right|bottom|left))?','(?:row-|column-)?gap',
 'border(?:-(?:top|right|bottom|left))?(?:-(?:width|style|color))?','border-(?:collapse|spacing)','border-radius','border-(?:top|bottom)-(?:left|right)-radius',
 'box-shadow','text-shadow','font(?:-(?:family|size|style|weight|variant|stretch))?','line-height','letter-spacing','word-spacing',
 'text-(?:align|align-last|decoration|decoration-(?:line|color|style|thickness)|indent|transform|underline-offset|wrap)',
 'vertical-align','white-space','word-break','word-wrap','overflow-wrap','hyphens','tab-size','direction','unicode-bidi','writing-mode','text-orientation',
 'list-style(?:-(?:type|position))?',
 'flex(?:-(?:direction|wrap|flow|grow|shrink|basis))?','justify-(?:content|items|self)','align-(?:items|content|self)','place-(?:items|content|self)','order','float','clear','shape-(?:outside|margin|image-threshold)',
 'grid(?:-(?:template(?:-(?:columns|rows|areas))?|column(?:-(?:start|end))?|row(?:-(?:start|end))?|auto-(?:columns|rows|flow)|area|gap))?',
 'table-layout','caption-side','empty-cells','object-fit','object-position','cursor','pointer-events','color-scheme',
 'fill','fill-opacity','fill-rule','stroke(?:-(?:width|opacity|dasharray|dashoffset|linecap|linejoin|miterlimit))?','stop-color','stop-opacity','text-anchor','dominant-baseline','alignment-baseline','vector-effect','shape-rendering'
].join('|')+')$');
const styleValueOk=v=>{const x=v.replace(/\/\*[\s\S]*?\*\//g,'').toLowerCase();
  if(x.length>1500||/\\/.test(x))return false;
  if(/expression\s*\(|javascript:|vbscript:|@import|-moz-binding|behavior\s*:|image-set\s*\(|element\s*\(|paint\s*\(|cross-fade\s*\(/.test(x))return false;
  const u=/url\s*\(\s*['"]?\s*([^)'"]*)/g;let m;
  while((m=u.exec(x))){const t=m[1].trim();if(t[0]!=='#'&&!/^data:image\/(png|jpe?g|gif|webp|avif|bmp|svg\+xml)[;,]/.test(t))return false}
  return true};
const splitDecls=s=>{const out=[];let cur='',q='',d=0;
  for(const ch of s.replace(/\/\*[\s\S]*?\*\//g,'')){
    if(q){cur+=ch;if(ch===q)q='';continue}
    if(ch==='"'||ch==="'"){q=ch;cur+=ch;continue}
    if(ch==='(')d++;else if(ch===')')d=Math.max(0,d-1);
    if(ch===';'&&d===0){out.push(cur);cur=''}else cur+=ch}
  out.push(cur);return out.map(x=>x.trim()).filter(Boolean)};
const styleDrops=[];
const safeStyle=v=>{const keep=[];
  for(const d of splitDecls(String(v))){const i=d.indexOf(':');
    if(i>0){const p=d.slice(0,i).trim().toLowerCase(),val=d.slice(i+1).trim();
      if(STYLE_OK.test(p)&&val&&styleValueOk(val)){keep.push(p+':'+val);continue}}
    styleDrops.push(d)}
  return keep.join(';')};
const clean=h=>{styleDrops.length=0;const d=new DOMParser().parseFromString(h,'text/html');
  d.querySelectorAll('script,style,iframe,object,embed,link,meta,base,form,animate,set,animatemotion,animateMotion,animatetransform,animateTransform').forEach(e=>{
    if(e.tagName==='IFRAME'){let u;try{u=new URL(e.getAttribute('src')||'','https://invalid.example/')}catch(x){}
      if(u&&u.protocol==='https:'&&YT.includes(u.hostname)&&/^\/embed\/[\w-]+\/?$/.test(u.pathname)&&!u.username&&!u.password){
        u.hostname='www.youtube-nocookie.com';const n=d.createElement('iframe');n.src=u.href;
        n.title=(e.getAttribute('title')||'YouTube video player').slice(0,100);
        n.setAttribute('allowfullscreen','');n.setAttribute('loading','lazy');n.setAttribute('referrerpolicy','strict-origin-when-cross-origin');
        n.setAttribute('allow','encrypted-media; picture-in-picture');
        n.setAttribute('sandbox','allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox');
        e.replaceWith(n);return}
      const cp=codepenFrame(e,u,d);if(cp){e.replaceWith(cp);return}
      const gm=mapsFrame(e,u,d);if(gm){e.replaceWith(gm);return}
      const dw=drawioFrame(e,u,d);if(dw){e.replaceWith(dw);return}
      const gs=sheetsFrame(e,u,d);if(gs){e.replaceWith(gs);return}}
    e.remove()});
  const dio=new Map();
  d.body.querySelectorAll('svg').forEach(sv=>{const m=/window\.open\(\s*'(https:\/\/viewer\.diagrams\.net\/[^']*)'/.exec(sv.getAttribute('onclick')||'');const v=m&&drawioUrl(m[1]);if(v&&sv.hasAttribute('content'))dio.set(sv,v)});
  d.body.querySelectorAll('*').forEach(e=>{const img=['img','source','image'].includes(e.tagName.toLowerCase());
    [...e.attributes].forEach(a=>{const n=a.name.toLowerCase();
      if(n==='style'){const r=safeStyle(a.value);if(r)e.setAttribute('style',r);else e.removeAttribute('style');return}
      if(n.startsWith('on')||n.startsWith('data-drawio')||n==='ping'||(URL_ATTRS.test(n)&&urlBlocked(a.value,img))||(n==='srcset'&&a.value.split(',').some(c=>urlBlocked(c.trim().split(/\s+/)[0],true))))e.removeAttribute(a.name)});
    if(e.localName==='a'){const hv=e.getAttribute('href')||e.getAttribute('xlink:href')||'';if(hv&&!hv.startsWith('#')){e.setAttribute('target','_blank');e.setAttribute('rel','noopener noreferrer')}}});
  dio.forEach((v,sv)=>sv.setAttribute('data-drawio-viewer',v));
  if(styleDrops.length&&window.console&&console.info)console.info('LWSM: removed '+styleDrops.length+' unsafe style declaration(s):',[...new Set(styleDrops.map(x=>x.split(':')[0].trim().toLowerCase()))].join(', '));
  return d.body.innerHTML};
/* Fenced code blocks (``` and ~~~) get a slim bar with a Copy button at the right end. Indented code blocks and a <pre> written in HTML are left as they are.
   The renderer goes into the options of every parse call (marked.parser, used with scroll sync, does not take over what marked.use registers). */
const cbRenderer=window.marked?new marked.Renderer():null;
if(cbRenderer){const baseCode=cbRenderer.code.bind(cbRenderer),ea=s=>esc(s).replace(/"/g,'&quot;');
  cbRenderer.code=token=>{if(token.codeBlockStyle==='indented')return baseCode(token);
    /* The title (left of the bar) comes from the first word of the info string: "ruby" -> ruby;  "ruby:main.rb" (Qiita / Zenn style) -> main.rb, and the language stays ruby.
       Nothing after that first word is used. No info string: no title, only the button. */
    const word=((token.lang||'').match(/^\S*/)||[''])[0],ci=word.indexOf(':'),lang=ci<0?word:word.slice(0,ci),name=ci<0?'':word.slice(ci+1),title=(name||lang).slice(0,100);
    return '<div class="codeblock"><div class="cb-head">'+(title?'<span class="cb-title" title="'+ea(title)+'">'+esc(title)+'</span>':'')
      +'<button type="button" class="cb-copy" aria-label="Copy code" title="Copy code">Copy</button></div>'+baseCode(Object.assign({},token,{lang}))+'</div>\n'}}
/* with scroll sync on, every top-level Markdown block is preceded by a comment <!--s123--> holding its offset in the source */
const renderMd=t=>{if(!window.marked)return'<pre>'+esc(t)+'</pre>';const o={gfm:true,breaks:true,renderer:cbRenderer};
  if(!syncOn)return marked.parse(t,o);
  const src=t.replace(/\r\n|\r/g,'\n'),toks=marked.lexer(src,o);let pos=0,out='';
  for(const k of toks){const one=[k];one.links=toks.links;const h=marked.parser(one,o);let i=src.indexOf(k.raw,pos);if(i<0)i=pos;out+=(h?'<!--s'+i+'-->':'')+h;pos=i+k.raw.length}
  return out};
const render=t=>clean(isHtml(t)?t:renderMd(t));

const applyBg=()=>{const c=cur.bg;box.style.background=c;box.style.color=c?fg(c):'';box.style.setProperty('--link',c?fg(c):'');box.style.setProperty('--mbg',c||'');
  bg.value=c||(matchMedia('(prefers-color-scheme:dark)').matches?'#222831':'#eeeeee')};
const setMode=(p,focus)=>{preview=p;document.body.dataset.mode=p?'preview':'edit';setTitle();if(p){pv.innerHTML=render(cur.text);olBuild();decorateHeadings()}else olUpdate();sw.dataset.mode=p?'preview':'edit';const sl=p?'Switch to edit (Enter / Alt+Enter)':'Switch to preview (Alt+Enter)';sw.title=sl;sw.setAttribute('aria-label',sl);ed.hidden=p;pv.hidden=!p;olUpdate();barOff=false;bar.classList.remove('hide');if(!p&&focus&&!coarse)ed.focus();if(p){clearHit();pv.focus({preventScroll:true})}};
const load=(m,p)=>{cur=m;baseText=m.text;clearHit();setTitle();ed.value=m.text;applyBg();ed.hidden=pv.hidden=false;ed.scrollTop=pv.scrollTop=0;ly=0;setMode(p);try{localStorage.setItem(KC,m.id)}catch(e){}};
const pool=()=>memos.filter(m=>[...tagSel].every(k=>hasTag(m,k)));
/* Switching memos (the < > buttons, Alt+[ / Alt+], the swipe in the preview) goes through the memos in order of last edit, newest first: 'next' is down the list, towards the older ones.
   Memos with the same edit time keep their original order. Opening a memo does not change 'edited', so the order does not shuffle while you switch; editing a memo puts it first.
   The setting 'Switch memos in order of last edit' (on by default) turns this off: then the original order of the memos is used, as before. */
const LRK='lwsm.rotedit';let rotEdit=true;try{rotEdit=localStorage.getItem(LRK)!=='0'}catch(e){}
const rotPool=()=>{const p=pool();return rotEdit?p.map((m,i)=>[m,i]).sort((a,b)=>editedOf(b[0])-editedOf(a[0])||a[1]-b[1]).map(x=>x[0]):p};
const canRotate=()=>{const p=pool();return p.length>1||(p.length===1&&p[0].id!==cur.id)};
const rotate=d=>{save();const p=rotPool();
  if(tagSel.size){if(!p.length){say('No memos match the tag filter',1800);return}if(p.length===1&&p[0].id===cur.id){say('Only this memo matches the tag filter',1800);return}}
  if(!p.length)return;const i=p.findIndex(m=>m.id===cur.id);
  const n=p[i<0?(d>0?0:p.length-1):(i+d+p.length)%p.length];
  if(n.id===cur.id)return;n.updated=Date.now();load(n,!title(cur.text)||preview);persist()};  /* leaving an empty new memo -> open the next one in preview */
const doNew=()=>{save();load(newMemo(),false);ed.focus()};

/* import / export */
const fi=document.createElement('input');fi.type='file';fi.accept='.md,.markdown,.txt,.html,.htm,.json,text/*';
fi.multiple=true;
const importFile=async f=>{
  if(/\.json$/i.test(f.name)){const p=parseBackup(await f.text());if(!p){alert('This is not a valid LWSM backup file: '+f.name);return}startRestore(p);return}
  if(!/\.(md|markdown|txt|html?)$/i.test(f.name)&&!(f.type||'').startsWith('text/')){alert('Only Markdown, HTML, and text files can be opened: '+f.name);return}
  const t=await f.text();
  if(!title(t)){alert('This file has no visible text, so it was not imported: '+f.name);return}
  save();const m=newMemo();m.text=t;m.name=f.name.replace(/\.[^.]+$/,'');cur=m;save();load(m,true)};
fi.onchange=async()=>{const fs=[...fi.files];fi.value='';for(const f of fs)await importFile(f)};
const doImport=()=>fi.click();
const doExport=()=>{if(!title(cur.text)){alert('Add some text before exporting.');return}save();
  const h=isHtml(cur.text),a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([cur.text],{type:h?'text/html':'text/markdown'}));
  a.download=ttl(cur).replace(/[\\/:*?"<>|]/g,'_').slice(0,50)+(h?'.html':'.md');a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};

/* find & replace */
const stat=t=>st.textContent=t;
const openFind=()=>{if(!preview){const s=ed.value.slice(ed.selectionStart,ed.selectionEnd);if(s&&!s.includes('\n'))kw.value=s}
  if(!dF.open)dF.show();kw.focus();kw.select()};
/* y position of a character offset inside the textarea (accounts for soft wraps) */
/* A hidden copy of the editor text (same width, font and wrapping) with a <span> around [i, i+len).
   The rest of that line is included too: where a line wraps also depends on what FOLLOWS the hit (a long URL moves to the next line as a whole),
   so a copy cut off at the hit would wrap differently from the real editor and the marker would land on the wrong line. */
const mirrorAt=(i,len)=>{const cs=getComputedStyle(ed),m=document.createElement('div'),t=ed.value;
  m.style.cssText='position:absolute;visibility:hidden;top:0;left:0;box-sizing:border-box;white-space:pre-wrap;overflow-wrap:break-word;-webkit-text-size-adjust:100%;text-size-adjust:100%;width:'+ed.clientWidth+'px';
  ['fontFamily','fontSize','fontWeight','lineHeight','letterSpacing','paddingLeft','paddingRight','tabSize'].forEach(p=>m.style[p]=cs[p]);
  let e=t.indexOf('\n',i+len);if(e<0||e-(i+len)>5000)e=Math.min(t.length,i+len+5000);
  const s=document.createElement('span');s.textContent=t.slice(i,i+len)||'\u200b';
  m.append(document.createTextNode(t.slice(0,i)),s,document.createTextNode(t.slice(i+len,e)));document.body.append(m);return{m,s,cs}};
/* y position of a character offset inside the textarea (accounts for soft wraps) */
const yOf=i=>{const {m,s,cs}=mirrorAt(i,1);const y=s.offsetTop+(parseFloat(cs.paddingTop)||0);m.remove();return y};
/* select the hit in the editor so it is highlighted, keep the dialog open, scroll the hit below the dialog */
/* yellow marker over the hit (stays until you type, click in the editor, or change memo / text size) */
const drawHit=(i,len)=>{hitBox.textContent='';const {m,s,cs}=mirrorAt(i,len);
  const mr=m.getBoundingClientRect(),pt=parseFloat(cs.paddingTop)||0;
  for(const r of (s.getClientRects?s.getClientRects():[])){const d=document.createElement('div');d.className='hit-rect';
    d.style.cssText='left:'+(r.left-mr.left-2)+'px;top:'+(r.top-mr.top+pt-1)+'px;width:'+(r.width+4)+'px;height:'+(r.height+2)+'px';hitBox.append(d)}
  m.remove();hitBox.style.transform='translateY('+(-ed.scrollTop)+'px)'};
const showHit=(i,len)=>{   /* no text selection: only the yellow marker; the hit is remembered for Replace */
  const db=dF.open?dF.getBoundingClientRect().bottom-ed.getBoundingClientRect().top:0;
  const vv=window.visualViewport,avail=Math.min(ed.clientHeight,(vv?vv.height:innerHeight)-ed.getBoundingClientRect().top);
  const want=Math.max(db+24,Math.min(Math.max(db+48,avail*.42),avail-120));
  if(!coarse){   /* cursor just before the keyword (PC only; no selection) */
    const af=document.activeElement,ks=kw.selectionStart,ke=kw.selectionEnd;
    ed.setSelectionRange(i,i);
    /* Safari moves the focus into the editor when its selection is set. While Find is open the focus must stay where it was (Keyword box, Replace box, a button),
       or Enter would no longer find the next match and Esc would not reach the panel. */
    if(dF.open&&af&&af!==ed&&af!==document.body&&af.focus){af.focus({preventScroll:true});if(af===kw)try{kw.setSelectionRange(ks,ke)}catch(e){}}}
  ed.scrollTop=Math.max(0,yOf(i)-want);drawHit(i,len);hit={i,len}};
/* ---- regular expressions + keyword history (shared by Find and Search all memos) ---- */
const reEsc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const mkRe=(k,isRe,csens)=>{const src=isRe?k:reEsc(k),fl=(csens?'':'i')+'gm',re=new RegExp(src,fl);   /* throws if the pattern is invalid */
  if(isRe&&new RegExp(src,fl.replace('g','')).test(''))throw new Error('empty');return re};
const reMsg=e=>e.message==='empty'?'This pattern can match empty text. Make it more specific.':'Invalid regular expression';
const HK='lwsm.hist';let hist=[];
try{hist=JSON.parse(localStorage.getItem(HK)||'[]').filter(h=>h&&typeof h.k==='string'&&h.k).slice(0,5)}catch(e){}
/* cur (Current memo) is only given by the full-text search; Find leaves it out. Entries that differ only in cur are different entries. */
const addHist=(k,re,cs,cur)=>{if(!k)return;re=!!re;cs=!!cs;const n={k,re,cs};if(typeof cur==='boolean')n.cur=cur;
  hist=[n,...hist.filter(h=>!(h.k===k&&h.re===re&&h.cs===cs&&(h.cur===true)===(cur===true)))].slice(0,5);try{localStorage.setItem(HK,JSON.stringify(hist))}catch(e){}};
const histUI=(inp,btn,ul,onPick,showCur)=>{let sel=-1;
  const draw=()=>{ul.textContent='';
    hist.forEach((h,i)=>{const li=document.createElement('li'),s=document.createElement('span');if(i===sel)li.className='on';s.className='hk';s.textContent=h.k;li.append(s);
      for(const [on,t,tip] of [[h.re,'.*','Regex'],[h.cs,'Aa','Case sensitive'],[showCur&&h.cur===true,'Cur','Current memo']])if(on){const b=document.createElement('span');b.className='hb';b.textContent=t;b.title=tip;li.append(b)}
      li.onmousedown=e=>e.preventDefault();li.onclick=()=>pick(i);ul.append(li)});
    const c=document.createElement('li');c.className='hc';c.textContent='Clear history';c.onmousedown=e=>e.preventDefault();
    c.onclick=()=>{hist=[];try{localStorage.removeItem(HK)}catch(e){}show(false)};ul.append(c)};
  const show=on=>{on=on&&hist.length>0;ul.hidden=!on;btn.setAttribute('aria-expanded',on);sel=-1;if(on)draw()};
  const pick=i=>{const h=hist[i];if(!h)return;onPick(h);show(false);inp.focus()};
  btn.onclick=()=>{show(ul.hidden);inp.focus()};
  inp.addEventListener('input',()=>show(false));
  inp.addEventListener('keydown',e=>{if(e.isComposing)return;const stop=()=>{e.preventDefault();e.stopImmediatePropagation()};
    if(e.altKey&&e.key==='ArrowDown'){stop();show(ul.hidden);return}
    if(ul.hidden)return;
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){stop();const n=hist.length;sel=sel<0?(e.key==='ArrowDown'?0:n-1):(sel+(e.key==='ArrowDown'?1:-1)+n)%n;draw()}
    else if(e.key==='Enter'&&sel>=0){stop();pick(sel)}
    else if(e.key==='Escape'){stop();show(false)}},true);
  return{close:()=>show(false)}};

const find=()=>{const k=kw.value;if(!k)return false;if(preview)setMode(false);
  let re;try{re=mkRe(k,rx.checked,cs.checked)}catch(e){stat(reMsg(e));clearHit();return false}
  fHist.close();addHist(k,rx.checked,cs.checked);
  const t=ed.value,from=hit?hit.i+hit.len:ed.selectionEnd,found=[];let m;
  while((m=re.exec(t))){if(!m[0].length){re.lastIndex++;continue}found.push([m.index,m[0].length]);if(found.length>=20000)break}
  if(!found.length){stat('Not found');clearHit();return false}
  const nx=found.find(a=>a[0]>=from)||found[0];
  showHit(nx[0],nx[1]);stat((found.indexOf(nx)+1)+' / '+found.length+(found.length>=20000?'+':''));return true};
const replace=()=>{const k=kw.value;if(!k)return;if(preview)setMode(false);const r=rp.value;
  let re;try{re=mkRe(k,rx.checked,cs.checked)}catch(e){stat(reMsg(e));return}
  /* The new text goes over [s,e) through the browser's editing command (insText), so Undo (Ctrl+Z) brings the old text back, in one step. The editor needs the
     focus for that. The focus and the scroll position are given back afterwards: Enter in the Replacement box must keep replacing, not type a line break into the memo. */
  const ins=(x,s,e)=>{const prev=document.activeElement,st=ed.scrollTop;ed.focus({preventScroll:true});ed.setSelectionRange(s,e);insText(x);ed.scrollTop=st;
    if(prev&&prev!==ed&&prev!==document.body&&typeof prev.focus==='function')prev.focus({preventScroll:true})};
  if(all.checked){const t=ed.value;let n=0,m;while((m=re.exec(t))){if(!m[0].length){re.lastIndex++;continue}n++}
    re.lastIndex=0;const v=rx.checked?t.replace(re,r):t.replace(re,()=>r);
    if(n>0&&v!==t){   /* only what differs goes through the editing command: a small Undo step, and the text does not jump */
      const mx=Math.min(t.length,v.length),hi=c=>c>=0xD800&&c<=0xDBFF,lo=c=>c>=0xDC00&&c<=0xDFFF;let p=0,q=0;
      while(p<mx&&t.charCodeAt(p)===v.charCodeAt(p))p++;
      while(q<mx-p&&t.charCodeAt(t.length-1-q)===v.charCodeAt(v.length-1-q))q++;
      if(p>0&&hi(t.charCodeAt(p-1)))p--;                                  /* never cut a surrogate pair in two */
      if(q>0&&lo(t.charCodeAt(t.length-q)))q--;
      ins(v.slice(p,v.length-q),p,t.length-q)}
    stat(n+' replaced');changed();return}
  if(hit){const t=ed.value,a=hit.i,sr=new RegExp(re.source,re.flags.replace('g','')+'y');sr.lastIndex=a;const m=sr.exec(t);
    if(m&&m.index===a&&m[0].length===hit.len){sr.lastIndex=a;
      const frag=rx.checked?(o=>o.slice(a,a+o.length-t.length+hit.len))(sr[Symbol.replace](t,r)):r;   /* $1, $2 ... work in regex mode */
      ins(frag,a,a+hit.len);changed()}}
  find()};

/* list */
const drawList=()=>{const q=fl.value.trim().toLowerCase();drawTagBar();
  view=memos.slice().sort((a,b)=>b.updated-a.updated).filter(m=>(!q||ttl(m).toLowerCase().includes(q))&&[...tagSel].every(k=>hasTag(m,k)));
  sel=Math.max(0,Math.min(sel,view.length-1));ul.innerHTML='';
  view.forEach((m,i)=>{const li=document.createElement('li');if(i===sel)li.className='on';
    li.innerHTML='<span><b></b><i></i></span><button tabindex="-1" aria-label="Delete memo">×</button>';
    li.firstChild.firstChild.textContent=ttl(m);li.firstChild.lastChild.textContent=(m.tags||[]).map(t=>'#'+t).join(' ');li.onclick=()=>openMemo(m);
    li.lastChild.onclick=e=>{e.stopPropagation();del(m)};ul.append(li)});
  const on=ul.querySelector('.on');if(on)on.scrollIntoView({block:'nearest'});
  const b=$('bDelAll');b.textContent=(tagSel.size||q)?'Delete '+view.length+' shown':'Delete all';b.disabled=!view.length};
/* On a touch device the Filter box keeps the focus but asks for no soft keyboard (inputmode=none, set before the dialog opens, so that not even the browser's own
   first focus brings it up); a tap on the box brings the keyboard. A hardware keyboard still types into it. */
const flNoKb=()=>{if(coarse)fl.setAttribute('inputmode','none')};
fl.addEventListener('click',()=>{if(fl.getAttribute('inputmode')!=='none')return;
  const a=fl.selectionStart,b=fl.selectionEnd;fl.removeAttribute('inputmode');fl.blur();fl.focus();try{fl.setSelectionRange(a,b)}catch(e){}});
const openList=()=>{save();fl.value='';sel=0;drawList();flNoKb();if(!dL.open)dL.showModal();fl.focus()};
const openMemo=m=>{save();m.updated=Date.now();load(m,true);persist();dL.close()};
const del=m=>{if(!confirm('Delete "'+(ttl(m)||'this memo')+'"?'))return;
  memos=memos.filter(x=>x.id!==m.id);
  if(cur.id===m.id){const n=memos.slice().sort((a,b)=>b.updated-a.updated)[0];n?load(n,true):load(newMemo(),false)}
  persist();drawList()};
const doDelete=()=>{if(!cur.text&&!memos.some(m=>m.id===cur.id))return;del(cur)};
const doDuplicate=()=>{if(!memos.some(m=>m.id===cur.id)){say('Only saved memos can be duplicated',1800);return}
  save();const root=ttl(cur).replace(/ \(\d+\)$/,''),re=new RegExp('^'+root.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?: \\((\\d+)\\))?$');
  let max=1;for(const x of memos){const r=re.exec(ttl(x));if(r)max=Math.max(max,r[1]?+r[1]:1)}
  const suf=' ('+(max+1)+')',name=root.slice(0,80-suf.length)+suf;
  const m=newMemo();m.text=cur.text;m.bg=cur.bg||'';m.name=name;if(cur.tags&&cur.tags.length)m.tags=cur.tags.slice();
  memos.push(m);load(m,preview);persist();say('Duplicated: '+name,2000)};
const delAll=()=>{const q=fl.value.trim(),filtered=!!(tagSel.size||q),t=filtered?view.slice():memos.slice();
  if(!t.length)return;
  const tg=[...tagSel].map(k=>'#'+((allTags().find(x=>x.t.toLowerCase()===k)||{t:k}).t)).join(' ');
  const msg=filtered?'Delete the '+t.length+' memo'+(t.length>1?'s':'')+' shown in the list'+(tg?' (tags: '+tg+')':'')+(q?' (filter: "'+q+'")':'')+'?':'Delete all '+memos.length+' memos?';
  if(!confirm(msg))return;
  const ids=new Set(t.map(m=>m.id));memos=memos.filter(m=>!ids.has(m.id));
  tagSel.clear();fl.value='';sel=0;drawFlt();
  if(ids.has(cur.id)||!memos.length){const n=memos.slice().sort((a,b)=>b.updated-a.updated)[0];n?load(n,true):load(newMemo(),false)}
  persist();drawList();say('Deleted '+t.length+' memo'+(t.length>1?'s':''),1800);   /* the memo list stays open, even when it is empty now */
  if(!memos.length){flNoKb();fl.focus()}};                                                      /* (the Delete button is disabled then) */

/* events */
ed.addEventListener('input',changed);
ed.addEventListener('focus',()=>{if(!ed.readOnly)document.body.classList.add('editing')});
/* leaving the editor (also when only the soft keyboard was closed): bring the header back and undo the page shift iOS leaves behind */
const leaveEdit=()=>{ed.readOnly=false;document.body.classList.remove('editing');if(!barOff)bar.classList.remove('hide');ly=ed.scrollTop;scrollTo(0,0);setTimeout(()=>scrollTo(0,0),80)};
ed.addEventListener('blur',leaveEdit);
/* detect that the soft keyboard was closed (iOS can close it while the textarea keeps focus) */
if(window.visualViewport){const vv=window.visualViewport;let base=0,kb=false,lw=innerWidth;
  const upd=()=>{if(!matchMedia('(pointer:coarse)').matches||vv.scale!==1)return;
    if(innerWidth!==lw){lw=innerWidth;base=0;kb=false}
    base=Math.max(base,vv.height);
    if(vv.height<base-120)kb=true;
    else if(kb){kb=false;if(document.activeElement===ed)ed.blur()}};
  vv.addEventListener('resize',upd);upd()}
ed.addEventListener('pointerdown',()=>{clearHit();if(ed.readOnly){ed.readOnly=false;ed.blur()}});
ed.addEventListener('scroll',()=>{hitBox.style.transform='translateY('+(-ed.scrollTop)+'px)'});
addEventListener('resize',clearHit);
$('done').onclick=()=>ed.blur();
/* iOS pans the page when the keyboard opens; keep the close-keyboard button at the top of what is actually visible */
if(window.visualViewport){const v=window.visualViewport,place=()=>{$('done').style.transform='translate('+v.offsetLeft+'px,'+v.offsetTop+'px)'};v.addEventListener('scroll',place);v.addEventListener('resize',place);place()}
sw.addEventListener('click',()=>toggleMode());
bg.addEventListener('input',()=>{cur.bg=bg.value;touch();applyBg();changed()});
$('bRst').onclick=()=>{if(cur.bg)touch();cur.bg='';applyBg();changed()};
$('bNew').onclick=doNew;$('bImp').onclick=doImport;$('bExp').onclick=doExport;$('bDel').onclick=doDelete;$('bDup').onclick=doDuplicate;$('bPrev').onclick=()=>rotate(-1);$('bNext').onclick=()=>rotate(1);$('bFind').onclick=openFind;$('bList').onclick=openList;
$('xF').onclick=()=>dF.close();$('xL').onclick=()=>dL.close();
$('bDoFind').onclick=find;
const rpx=$('rpx'),bRpT=$('bRpT');
const setRp=on=>{rpx.hidden=!on;bRpT.setAttribute('aria-expanded',on);bRpT.textContent=on?'Replace ▴':'Replace ▾'};
bRpT.onclick=()=>{setRp(rpx.hidden);if(!rpx.hidden)rp.focus()};
kw.addEventListener('input',()=>{stat('');clearHit()});
const fHist=histUI(kw,$('hF'),$('hlF'),h=>{kw.value=h.k;cs.checked=h.cs;rx.checked=h.re;kw.dispatchEvent(new Event('input'))});
cs.addEventListener('change',()=>{stat('');clearHit()});rx.addEventListener('change',()=>{stat('');clearHit()});
dF.addEventListener('close',()=>{fHist.close();
  if(!coarse&&!preview){const a=document.activeElement;if(!a||a===document.body||dF.contains(a))ed.focus({preventScroll:true});
    if(document.activeElement===ed)clearCaretOfBar()}});
$('bDoRep').onclick=replace;$('bDelAll').onclick=delAll;
kw.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();find()}});
rp.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();replace()}});
let flT=0;const flushFl=()=>{if(flT){clearTimeout(flT);flT=0;sel=0;drawList()}};
fl.addEventListener('input',()=>{clearTimeout(flT);flT=setTimeout(()=>{flT=0;sel=0;drawList()},80)});
/* give keyboard scrolling back to the memo after any dialog closes (not on touch edit: no soft keyboard) */
const coarse=matchMedia('(pointer:coarse)').matches,dlgs=[dF,dS,dT,dG,dM,dR,dD,dL,dGr];
const focusBody=()=>{if(dlgs.some(d=>d.open))return;if(preview)pv.focus({preventScroll:true});else if(!coarse)ed.focus({preventScroll:true})};
dlgs.forEach(d=>d.addEventListener('close',focusBody));
dL.addEventListener('keydown',e=>{if(e.isComposing)return;
  if(e.target.tagName==='BUTTON'&&(e.key==='Enter'||e.key==='Delete'||e.key===' '))return;      /* a focused button (Backup & Restore, Delete all, close) works by itself */
  if(e.key==='Enter'||e.key==='Delete'||e.key===' ')flushFl();
  if(e.altKey&&/^Digit[0-9]$/.test(e.code)){e.preventDefault();const d=+e.code.slice(5);if(d===0)tagSel.clear();else{const t=allTags()[d-1];if(t)toggleTag(t.t)}sel=0;drawList();return}const k=e.key,inF=document.activeElement===fl;
  const mv=d=>{e.preventDefault();if(view.length){sel=(sel+d+view.length)%view.length;drawList()}};
  if(e.ctrlKey&&k==='n'||k==='ArrowDown')mv(1);
  else if(e.ctrlKey&&k==='p'||k==='ArrowUp')mv(-1);
  else if(k==='Delete'&&(!inF||fl.selectionStart===fl.value.length)){e.preventDefault();if(view[sel])del(view[sel])}
  else if((k===' '&&(!inF||!fl.value))||k==='Enter'){e.preventDefault();if(view[sel])openMemo(view[sel])}});
/* bracket keys differ by keyboard layout and Option on macOS, so map by layout */
const kc={'[':'BracketLeft',']':'BracketRight'};
if(navigator.keyboard&&navigator.keyboard.getLayoutMap)navigator.keyboard.getLayoutMap().then(m=>{for(const[c,v]of m)if(v==='['||v===']')kc[v]=c}).catch(()=>{});
/* Is the IME converting text right now? Alt shortcuts must not fire then. Tracked with composition events: a keyCode of 229 alone is not enough,
   because some browsers send it for every key while the IME is merely switched on. A short grace time covers browsers that end the composition just before the key event. */
let composing=false,compEnd=0;
document.addEventListener('compositionstart',()=>{composing=true},true);
document.addEventListener('compositionend',()=>{composing=false;compEnd=Date.now()},true);
addEventListener('blur',()=>{composing=false},true);
const imeBusy=e=>e.isComposing||composing||Date.now()-compEnd<50;
/* Esc closes the two non-modal panels (Find, Settings). Safari on a Mac can deliver Esc from a text box in an unusual form (key "Process", keyCode 229, or only as a
   "cancel" request), so Esc is recognised by key, code and keyCode, and each panel also listens in the capture phase and for cancel. */
const isEsc=e=>e.key==='Escape'||e.key==='Esc'||e.code==='Escape'||e.keyCode===27;
for(const d of [dF,dS]){
  d.addEventListener('keydown',e=>{if(!d.open||!isEsc(e)||imeBusy(e))return;
    if(d===dF&&!$('hlF').hidden)return;                 /* the keyword history is open: Esc closes only that list */
    e.preventDefault();e.stopPropagation();d.close()},true);
  d.addEventListener('cancel',e=>{e.preventDefault();d.close()})}
ed.addEventListener('keydown',e=>{if(dF.open&&isEsc(e)&&!imeBusy(e)){e.preventDefault();e.stopImmediatePropagation();dF.close()}},true);
document.addEventListener('keyup',e=>{if(e.key==='Enter'){swallowEnter=false;clearTimeout(swT)}},true);
/* Alt+0 on the main screen (preview or editor): clear the tag filter. (In the memo list Alt+0 does the same through the list's own keys.) */
const clearTagFilter=()=>{if(!tagSel.size){say('No tag filter',1200);return}tagSel.clear();drawFlt();if(dL.open)drawList();say('Tag filter cleared',1500)};
/* The key that opens a panel also closes it: Alt+L list, Alt+G full-text search, Alt+T tags, Alt+M tag manager, Alt+D backup, Alt+R rename
   (Alt+F, the Find panel, is handled further down). The panel is closed only when the focus is in it, or when it is the only panel open, so with panels
   on top of each other only the top one answers. It is the same close() as Esc, so the close handlers run. Key repeat is swallowed: a held key
   would otherwise close and open the panel in turns. */
const dlgKeys=[['KeyL',dL],['KeyG',dGr],['KeyT',dG],['KeyM',dM],['KeyD',dD],['KeyR',dT]];
const dlgToggle=e=>{
  if(!e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return false;
  const f=dlgKeys.find(([c])=>e.code===c||(c==='KeyR'&&e.key.toLowerCase()==='r'));
  if(!f||!f[1].open)return false;
  const d=f[1];if(imeBusy(e))return true;                       /* IME conversion in progress: leave it alone */
  const a=document.activeElement,openOnes=[dL,dT,dG,dM,dR,dD,dGr,dDis].filter(x=>x.open);
  if(!(a&&d.contains(a))&&!(openOnes.length===1&&openOnes[0]===d))return false;
  e.preventDefault();if(!e.repeat)d.close();return true};
document.addEventListener('keydown',e=>{if(dlgToggle(e))return;if(dL.open||dT.open||dG.open||dM.open||dR.open||dD.open||dGr.open||dDis.open)return;
  if(isEsc(e)&&!imeBusy(e)&&!olNav.hidden){e.preventDefault();olClose();return}
  if(!olNav.hidden){const kk=e.key.toLowerCase();
    if(e.ctrlKey&&!e.altKey&&!e.metaKey&&(kk==='n'||kk==='p')){e.preventDefault();olStep(kk==='n'?1:-1);return}
    if(!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.shiftKey&&!e.isComposing&&(e.key==='ArrowDown'||e.key==='ArrowUp')&&!dS.open&&!dF.open&&!(e.target.closest&&e.target.closest('input,select,textarea'))){e.preventDefault();olStep(e.key==='ArrowDown'?1:-1);return}
    if(e.key==='Enter'&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.isComposing&&!(e.target.closest&&e.target.closest('#ol'))){e.preventDefault();olClose();return}}const c=e.ctrlKey||e.metaKey,k=e.key.toLowerCase();
  if(e.altKey&&imeBusy(e))return;                         /* IME conversion in progress */
  if(e.altKey&&!c&&!e.shiftKey&&e.code==='KeyI'){e.preventDefault();focusText();return}   /* Alt+I (Option+I on a Mac) */
  if(e.altKey&&!c&&!e.shiftKey&&e.code==='Digit0'){e.preventDefault();clearTagFilter();return}   /* Alt+0 */
  if(e.altKey&&!c&&(e.code==='Comma'||e.code==='Period')){e.preventDefault();fsStep(e.code==='Comma'?-1:1);return}
  if(dS.open){if(isEsc(e)&&!imeBusy(e)){e.preventDefault();dS.close()}return}
  if(dF.open){if(e.altKey&&!c&&e.code==='KeyF'){e.preventDefault();const a=document.activeElement;if(a&&dF.contains(a)){if(!e.repeat)dF.close()}else{kw.focus();kw.select()}}   /* focus in Find: close it; elsewhere: back to the Keyword box */
    else if(isEsc(e)&&!imeBusy(e)){e.preventDefault();dF.close()}return}
  const run=f=>{e.preventDefault();f()},al=e.altKey&&!c,ak=x=>al&&e.code===x,kb=x=>e.key===x||e.code===kc[x];
  /* Enter in the preview (the preview itself or the page has the focus; a link, a button or a Copy button keeps its own Enter): switch to the editor.
     The press is swallowed so that no line break reaches the editor, and so is the key repeat while Enter is held down. Alt+Enter below still switches both ways. */
  if(e.key==='Enter'&&!e.altKey&&!c&&!e.shiftKey&&preview&&!e.repeat&&!imeBusy(e)&&(e.target===pv||e.target===document.body||e.target===document.documentElement)){
    e.preventDefault();swallowEnter=true;clearTimeout(swT);swT=setTimeout(()=>{swallowEnter=false},1500);toggleMode()}
  else if(ak('KeyN'))run(doNew);else if(c&&k==='o')run(doImport);else if(c&&k==='s')run(doExport);else if(ak('KeyF'))run(openFind);
  else if(al&&kb(']'))run(()=>rotate(1));else if(al&&kb('['))run(()=>rotate(-1));else if(al&&e.shiftKey&&(e.code==='Backspace'||e.key==='Backspace'))run(doDelete);else if(al&&(k==='r'||e.code==='KeyR'))run(openTitle);else if(ak('KeyT'))run(openTags);else if(ak('KeyM'))run(openMng);else if(ak('KeyB'))run(doBackup);else if(ak('KeyO'))run(openRestore);else if(ak('KeyD'))run(openData);else if(ak('KeyC'))run(doDuplicate);else if(ak('KeyG'))run(openGrep);else if(ak('KeyH'))run(olToggle);else if(ak('KeyV'))run(toggleBar);else if(ak('KeyL'))run(openList);else if(al&&e.shiftKey&&(e.key==='Enter'||e.code==='NumpadEnter')&&!preview&&document.activeElement===ed&&!imeBusy(e))run(blankAbove);else if(al&&(e.key==='Enter'||e.code==='NumpadEnter'))run(toggleMode);else if(c&&!e.altKey&&e.code==='KeyU'&&!preview&&document.activeElement===ed&&!imeBusy(e))run(()=>convCase(e.shiftKey));else if(ak('KeyX')&&!e.shiftKey&&!preview&&document.activeElement===ed)run(delLine);else if(ak('KeyZ')&&!e.shiftKey&&!preview&&document.activeElement===ed)run(dupLine);else if(ak('KeyW')&&!e.shiftKey&&!preview&&document.activeElement===ed)run(()=>stretchLines(1));else if(ak('KeyW')&&e.shiftKey&&!preview&&document.activeElement===ed)run(()=>stretchLines(-1));else if(al&&e.shiftKey&&(e.key==='ArrowUp'||e.key==='ArrowDown')&&!preview&&document.activeElement===ed)run(()=>moveLines(e.key==='ArrowUp'?-1:1));else if(e.shiftKey&&!e.altKey&&!c&&(e.key==='Enter'||e.code==='NumpadEnter')&&!preview&&document.activeElement===ed&&!imeBusy(e))run(blankBelow)});
/* links in the preview: HTML <a href> and also links on SVG shapes (<a href> / <a xlink:href>, whose .href is not a string) */
pv.addEventListener('click',e=>{
  const dv=e.target.closest('svg[data-drawio-viewer]');if(dv&&!e.target.closest('a')){e.preventDefault();openDrawio(dv);return}   /* draw.io diagram: a link on a shape still works as a link */
  const a=e.target.closest('a');if(!a)return;
  const raw=a.getAttribute('href')||a.getAttribute('xlink:href')||'';if(!raw)return;
  if(e.button===0&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey&&!a.closest('svg')&&(raw.startsWith('#')||isAppLink(raw))){      /* a link to this app: handled here */
    const hs=raw.startsWith('#')?raw:new URL(raw,document.baseURI).hash;
    if(hs.length>1&&applyHashLink(hs,raw.startsWith('#')&&hs.indexOf('?id=')<0)){e.preventDefault();return}}
  if(raw.startsWith('#'))return;
  e.preventDefault();let u;try{u=new URL(raw,document.baseURI).href}catch(x){return}
  if(BAD_SCHEMES.includes(schemeOf(u)))return;window.open(u,'_blank','noopener,noreferrer')});
const onScroll=e=>{if(Date.now()<noHideUntil||barOff){ly=e.target.scrollTop;return}const y=e.target.scrollTop;if(y>ly+8&&y>60)bar.classList.add('hide');else if(y<ly-8||y<=0)bar.classList.remove('hide');ly=y};
ed.addEventListener('scroll',onScroll);pv.addEventListener('scroll',onScroll);
const flush=()=>{if(cur&&!ed.hidden)cur.text=ed.value;if(cur)save()};
addEventListener('pagehide',flush);document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()});
/* header buttons: hidden scrollbar, soft fade at the edge that still has more buttons */
const tools=document.querySelector('.tools');
const updTools=()=>{const max=tools.scrollWidth-tools.clientWidth;tools.classList.toggle('mr',max>2&&tools.scrollLeft<max-2);tools.classList.toggle('ml',tools.scrollLeft>2)};
tools.addEventListener('scroll',updTools,{passive:true});
const ro=new ResizeObserver(()=>{box.style.setProperty('--hh',bar.offsetHeight+'px');updTools()});ro.observe(bar);ro.observe(tools);

/* drag & drop files */
let dc=0;const hasF=e=>e.dataTransfer&&[...e.dataTransfer.types].includes('Files');
addEventListener('dragenter',e=>{if(!hasF(e))return;e.preventDefault();dc++;document.body.classList.add('drop')});
addEventListener('dragover',e=>{if(hasF(e)){e.preventDefault();e.dataTransfer.dropEffect='copy'}});
addEventListener('dragleave',e=>{if(hasF(e)&&--dc<=0){dc=0;document.body.classList.remove('drop')}});
addEventListener('drop',async e=>{if(!hasF(e))return;e.preventDefault();dc=0;document.body.classList.remove('drop');
  const fs=[...e.dataTransfer.files];if(dL.open)dL.close();if(dF.open)dF.close();for(const f of fs)await importFile(f)});

/* ---- tags ---- */
const norm=t=>t.trim().replace(/\s+/g,' ').slice(0,30);
const hasTag=(m,t)=>(m.tags||[]).some(x=>x.toLowerCase()===t.toLowerCase());
const allTags=()=>{const c=new Map();for(const m of memos)for(const t of m.tags||[]){const k=t.toLowerCase(),e=c.get(k);e?e.n++:c.set(k,{t,n:1})}return[...c.values()].sort((a,b)=>a.t.localeCompare(b.t))};
const chip=(label,cls,fn)=>{const b=document.createElement('button');b.type='button';b.className='chip'+(cls?' '+cls:'');b.textContent=label;b.onclick=fn;return b};
const toggleTag=t=>{const k=t.toLowerCase();tagSel.has(k)?tagSel.delete(k):tagSel.add(k)};
const drawFlt=()=>{const ts=allTags();for(const k of [...tagSel])if(!ts.some(x=>x.t.toLowerCase()===k))tagSel.delete(k);
  const f=$('flt');f.hidden=!tagSel.size;if(tagSel.size)f.firstChild.textContent='Filter: '+[...tagSel].map(k=>'#'+(ts.find(x=>x.t.toLowerCase()===k)||{t:k}).t).join(' ');saveFlt()};
const drawTagBar=()=>{const ts=allTags();for(const k of [...tagSel])if(!ts.some(x=>x.t.toLowerCase()===k))tagSel.delete(k);tl.innerHTML='';
  ts.forEach((x,i)=>{const on=tagSel.has(x.t.toLowerCase());const b=chip((i<9?(i+1)+' ':'')+x.t,on?'on':'',()=>{toggleTag(x.t);sel=0;drawList()});
    b.tabIndex=-1;b.setAttribute('aria-pressed',on);if(i<9)b.title='Alt+'+(i+1);tl.append(b)});drawFlt()};
const drawTags=()=>{setTitle();gc.innerHTML='';gs.innerHTML='';
  (cur.tags||[]).forEach(t=>gc.append(chip('#'+t+' ✕','on',()=>{cur.tags=cur.tags.filter(x=>x!==t);if(!cur.tags.length)delete cur.tags;touch();save();drawTags();gi.focus()})));
  allTags().filter(x=>!hasTag(cur,x.t)).forEach(x=>gs.append(chip('+ '+x.t,'',()=>addTag(x.t))))};
const addTag=raw=>{const cand=raw.split(/[,、，]/).map(norm).filter(Boolean);
  if(cand.length){cur.tags=cur.tags||[];const ex=allTags(),n0=cur.tags.length;
    for(const c of cand){if(cur.tags.length>=20)break;if(hasTag(cur,c))continue;const f=ex.find(x=>x.t.toLowerCase()===c.toLowerCase());cur.tags.push(f?f.t:c)}
    if(cur.tags.length!==n0)touch();save()}
  gi.value='';drawTags();gi.focus()};
const openTags=()=>{if(dG.open)return;if(!title(cur.text)){alert('Type some text first, then add tags.');return}
  save();gi.value='';drawTags();dG.showModal();gi.focus()};
const drawMng=()=>{const ts=allTags();mg.innerHTML='';
  if(!ts.length){const p=document.createElement('p');p.className='hint';p.textContent='No tags yet.';mg.append(p);return}
  ts.forEach(({t,n})=>{const r=document.createElement('div');r.className='mrow';const s=document.createElement('span');s.textContent='#'+t+' ('+n+')';
    const rb=document.createElement('button'),db=document.createElement('button');rb.textContent='Rename';db.textContent='Delete';
    rb.onclick=()=>renameTag(t);db.onclick=()=>deleteTag(t,n);r.append(s,rb,db);mg.append(r)})};
const renameTag=old=>{let v=prompt('New name for tag "'+old+'"',old);if(v===null)return;v=norm(v);if(!v||v===old)return;
  const ex=allTags().find(x=>x.t.toLowerCase()===v.toLowerCase()&&x.t.toLowerCase()!==old.toLowerCase());
  if(ex){v=ex.t;if(!confirm('Tag "'+v+'" already exists. Merge "'+old+'" into it?'))return}
  for(const m of memos){if(!hasTag(m,old))continue;const out=[];
    for(const x of m.tags){const y=x.toLowerCase()===old.toLowerCase()?v:x;if(!out.some(z=>z.toLowerCase()===y.toLowerCase()))out.push(y)}m.tags=out}
  if(tagSel.delete(old.toLowerCase()))tagSel.add(v.toLowerCase());persist();setTitle();drawMng();drawList()};
const deleteTag=(name,n)=>{if(!confirm('Remove tag "'+name+'" from '+n+' memo'+(n>1?'s':'')+'?'))return;
  for(const m of memos)if(m.tags){m.tags=m.tags.filter(x=>x.toLowerCase()!==name.toLowerCase());if(!m.tags.length)delete m.tags}
  tagSel.delete(name.toLowerCase());persist();setTitle();drawMng();drawList()};
const openMng=()=>{if(dM.open)return;save();drawMng();dM.showModal()};

/* ---- search all memos (Alt+G): async, cancellable, scoped by the tag selection ---- */
const gk=$('gk'),gcs=$('gcs'),grx=$('grx'),gcur=$('gcur'),gl=$('gl'),GMAX=1000;
let gRes=null,gRun=false,gAbort=false,gSel=-1;
const gShow=run=>{$('gform').hidden=run;$('gh').hidden=run;$('grun').hidden=!run;$('gres').hidden=run||!gRes};
const drawGScope=()=>{const ts=allTags();for(const k of [...tagSel])if(!ts.some(x=>x.t.toLowerCase()===k))tagSel.delete(k);
  const gt=$('gtl');gt.textContent='';
  ts.forEach(x=>{const on=tagSel.has(x.t.toLowerCase());const b=chip(x.t,on?'on':'',()=>{toggleTag(x.t);drawFlt();drawGScope()});b.setAttribute('aria-pressed',on);gt.append(b)});
  gt.classList.toggle('off',gcur.checked);const n=pool().length;$('gscope').textContent=gcur.checked?'Current memo only':tagSel.size?fltText()+' · '+n+' memo'+(n===1?'':'s'):'All memos · '+n};
const drawGRes=()=>{gl.textContent='';gSel=-1;const r=gRes;$('gres').hidden=!r;if(!r)return;
  $('gsum').textContent=(r.cancelled?'Cancelled: ':'')+r.total+(r.truncated?'+':'')+' hit'+(r.total===1?'':'s')+' in '+r.memos+' memo'+(r.memos===1?'':'s')+(r.truncated?' (showing the first '+r.hits.length+')':'')+(r.cancelled?' so far':'');
  for(const h of r.hits){const li=document.createElement('li'),a=document.createElement('div'),ln=document.createElement('span'),tt=document.createElement('span'),sn=document.createElement('div'),mk=document.createElement('mark');
    a.className='h1';ln.className='ln';ln.textContent='L'+h.line;tt.className='tt';tt.textContent=h.title||'(untitled)';a.append(ln,tt);
    sn.className='sn';mk.textContent=h.snip.slice(h.hs,h.hs+h.hl);sn.append(document.createTextNode(h.snip.slice(0,h.hs)),mk,document.createTextNode(h.snip.slice(h.hs+h.hl)));
    li.append(a,sn);li.onclick=()=>gotoHit(h);gl.append(li)}};
const runGrep=async()=>{if(gRun)return;const k=gk.value;if(!k)return;save();
  let re;try{re=mkRe(k,grx.checked,gcs.checked)}catch(e){$('gerr').textContent=reMsg(e);$('gerr').hidden=false;return}
  $('gerr').hidden=true;gHist.close();addHist(k,grx.checked,gcs.checked,gcur.checked);
  const cs=gcs.checked,isRe=grx.checked,cm=memos.find(x=>x.id===cur.id),scope=gcur.checked?(cm?[cm]:[]):pool();
  gRun=true;gAbort=false;gRes=null;gShow(true);$('gn').textContent='0 hits';
  const hits=[];let memosHit=0,trunc=false,t0=performance.now();
  outer:for(const m of scope){const text=m.text;let nl=text.indexOf('\n'),line=1,ls=0,r,found=false;re.lastIndex=0;
    while((r=re.exec(text))){
      if(!r[0].length){re.lastIndex++;continue}
      while(nl>=0&&nl<r.index){line++;ls=nl+1;nl=text.indexOf('\n',nl+1)}
      if(hits.length>=GMAX){trunc=true;break outer}
      const le=nl<0?text.length:nl;let a=ls,b=le,pre='',post='';
      if(b-a>90){a=Math.max(ls,r.index-30);b=Math.min(le,r.index+r[0].length+50);pre=a>ls?'…':'';post=b<le?'…':''}
      hits.push({id:m.id,line,off:r.index,len:r[0].length,title:ttl(m),snip:pre+text.slice(a,b)+post,hs:pre.length+(r.index-a),hl:r[0].length,kw:k,cs,re:isRe});found=true}
    if(found)memosHit++;
    if(performance.now()-t0>12){$('gn').textContent=hits.length+' hit'+(hits.length===1?'':'s');await new Promise(x=>setTimeout(x,0));if(gAbort)break;t0=performance.now()}}
  gRun=false;gRes={hits,total:hits.length,memos:memosHit,truncated:trunc,cancelled:gAbort};
  gShow(false);drawGRes();drawGScope()};
const gotoHit=h=>{const m=memos.find(x=>x.id===h.id);if(!m){say('That memo no longer exists',2000);return}
  save();if(cur.id!==m.id){m.updated=Date.now();load(m,false);persist()}else if(preview)setMode(false);
  dGr.close();kw.value=h.kw;cs.checked=h.cs;rx.checked=!!h.re;
  const t=ed.value;let off=h.off,len=h.len,re;
  try{re=mkRe(h.kw,h.re,h.cs)}catch(e){say('Invalid pattern',2000);return}
  const sr=new RegExp(re.source,re.flags.replace('g','')+'y');sr.lastIndex=off;const m0=sr.exec(t);
  if(m0&&m0.index===off)len=m0[0].length;
  else{let best=-1,bd=Infinity,r;re.lastIndex=0;
    while((r=re.exec(t))){if(!r[0].length){re.lastIndex++;continue}const d=Math.abs(r.index-h.off);if(d<bd){bd=d;best=r.index;len=r[0].length}else if(r.index>h.off)break}
    if(best<0){say('The keyword is no longer in this memo',2200);return}off=best;say('The memo has changed; showing the nearest match',2000)}
  showHit(off,len);clearCaretOfBar()};
const openGrep=()=>{if(dGr.open)return;save();drawGScope();gShow(gRun);drawGRes();dGr.showModal();gk.focus();gk.select()};
$('bGrep').onclick=openGrep;$('xGr').onclick=()=>dGr.close();$('bGr').onclick=runGrep;$('bGc').onclick=()=>{gAbort=true};
dGr.addEventListener('close',()=>{if(gRun)gAbort=true});
gk.addEventListener('input',()=>{gSel=-1;[...gl.children].forEach(li=>li.classList.remove('on'))});
const gHist=histUI(gk,$('hG'),$('hlG'),h=>{gk.value=h.k;gcs.checked=h.cs;grx.checked=h.re;
  if(typeof h.cur==='boolean'){gcur.checked=h.cur;drawGScope()}                 /* older entries (and Find's) have no cur: the option stays as it is */
  gk.dispatchEvent(new Event('input'))},true);
gcur.addEventListener('change',drawGScope);
dGr.addEventListener('cancel',e=>{if(!$('hlG').hidden)e.preventDefault()});
dGr.addEventListener('keydown',e=>{if(e.isComposing)return;
  const k=e.key.toLowerCase(),step=e.ctrlKey&&!e.altKey&&!e.metaKey?(k==='n'?1:k==='p'?-1:0):(e.key==='ArrowDown'?1:e.key==='ArrowUp'?-1:0);
  if(step&&gRes&&gl.children.length){e.preventDefault();const n=gl.children.length;   /* Ctrl+N / Ctrl+P / arrows: wrap around like the memo list */
    gSel=gSel<0?(step>0?0:n-1):(gSel+step+n)%n;
    [...gl.children].forEach((li,i)=>li.classList.toggle('on',i===gSel));gl.children[gSel].scrollIntoView({block:'nearest'})}
  else if(e.key==='Enter'&&e.target.tagName!=='BUTTON'){e.preventDefault();
    if(gSel>=0&&gRes&&gRes.hits[gSel])gotoHit(gRes.hits[gSel]);else if(e.target===gk)runGrep()}});

/* ---- backup / restore ---- */
const stamp=()=>{const d=new Date(),p=n=>String(n).padStart(2,'0');return d.getFullYear()+p(d.getMonth()+1)+p(d.getDate())+'-'+p(d.getHours())+p(d.getMinutes())+p(d.getSeconds())};
const fltText=()=>[...tagSel].map(k=>'#'+((allTags().find(x=>x.t.toLowerCase()===k)||{t:k}).t)).join(' ');
/* For backups: the selected tags in alphabetical order (the keys are lower case; plain code-point order, so that every device gives the same file name for the same set of tags) */
const fltSorted=()=>[...tagSel].sort((a,b)=>a<b?-1:a>b?1:0).map(k=>(allTags().find(x=>x.t.toLowerCase()===k)||{t:k}).t);
const fltTextSorted=()=>fltSorted().map(t=>'#'+t).join(' ');
const doBackup=all=>{save();const part=!all&&tagSel.size>0,list=part?pool():memos;
  if(part&&!list.length){say('No memos match the tag filter',1800);return}
  const data={app:'lwsm',version:1,exported:new Date().toISOString(),settings:{fontLevel:fsLv},memos:list};
  if(part){data.partial=true;data.filter=fltSorted()}
  const slug=part?'-'+data.filter.join('+').replace(/[^\w\u3040-\u30ff\u3400-\u9fff+-]+/g,'_').slice(0,40):'';
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,1)],{type:'application/json'}));
  a.download='lwsm-backup'+slug+'-'+stamp()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  say('Backup saved ('+(part?list.length+' of '+memos.length+' memos, '+fltTextSorted():list.length+' memos')+')',2500)};
const parseBackup=t=>{let d;try{d=JSON.parse(t)}catch(e){return null}
  if(!d||d.app!=='lwsm'||!Array.isArray(d.memos))return null;const ms=[];
  for(const m of d.memos){if(!m||typeof m.id!=='string'||typeof m.text!=='string')continue;
    const up=Number.isFinite(m.updated)?m.updated:Date.now();
    const o={id:m.id.slice(0,80),text:m.text,bg:/^#[0-9a-f]{6}$/i.test(m.bg)?m.bg:'',updated:up,edited:Number.isFinite(m.edited)?m.edited:up};
    if(typeof m.name==='string'&&m.name.trim())o.name=m.name.trim().slice(0,80);
    if(Array.isArray(m.tags)){const tg=[];for(const x of m.tags){if(typeof x!=='string')continue;const n=norm(x);if(n&&!tg.some(z=>z.toLowerCase()===n.toLowerCase()))tg.push(n)}if(tg.length)o.tags=tg}
    if(title(o.text))ms.push(o)}
  return{memos:ms,fontLevel:d.settings&&d.settings.fontLevel,exported:d.exported,partial:d.partial===true,filter:Array.isArray(d.filter)?d.filter.filter(x=>typeof x==='string').map(norm).filter(Boolean).slice(0,10):[]}};
/* a restore finished while the memo list is open (Backup & Restore was opened from it): show the memos that are there now */
const afterRestore=()=>{if(dL.open){drawFlt();sel=0;drawList();flNoKb();fl.focus()}};
const startRestore=p=>{if(!p.memos.length){alert('This backup has no memos.');return}rest=p;
  const dt=new Date(p.exported),n=p.memos.length;
  $('rs').textContent=n+' memo'+(n>1?'s':'')+' in this backup'+(isNaN(dt)?'':' (made '+dt.toLocaleString()+')')+'. You have '+memos.length+' now.'+(p.partial?' This is a PARTIAL backup (only memos with tags: '+(p.filter.length?p.filter.map(t=>'#'+t).join(' '):'selected')+').':'');
  if(dD.open)dD.close();if(!dR.open)dR.showModal()};
const doMerge=()=>{if(!rest)return;save();let a=0,u=0;
  for(const m of rest.memos){const i=memos.findIndex(x=>x.id===m.id);if(i<0){memos.push(m);a++}else if(editedOf(m)>editedOf(memos[i])){memos[i]=m;u++}}
  const keep=memos.find(x=>x.id===cur.id)||memos.slice().sort((x,y)=>y.updated-x.updated)[0];
  load(keep,true);persist();rest=null;dR.close();afterRestore();say('Merged: '+a+' added, '+u+' updated',2500)};
const doReplace=()=>{if(!rest)return;
  const ft=rest.filter&&rest.filter.length?' (tags: '+rest.filter.map(t=>'#'+t).join(' ')+')':'';
  if(!confirm(!memos.length?'Load the backup ('+rest.memos.length+' memos)?':rest.partial?'This is a PARTIAL backup: it holds only some of your memos'+ft+'.\nReplacing ALL current memos ('+memos.length+') with these '+rest.memos.length+' will remove every other memo.\nA backup of the current memos is downloaded first.\n\nContinue?':'Replace ALL current memos ('+memos.length+') with the backup ('+rest.memos.length+')?\nA backup of the current memos is downloaded first.'))return;
  if(memos.length)doBackup(true);
  memos=rest.memos;const n=memos.length;if(Number.isInteger(rest.fontLevel)&&rest.fontLevel>=1&&rest.fontLevel<=5){fsLv=rest.fontLevel;applyFs(true)}
  tagSel.clear();drawFlt();load(memos.slice().sort((x,y)=>y.updated-x.updated)[0],true);persist();rest=null;dR.close();afterRestore();say('Restored '+n+' memos',2500)};
const ri=document.createElement('input');ri.type='file';ri.accept='.json,application/json';
ri.onchange=async()=>{const f=ri.files[0];ri.value='';if(!f)return;const p=parseBackup(await f.text());if(!p){alert('This is not a valid LWSM backup file.');return}startRestore(p)};
const openRestore=()=>ri.click();
const openData=()=>{if(dD.open)return;save();const n=memos.length,k=pool().length,part=tagSel.size>0;
  $('dn').textContent=part?'Backup will include '+k+' of '+n+' memos (tags: '+fltTextSorted()+'). Clear the tag filter to back up all memos.':n+' memo'+(n===1?'':'s')+' saved on this device.';
  $('bBk').textContent=part?'Backup '+k+' of '+n:'Backup';dD.showModal()};
$('fx').onclick=()=>{tagSel.clear();drawFlt();if(dL.open)drawList()};$('bTag').onclick=openTags;$('tgs').addEventListener('click',openTags);$('bBkL').onclick=openData;
dD.addEventListener('close',()=>{if(dL.open&&!dR.open){drawFlt();sel=0;drawList();$('bBkL').focus()}});   /* opened from the memo list: back to the list (a restore in progress refreshes it when it is done) */$('xD').onclick=()=>dD.close();$('xG').onclick=()=>dG.close();$('bGa').onclick=()=>addTag(gi.value);
gi.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();addTag(gi.value)}});
$('xM').onclick=()=>dM.close();$('xR').onclick=()=>dR.close();
$('bTagM').onclick=openMng;$('bBk').onclick=()=>doBackup();$('bRs').onclick=openRestore;
$('bMerge').onclick=doMerge;$('bRepl').onclick=doReplace;

/* rename: double-click / double-tap the title */
const openTitle=()=>{if(dT.open)return;if(!title(cur.text)){alert('Type some text first, then rename the memo.');return}ti.value=ttl(cur);dT.showModal();ti.focus();ti.select()};
const saveTitle=()=>{const v=ti.value.trim().replace(/\s+/g,' ').slice(0,80),old=cur.name;if(v)cur.name=v;else delete cur.name;if(cur.name!==old)touch();setTitle();save();dT.close()};
tt.addEventListener('dblclick',openTitle);
let tapT=0,tapX=0,tapY=0;
tt.addEventListener('pointerup',e=>{if(e.pointerType!=='touch')return;const n=Date.now();
  if(n-tapT<350&&Math.abs(e.clientX-tapX)<30&&Math.abs(e.clientY-tapY)<30){tapT=0;openTitle()}else{tapT=n;tapX=e.clientX;tapY=e.clientY}});
$('bTi').onclick=saveTitle;$('xT').onclick=()=>dT.close();
ti.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();saveTitle()}});

/* swipe left/right in preview (touch only): next / previous memo */
let sx=0,sy=0,dx=0,sm=null;
const inHScroll=el=>{for(;el&&el!==pv;el=el.parentElement)if(el.scrollWidth>el.clientWidth+1&&/auto|scroll/.test(getComputedStyle(el).overflowX))return true;return false};
const back=()=>{pv.style.transition='transform .18s';pv.style.transform=''};
pv.addEventListener('touchstart',e=>{dx=0;sm=null;const t=e.touches[0];
  if(!preview||!canRotate()||e.touches.length!==1||t.clientX<24||t.clientX>innerWidth-24||pv.scrollWidth>pv.clientWidth+1||inHScroll(e.target)){sm='x';return}
  sx=t.clientX;sy=t.clientY},{passive:true});
pv.addEventListener('touchmove',e=>{if(sm==='x'||sm==='v')return;const t=e.touches[0];dx=t.clientX-sx;const dy=t.clientY-sy;
  if(!sm){if(Math.abs(dx)<10&&Math.abs(dy)<10)return;sm=Math.abs(dx)>Math.abs(dy)*1.5?'h':'v';if(sm==='h')pv.style.transition='none'}
  if(sm==='h'){e.preventDefault();pv.style.transform='translateX('+dx+'px)'}},{passive:false});
pv.addEventListener('touchend',()=>{const h=sm==='h';sm=null;if(!h)return;
  const w=pv.clientWidth;if(Math.abs(dx)<Math.min(110,w*.25)){back();return}
  const d=dx<0?1:-1;pv.style.transition='transform .14s ease-in';pv.style.transform='translateX('+(-d*w)+'px)';
  setTimeout(()=>{rotate(d);pv.style.transition='none';pv.style.transform='translateX('+(d*w)+'px)';void pv.offsetWidth;
    pv.style.transition='transform .18s ease-out';pv.style.transform=''},150)});
pv.addEventListener('touchcancel',()=>{if(sm==='h')back();sm=null});

/* ---- outline (table of contents) for the preview ---- */
const OLK='lwsm.outline',bOut=$('bOut'),olNav=$('outline'),olUl=$('ol'),sOut=$('sOut');
let olOn=true,heads=[],olRaf=0;try{olOn=localStorage.getItem(OLK)!=='0'}catch(e){}
const olNarrow=()=>matchMedia('(max-width:520px)').matches;
const olClose=()=>{olNav.hidden=true;bOut.setAttribute('aria-expanded','false')};
const olUpdate=()=>{const can=olOn&&preview&&heads.length>0&&pv.scrollHeight>pv.clientHeight+8;bOut.hidden=!can;if(!can)olClose()};
let olCur=0,olLock=0,olLockT=0;
const olHi=i=>{[...olUl.querySelectorAll('button')].forEach((b,k)=>b.classList.toggle('cur',k===i));const li=olUl.children[i];if(li)li.scrollIntoView({block:'nearest'})};
const olSpy=()=>{olRaf=0;if(olNav.hidden||olLock)return;const top=pv.getBoundingClientRect().top+(olNarrow()?24:bar.offsetHeight+24);let c=0;
  heads.forEach((h,i)=>{if(h.getBoundingClientRect().top<=top)c=i});olCur=c;olHi(c)};
const olGo=(i,keep)=>{const h=heads[i];if(!h)return;const m=olNarrow()?12:bar.offsetHeight+8;
  pv.scrollTo({top:pv.scrollTop+h.getBoundingClientRect().top-pv.getBoundingClientRect().top-m,behavior:keep||matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});if(!keep)olClose()};
/* keyboard: Ctrl+N / Ctrl+P while the outline is open (wraps around); the list stays open */
const olStep=d=>{const n=heads.length;if(!n)return;olCur=(olCur+d+n)%n;olLock=1;clearTimeout(olLockT);olLockT=setTimeout(()=>{olLock=0},250);olHi(olCur);olGo(olCur,true)};
const olBuild=()=>{olClose();heads=[...pv.querySelectorAll('h1,h2,h3,h4,h5,h6')];olUl.textContent='';
  const min=Math.min(6,...heads.map(h=>+h.tagName[1]));
  heads.forEach((h,i)=>{const li=document.createElement('li'),b=document.createElement('button');b.type='button';
    b.textContent=h.textContent.trim()||'(untitled)';b.title=b.textContent;b.style.paddingLeft=(8+(+h.tagName[1]-min)*14)+'px';b.onclick=()=>olGo(i);li.append(b);olUl.append(li)});
  olUpdate()};
const olToggle=()=>{if(bOut.hidden)return;const open=olNav.hidden;olNav.hidden=!open;bOut.setAttribute('aria-expanded',open);if(open)olSpy()};
bOut.onclick=olToggle;
sOut.checked=olOn;sOut.addEventListener('change',()=>{olOn=sOut.checked;try{localStorage.setItem(OLK,olOn?'1':'0')}catch(e){}olUpdate()});
const GLK='lwsm.glass',sGlass=$('sGlass');let glassOn=false;try{glassOn=localStorage.getItem(GLK)==='1'}catch(e){}
const applyGlass=()=>document.body.classList.toggle('glass',glassOn);
sGlass.checked=glassOn;sGlass.addEventListener('change',()=>{glassOn=sGlass.checked;try{localStorage.setItem(GLK,glassOn?'1':'0')}catch(e){}applyGlass()});applyGlass();
pv.addEventListener('scroll',()=>{if(!olNav.hidden&&!olRaf)olRaf=requestAnimationFrame(olSpy)},{passive:true});
pv.addEventListener('click',()=>{if(!olNav.hidden)olClose()});
pv.addEventListener('load',olUpdate,true);
/* wide PC window: keep the outline button next to the right edge of the centered text column */
const colSync=()=>{if(!matchMedia('(min-width:1000px) and (pointer:fine)').matches){box.style.removeProperty('--colr');return}
  const p=(parseFloat(getComputedStyle(pv).paddingRight)||0)+(pv.offsetWidth-pv.clientWidth);box.style.setProperty('--colr',Math.max(22,Math.round(p+8))+'px')};
new ResizeObserver(()=>{olUpdate();colSync()}).observe(pv);colSync();
/* Alt+V: hide / show the header until it is toggled again (switching memo or mode brings it back) */
const toggleBar=()=>{barOff=!barOff;bar.classList.toggle('hide',barOff)};

/* ---- keep the scroll position when switching preview <-> edit (Settings; off by default), mapped block by block ---- */
const SYK='lwsm.sync',sSync=$('sSync');try{syncOn=localStorage.getItem(SYK)==='1'}catch(e){}
sSync.checked=syncOn;
sSync.addEventListener('change',()=>{syncOn=sSync.checked;try{localStorage.setItem(SYK,syncOn?'1':'0')}catch(e){}
  if(preview&&cur){const st=pv.scrollTop;pv.innerHTML=render(cur.text);olBuild();decorateHeadings();pv.scrollTop=st}});
const refMargin=()=>olNarrow()?8:bar.offsetHeight+4;     /* the line just below the header is the reference */
/* The header floats over the text. When the caret has been moved (Find / Search all closed, switched to the editor) and its line is under the header
   or touching it, hide the header for now. It comes back when you scroll up, or with Alt+V. */
const clearCaretOfBar=()=>{
  if(preview||ed.hidden||barOff||bar.classList.contains('hide'))return;
  let y;try{y=ed.getBoundingClientRect().top+yOf(ed.selectionStart)-ed.scrollTop}catch(e){return}
  const r=bar.getBoundingClientRect(),lh=parseFloat(getComputedStyle(ed).lineHeight)||24,m=6;
  if(y+lh>r.top-m&&y<r.bottom+m){bar.classList.add('hide');noHideUntil=Date.now()+250;ly=ed.scrollTop}};
const srcLen=()=>cur.text.replace(/\r\n|\r/g,'\n').length;
const blockMarks=()=>{const out=[],w=document.createTreeWalker(pv,NodeFilter.SHOW_COMMENT);let n;
  while((n=w.nextNode())){const m=/^s(\d+)$/.exec(n.data);if(!m||n.parentNode!==pv)continue;let el=n.nextSibling;while(el&&el.nodeType!==1)el=el.nextSibling;if(el)out.push({off:+m[1],el})}
  return out};
/* source offset of the line at height y inside the editor (one hidden div per source line) */
const offsetAtY=y=>{const cs=getComputedStyle(ed),m=document.createElement('div'),lines=ed.value.split('\n');
  m.style.cssText='position:absolute;visibility:hidden;top:0;left:0;box-sizing:border-box;white-space:pre-wrap;overflow-wrap:break-word;-webkit-text-size-adjust:100%;text-size-adjust:100%;width:'+ed.clientWidth+'px';
  ['fontFamily','fontSize','fontWeight','lineHeight','letterSpacing','paddingLeft','paddingRight','tabSize'].forEach(p=>m.style[p]=cs[p]);
  const fr=document.createDocumentFragment();for(const l of lines){const d=document.createElement('div');d.textContent=l||'\u200b';fr.append(d)}
  m.append(fr);document.body.append(m);
  const pt=parseFloat(cs.paddingTop)||0,kids=m.children;let lo=0,hi=kids.length-1;
  while(lo<hi){const mid=(lo+hi+1)>>1;if(kids[mid].offsetTop+pt<=y)lo=mid;else hi=mid-1}
  m.remove();let off=0;for(let k=0;k<lo;k++)off+=lines[k].length+1;return off};
/* preview -> source offset (block at the reference line, interpolated inside the block) */
const srcOfPreview=()=>{const mk=blockMarks();if(!mk.length)return -1;const ref=pv.getBoundingClientRect().top+refMargin();let i=0;
  for(let k=0;k<mk.length;k++){if(mk[k].el.getBoundingClientRect().top<=ref)i=k;else break}
  const top=mk[i].el.getBoundingClientRect().top,nx=mk[i+1],nTop=nx?nx.el.getBoundingClientRect().top:top+mk[i].el.offsetHeight,nOff=nx?nx.off:srcLen();
  const f=nTop>top?Math.max(0,Math.min(1,(ref-top)/(nTop-top))):0;return Math.round(mk[i].off+f*(nOff-mk[i].off))};
/* source offset -> preview scroll */
const toPreview=off=>{const mk=blockMarks();if(!mk.length)return false;let i=0;for(let k=0;k<mk.length;k++){if(mk[k].off<=off)i=k;else break}
  const pr=pv.getBoundingClientRect().top,top=mk[i].el.getBoundingClientRect().top-pr,nx=mk[i+1],nTop=nx?nx.el.getBoundingClientRect().top-pr:top+mk[i].el.offsetHeight,nOff=nx?nx.off:srcLen();
  const f=nOff>mk[i].off?Math.max(0,Math.min(1,(off-mk[i].off)/(nOff-mk[i].off))):0;
  pv.scrollTop=pv.scrollTop+top+f*(nTop-top)-refMargin();return true};
/* Switching to the editor on a PC (Alt+Enter or the header button): the editor gets the focus. The caret stays where it was if that is on screen, otherwise it moves to the first visible line.
   The caret is already inside the visible part, so the browser has no reason to scroll the editor (a synced position survives in Firefox / Safari too). */
const focusEditor=force=>{if(coarse&&!force)return;           /* force: asked for with a key (Alt+I), so also on a touch device */
  const top=ed.scrollTop,limit=top+ed.clientHeight-(olNarrow()?bar.offsetHeight:0)-40;let pos=ed.selectionStart;
  try{const y=yOf(pos);if(y<top+refMargin()-2||y>limit)pos=offsetAtY(top+refMargin())}catch(e){}
  ed.setSelectionRange(pos,pos);ed.focus({preventScroll:true});
  ed.scrollTop=top;requestAnimationFrame(()=>{ed.scrollTop=top});clearCaretOfBar()};
/* Alt+I: put the focus back on the text, whatever has it now: the editor with the caret shown (where it was, or on the first visible line if that is off screen), or the preview when it is shown. */
const focusText=()=>{if(preview){pv.focus({preventScroll:true});return}focusEditor(true)};
const toggleMode=()=>{
  const toEdit=preview;
  if(!syncOn){setMode(!preview,false);if(toEdit)focusEditor();return}
  const from=toEdit?pv:ed,fm=from.scrollHeight-from.clientHeight;
  if(fm<=1){setMode(!preview,false);if(toEdit)focusEditor();return}                      /* short memo: nothing to sync */
  const st=from.scrollTop,atTop=st<=2,atBot=st>=fm-2,ratio=st/fm,md=!isHtml(cur.text)&&!!window.marked;
  let off=-1;try{if(md&&!atTop&&!atBot)off=toEdit?srcOfPreview():offsetAtY(st+refMargin())}catch(e){}
  setMode(!preview,false);                                       /* no focus: it would scroll the editor away from the synced position */
  const to=toEdit?ed:pv;let ok=false;
  try{
    if(atTop){to.scrollTop=0;ok=true}
    else if(atBot){to.scrollTop=to.scrollHeight;ok=true}
    else if(off>=0){ok=toEdit?(ed.scrollTop=Math.max(0,yOf(off)-refMargin()),true):toPreview(off)}
    if(!ok){const tm=to.scrollHeight-to.clientHeight;if(tm>0)to.scrollTop=ratio*tm}     /* HTML memos / no block info: by proportion */
  }catch(e){}
  noHideUntil=Date.now()+200;ly=to.scrollTop;bar.classList.remove('hide');if(toEdit)focusEditor()};

/* ---- editor keys: Tab / Shift+Tab (spaces or tab, set in Settings) and auto-indent on a new line ---- */
const TBK='lwsm.tab',AIK='lwsm.autoindent',sTab=$('sTab'),sAuto=$('sAuto');
let tabMode='tab',autoIndent=true,tabFree=false,inAuto=false,swallowEnter=false,swT=0;
try{tabMode=localStorage.getItem(TBK)||'tab';autoIndent=localStorage.getItem(AIK)!=='0'}catch(e){}
if(!['tab','s2','s4'].includes(tabMode))tabMode='tab';
sTab.value=tabMode;sAuto.checked=autoIndent;
sTab.addEventListener('change',()=>{tabMode=sTab.value;try{localStorage.setItem(TBK,tabMode)}catch(e){}});
sAuto.addEventListener('change',()=>{autoIndent=sAuto.checked;try{localStorage.setItem(AIK,autoIndent?'1':'0')}catch(e){}});
const sFlt=$('sFlt');sFlt.checked=fltKeep;
sFlt.addEventListener('change',()=>{fltKeep=sFlt.checked;try{localStorage.setItem(FKK,fltKeep?'1':'0');
  if(fltKeep){fltSaved='';saveFlt()}else{localStorage.removeItem(FK);fltSaved=''}}catch(e){}});     /* on: save the present selection now; off: forget the saved one */
const LAK='lwsm.listassist',sList=$('sList');let listAssist=true;
try{listAssist=localStorage.getItem(LAK)!=='0'}catch(e){}
sList.checked=listAssist;
sList.addEventListener('change',()=>{listAssist=sList.checked;try{localStorage.setItem(LAK,listAssist?'1':'0')}catch(e){}});
const sRot=$('sRot');sRot.checked=rotEdit;sRot.addEventListener('change',()=>{rotEdit=sRot.checked;try{localStorage.setItem(LRK,rotEdit?'1':'0')}catch(e){}});
const tabUnit=()=>tabMode==='s2'?'  ':tabMode==='s4'?'    ':'\t';
/* insert through the browser's editing command so Undo works; fall back to setRangeText */
const insText=t=>{if(t===''&&ed.selectionStart===ed.selectionEnd)return;     /* nothing to insert, nothing selected */
  inAuto=true;try{const done=typeof document.execCommand==='function'&&(t===''?document.execCommand('delete'):document.execCommand('insertText',false,t));   /* '' = delete the selection */
    if(!done){const s=ed.selectionStart,e=ed.selectionEnd;ed.setRangeText(t,s,e,'end');ed.dispatchEvent(new Event('input',{bubbles:true}))}}finally{inAuto=false}};
/* Ctrl+U / Ctrl+Shift+U (Cmd on a Mac): the selected text to UPPER / lower case (editor only). Nothing selected, or no change: nothing happens.
   toUpperCase / toLowerCase do not depend on the browser language (no Turkish i). The result stays selected, so the keys can be pressed again. */
const convCase=lower=>{const s=ed.selectionStart,e=ed.selectionEnd;if(s===e)return;
  const t=ed.value.slice(s,e),n=lower?t.toLowerCase():t.toUpperCase();if(n===t)return;
  insText(n);ed.setSelectionRange(s,s+n.length)};
/* Line commands (editor only): Shift+Enter = a blank line below, Alt+Shift+Enter = a blank line above, Alt+X = cut the line(s), Alt+Z = duplicate, Alt+W = select lines. Each is one edit, so one Undo. */
const lineStart=(t,p)=>p<=0?0:t.lastIndexOf('\n',p-1)+1;
const lineEnd=(t,p)=>{const i=t.indexOf('\n',p);return i<0?t.length:i};
/* [start of the first, end (before the line break) of the last] line touched by the selection; a selection that ends at the very start of a line does not touch that line */
const selLines=(t,s,e)=>{const p=(e>s&&t[e-1]==='\n')?e-1:e;return [lineStart(t,s),lineEnd(t,p)]};
const blankBelow=()=>{const t=ed.value,b=selLines(t,ed.selectionStart,ed.selectionEnd)[1];
  ed.setSelectionRange(b,b);insText('\n');revealPos(ed.selectionStart)};            /* the caret ends up on the new empty line; a selection is dropped */
/* Alt+Shift+Enter: an empty line above the current line (above the first line of a selection; the selection is dropped); the caret goes to the new empty line, nothing is carried over from the line below. */
const blankAbove=()=>{const t=ed.value,a=selLines(t,ed.selectionStart,ed.selectionEnd)[0];
  ed.setSelectionRange(a,a);insText('\n');ed.setSelectionRange(a,a);revealPos(a)};
/* copy text to the clipboard through a temporary text box (works without a secure connection); true if it worked. The editor's focus and selection are put back. */
const clipCopy=t=>{try{
  const af=document.activeElement;
  const ta=document.createElement('textarea');ta.value=t;ta.setAttribute('readonly','');ta.style.cssText='position:fixed;left:-9999px;top:0;opacity:0';document.body.appendChild(ta);
  ta.focus({preventScroll:true});ta.select();ta.setSelectionRange(0,t.length);
  let ok=false;try{ok=!!document.execCommand('copy')}catch(x){}
  ta.remove();if(af&&af.focus)af.focus({preventScroll:true});return ok}catch(x){return false}};
const copyText=t=>{const s=ed.selectionStart,e=ed.selectionEnd,d=ed.selectionDirection,ok=clipCopy(t);ed.setSelectionRange(s,e,d);return ok};   /* the editor's focus and selection are put back */
/* the Copy button of a code block in the preview: the code as shown, without the final line break */
const copyCode=(text,btn)=>{
  const done=()=>{btn.textContent='Copied';btn.classList.add('ok');clearTimeout(btn._t);btn._t=setTimeout(()=>{btn.textContent='Copy';btn.classList.remove('ok')},1200)};
  const legacy=()=>{if(clipCopy(text))done();else say('Could not copy to the clipboard',2000)};
  if(navigator.clipboard&&navigator.clipboard.writeText&&window.isSecureContext!==false)navigator.clipboard.writeText(text).then(done,legacy);else legacy()};
pv.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button.cb-copy');if(!b)return;
  const box=b.closest('.codeblock'),pre=box&&box.querySelector('pre');if(!pre)return;
  e.preventDefault();copyCode(pre.textContent.replace(/\n$/,''),b)});
/* Alt+X = cut the line(s): the clipboard gets the lines and their line break, the lines are deleted. The browser's own cut does both in one step (one Undo).
   The last line (no line break after it) also takes the line break before it; then the text is copied first and nothing is deleted if the copy fails. */
const delLine=()=>{const t=ed.value,s0=ed.selectionStart,e0=ed.selectionEnd,d0=ed.selectionDirection,[a,b]=selLines(t,s0,e0);if(t==='')return;
  const last=b>=t.length,from=(last&&a>0)?a-1:a,to=last?b:b+1;                      /* the line break goes with the line (for the last line: the one before it) */
  const caret=last&&a>0?lineStart(t,a-1):a;                                         /* the start of the line that moved up */
  const text=t.slice(a,b)+'\n',fail=()=>{ed.setSelectionRange(s0,e0,d0);say('Could not copy to the clipboard; nothing was deleted',2500)};
  const del=()=>{ed.setSelectionRange(from,to);insText('');ed.setSelectionRange(caret,caret)};
  if(!last){ed.setSelectionRange(from,to);let ok=false;try{ok=typeof document.execCommand==='function'&&document.execCommand('cut')}catch(x){}
    if(ok){ed.setSelectionRange(caret,caret);return}}
  if(copyText(text)){del();return}
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).then(()=>{if(ed.value===t)del()},fail);return}
  fail()};
/* make sure the line holding position p is on screen (not under the header) */
const revealPos=p=>{try{const y=yOf(p),lh=parseFloat(getComputedStyle(ed).lineHeight)||24,top=ed.scrollTop,vh=ed.clientHeight,topM=olNarrow()?8:refMargin(),botM=(olNarrow()?bar.offsetHeight:0)+8;
  if(y+lh>top+vh-botM)ed.scrollTop=y+lh-vh+botM;else if(y<top+topM)ed.scrollTop=Math.max(0,y-topM)}catch(x){}};
/* Alt+Shift+Up / Down = move the line(s) the selection touches by one line. The text of the two blocks is swapped in one edit (one Undo); the selection goes along with the lines. */
const moveLines=dir=>{const t=ed.value,s=ed.selectionStart,e=ed.selectionEnd,d=ed.selectionDirection,[a,b]=selLines(t,s,e);let dl;
  if(dir<0){if(a===0)return;const pa=lineStart(t,a-1),prev=t.slice(pa,a-1),block=t.slice(a,b);
    ed.setSelectionRange(pa,b);insText(block+'\n'+prev);dl=-(prev.length+1)}
  else{if(b>=t.length)return;const ne=lineEnd(t,b+1),block=t.slice(a,b),next=t.slice(b+1,ne);
    ed.setSelectionRange(a,ne);insText(next+'\n'+block);dl=next.length+1}
  ed.setSelectionRange(s+dl,e+dl,d);
  const v=ed.value,es=ed.selectionEnd;revealPos(dir<0?ed.selectionStart:(es>ed.selectionStart&&v[es-1]==='\n'?es-1:es))};
/* Alt+W / Alt+Shift+W = select whole lines and stretch or shrink the selection one line at a time. The line where it started stays: the other end moves.
   Alt+W moves that end one line down, Alt+Shift+W one line up. Which end moves is read from the selection itself (its direction), so a selection made another way works too:
   a forward selection (started at its top) is stretched at the bottom, a backward one at the top; the key that points the other way shrinks it. At one line, the key chooses
   the side, and the direction turns when the selection goes over to the other side. Nothing selected: the line. A part of a line: the lines it touches (nothing is shrunk yet). */
const stretchLines=dir=>{const t=ed.value,s=ed.selectionStart,e=ed.selectionEnd,backward0=ed.selectionDirection==='backward';let ns,ne,bw;
  const aligned=e>s&&s===lineStart(t,s)&&(e===t.length||t[e-1]==='\n');
  if(s===e){ns=lineStart(t,s);ne=Math.min(lineEnd(t,s)+1,t.length);bw=dir<0}
  else if(!aligned){const [a,b]=selLines(t,s,e);ns=a;ne=Math.min(b+1,t.length);bw=backward0}
  else{
    const last=lineStart(t,t[e-1]==='\n'?e-1:e),single=last===s;                       /* start of the last selected line */
    const down=()=>e>=t.length?e:Math.min(lineEnd(t,e)+1,t.length),up=()=>s>0?lineStart(t,s-1):0;
    if(single){if(dir>0){ns=s;ne=down();bw=false}else{ns=up();ne=e;bw=true}}           /* one line: the key chooses the side */
    else if(!backward0){if(dir>0){ns=s;ne=down()}else{ns=s;ne=last}bw=false}          /* the start is the anchor: the end moves */
    else{if(dir<0){ns=up();ne=e}else{ns=lineEnd(t,s)+1;ne=e}bw=true}}                  /* the end is the anchor: the start moves */
  ed.setSelectionRange(ns,ne,bw?'backward':'forward');revealPos(bw?ns:((ne>ns&&t[ne-1]==='\n')?ne-1:ne))};
const dupLine=()=>{const t=ed.value,s=ed.selectionStart,e=ed.selectionEnd,d=ed.selectionDirection;
  if(s===e){const a=lineStart(t,s),b=lineEnd(t,s);ed.setSelectionRange(b,b);insText('\n'+t.slice(a,b))}      /* no selection: the line, below it */
  else{ed.setSelectionRange(e,e);insText(t.slice(s,e))}                                                  /* a selection: right after it */
  ed.setSelectionRange(s,e,d)};                                                                          /* the caret / selection stays on the original */
ed.addEventListener('keydown',e=>{
  if(swallowEnter&&e.key==='Enter'){e.preventDefault();return}            /* the Enter that switched to the editor is still held down */
  if(e.key==='Escape'){tabFree=true;return}                      /* Esc, then Tab: leave the editor as usual */
  if(e.key!=='Tab'||e.ctrlKey||e.altKey||e.metaKey||e.isComposing){if(!['Shift','Control','Alt','Meta'].includes(e.key))tabFree=false;return}
  if(tabFree){tabFree=false;return}
  e.preventDefault();
  const t=ed.value,s=ed.selectionStart,en=ed.selectionEnd,unit=tabUnit();
  if(!e.shiftKey&&!t.slice(s,en).includes('\n')){insText(unit);return}
  /* several lines (or Shift+Tab): indent / outdent whole lines */
  const a=t.lastIndexOf('\n',s-1)+1;let b=t.indexOf('\n',en>s&&t[en-1]==='\n'?en-1:en);if(b<0)b=t.length;
  let first=0,total=0;
  const out=t.slice(a,b).split('\n').map((l,i)=>{let n=0,r=l;
    if(e.shiftKey){if(l[0]==='\t'){r=l.slice(1);n=-1}else{const k=Math.min(unit==='\t'?4:unit.length,/^ */.exec(l)[0].length);r=l.slice(k);n=-k}}
    else if(l){r=unit+l;n=unit.length}
    if(i===0)first=n;total+=n;return r});
  ed.setSelectionRange(a,b);insText(out.join('\n'));
  const ns=Math.max(a,s+first);ed.setSelectionRange(ns,Math.max(ns,en+total))});
ed.addEventListener('blur',()=>{tabFree=false});
/* List assist: Enter at the end of (or inside) a list line starts the next item.  - / * / +   1. / 1)   and the task form  - [ ]  (a checked task starts an unchecked one).
   The indentation is kept and numbers go up by one. On an item with no text Enter removes the marker (the indentation stays) and the assist stops for that line.
   Not used: with a selection, with the caret inside the marker, inside a fenced code block, in an HTML memo, or while the IME is converting.
   The numbers that follow are not renumbered. */
const LIST_RE=/^([ \t]*)([-*+]|\d{1,9}[.)])([ \t]+)(\[[ xX]\](?:[ \t]+|$))?(.*)$/;
const inFence=(t,upto)=>{let open=null;
  for(const line of t.slice(0,upto).split('\n')){const m=/^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if(!open){if(m&&!(m[1][0]==='`'&&m[2].includes('`')))open={c:m[1][0],n:m[1].length}}
    else if(m&&m[1][0]===open.c&&m[1].length>=open.n&&m[2].trim()==='')open=null}
  return !!open};
const listEnter=e=>{
  const t=ed.value,s=ed.selectionStart;if(s!==ed.selectionEnd)return false;
  const a=t.lastIndexOf('\n',s-1)+1;let le=t.indexOf('\n',a);if(le<0)le=t.length;
  const line=t.slice(a,le),m=LIST_RE.exec(line);if(!m)return false;
  if(/^[ \t]*([-*_])([ \t]*\1){2,}[ \t]*$/.test(line))return false;             /* a horizontal rule such as * * *  */
  const ind=m[1],mark=m[2],gap=m[3],box=m[4],body=m[5];
  if(s<a+ind.length+mark.length+gap.length+(box||'').length)return false;      /* the caret is inside the marker */
  if(isHtml(t)||inFence(t,a))return false;
  e.preventDefault();
  if(body.trim()===''){ed.setSelectionRange(a,le);insText(ind);return true}      /* empty item: drop the marker, keep the indentation */
  const num=/^(\d+)([.)])$/.exec(mark);
  const next=num?(num[1][0]==='0'&&num[1].length>1?String(+num[1]+1).padStart(num[1].length,'0'):String(+num[1]+1))+num[2]:mark;
  insText('\n'+ind+next+gap+(box?'[ ] ':''));return true};
/* Enter: carry over the leading whitespace of the line (on a blank indented line it removes the indent instead) */
ed.addEventListener('beforeinput',e=>{
  if(inAuto||e.isComposing||(e.inputType!=='insertLineBreak'&&e.inputType!=='insertParagraph'))return;
  if(listAssist&&listEnter(e))return;
  if(!autoIndent)return;
  const t=ed.value,s=ed.selectionStart,en=ed.selectionEnd,a=t.lastIndexOf('\n',s-1)+1,pre=t.slice(a,s),ind=/^[ \t]*/.exec(pre)[0];
  if(!ind)return;
  e.preventDefault();
  let le=t.indexOf('\n',en);if(le<0)le=t.length;
  if(s===en&&pre===ind&&/^[ \t]*$/.test(t.slice(en,le))){ed.setSelectionRange(a,le);insText('\n');return}
  insText('\n'+ind)});

/* settings: memo text size (5 levels, remembered) */
const FS=[12,14,16,20,24],FN=['Extra small','Small','Medium','Large','Extra large'],KF='lwsm.fs';
let fsLv=3;try{const v=+localStorage.getItem(KF);if(v>=1&&v<=5)fsLv=v}catch(e){}
const applyFs=(keep)=>{clearHit();olUpdate();colSync();document.documentElement.style.setProperty('--fs',FS[fsLv-1]+'px');fsr.value=fsLv;$('fo').textContent=FN[fsLv-1]+' ('+FS[fsLv-1]+'px)';
  if(keep)try{localStorage.setItem(KF,fsLv)}catch(e){}};
const openSet=()=>{if(!dS.open)dS.show();fsr.focus()};
fsr.addEventListener('input',()=>{fsLv=+fsr.value;applyFs(true)});
$('bFsR').onclick=()=>{fsLv=3;applyFs(true)};
$('bSet').onclick=openSet;$('xS').onclick=()=>dS.close();
const toast=$('toast');let toastT;
const say=(t,ms)=>{toast.textContent=t;toast.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>toast.classList.remove('on'),ms||1200)};
const fsStep=d=>{const n=Math.max(1,Math.min(5,fsLv+d));fsLv=n;applyFs(true);say('Text size: '+FN[n-1]+' ('+FS[n-1]+'px)')};
applyFs();

/* start: last used memo, in preview */
const last=memos.find(m=>m.id===localStorage.getItem(KC))||memos.slice().sort((a,b)=>b.updated-a.updated)[0];
if(last)load(last,true);else{load(newMemo(),false);ed.focus()}
/* first-run notice: shown once per browser (again only when DIS_VER changes); OK is required to continue */
const DIS_VER='1',DISK='lwsm.disclaimer';let disSeen=false;
const askDisclaimer=()=>{let v=null;try{v=localStorage.getItem(DISK)}catch(e){}if(disSeen||v===DIS_VER)return;dDis.showModal();$('bDisOk').focus()};
$('bDisOk').onclick=()=>{disSeen=true;try{localStorage.setItem(DISK,DIS_VER)}catch(e){}dDis.close()};
dDis.addEventListener('cancel',e=>e.preventDefault());
dDis.addEventListener('close',()=>{if(!disSeen)setTimeout(()=>{if(!dDis.open)dDis.showModal()},0);else focusBody()});   /* Esc cannot skip it */
/* remove the splash screen once the first memo has been painted, then show the notice if needed */
const splash=document.getElementById('splash');
if(splash)requestAnimationFrame(()=>requestAnimationFrame(()=>{splash.className='done';setTimeout(()=>{splash.remove();askDisclaimer()},300)}));
else askDisclaimer();

/* ---- links to headings:  ./#heading?id=MEMOID  (and  #heading  for the memo that is open) ----
   A heading is found by its text (spaces tidied; exact first, then ignoring case); the 2nd, 3rd ... heading with the same text is written heading~2, heading~3.
   Links that point at the app itself are handled here, in the page: no new tab, no reload. The address bar is cleaned afterwards (a reload then opens the last memo as usual). */
function normH(s){return s.replace(/\s+/g,' ').trim()}
function headText(h){const c=h.cloneNode(true);c.querySelectorAll('.hlink').forEach(x=>x.remove());return normH(c.textContent)}
function headList(){return [...pv.querySelectorAll('h1,h2,h3,h4,h5,h6')].map(h=>({h,t:headText(h)})).filter(x=>x.t)}
function encH(s){return s.replace(/[%#?&"'<>\s]/g,c=>c==="'"?'%27':encodeURIComponent(c))}     /* only what would be mistaken for syntax; Japanese stays readable */
function findHeading(spec){const list=headList();if(!list.length||!spec)return null;
  const look=eq=>{const r=list.find(x=>eq(x.t,spec));if(r)return r.h;
    const m=/^(.*)~(\d+)$/.exec(spec);if(m&&+m[2]>=2){const same=list.filter(x=>eq(x.t,m[1]));if(same.length>=+m[2])return same[+m[2]-1].h}return null};
  return look((a,b)=>a===b)||look((a,b)=>a.toLowerCase()===b.toLowerCase())}
function placeHeading(h){const m=olNarrow()?12:bar.offsetHeight+8;noHideUntil=Date.now()+400;
  pv.scrollTo({top:Math.max(0,pv.scrollTop+h.getBoundingClientRect().top-pv.getBoundingClientRect().top-m)})}
/* An image above the heading has no height until it is loaded; when it finishes, everything below it slides down and the heading leaves its place.
   So the heading is put back each time such an image finishes (or fails). This ends when the last one is done, after 8 seconds, when the person
   scrolls by hand (wheel, touch, pointer, key), or when the preview is drawn again (the heading is then gone from the page). */
function holdHeading(h){
  const imgs=[...pv.querySelectorAll('img')].filter(x=>!x.complete&&(h.compareDocumentPosition(x)&Node.DOCUMENT_POSITION_PRECEDING)&&!x.contains(h));
  if(!imgs.length)return;
  let left=imgs.length,done=false,tm=0;const ev=['wheel','touchstart','pointerdown'];
  const stop=()=>{if(done)return;done=true;clearTimeout(tm);ev.forEach(n=>pv.removeEventListener(n,stop));document.removeEventListener('keydown',stop,true);
    imgs.forEach(x=>{x.removeEventListener('load',one);x.removeEventListener('error',one)})};
  const one=()=>{if(done)return;if(!h.isConnected){stop();return}placeHeading(h);if(--left<=0)stop()};
  imgs.forEach(x=>{if(x.getAttribute('loading')==='lazy')x.loading='eager';x.addEventListener('load',one);x.addEventListener('error',one)});   /* a lazy image far above would never load, and so never settle */
  ev.forEach(n=>pv.addEventListener(n,stop,{passive:true}));document.addEventListener('keydown',stop,true);tm=setTimeout(stop,8000)}
function scrollToHeading(h){placeHeading(h);holdHeading(h);
  h.classList.remove('hflash');void h.offsetWidth;h.classList.add('hflash');setTimeout(()=>h.classList.remove('hflash'),1300)}
function clearHash(){try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}}
function isAppLink(raw){try{const u=new URL(raw,document.baseURI),L=new URL(location.href),n=p=>p.replace(/index\.html$/,'');return u.origin===L.origin&&n(u.pathname)===n(L.pathname)&&u.search===L.search}catch(e){return false}}
/* soft: a plain #anchor that was clicked - only taken when that heading exists (otherwise the browser's own anchor behaviour stays) */
function applyHashLink(hash,soft){
  if(!hash||hash.length<2)return false;
  const raw=hash.slice(1),i=raw.lastIndexOf('?id='),dec=s=>{try{return decodeURIComponent(s)}catch(e){return s}};
  const spec=normH(dec(i<0?raw:raw.slice(0,i))),idp=i<0?null:dec(raw.slice(i+4).split('&')[0]);
  if(idp===null||idp===''){                                           /* the memo that is open */
    if(!spec||!cur)return false;
    if(soft){const h=findHeading(spec);if(!h)return false;scrollToHeading(h);return true}
    if(!preview)load(cur,true);
    requestAnimationFrame(()=>{const h=findHeading(spec);if(h)scrollToHeading(h);else say('Heading not found',2200)});clearHash();return true}
  const m=memos.find(x=>String(x.id)===idp);                           /* another memo (or the same one): shown in the preview, whatever the tag filter says */
  if(!m){say('Memo not found',2200);clearHash();return true}
  flush();if(m!==cur||!preview)load(m,true);
  if(spec)requestAnimationFrame(()=>{const h=findHeading(spec);if(h)scrollToHeading(h);else say('Heading not found',2200)});
  clearHash();return true}
/* the clip icon after every heading of the preview */
function decorateHeadings(){const HL_SVG='<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>';   /* inside the function: it runs at start-up, before the constants further down exist */
  for(const h of pv.querySelectorAll('h1,h2,h3,h4,h5,h6')){if(h.querySelector(':scope > .hlink')||!headText(h))continue;
  const b=document.createElement('button');b.type='button';b.className='hlink';b.tabIndex=-1;b.setAttribute('aria-label','Copy a link to this heading');b.title='Copy a link to this heading';b.innerHTML=HL_SVG;h.append(b)}}
const copyLink=(text,btn)=>{const done=()=>{btn.classList.add('ok');setTimeout(()=>btn.classList.remove('ok'),1000);say('Link copied',1500)};
  const legacy=()=>{if(clipCopy(text))done();else say('Could not copy to the clipboard',2000)};
  if(navigator.clipboard&&navigator.clipboard.writeText&&window.isSecureContext!==false)navigator.clipboard.writeText(text).then(done,legacy);else legacy()};
pv.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button.hlink');if(!b)return;
  const h=b.parentElement;if(!h||!/^H[1-6]$/.test(h.tagName)||!cur)return;
  e.preventDefault();const list=headList(),me=list.find(x=>x.h===h);if(!me)return;
  const n=list.filter(y=>y.t===me.t).indexOf(me)+1,ea=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  copyLink('<a href="./#'+encH(me.t)+(n>1?'~'+n:'')+'?id='+encodeURIComponent(cur.id)+'" target="_self">'+ea(me.t+' - '+(ttl(cur)||'(untitled)'))+'</a>',b)});
/* Printing. The page is a window of fixed size with the memo scrolling inside it, so a plain print would only get what is in the window. For a print, #pv is filled with the whole rendered memo
   (in the editor too, from the text as it is now) and shown in full; the rules in style.css (@media print) hide the rest of the page and lay the text out for paper. Embedded frames do not print:
   each becomes one line with its title and (the beginning of) its address. The title of the page is the title of the memo while printing (it becomes the name of a PDF). Afterwards the screen is put back. */
let printSt=null;
const printPrepare=()=>{if(printSt||!cur)return;
  printSt={preview,hidden:pv.hidden,st:pv.scrollTop};
  if(!ed.hidden)cur.text=ed.value;                       /* as the editor has it now */
  pv.innerHTML=render(cur.text);pv.hidden=false;
  pv.querySelectorAll('iframe').forEach(f=>{const p=document.createElement('p'),a=f.getAttribute('src')||'';p.className='pr-embed';
    p.textContent='\u25B6 '+(f.title||'Embedded content')+' \u2014 '+(a.length>100?a.slice(0,100)+'\u2026':a);f.replaceWith(p)});
  document.title=ttl(cur)||BASE};
const printDone=()=>{if(!printSt)return;const t=printSt;printSt=null;
  if(t.preview){pv.innerHTML=render(cur.text);olBuild();decorateHeadings();pv.scrollTop=t.st}else pv.innerHTML='';
  pv.hidden=t.hidden;setTitle()};
addEventListener('beforeprint',printPrepare);addEventListener('afterprint',printDone);
try{const mq=matchMedia('print');const f=e=>e.matches?printPrepare():printDone();mq.addEventListener?mq.addEventListener('change',f):mq.addListener&&mq.addListener(f)}catch(e){}   /* browsers that do not send beforeprint */
addEventListener('hashchange',()=>{if(location.hash.length>1)applyHashLink(location.hash)});
applyHashLink(location.hash);                       /* the app was opened with such a link */
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
})();
