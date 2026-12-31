'use strict';
const L={
ja:{go:'開く (Alt+O)',credit:'kwrsin + Claude (Anthropic) による共同作成',img:'画像URL',delImg:'画像を削除',badUrl:'開けないURLです',delUrl:'URLを削除',fold:'折りたたみ (Alt+V)',new:'新規',open:'開く',save:'保存',export:'エクスポート',props:'プロパティ',search:'検索',find:'検索',node:'ノードを検索:',jumps:'最近の移動先',noHit:'該当なし',add:'子ノード作成',sib:'兄弟ノード作成',openProps:'プロパティーを開く',del:'ノードを削除',copy:'コピー',cut:'切り取り',paste:'貼り付け',dup:'複製',color:'色',name:'キー名',addP:'プロパティ追加',link:'リンク追加…',broken:'(切れたリンク)',none:'ノードを選択してください',recent:'ブラウザ内のプロジェクト',pick:'ファイルを読み込む…',any:'すべて',delProj:'このプロジェクトをブラウザから削除しますか？',full:'ブラウザに保存できません。Ctrl+Sでファイルに保存してください。',last:'前回のファイルを開く',close:'閉じる',discard:'未保存の変更を破棄しますか？',bad:'読み込めないファイルです',saved:'保存しました',ok:'同意して始める',disc:'本ソフトは無保証です。データの損失などについて作者は責任を負いません。重要なデータはバックアップしてください。',help:`Tab 子ノード / Enter 兄弟ノード
矢印・Alt+H J K L 移動
Alt+O URLを開く / Alt+V 折りたたみ
Alt+↑↓ 順番入れ替え
Ctrl+C コピー / X 切り取り / V 貼り付け / D 複製
Backspace ノード・プロパティ削除
F2・ダブルクリック プロパティ編集
Alt+E エクスポート
Ctrl+S 保存 / Ctrl+O 開く
Alt+< > 縮小・拡大 / Ctrl+U 中央表示
Alt+F 検索の開閉 (Ctrl+N/Pで選択、Enterで移動)
 / Alt+I プロパティ
Esc 選択解除 / Ctrl+Z, Ctrl+Shift+Z 元に戻す・やり直し
Ctrl・Shift+クリック 複数選択
開く画面: Ctrl+N/P または矢印、Enter

編集内容はブラウザ内に自動保存します。Ctrl+Sはファイルをダウンロードします。
Alt+[ / Alt+] 移動履歴を戻る・進む
Alt+0 拡大率をリセット
Alt+T 樹形図型・同心円型の切り替え
Alt+* フルスクリーン On/Off
配列・オブジェクトは、参照先のノードを作ってからリンクします。
外部ライブラリは使用していません。`},
en:{go:'Open link (Alt+O)',credit:'Co-created by kwrsin + Claude (Anthropic)',img:'Image URL',delImg:'Remove image',badUrl:'Cannot open this URL',delUrl:'Remove URL',fold:'Fold (Alt+V)',new:'New',open:'Open',save:'Save',export:'Export',props:'Properties',search:'Search',find:'Search',node:'Search node:',jumps:'Recent jumps',noHit:'No matches',add:'Add child node',sib:'Add sibling node',openProps:'Open properties',del:'Delete node',copy:'Copy',cut:'Cut',paste:'Paste',dup:'Duplicate',color:'Color',name:'Key name',addP:'Add property',link:'Add link…',broken:'(broken link)',none:'Select a node',recent:'Projects in this browser',pick:'Load a file…',any:'All',delProj:'Delete this project from the browser?',full:'Cannot save in the browser. Press Ctrl+S to save a file.',last:'Reopen last file',close:'Close',discard:'Discard unsaved changes?',bad:'Cannot read this file',saved:'Saved',ok:'Agree and start',disc:'Provided without warranty. The author is not liable for data loss. Back up important data.',help:`Tab child / Enter sibling
Arrows, Alt+H J K L move
Alt+O open URL / Alt+V fold
Alt+Up/Down reorder
Ctrl+C copy / X cut / V paste / D duplicate
Backspace delete node or property
F2 / double-click edit properties
Alt+E export
Ctrl+S save / Ctrl+O open
Alt+< > zoom / Ctrl+U center
Alt+F toggle search (Ctrl+N/P, Enter)
 / Alt+I properties
Esc deselect / Ctrl+Z, Ctrl+Shift+Z undo, redo
Ctrl/Shift+click multi-select
Open dialog: Ctrl+N/P or arrows, Enter

Edits are saved in this browser. Ctrl+S downloads a file.
Alt+[ / Alt+] back / forward in node history
Alt+0 reset zoom
Alt+T switch tree / radial layout
Alt+* full screen on/off
For arrays and objects, create the target node first, then link it.
No third-party libraries.`}};
const lang=navigator.language.startsWith('ja')?'ja':'en',T=L[lang];
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const view=$('#view'),tree=$('#tree'),side=$('#side'),dlg=$('#dlg'),menu=$('#menu');
const mk=(name='node')=>({id:crypto.randomUUID(),name,color:'#7b93a7',open:true,url:'',img:'',props:[],children:[]});
let root=mk('root'),sel=new Set,cur=null,undo=[],redo=[],dirty=false,pid=crypto.randomUUID(),clip=[],zoom=1,query='',drag=[];
const all=(n=root,p=null,o=[])=>{o.push({n,p});n.children.forEach(c=>all(c,n,o));return o};
const find=id=>all().find(x=>x.n.id===id);
const picked=()=>[...sel].map(find).filter(Boolean);
/* 選択の祖先が選択済みなら除く */
const tops=()=>{const inside=new Set;picked().forEach(x=>all(x.n).slice(1).forEach(y=>inside.add(y.n.id)));return picked().filter(x=>!inside.has(x.n.id))};
function edit(fn,panel=true){const b=JSON.stringify(root);fn();if(b===JSON.stringify(root))return;undo.push(b);if(undo.length>200)undo.shift();redo=[];dirty=true;draw(panel)}
function hist(a,b){if(!a.length)return;b.push(JSON.stringify(root));root=JSON.parse(a.pop());dirty=true;sel=new Set([...sel].filter(find));if(!find(cur))cur=null;draw()}
let trail=[],pos=-1;
const record=id=>{if(!id||trail[pos]===id)return;trail=[...trail.slice(0,pos+1),id].slice(-100);pos=trail.length-1};
function travel(d){let i=pos+d;while(trail[i]&&(!find(trail[i])||trail[i]===cur))i+=d;const t=trail[i]&&find(trail[i]);if(!t)return;pos=i;for(let p=t.p;p;p=find(p.id).p)p.open=true;select(t.n.id,false,true)}
function select(id,multi,skip){if(multi){sel.has(id)?sel.delete(id):sel.add(id);cur=sel.has(id)?id:[...sel].pop()||null}else{sel=new Set(id?[id]:[]);cur=id}if(!skip)record(cur);draw();const e=id&&tree.querySelector(`[data-id="${CSS.escape(id)}"]`);if(e){e.focus({preventScroll:true});e.scrollIntoView({block:'nearest',inline:'nearest'})}}
function imgSrc(s){s=String(s||'').trim();if(!s)return'';if(/^data:image\//i.test(s))return s;try{const u=new URL(/^[a-z][a-z\d+.-]*:(?!\d)/i.test(s)?s:'https://'+s);return/^https?:$/.test(u.protocol)?u.href:''}catch{return''}}
let layout=localStorage.getItem('n2j:layout')==='radial'?'radial':'tree';
/* 同心円型: rootの子を12時から時計回りに配置。前半(0〜6時)は右へ、後半(6〜12時)は左へ樹形に広げる。
   各枝は専用の高さの帯を持つので、ノードが増減しても重ならない */
let leftIds=new Set;
function drawRadial(){const GAP=14,COL=56,items=[],byId=new Map;
(function walk(n,p){const it={n,p,kids:[]};items.push(it);byId.set(n.id,it);if(n.open)it.kids=n.children.map(c=>walk(c,it));return it})(root,null);
tree.innerHTML=`<div class="map"><svg></svg>${items.map(i=>html(i.n,true)).join('')}</div>`;
const map=tree.firstChild;items.forEach((it,i)=>{it.el=map.children[i+1];if(!it.p)it.el.classList.add('top');it.w=it.el.offsetWidth;it.h=it.el.offsetHeight});
const sum=l=>l.reduce((s,c)=>s+c.th,0)+GAP*Math.max(0,l.length-1);
const measure=it=>{it.kids.forEach(measure);it.th=Math.max(it.h,sum(it.kids))};
const top=items[0];measure(top);const c=top.kids;
/* 左右の高さがなるべく揃う位置で分ける(順番は保つ) */
let k=c.length,min=Infinity;for(let i=c.length;i>=Math.min(1,c.length);i--){const m=Math.max(sum(c.slice(0,i)),sum(c.slice(i)));if(m<min){min=m;k=i}}
const right=c.slice(0,k),left=c.slice(k).reverse(),half=Math.max(sum(right),sum(left),1)/2;leftIds=new Set(left.map(i=>i.n.id));
function place(it,near,y0,dir){it.dir=dir;it.near=near;it.x=near+dir*it.w/2;it.y=y0+it.th/2;let y=it.y-sum(it.kids)/2;it.kids.forEach(k=>{place(k,near+dir*(it.w+COL),y,dir);y+=k.th+GAP})}
top.x=0;top.y=0;[[right,1],[left,-1]].forEach(([list,dir])=>{let y=-sum(list)/2;list.forEach(it=>{const t=Math.min(1,Math.abs(y+it.th/2)/half);place(it,dir*(top.w/2+70+130*(1-t*t)),y,dir);y+=it.th+GAP})});
const x0=Math.min(...items.map(i=>i.x-i.w/2)),y0=Math.min(...items.map(i=>i.y-i.h/2)),W=Math.max(...items.map(i=>i.x+i.w/2))-x0,H=Math.max(...items.map(i=>i.y+i.h/2))-y0;
map.style.width=W+'px';map.style.height=H+'px';items.forEach(i=>{i.el.style.left=i.x-i.w/2-x0+'px';i.el.style.top=i.y-i.h/2-y0+'px'});
const svg=map.firstChild,pt=(x,y)=>(x-x0)+' '+(y-y0);svg.setAttribute('width',W);svg.setAttribute('height',H);
svg.innerHTML=items.slice(1).map(i=>{const p=i.p,sx=p.p?p.near+p.dir*p.w:0,mx=(sx+i.near)/2,c1=p.p?pt(mx,p.y):pt(0,i.y*.7);return `<path d="M${pt(sx,p.y)}C${c1} ${pt(mx,i.y)} ${pt(i.near,i.y)}" stroke="${esc(i.n.color)}"/>`}).join('')}
function setLayout(v){layout=v;try{localStorage.setItem('n2j:layout',v)}catch{}tree.innerHTML='';draw(false);document.querySelectorAll('[data-layout]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.layout===v));tree.querySelector('.node.sel')?.focus({preventScroll:true});center()}
/* 同心円型では画面上の位置で上下左右を決める */
function spatial(d){const me=tree.querySelector('.node.sel[data-id="'+CSS.escape(cur)+'"]');if(!me)return;const mid=e=>{const r=e.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]},[x,y]=mid(me);let best,score=Infinity;
tree.querySelectorAll('.node').forEach(e=>{if(e===me)return;const[a,b]=mid(e),dx=a-x,dy=b-y,main={l:-dx,r:dx,u:-dy,d:dy}[d],side=Math.abs(d==='l'||d==='r'?dy:dx);if(main>1&&main+side*2<score){score=main+side*2;best=e}});if(best)select(best.dataset.id)}
function html(n,flat){const src=imgSrc(n.img),pic=src?`<img src="${esc(src)}" alt="" referrerpolicy="no-referrer">`:'';const card=`<div class="node${sel.has(n.id)?' sel':''}${query&&match(n)?' hit':''}" tabindex="0" draggable="true" data-id="${esc(n.id)}" style="--c:${esc(n.color)}">${pic}<div class="t"><span>${esc(n.name)}</span>${n.url?'<button tabindex="-1" data-link title="URL">📎</button>':''}${n.children.length?`<button tabindex="-1" data-fold>${n.open?'−':'+'+n.children.length}</button>`:''}</div></div>`;if(flat)return card;return `<div class="br">${card}${n.open&&n.children.length?`<div class="kids">${n.children.map(c=>html(c)).join('')}</div>`:''}</div>`}
const serialize=()=>JSON.stringify({app:'node-to-json',version:1,root},null,2);
const title=()=>document.title=(dirty?'● ':'')+(root.name==='root'?(lang==='ja'?'Node to JSON - ツリー編集でJSONを作成':'Node to JSON - Visual JSON tree editor'):root.name+' - Node to JSON');
const jget=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const index=()=>jget('n2j:index',[]);
let warned=false;
function store(){try{localStorage.setItem('n2j:p:'+pid,serialize());localStorage.setItem('n2j:index',JSON.stringify([{id:pid,name:root.name,t:Date.now()},...index().filter(x=>x.id!==pid)]));localStorage.setItem('n2j:last',pid);dirty=false;warned=false}catch{dirty=true;if(!warned){warned=true;alert(T.full)}}}
function draw(panel=true){const f=document.activeElement?.dataset?.id;const radial=layout==='radial',anchor=()=>tree.querySelector(`[data-id="${CSS.escape(root.id)}"]`)?.getBoundingClientRect(),before=radial&&anchor();tree.classList.toggle('radial',radial);if(radial)drawRadial();else tree.innerHTML=html(root);if(before){const after=anchor();view.scrollBy(after.x-before.x,after.y-before.y)}if(f)tree.querySelector(`[data-id="${CSS.escape(f)}"]`)?.focus({preventScroll:true});if(panel)drawSide();if(dirty)store();title()}
const TYPES=['string','number','boolean','path','object','array'];
const init=t=>({number:0,boolean:false,object:'',array:[]})[t]??'';
const closeBtn=()=>`<div class="ph"><button data-x aria-label="${T.close}" title="Alt+I">✕</button></div>`;
function drawSide(){const n=find(cur)?.n;if(!n){side.innerHTML=closeBtn()+`<p>${T.none}</p>`;return}
const nodes=all().map(x=>x.n),label=id=>esc(nodes.find(m=>m.id===id)?.name??T.broken),opts=v=>`<option value="">${T.link}</option>`+nodes.map(m=>`<option value="${esc(m.id)}"${m.id===v?' selected':''}>${esc(m.name)}</option>`).join('');
const val=p=>p.t==='boolean'?`<label class="v"><input type="checkbox" data-k="v"${p.v?' checked':''}> ${p.v}</label>`:p.t==='object'||p.t==='array'?[].concat(p.v||[]).map((id,j)=>`<button class="v" data-unlink="${j}">${label(id)} ✕</button>`).join('')+`<button class="v" data-link>＋ ${T.link}</button>`:`<input class="v" data-k="v" type="${p.t==='number'?'number':'text'}" step="any" value="${esc(p.v)}">`;
side.innerHTML=closeBtn()+`<label>${T.name}<input type="text" data-n="name" value="${esc(n.name)}"></label><p><label>${T.color} <input type="color" data-n="color" value="${esc(n.color)}"></label></p>${n.props.map((p,i)=>`<div class="prop" tabindex="0" data-i="${i}"><input type="text" data-k="n" value="${esc(p.n)}" aria-label="${T.name}"><select data-k="t">${TYPES.map(t=>`<option${t===p.t?' selected':''}>${t}</option>`).join('')}</select><button data-rm aria-label="delete">✕</button>${val(p)}</div>`).join('')}<button data-addp>＋ ${T.addP}</button><div class="urlbox"><label>URL<input type="text" data-n="url" inputmode="url" placeholder="https://" value="${esc(n.url)}"></label>${n.url?`<button data-go>${T.go}</button> <button data-delurl>✕ ${T.delUrl}</button>`:''}<p><label>${T.img}<input type="text" data-n="img" inputmode="url" placeholder="https://…/image.png" value="${esc(n.img)}"></label>${n.img?`<button data-delimg>✕ ${T.delImg}</button>`:''}</p></div>`}
side.onchange=e=>{const t=e.target,n=find(cur)?.n;if(!n)return;const i=t.closest('.prop')?.dataset.i,k=t.dataset.k,f=t.dataset.n;
if(f){edit(()=>(f==='color'?picked().map(x=>x.n):[n]).forEach(m=>m[f]=t.value),false);if((f==='url'||f==='img')&&document.activeElement!==t)drawSide();return}
const p=n.props[i];edit(()=>{if(k==='t'){p.t=t.value;p.v=init(p.t)}else p[k]=p.t==='boolean'&&k==='v'?t.checked:p.t==='number'&&k==='v'?Number(t.value):t.value},k!=='n'&&!['string','number','path'].includes(p.t)||k==='t')};
let typeT;side.oninput=e=>{const t=e.target;if(!t.matches('textarea,input[type=text],input[type=number]'))return;clearTimeout(typeT);typeT=setTimeout(()=>{if(t.isConnected)side.onchange({target:t})},800)};
side.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.x!==undefined)return side.classList.add('closed');const n=find(cur).n,i=b.closest('.prop')?.dataset.i;if(b.dataset.link!==undefined)return linkDialog(n,i);if(b.dataset.go!==undefined)return openUrl(n);if(b.dataset.delimg!==undefined)return edit(()=>n.img='');if(b.dataset.delurl!==undefined)return edit(()=>n.url='');edit(()=>{if(b.dataset.addp!==undefined)n.props.push({t:'string',n:'key'+(n.props.length+1),v:''});else if(b.dataset.rm!==undefined)n.props.splice(i,1);else if(b.dataset.unlink!==undefined){const p=n.props[i];p.t==='array'?p.v.splice(b.dataset.unlink,1):p.v=''}})};
/* ノード操作 */
function openUrl(n){const s=String(n?.url||'').trim();if(!s)return;try{const u=new URL(/^[a-z][a-z\d+.-]*:(?!\d)/i.test(s)?s:'https://'+s);if(!['http:','https:','mailto:'].includes(u.protocol))throw 0;window.open(u.href,'_blank','noopener')}catch{alert(T.badUrl)}}
function fold(){const n=find(cur)?.n;if(n?.children.length){n.open=!n.open;draw(false)}}
function add(sibling){const x=find(cur)||{n:root,p:null},c=mk(),into=sibling&&x.p?x.p:x.n;edit(()=>{into.open=true;into.children.splice(sibling&&x.p?into.children.indexOf(x.n)+1:into.children.length,0,c)});select(c.id);side.classList.remove('closed');const f=side.querySelector('[data-n=name]');f.focus();f.select()}
function remove(){const list=tops().filter(x=>x.p);if(!list.length)return;const x=list.find(y=>all(y.n).some(z=>z.n.id===cur))||list[0],up=[];for(let p=x.p;p;p=find(p.id).p)up.push(p.id);edit(()=>list.forEach(({n,p})=>p.children.splice(p.children.indexOf(n),1)));select(up.find(id=>find(id))||root.id)}
const copy=()=>{clip=tops().map(x=>JSON.stringify(x.n))};
function clone(s){const n=JSON.parse(s),m=new Map,l=all(n);l.forEach(({n})=>{const id=crypto.randomUUID();m.set(n.id,id);n.id=id});l.forEach(({n})=>n.props.forEach(p=>{if(p.t==='object')p.v=m.get(p.v)||p.v;if(p.t==='array')p.v=p.v.map(v=>m.get(v)||v)}));return n}
function paste(){const to=find(cur)?.n||root;edit(()=>{to.open=true;clip.forEach(s=>to.children.push(clone(s)))})}
function dup(){edit(()=>tops().forEach(x=>{if(x.p)x.p.children.splice(x.p.children.indexOf(x.n)+1,0,clone(JSON.stringify(x.n)))}))}
function nav(d){const x=find(cur);if(!x)return select(root.id);if(layout==='radial')return spatial(d);const s=x.p?.children,i=s?.indexOf(x.n);if(d==='l'&&x.p)select(x.p.id);if(d==='r'&&x.n.children.length){if(!x.n.open){x.n.open=true}select(x.n.children[0].id)}if((d==='u'||d==='d')&&s){const m=s[i+(d==='u'?-1:1)];if(m)select(m.id)}}
function reorder(d){const x=find(cur);if(!x?.p)return;const s=x.p.children,i=s.indexOf(x.n),j=i+(layout==='radial'&&leftIds.has(x.n.id)?-d:d);if(s[j])edit(()=>[s[i],s[j]]=[s[j],s[i]])}
/* 検索 */
const match=n=>[n.name,n.url,...n.props.flatMap(p=>[p.n,Array.isArray(p.v)?'':p.v])].join('\n').toLowerCase().includes(query);
const finder=$('#finder');
const pathOf=x=>x.p?pathOf(find(x.p.id))+'/'+x.n.name:x.n.name;
const jumpKey=()=>'n2j:jumps:'+pid;
let at=0,hits=[];
function listFind(){const q=finder.querySelector('input').value.trim().toLowerCase();query=q;draw(false);
const found=q?all().filter(x=>match(x.n)):[],past=jget(jumpKey(),[]).map(find).filter(Boolean);hits=[...found,...past];at=Math.min(at,Math.max(hits.length-1,0));
const item=(x,i)=>`<li role="option" data-i="${i}">${esc(pathOf(x))}</li>`;
finder.querySelector('#found').innerHTML=found.map(item).join('')||(q?`<li class="empty">${T.noHit}</li>`:'');
finder.querySelector('#past').innerHTML=past.map((x,i)=>item(x,i+found.length)).join('');mark()}
function mark(){finder.querySelectorAll('[data-i]').forEach(e=>{const on=+e.dataset.i===at;e.classList.toggle('on',on);e.setAttribute('aria-selected',on);if(on)e.scrollIntoView({block:'nearest'})})}
function jump(i){const t=hits[i];if(!t)return;const id=t.n.id;try{localStorage.setItem(jumpKey(),JSON.stringify([id,...jget(jumpKey(),[]).filter(x=>x!==id)].slice(0,10)))}catch{}
for(let p=t.p;p;p=find(p.id).p)p.open=true;finder.close();query='';select(id);center()}
function toggleFind(){if(finder.open)return finder.close();if(dlg.open)return;menu.hidden=true;help.hidden=true;
finder.innerHTML=`<div class="fh"><h3>Find</h3><button data-x aria-label="${T.close}">×</button></div><label>${T.node}<input type="text" autocomplete="off"></label><ul id="found" role="listbox"></ul><h4>${T.jumps}</h4><ul id="past" role="listbox"></ul>`;
at=0;finder.showModal();const q=finder.querySelector('input');q.oninput=()=>{at=0;listFind()};listFind();q.focus()}
finder.onclick=e=>{if(e.target.closest('[data-x]'))return finder.close();const li=e.target.closest('[data-i]');if(li)jump(+li.dataset.i)};
finder.onkeydown=e=>{if(e.isComposing||e.altKey)return;const k=e.key.toLowerCase(),d=e.ctrlKey?(k==='n'?1:k==='p'?-1:0):k==='arrowdown'?1:k==='arrowup'?-1:0;if(d){e.preventDefault();if(hits.length){at=(at+d+hits.length)%hits.length;mark()}}else if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();jump(at)}};
finder.onclose=()=>{query='';draw(false)};
const center=()=>tree.querySelector('.node.sel[data-id="'+CSS.escape(cur||'')+'"]')?.scrollIntoView({block:'center',inline:'center'});
const scale=f=>{zoom=f?Math.min(3,Math.max(.3,zoom*f)):1;tree.style.zoom=zoom;$('#pct').textContent=Math.round(zoom*100)+'%'};
/* ファイル */
function norm(n){if(!n||typeof n.name!=='string')throw 0;return{...mk(n.name),...n,id:String(n.id||crypto.randomUUID()),color:/^#[\da-f]{6}$/i.test(n.color)?n.color:'#7b93a7',props:(n.props||[]).filter(p=>TYPES.includes(p.t)).map(p=>({...p,v:p.t==='array'?[].concat(p.v||[]):p.v})),children:(n.children||[]).map(norm)}}
const parse=async f=>norm(JSON.parse(await f.text()).root);
const sure=()=>!dirty||confirm(T.discard);
function load(r,id){root=r;pid=id||crypto.randomUUID();undo=[];redo=[];dirty=false;sel.clear();cur=null;trail=[];pos=-1;draw();select(root.id);requestAnimationFrame(center)}
const fromFile=r=>{if(sure()){load(r);store();title()}};
function openStored(id){try{if(!sure())return;load(norm(jget('n2j:p:'+id).root),id);localStorage.setItem('n2j:last',id);dlg.close()}catch{alert(T.bad)}}
function choose(cb){const f=$('#file');f.onchange=async()=>{try{cb(await parse(f.files[0]))}catch{alert(T.bad)}f.value=''};f.click()}
function download(text,name){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function save(){document.activeElement.blur?.();store();title();download(serialize(),fileName(root.name)+'.n2j')}
const fileName=s=>s.replace(/[\\/:*?"<>|]/g,'_')||'project';
function toJSON(n,seen=new Set){if(!n)return null;if(seen.has(n.id))return{$ref:n.name};seen=new Set(seen).add(n.id);const m=new Map,put=(k,v)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(v)},ref=id=>toJSON(find(id)?.n,seen);n.props.forEach(p=>put(p.n,p.t==='object'?ref(p.v):p.t==='array'?p.v.map(ref):p.v));n.children.forEach(c=>put(c.name,toJSON(c,seen)));return Object.fromEntries([...m].map(([k,v])=>[k,v.length>1?v:v[0]]))}
function exportJSON(){const n=find(cur)?.n||root;download(JSON.stringify(Object.fromEntries([[n.name,toJSON(n)]]),null,2),fileName(n.name)+'.json')}
/* ダイアログとメニュー */
function show(h){dlg.innerHTML=h+`<p><button data-close>${T.close}</button></p>`;dlg.open||dlg.showModal()}
function arrows(e){const l=[...dlg.querySelectorAll('[data-item]')],step=e.key==='ArrowDown'||e.ctrlKey&&e.key==='n'?1:e.key==='ArrowUp'||e.ctrlKey&&e.key==='p'?-1:0;if(!step||!l.length)return;e.preventDefault();const i=l.indexOf(document.activeElement);l[i<0?0:(i+step+l.length)%l.length].focus()}
function openDialog(){const l=index();show(`<h3>${T.recent}</h3>${l.map(x=>`<div class="row"><button data-item data-open="${esc(x.id)}">${esc(x.name)} <small>${esc(new Date(x.t).toLocaleString())}</small></button><button data-drop="${esc(x.id)}" aria-label="delete">✕</button></div>`).join('')}<p><button data-pick>${T.pick}</button></p>`);dlg.querySelector('[data-item],[data-pick]').focus();dlg.onkeydown=arrows;
dlg.onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.open)openStored(d.open);if(d.pick!==undefined){dlg.close();choose(fromFile)}if(d.close!==undefined)dlg.close();if(d.drop&&confirm(T.delProj)){localStorage.removeItem('n2j:p:'+d.drop);localStorage.removeItem('n2j:jumps:'+d.drop);localStorage.setItem('n2j:index',JSON.stringify(index().filter(x=>x.id!==d.drop)));if(d.drop===pid){dirty=false;load(mk('root'))}openDialog()}}}
/* 色で絞り込んでリンク先を選ぶ */
let linkColor='';
function linkDialog(n,i){const list=all(),colors=[...new Set(list.map(x=>x.n.color))];if(!colors.includes(linkColor))linkColor='';
const path=x=>x.p?path(find(x.p.id))+' / '+x.n.name:x.n.name;
const render=()=>{show(`<h3>${T.link}</h3><p class="chips"><button data-col="" aria-pressed="${!linkColor}">${T.any}</button>${colors.map(c=>`<button data-col="${c}" aria-pressed="${c===linkColor}" aria-label="${c}" style="background:${c}">　</button>`).join('')}</p>${list.filter(x=>!linkColor||x.n.color===linkColor).map(x=>`<div class="row"><button data-item data-id="${esc(x.n.id)}" style="border-left:6px solid ${x.n.color}">${esc(path(x))}</button></div>`).join('')}`);dlg.querySelector('[data-item]')?.focus()};render();dlg.onkeydown=arrows;
dlg.onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.col!==undefined){linkColor=d.col;render()}else if(d.id){dlg.close();edit(()=>{const p=n.props[i];if(p.t==='object')p.v=d.id;else if(!p.v.includes(d.id))p.v.push(d.id)})}else if(d.close!==undefined)dlg.close()}}
function info(body,btn){show(body);dlg.onkeydown=null;if(btn)dlg.querySelector('[data-close]').textContent=btn;dlg.onclick=e=>{if(e.target.dataset.close!==undefined){if(btn)localStorage.setItem('n2j-ok','1');dlg.close()}}}
function showMenu(x,y){menu.innerHTML=['add',...(find(cur)?.p?['sib']:[]),'del','copy','cut','paste','dup','fold',...(find(cur)?.n.url?['go']:[]),...(find(cur)?['openProps']:[])].map(k=>`<button data-m="${k}">${T[k]}</button>`).join('');menu.hidden=false;menu.style.left=Math.max(0,Math.min(x,innerWidth-menu.offsetWidth-8))+'px';menu.style.top=Math.max(0,Math.min(y,innerHeight-menu.offsetHeight-8))+'px'}
const help=$('#help');
function showHelp(){help.innerHTML=`<div><button>← ${T.close}</button><pre>${T.help}</pre><hr><p>${T.credit}</p></div>`;help.hidden=false;const b=help.querySelector('button');b.onclick=()=>help.hidden=true;b.focus()}
function editProps(){if(!cur)return;side.classList.remove('closed');(side.querySelector('.prop input')||side.querySelector('[data-n=name]'))?.focus()}
let last={};
const act={tree:()=>setLayout('tree'),radial:()=>setLayout('radial'),find:toggleFind,full:()=>$('#full').setAttribute('aria-pressed',document.body.classList.toggle('full')),zin:()=>scale(1.15),zout:()=>scale(1/1.15),zreset:()=>scale(0),new:()=>sure()&&load(mk('root'),null),open:openDialog,save,export:exportJSON,
menu:()=>showMenu(16,innerHeight),go:()=>openUrl(find(cur)?.n),fold,props:()=>side.classList.toggle('closed'),help:showHelp,
add:()=>add(),sib:()=>add(true),openProps:editProps,del:remove,copy,cut:()=>{copy();remove()},paste,dup};
document.addEventListener('click',e=>{const d=(e.target.closest('[data-a],[data-m]')||e.target).dataset;if(!d.m)menu.hidden=true;if(d.a){e.stopPropagation();act[d.a]()}if(d.m){menu.hidden=true;act[d.m]()}});
tree.addEventListener('error',e=>e.target.classList?.add('broken'),true);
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
if(item?.kind==='file'){try{fromFile(await parse(e.dataTransfer.files[0]))}catch{alert(T.bad)}return}
const el=e.target.closest?.('.node');if(!el||!drag.length)return;const t=find(el.dataset.id);let z=zone(e,el);if(layout==='radial'&&leftIds.has(t.n.id)&&z!=='in')z=z==='before'?'after':'before';const moving=drag.map(find).filter(x=>x?.p);
if(moving.some(x=>all(x.n).some(y=>y.n===t.n)))return;const into=z==='in'||!t.p?t.n:t.p;
edit(()=>{moving.forEach(x=>x.p.children.splice(x.p.children.indexOf(x.n),1));let i=into===t.n?into.children.length:into.children.indexOf(t.n)+(z==='after');into.children.splice(i,0,...moving.map(x=>x.n));into.open=true});drag=[]});
/* フルスクリーン: ヘッダーも合わせて隠す。非対応の端末はヘッダーのみ */
const setHeader=hide=>{if(document.body.classList.contains('full')!==hide)act.full()};
async function toggleFullscreen(){const el=document.documentElement;if(!el.requestFullscreen)return act.full();try{if(document.fullscreenElement)await document.exitFullscreen();else await el.requestFullscreen()}catch{act.full()}}
document.addEventListener('fullscreenchange',()=>setHeader(!!document.fullscreenElement));
/* ショートカット */
addEventListener('keydown',e=>{if(e.isComposing)return;
if(e.altKey&&e.code==='KeyF'){e.preventDefault();return toggleFind()}
if(dlg.open||finder.open)return;
if(e.key==='Escape'&&(!help.hidden||!menu.hidden)){e.preventDefault();help.hidden=menu.hidden=true;return}
if(!help.hidden)return;
if(e.key==='F2'){e.preventDefault();return editProps()}const c=e.ctrlKey||e.metaKey,a=e.altKey,k=e.key.toLowerCase(),t=e.target,stop=()=>e.preventDefault();
if(c&&k==='s'){stop();return save()}if(c&&k==='o'){stop();return openDialog()}
if(a&&(k==='*'||e.code==='NumpadMultiply'||e.shiftKey&&(e.code==='Digit8'||e.code==='Quote'))){stop();return toggleFullscreen()}
if(a){const br={'[':-1,'“':-1,'「':-1,']':1,'‘':1,'」':1}[e.key]??{BracketLeft:-1,BracketRight:1}[e.code];if(br){stop();return travel(br)}}
if(a){const f={KeyI:act.props,KeyE:exportJSON,Comma:()=>scale(1/1.15),Period:()=>scale(1.15),Digit0:()=>scale(0),KeyT:()=>setLayout(layout==='tree'?'radial':'tree'),Numpad0:()=>scale(0),KeyH:()=>nav('l'),KeyL:()=>nav('r'),KeyO:act.go,KeyK:()=>nav('u'),KeyJ:()=>nav('d'),KeyV:fold,ArrowUp:()=>reorder(-1),ArrowDown:()=>reorder(1),ArrowLeft:()=>nav('l'),ArrowRight:()=>nav('r')}[e.code];if(f){stop();f()}return}
if(k==='escape'){menu.hidden=true;t.blur?.();return select(null)}
if(k==='enter'&&t.dataset.n==='name'){stop();t.blur();return select(cur)}
if(t.classList.contains('prop')&&k==='backspace'){stop();return edit(()=>find(cur).n.props.splice(t.dataset.i,1))}
if(!(t===document.body||tree.contains(t)))return;
if(c){const f={c:copy,x:act.cut,v:paste,d:dup,u:center,z:()=>e.shiftKey?hist(redo,undo):hist(undo,redo)}[k];if(f){stop();f()}return}
const f={tab:()=>add(),enter:()=>add(true),backspace:remove,delete:remove,arrowleft:()=>nav('l'),arrowright:()=>nav('r'),arrowup:()=>nav('u'),arrowdown:()=>nav('d')}[k];if(f){stop();f()}});
addEventListener('beforeunload',e=>{if(dirty)e.preventDefault()});
/* 起動 */
document.documentElement.lang=lang;
document.querySelectorAll('header [data-a]').forEach(b=>{const l=b.querySelector('span');if(l){l.textContent=T[b.dataset.a];b.setAttribute('aria-label',T[b.dataset.a])}});
if(innerWidth<700)side.classList.add('closed');
{const id=localStorage.getItem('n2j:last'),d=id&&jget('n2j:p:'+id);try{load(d?norm(d.root):root,d?id:null)}catch{load(root)}}
addEventListener('pagehide',()=>document.activeElement?.blur?.());
setTimeout(()=>{const s=$('#splash');s.classList.add('out');setTimeout(()=>s.remove(),300);startup()},900);
document.querySelectorAll('[data-layout]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.layout===layout));
function startup(){if(!localStorage.getItem('n2j-ok'))info(`<p>${T.disc}</p>`,T.ok)}
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
