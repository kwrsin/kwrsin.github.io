'use strict';
const L={
ja:{go:'開く (Alt+O)',badUrl:'開けないURLです',delUrl:'URLを削除',fold:'折りたたみ (Alt+V)',new:'新規',open:'開く',save:'保存',import:'インポート',export:'エクスポート',props:'プロパティ',search:'検索 (Alt+F)',add:'ノード作成',del:'ノードを削除',copy:'コピー',cut:'切り取り',paste:'貼り付け',dup:'複製',color:'色',name:'キー名',addP:'プロパティ追加',link:'リンク追加…',broken:'(切れたリンク)',none:'ノードを選択してください',recent:'最近開いたファイル',pick:'ファイルを選択…',last:'前回のファイルを開く',close:'閉じる',discard:'未保存の変更を破棄しますか？',bad:'読み込めないファイルです',saved:'保存しました',ok:'同意して始める',disc:'本ソフトは無保証です。データの損失などについて作者は責任を負いません。重要なデータはバックアップしてください。',help:`Tab 子ノード / Enter 兄弟ノード
矢印・Alt+H J K L 移動
Alt+O URLを開く / Alt+V 折りたたみ
Alt+↑↓ 順番入れ替え
Ctrl+C コピー / X 切り取り / V 貼り付け / D 複製
Backspace ノード・プロパティ削除
F2・ダブルクリック プロパティ編集
Alt+E エクスポート / Alt+I インポート
Ctrl+S 保存 / Ctrl+O 開く
Alt+< > 縮小・拡大 / Ctrl+U 中央表示
Alt+F 検索 (Enterで次へ) / Alt+P プロパティ
Esc 選択解除 / Ctrl+Z, Ctrl+Shift+Z 元に戻す・やり直し
Ctrl・Shift+クリック 複数選択
開く画面: Ctrl+N/P または矢印、Enter

保存先のあるプロジェクトは自動保存します。
配列・オブジェクトは、参照先のノードを作ってからリンクします。
外部ライブラリは使用していません。`},
en:{go:'Open link (Alt+O)',badUrl:'Cannot open this URL',delUrl:'Remove URL',fold:'Fold (Alt+V)',new:'New',open:'Open',save:'Save',import:'Import',export:'Export',props:'Properties',search:'Search (Alt+F)',add:'Add node',del:'Delete node',copy:'Copy',cut:'Cut',paste:'Paste',dup:'Duplicate',color:'Color',name:'Key name',addP:'Add property',link:'Add link…',broken:'(broken link)',none:'Select a node',recent:'Recent files',pick:'Choose file…',last:'Reopen last file',close:'Close',discard:'Discard unsaved changes?',bad:'Cannot read this file',saved:'Saved',ok:'Agree and start',disc:'Provided without warranty. The author is not liable for data loss. Back up important data.',help:`Tab child / Enter sibling
Arrows, Alt+H J K L move
Alt+O open URL / Alt+V fold
Alt+Up/Down reorder
Ctrl+C copy / X cut / V paste / D duplicate
Backspace delete node or property
F2 / double-click edit properties
Alt+E export / Alt+I import
Ctrl+S save / Ctrl+O open
Alt+< > zoom / Ctrl+U center
Alt+F search (Enter: next) / Alt+P properties
Esc deselect / Ctrl+Z, Ctrl+Shift+Z undo, redo
Ctrl/Shift+click multi-select
Open dialog: Ctrl+N/P or arrows, Enter

Projects that have a file are saved automatically.
For arrays and objects, create the target node first, then link it.
No third-party libraries.`}};
const lang=navigator.language.startsWith('ja')?'ja':'en',T=L[lang];
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const view=$('#view'),tree=$('#tree'),side=$('#side'),dlg=$('#dlg'),menu=$('#menu');
const mk=(name='node')=>({id:crypto.randomUUID(),name,color:'#7b93a7',open:true,url:'',props:[],children:[]});
let root=mk('root'),sel=new Set,cur=null,undo=[],redo=[],dirty=false,handle=null,clip=[],zoom=1,query='',drag=[];
const all=(n=root,p=null,o=[])=>{o.push({n,p});n.children.forEach(c=>all(c,n,o));return o};
const find=id=>all().find(x=>x.n.id===id);
const picked=()=>[...sel].map(find).filter(Boolean);
/* 選択の祖先が選択済みなら除く */
const tops=()=>{const inside=new Set;picked().forEach(x=>all(x.n).slice(1).forEach(y=>inside.add(y.n.id)));return picked().filter(x=>!inside.has(x.n.id))};
function edit(fn,panel=true){const b=JSON.stringify(root);fn();if(b===JSON.stringify(root))return;undo.push(b);if(undo.length>200)undo.shift();redo=[];dirty=true;draw(panel)}
function hist(a,b){if(!a.length)return;b.push(JSON.stringify(root));root=JSON.parse(a.pop());dirty=true;sel=new Set([...sel].filter(find));if(!find(cur))cur=null;draw()}
function select(id,multi){if(multi){sel.has(id)?sel.delete(id):sel.add(id);cur=sel.has(id)?id:[...sel].pop()||null}else{sel=new Set(id?[id]:[]);cur=id}draw();const e=id&&tree.querySelector(`[data-id="${CSS.escape(id)}"]`);if(e){e.focus({preventScroll:true});e.scrollIntoView({block:'nearest',inline:'nearest'})}}
function html(n){return `<div class="br"><div class="node${sel.has(n.id)?' sel':''}${query&&match(n)?' hit':''}" tabindex="0" draggable="true" data-id="${esc(n.id)}" style="--c:${esc(n.color)}"><span>${esc(n.name)}</span>${n.url?'<button tabindex="-1" data-link title="URL">📎</button>':''}${n.children.length?`<button tabindex="-1" data-fold>${n.open?'−':'+'+n.children.length}</button>`:''}</div>${n.open&&n.children.length?`<div class="kids">${n.children.map(html).join('')}</div>`:''}</div>`}
let autoT,writing=Promise.resolve();
function autosave(){clearTimeout(autoT);if(!handle||!dirty)return;autoT=setTimeout(()=>{writing=writing.then(async()=>{const h=handle,r=root;if(!h||!dirty||await h.queryPermission({mode:'readwrite'})!=='granted')return;const text=serialize();await write(h,text);if(root===r&&serialize()===text){dirty=false;title()}}).catch(e=>console.warn('autosave',e))},800)}
const serialize=()=>JSON.stringify({app:'node-to-json',version:1,root},null,2);
const title=()=>document.title=(dirty?'● ':'')+(handle?.name||'Node to JSON');
function draw(panel=true){const f=document.activeElement?.dataset?.id;tree.innerHTML=html(root);if(f)tree.querySelector(`[data-id="${CSS.escape(f)}"]`)?.focus({preventScroll:true});if(panel)drawSide();title();autosave()}
const TYPES=['string','number','boolean','path','object','array'];
const init=t=>({number:0,boolean:false,object:'',array:[]})[t]??'';
function drawSide(){const n=find(cur)?.n;if(!n){side.innerHTML=`<p>${T.none}</p>`;return}
const nodes=all().map(x=>x.n),label=id=>esc(nodes.find(m=>m.id===id)?.name??T.broken),opts=v=>`<option value="">${T.link}</option>`+nodes.map(m=>`<option value="${esc(m.id)}"${m.id===v?' selected':''}>${esc(m.name)}</option>`).join('');
const val=p=>p.t==='boolean'?`<label class="v"><input type="checkbox" data-k="v"${p.v?' checked':''}> ${p.v}</label>`:p.t==='object'?`<select class="v" data-k="v">${opts(p.v)}</select>${p.v?'<button class="v" data-unlink="0">⛓ ✕</button>':''}`:p.t==='array'?p.v.map((id,j)=>`<button class="v" data-unlink="${j}">${label(id)} ✕</button>`).join('')+`<select class="v" data-k="push">${opts()}</select>`:`<input class="v" data-k="v" type="${p.t==='number'?'number':'text'}" step="any" value="${esc(p.v)}">`;
side.innerHTML=`<label>${T.name}<input type="text" data-n="name" value="${esc(n.name)}"></label><p><label>${T.color} <input type="color" data-n="color" value="${esc(n.color)}"></label></p>${n.props.map((p,i)=>`<div class="prop" tabindex="0" data-i="${i}"><input type="text" data-k="n" value="${esc(p.n)}" aria-label="${T.name}"><select data-k="t">${TYPES.map(t=>`<option${t===p.t?' selected':''}>${t}</option>`).join('')}</select><button data-rm aria-label="delete">✕</button>${val(p)}</div>`).join('')}<button data-addp>＋ ${T.addP}</button><p><label>URL<input type="text" data-n="url" inputmode="url" placeholder="https://" value="${esc(n.url)}"></label>${n.url?`<button data-go>${T.go}</button> <button data-delurl>✕ ${T.delUrl}</button>`:''}</p>`}
side.onchange=e=>{const t=e.target,n=find(cur)?.n;if(!n)return;const i=t.closest('.prop')?.dataset.i,k=t.dataset.k,f=t.dataset.n;
if(f){edit(()=>(f==='color'?picked().map(x=>x.n):[n]).forEach(m=>m[f]=t.value),false);if(f==='url'&&document.activeElement!==t)drawSide();return}
const p=n.props[i];edit(()=>{if(k==='t'){p.t=t.value;p.v=init(p.t)}else if(k==='push'){if(t.value&&!p.v.includes(t.value))p.v.push(t.value)}else p[k]=p.t==='boolean'&&k==='v'?t.checked:p.t==='number'&&k==='v'?Number(t.value):t.value},k!=='n'&&!['string','number','path'].includes(p.t)||k==='t')};
let typeT;side.oninput=e=>{const t=e.target;if(!t.matches('textarea,input[type=text],input[type=number]'))return;clearTimeout(typeT);typeT=setTimeout(()=>{if(t.isConnected)side.onchange({target:t})},800)};
side.onclick=e=>{const b=e.target.closest('button');if(!b)return;const n=find(cur).n,i=b.closest('.prop')?.dataset.i;if(b.dataset.go!==undefined)return openUrl(n);if(b.dataset.delurl!==undefined)return edit(()=>n.url='');edit(()=>{if(b.dataset.addp!==undefined)n.props.push({t:'string',n:'key'+(n.props.length+1),v:''});else if(b.dataset.rm!==undefined)n.props.splice(i,1);else if(b.dataset.unlink!==undefined){const p=n.props[i];p.t==='array'?p.v.splice(b.dataset.unlink,1):p.v=''}})};
/* ノード操作 */
function openUrl(n){const s=String(n?.url||'').trim();if(!s)return;try{const u=new URL(/^[a-z][a-z\d+.-]*:(?!\d)/i.test(s)?s:'https://'+s);if(!['http:','https:','mailto:'].includes(u.protocol))throw 0;window.open(u.href,'_blank','noopener')}catch{alert(T.badUrl)}}
function fold(){const n=find(cur)?.n;if(n?.children.length){n.open=!n.open;draw(false)}}
function add(sibling){const x=find(cur)||{n:root,p:null},c=mk(),into=sibling&&x.p?x.p:x.n;edit(()=>{into.open=true;into.children.splice(sibling&&x.p?into.children.indexOf(x.n)+1:into.children.length,0,c)});select(c.id);side.classList.remove('closed');const f=side.querySelector('[data-n=name]');f.focus();f.select()}
function remove(){edit(()=>tops().forEach(x=>{if(x.p)x.p.children.splice(x.p.children.indexOf(x.n),1)}));sel.clear();cur=null;draw()}
const copy=()=>{clip=tops().map(x=>JSON.stringify(x.n))};
function clone(s){const n=JSON.parse(s),m=new Map,l=all(n);l.forEach(({n})=>{const id=crypto.randomUUID();m.set(n.id,id);n.id=id});l.forEach(({n})=>n.props.forEach(p=>{if(p.t==='object')p.v=m.get(p.v)||p.v;if(p.t==='array')p.v=p.v.map(v=>m.get(v)||v)}));return n}
function paste(){const to=find(cur)?.n||root;edit(()=>{to.open=true;clip.forEach(s=>to.children.push(clone(s)))})}
function dup(){edit(()=>tops().forEach(x=>{if(x.p)x.p.children.splice(x.p.children.indexOf(x.n)+1,0,clone(JSON.stringify(x.n)))}))}
function nav(d){const x=find(cur);if(!x)return select(root.id);const s=x.p?.children,i=s?.indexOf(x.n);if(d==='l'&&x.p)select(x.p.id);if(d==='r'&&x.n.children.length){if(!x.n.open){x.n.open=true}select(x.n.children[0].id)}if((d==='u'||d==='d')&&s){const m=s[i+(d==='u'?-1:1)];if(m)select(m.id)}}
function reorder(d){const x=find(cur);if(!x?.p)return;const s=x.p.children,i=s.indexOf(x.n),j=i+d;if(s[j])edit(()=>[s[i],s[j]]=[s[j],s[i]])}
/* 検索 */
const match=n=>[n.name,n.url,...n.props.flatMap(p=>[p.n,Array.isArray(p.v)?'':p.v])].join('\n').toLowerCase().includes(query);
$('#q').oninput=e=>{query=e.target.value.toLowerCase();draw(false)};
$('#q').onkeydown=e=>{if(e.key!=='Enter'||e.isComposing)return;const h=all().filter(x=>match(x.n));if(!h.length)return;const t=h[(h.findIndex(x=>x.n.id===cur)+1)%h.length];for(let p=t.p;p;p=find(p.id).p)p.open=true;select(t.n.id);center();$('#q').focus()};
const center=()=>tree.querySelector('.node.sel[data-id="'+CSS.escape(cur||'')+'"]')?.scrollIntoView({block:'center',inline:'center'});
const scale=f=>{zoom=Math.min(3,Math.max(.3,zoom*f));tree.style.zoom=zoom};
/* ファイル */
const db=(mode,fn)=>new Promise((res,rej)=>{const o=indexedDB.open('n2j',1);o.onupgradeneeded=()=>o.result.createObjectStore('s');o.onerror=rej;o.onsuccess=()=>{const t=o.result.transaction('s',mode),r=fn(t.objectStore('s'));t.oncomplete=()=>res(r.result);t.onerror=rej}});
const recents=async()=>await db('readonly',s=>s.get('recent')).catch(()=>[])||[];
async function remember(h){const l=[h];for(const r of await recents())if(!await h.isSameEntry(r))l.push(r);await db('readwrite',s=>s.put(l.slice(0,10),'recent'))}
function norm(n){if(!n||typeof n.name!=='string')throw 0;return{...mk(n.name),...n,id:String(n.id||crypto.randomUUID()),color:/^#[\da-f]{6}$/i.test(n.color)?n.color:'#7b93a7',props:(n.props||[]).filter(p=>TYPES.includes(p.t)).map(p=>({...p,v:p.t==='array'?[].concat(p.v||[]):p.v})),children:(n.children||[]).map(norm)}}
const parse=async f=>norm(JSON.parse(await f.text()).root);
const sure=()=>!dirty||confirm(T.discard);
function load(r,h){root=r;handle=h;undo=[];redo=[];dirty=false;sel.clear();cur=null;draw();select(root.id)}
async function openHandle(h){try{if(await h.queryPermission({mode:'readwrite'})!=='granted'&&await h.requestPermission({mode:'readwrite'})!=='granted')return;if(!sure())return;load(await parse(await h.getFile()),h);dlg.close();await remember(h)}catch{alert(T.bad)}}
function choose(cb){const f=$('#file');f.onchange=async()=>{try{cb(await parse(f.files[0]))}catch{alert(T.bad)}f.value=''};f.click()}
const types=[{description:'Node to JSON',accept:{'application/json':['.n2j','.json']}}];
async function pick(){if(!window.showOpenFilePicker){dlg.close();return choose(r=>sure()&&load(r,null))}try{const[h]=await showOpenFilePicker({types});await openHandle(h)}catch{}}
function download(text,name){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
async function write(h,text){const w=await h.createWritable();await w.write(text);await w.close()}
async function save(){document.activeElement.blur?.();clearTimeout(autoT);await writing;const text=serialize();try{if(!window.showSaveFilePicker)download(text,'project.n2j');else{handle||=await showSaveFilePicker({types,suggestedName:'project.n2j'});await write(handle,text);await remember(handle)}dirty=false;draw(false)}catch(e){if(e.name!=='AbortError')alert(e.message)}}
function toJSON(n,seen=new Set){if(!n)return null;if(seen.has(n.id))return{$ref:n.name};seen=new Set(seen).add(n.id);const m=new Map,put=(k,v)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(v)},ref=id=>toJSON(find(id)?.n,seen);n.props.forEach(p=>put(p.n,p.t==='object'?ref(p.v):p.t==='array'?p.v.map(ref):p.v));n.children.forEach(c=>put(c.name,toJSON(c,seen)));return Object.fromEntries([...m].map(([k,v])=>[k,v.length>1?v:v[0]]))}
async function exportJSON(){const n=find(cur)?.n||root,text=JSON.stringify(Object.fromEntries([[n.name,toJSON(n)]]),null,2),name=n.name.replace(/[\\/:*?"<>|]/g,'_')+'.json';try{window.showSaveFilePicker?await write(await showSaveFilePicker({suggestedName:name}),text):download(text,name)}catch(e){if(e.name!=='AbortError')alert(e.message)}}
/* ダイアログとメニュー */
function show(h){dlg.innerHTML=h+`<p><button data-close>${T.close}</button></p>`;dlg.open||dlg.showModal()}
async function openDialog(){const l=await recents();let i=0;show(`<h3>${T.recent}</h3><ul>${l.map((h,j)=>`<li data-r="${j}">${esc(h.name)}</li>`).join('')}</ul><button data-pick>${T.pick}</button>`);const items=dlg.querySelectorAll('li'),mark=()=>items.forEach((e,j)=>e.classList.toggle('on',j===i));mark();
dlg.onclick=e=>{const d=e.target.dataset;if(d.r)openHandle(l[d.r]);if(d.pick!==undefined)pick();if(d.close!==undefined)dlg.close()};
dlg.onkeydown=e=>{const k=e.key,step=k==='ArrowDown'||e.ctrlKey&&k==='n'?1:k==='ArrowUp'||e.ctrlKey&&k==='p'?-1:0;if(step&&l.length){e.preventDefault();i=(i+step+l.length)%l.length;mark()}else if(k==='Enter'&&l[i]){e.preventDefault();openHandle(l[i])}}}
function info(body,btn){show(body);dlg.onkeydown=null;if(btn)dlg.querySelector('[data-close]').textContent=btn;dlg.onclick=e=>{if(e.target.dataset.close!==undefined){if(btn)localStorage.setItem('n2j-ok','1');dlg.close()}}}
function showMenu(x,y){menu.innerHTML=[...(find(cur)?.n.url?['go']:[]),'fold','add','del','copy','cut','paste','dup'].map(k=>`<button data-m="${k}">${T[k]}</button>`).join('');menu.hidden=false;menu.style.left=Math.max(0,Math.min(x,innerWidth-menu.offsetWidth-8))+'px';menu.style.top=Math.max(0,Math.min(y,innerHeight-menu.offsetHeight-8))+'px'}
const help=$('#help');
function showHelp(){help.innerHTML=`<div><button>← ${T.close}</button><pre>${T.help}</pre></div>`;help.hidden=false;const b=help.querySelector('button');b.onclick=()=>help.hidden=true;b.focus()}
function editProps(){if(!cur)return;side.classList.remove('closed');(side.querySelector('.prop input')||side.querySelector('[data-n=name]'))?.focus()}
let last={};
const act={new:()=>sure()&&load(mk('root'),null),open:openDialog,save,export:exportJSON,
import:()=>choose(r=>{const to=find(cur)?.n||root;edit(()=>{to.open=true;to.children.push(clone(JSON.stringify(r)))})}),
menu:()=>showMenu(16,innerHeight),go:()=>openUrl(find(cur)?.n),fold,props:()=>side.classList.toggle('closed'),help:showHelp,
add:()=>add(),del:remove,copy,cut:()=>{copy();remove()},paste,dup};
document.addEventListener('click',e=>{const d=(e.target.closest('[data-a],[data-m]')||e.target).dataset;if(!d.m)menu.hidden=true;if(d.a){e.stopPropagation();act[d.a]()}if(d.m){menu.hidden=true;act[d.m]()}});
tree.onclick=e=>{const n=e.target.closest('.node');if(!n)return;if(e.target.dataset.link!==undefined)return openUrl(find(n.dataset.id).n);if(e.target.dataset.fold!==undefined){const m=find(n.dataset.id).n;m.open=!m.open;draw(false)}else{const id=n.dataset.id,multi=e.ctrlKey||e.metaKey||e.shiftKey,twice=!multi&&last.id===id&&e.timeStamp-last.t<400;last={id,t:e.timeStamp};select(id,multi);if(twice)editProps()}};
view.oncontextmenu=e=>{e.preventDefault();const n=e.target.closest('.node');if(n&&!sel.has(n.dataset.id))select(n.dataset.id);showMenu(e.clientX,e.clientY)};
view.onpointerdown=e=>{if(e.pointerType!=='mouse'||e.button||e.target.closest('.node'))return;document.activeElement.blur?.();const x=e.clientX+view.scrollLeft,y=e.clientY+view.scrollTop;view.setPointerCapture(e.pointerId);view.onpointermove=m=>view.scrollTo(x-m.clientX,y-m.clientY);view.onpointerup=()=>view.onpointermove=null};
view.addEventListener('wheel',e=>{if(e.ctrlKey){e.preventDefault();scale(e.deltaY<0?1.1:.9)}},{passive:false});
/* ドラッグ&ドロップ */
const zone=(e,el)=>{const r=el.getBoundingClientRect(),y=(e.clientY-r.top)/r.height;return y<.25?'before':y>.75?'after':'in'};
const unmark=()=>tree.querySelectorAll('[class*=drop-]').forEach(e=>e.classList.remove('drop-in','drop-before','drop-after'));
tree.ondragstart=e=>{const id=e.target.dataset.id;drag=sel.has(id)?tops().map(x=>x.n.id):[id];e.dataTransfer.setData('text/plain',id)};
tree.ondragend=()=>{drag=[];unmark()};
addEventListener('dragover',e=>{e.preventDefault();unmark();const el=e.target.closest?.('.node');if(el&&drag.length)el.classList.add('drop-'+zone(e,el))});
addEventListener('drop',async e=>{e.preventDefault();unmark();const item=e.dataTransfer.items[0];
if(item?.kind==='file'){const f=e.dataTransfer.files[0],hp=item.getAsFileSystemHandle?.();const h=await hp;if(h)return openHandle(h);try{const r=await parse(f);if(sure())load(r,null)}catch{alert(T.bad)}return}
const el=e.target.closest?.('.node');if(!el||!drag.length)return;const t=find(el.dataset.id),z=zone(e,el),moving=drag.map(find).filter(x=>x?.p);
if(moving.some(x=>all(x.n).some(y=>y.n===t.n)))return;const into=z==='in'||!t.p?t.n:t.p;
edit(()=>{moving.forEach(x=>x.p.children.splice(x.p.children.indexOf(x.n),1));let i=into===t.n?into.children.length:into.children.indexOf(t.n)+(z==='after');into.children.splice(i,0,...moving.map(x=>x.n));into.open=true});drag=[]});
/* ショートカット */
addEventListener('keydown',e=>{if(e.isComposing||dlg.open)return;
if(e.key==='Escape'&&(!help.hidden||!menu.hidden)){e.preventDefault();help.hidden=menu.hidden=true;return}
if(!help.hidden)return;
if(e.key==='F2'){e.preventDefault();return editProps()}const c=e.ctrlKey||e.metaKey,a=e.altKey,k=e.key.toLowerCase(),t=e.target,stop=()=>e.preventDefault();
if(c&&k==='s'){stop();return save()}if(c&&k==='o'){stop();return openDialog()}
if(a){const f={KeyF:()=>$('#q').focus(),KeyP:act.props,KeyE:exportJSON,KeyI:act.import,Comma:()=>scale(1/1.15),Period:()=>scale(1.15),KeyH:()=>nav('l'),KeyL:()=>nav('r'),KeyO:act.go,KeyK:()=>nav('u'),KeyJ:()=>nav('d'),KeyV:fold,ArrowUp:()=>reorder(-1),ArrowDown:()=>reorder(1),ArrowLeft:()=>nav('l'),ArrowRight:()=>nav('r')}[e.code];if(f){stop();f()}return}
if(k==='escape'){menu.hidden=true;t.blur?.();return select(null)}
if(k==='enter'&&t.dataset.n==='name'){stop();t.blur();return select(cur)}
if(t.classList.contains('prop')&&k==='backspace'){stop();return edit(()=>find(cur).n.props.splice(t.dataset.i,1))}
if(!(t===document.body||tree.contains(t)))return;
if(c){const f={c:copy,x:act.cut,v:paste,d:dup,u:center,z:()=>e.shiftKey?hist(redo,undo):hist(undo,redo)}[k];if(f){stop();f()}return}
const f={tab:()=>add(),enter:()=>add(true),backspace:remove,delete:remove,arrowleft:()=>nav('l'),arrowright:()=>nav('r'),arrowup:()=>nav('u'),arrowdown:()=>nav('d')}[k];if(f){stop();f()}});
addEventListener('beforeunload',e=>{if(dirty)e.preventDefault()});
/* 起動 */
document.documentElement.lang=lang;
document.querySelectorAll('header [data-a]').forEach(b=>{const l=b.querySelector('span');if(l){l.textContent=T[b.dataset.a];b.setAttribute('aria-label',T[b.dataset.a])}});$('#q').placeholder=T.search;
if(innerWidth<700)side.classList.add('closed');
load(root,null);
setTimeout(()=>{const s=$('#splash');s.classList.add('out');setTimeout(()=>s.remove(),300);startup()},900);
async function startup(){if(!localStorage.getItem('n2j-ok'))return info(`<p>${T.disc}</p>`,T.ok);const[h]=await recents();if(!h)return;if(await h.queryPermission({mode:'readwrite'})==='granted')openHandle(h);else{show(`<p>${esc(h.name)}</p><button data-last>${T.last}</button>`);dlg.onkeydown=null;dlg.onclick=e=>{if(e.target.dataset.last!==undefined)openHandle(h);if(e.target.dataset.close!==undefined)dlg.close()}}}
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
