const $=id=>document.getElementById(id), SINC='Sin categoría', SINL='Sin lugar';
let db=null, view='lista', by='c', zeroTop=new Set();
const pref=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem('munilist:'+k));localStorage.setItem('munilist:'+k,JSON.stringify(v))}catch(e){return null}};
by=pref('ver')==='l'?'l':'c';
const desk=matchMedia('(min-width:900px) and (hover:hover) and (pointer:fine)');
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim();
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const nid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
function el(t,props,...kids){const e=Object.assign(document.createElement(t),props);e.append(...kids);return e}
// redibuja sin perder el foco del teclado (data-f identifica cada control)
function swap(box,nodes){const sl=box.scrollLeft;const f=box.contains(document.activeElement)&&document.activeElement.dataset.f;box.replaceChildren(...nodes);if(sl)box.scrollLeft=sl;if(f)[...box.querySelectorAll('[data-f]')].find(n=>n.dataset.f===f)?.focus()}
const F=(e,f)=>{e.dataset.f=f;return e};
// un botón que borra pide un segundo toque
function sure(b,text,fn){let t;const base=b.textContent,off=()=>{clearTimeout(t);delete b.dataset.sure;b.textContent=base};
 b.onclick=e=>{if(!b.dataset.sure){b.dataset.sure=1;b.textContent=text;t=setTimeout(off,4000);return}off();fn(e)};b.reset=off;return b}

// ---------- datos ----------
const items=()=>db?db.all('item'):[], stock=()=>db?db.all('despensa'):[], tpls=()=>db?db.all('plantilla'):[], itpls=()=>db?db.all('iplant'):[];
const conf=()=>db?.get('config/main')||{cats:['Comida','Limpieza'],lugares:['Carrefour','Pigmento','Pimpollo','Carnicería','Fiambrería']};
const memo=()=>db?.get('config/memo')||{};
const uniq=(list,extra,sin)=>[...new Set([...list,...extra])].filter(x=>x&&x!==sin);
const cats=()=>uniq(conf().cats||[],items().map(([,i])=>i.c),SINC), places=()=>uniq(conf().lugares||[],items().map(([,i])=>i.l),SINL);
const dcats=()=>db?uniq(db.all('dcat').map(([,c])=>c.n),stock().map(([,i])=>i.c),SINC):[];
const same=(list,name)=>list.find(x=>norm(x)===norm(name))||name; // "comida" usa la "Comida" que ya existe
const merge=(key,data)=>({t:'merge',key,data}), del=key=>({t:'del',key});
const newItem=(i,x=0)=>({t:'set',key:'item/'+nid()+x,data:{n:i.n,c:i.c||SINC,l:i.l||SINL,st:0,o:Date.now()+x}});
// lo que ya se compró: categoría y lugar de la última vez. "ask": hubo más de una categoría habitual
const ranked=o=>Object.entries(o||{}).sort((a,b)=>b[1]-a[1]);
const known=name=>{const m=memo()[norm(name)];if(!m)return null;const c=ranked(m.c);return{...m,cat:c[0]?.[0]||'',place:m.last||'',ask:c.length>1&&c[1][1]>=2}};
function learn(list){const old=memo(),out={};
 for(const i of list){const k=norm(i.n),m=out[k]||old[k]||{x:0,c:{}};
  out[k]={n:i.n,x:m.x+1,c:i.c!==SINC?{...m.c,[i.c]:(m.c?.[i.c]||0)+1}:m.c||{},last:i.l!==SINL?i.l:m.last||''}}
 return merge('config/memo',out)}

// ---------- dibujo ----------
const shut=()=>pref('cerradas')||[];
function panel(key,name,rows){
 const d=el('details',{open:!shut().includes(key)});d.style.setProperty('--k',catColor(name));
 const s=F(el('summary',{},catIcon(name),el('span',{className:'t',textContent:name})),'s'+key);
 s.onclick=()=>{const c=shut().filter(k=>k!==key);if(d.open)c.push(key);pref('cerradas',c)};
 d.append(s,el('ul',{},...rows));return d}
const setSt=(id,st)=>db.write(merge('item/'+id,{st}));
let holding=false;
// mientras hay un dedo o el mouse apoyado no se redibuja: si no, un toque rápido se pierde
addEventListener('pointerdown',()=>holding=true,true);for(const e of['pointerup','pointercancel'])addEventListener(e,()=>setTimeout(()=>holding=false),true);
function itemRow(id,i){
 const o=by==='c'?i.l:i.c, other=o===SINC||o===SINL?'':o, st=i.st||0;
 const b=F(el('button',{type:'button',className:'nm'},el('span',{className:'box',textContent:st===1?'✓':st===2?'!':'',ariaHidden:'true'}),
  el('span',{},el('span',{className:'n',textContent:i.n}),el('small',{textContent:[st===2?'No estaba':'',other].filter(Boolean).join(' · ')}))),'i'+id);
 b.setAttribute('aria-label',[i.n,['pendiente','comprado','no estaba'][st],other].filter(Boolean).join(', '));
 // tocar = tachar; mantener apretado medio segundo = no estaba
 let t=0,x=0,y=0,held=false;
 const stop=()=>{clearTimeout(t);t=0;holding=false;b.classList.remove('hold')};
 b.onpointerdown=e=>{if(e.button)return;held=false;x=e.clientX;y=e.clientY;holding=true;b.classList.add('hold');
  t=setTimeout(()=>{t=0;held=true;b.classList.remove('hold');b.parentElement.className='it st'+(st===2?0:2);navigator.vibrate?.(35);setSt(id,st===2?0:2)},500)};
 b.onpointermove=e=>{if(t&&Math.hypot(e.clientX-x,e.clientY-y)>10)stop()};
 b.onpointerup=b.onpointercancel=b.onpointerleave=stop;
 b.oncontextmenu=e=>e.preventDefault();
 b.onclick=()=>{if(held){held=false;return}setSt(id,st===1?0:1)};
 return el('li',{className:'it st'+st},b,
  F(el('button',{type:'button',className:'no',textContent:st===2?'Quitar marca':'No estaba',onclick:()=>setSt(id,st===2?0:2)}),'n'+id),
  F(el('button',{type:'button',className:'ed',textContent:'✎',ariaLabel:'Editar '+i.n,onclick:()=>openItem('l',id)}),'e'+id))}
function grouped(list,key,order,sin){const g=new Map([sin,...order].map(k=>[k,[]]));list.forEach(e=>{const k=e[1][key]||sin;(g.get(k)||g.set(k,[]).get(k)).push(e)});return[...g].filter(x=>x[1].length)}
let listSig='',stockSig='';
function drawList(){
 const l=items(),sig=JSON.stringify([l,by,conf(),desk.matches]);if(sig===listSig)return;listSig=sig;
 swap($('tabs'),[['c','Por categoría'],['l','Por lugar']].map(([k,t])=>F(el('button',{type:'button',textContent:t,className:by===k?'on':'',ariaPressed:String(by===k),onclick:()=>{by=k;pref('ver',k);drawList()}}),'t'+k)));
 const g=grouped(l,by,by==='c'?cats():places(),by==='c'?SINC:SINL);
 swap($('groups'),g.length?g.map(([k,r])=>panel('l'+by+k,k,r.map(([id,i])=>itemRow(id,i))))
  :[el('div',{className:'card'},el('p',{className:'mut empty',textContent:desk.matches?'Tu lista está vacía. Escribí los productos a la izquierda o cargá una plantilla.':'Tu lista está vacía. Tocá "Agregar" o cargá una plantilla.'}),
   F(el('button',{type:'button',className:'on',textContent:'Usar una plantilla',onclick:()=>openTpls('l')}),'vt'))]);
 $('finish').hidden=!l.length;
 for(const[id,list,sin]of[['bc',cats(),SINC],['bl',places(),SINL]]){const v=$(id).value,o=['',...list,sin];if($(id).options.length!==o.length||o.some((x,k)=>$(id).options[k].value!==x)){$(id).replaceChildren(...o.map(x=>new Option(x||'Automático',x)));if(o.includes(v))$(id).value=v}}}
const add=(id,n)=>db.write({t:'sum',key:'despensa/'+id,n,op:nid()});
function stockRow(id,i){
 const z=i.cant===0,w=el('span',{className:'warn'});w.innerHTML=pix(WARN,ALERT);
 const minus=F(el('button',{type:'button',textContent:'−',ariaLabel:'Quitar uno: '+i.n,disabled:z,onclick:()=>add(id,-1)}),'m'+id);
 return el('li',{className:'st'+(z?' zero':i.cant===1?' one':'')},w,
  F(el('button',{type:'button',className:'nm',ariaLabel:'Editar '+i.n,onclick:()=>openItem('d',id)},el('span',{textContent:i.n}),...(z||i.cant===1?[el('small',{textContent:z?'SE ACABÓ':'Queda 1'})]:[])),'d'+id),
  el('div',{className:'cnt'},minus,el('output',{textContent:i.cant,ariaLabel:'Hay '+i.cant}),F(el('button',{type:'button',textContent:'+',ariaLabel:'Agregar uno: '+i.n,onclick:()=>add(id,1)}),'a'+id)))}
// lo agotado sube al entrar a la sección, no mientras se toca: así los botones no se corren bajo el dedo
const lift=()=>zeroTop=new Set(stock().filter(([,i])=>!i.cant).map(([id])=>id));
function drawStock(){
 const s=stock(),sig=JSON.stringify([s,dcats(),[...zeroTop]]);if(sig===stockSig)return;stockSig=sig;
 const sorted=[...s].sort((a,b)=>zeroTop.has(b[0])-zeroTop.has(a[0])||a[1].n.localeCompare(b[1].n,'es'));
 const g=grouped(sorted,'c',dcats(),SINC);
 swap($('dgroups'),g.length?g.map(([k,r])=>panel('d'+k,k,r.map(([id,i])=>stockRow(id,i))))
  :[el('div',{className:'card'},el('p',{className:'mut empty',textContent:'El inventario está vacío. Agregá los productos que siempre tenés en casa y cuántos hay.'}),F(el('button',{type:'button',className:'on',textContent:'Agregar el primero',onclick:()=>openItem('d')}),'vd'))])}
let queued=false;
function render(){
 // si hay un dedo apoyado se espera: redibujar cortaría el "mantener apretado"
 if(holding){if(!queued){queued=true;setTimeout(()=>{queued=false;render()},60)}return}
 drawList();drawStock();drawTpls()}
let infoT;const info=t=>{const P=document.querySelectorAll('.info');P.forEach(p=>{p.textContent=t;p.hidden=false});clearTimeout(infoT);infoT=setTimeout(()=>P.forEach(p=>p.hidden=true),6000)};

// ---------- agregar y editar ----------
let ed={}, sugs=[], sel=0;
const chipSet=(box,list,cur,set,inp)=>{const adding=!$(inp).hidden;
 swap($(box),[...list.map(c=>F(el('button',{type:'button',className:c===cur&&!adding?'on':'',ariaPressed:String(c===cur&&!adding),onclick:()=>{$(inp).hidden=true;$(inp).value='';set(c===cur&&!adding?'':c);chips()}},catIcon(c),c),c)),
  F(el('button',{type:'button',textContent:'+',className:adding?'on':'',ariaLabel:'Agregar otro',onclick:()=>{$(inp).hidden=false;chips();$(inp).focus()}}),'+')])};
function chips(){
 const k=ed.kind==='l'&&!ed.id?known($('n').value):null;
 $('ask').hidden=!(k?.ask&&!ed.c&&$('cnew').hidden);if(!$('ask').hidden)$('ask').textContent='A "'+k.n+'" lo anotaste en varias categorías. ¿Cuál es esta vez?';
 chipSet('cc',ed.kind==='l'?cats():dcats(),ed.c,v=>{ed.c=v;ed.touched=1},'cnew');
 if(ed.kind!=='l')return;
 chipSet('lc',places(),ed.l,v=>{ed.l=v;ed.touchedL=1},'lnew');
 swap($('sc'),['Pendiente','Comprado','No estaba'].map((t,x)=>F(el('button',{type:'button',textContent:t,className:ed.st===x?'on':'',ariaPressed:String(ed.st===x),onclick:()=>{ed.st=x;chips()}}),t)))}
// en el teléfono las opciones van en una fila que se desliza: la elegida tiene que verse
const reveal=()=>['cc','lc'].forEach(b=>$(b).querySelector('.on')?.scrollIntoView({block:'nearest',inline:'nearest'}));
function openItem(kind,id){
 if(!db?.ready){$('msg').textContent='Todavía no se cargaron los datos.';return}
 const i=id?db.get((kind==='l'?'item/':'despensa/')+id):null;if(id&&!i)return;
 const list=kind==='l';ed={kind,id,c:i&&i.c!==SINC?i.c:'',l:i&&i.l!==SINL?i.l||'':'',st:i?.st||0,cant:i?.cant};
 $('ith').textContent=id?'Editar producto':list?'Agregar a mi lista':'Agregar al inventario';
 $('n').value=i?.n||'';$('q').value=i?i.cant:1;
 $('lw').hidden=!list;$('qw').hidden=list;$('sw').hidden=!list||!id;
 $('cnew').hidden=$('lnew').hidden=true;$('cnew').value=$('lnew').value='';$('sug').hidden=true;$('err').textContent=$('added').textContent='';
 $('isave').textContent=id?'Guardar':'Añadir';$('icancel').textContent=id?'Cancelar':'Listo';$('idel').hidden=!id;$('idel').reset();
 chips();$('itd').showModal();reveal();if(!id)$('n').focus();else $('isave').focus()}
function suggest(){const q=norm($('n').value);
 sugs=q&&ed.kind==='l'&&!ed.id?Object.entries(memo()).filter(([k,m])=>m.x>=3&&k.includes(q)&&k!==q).sort((a,b)=>b[0].startsWith(q)-a[0].startsWith(q)||b[1].x-a[1].x).slice(0,5).map(e=>e[1]):[];
 $('sug').hidden=!sugs.length;
 $('sug').replaceChildren(...sugs.map((m,x)=>el('button',{type:'button',className:x===sel?'sel':'',onpointerdown:e=>{e.preventDefault();pick(m)}},el('span',{textContent:m.n}))))}
function recall(){if(ed.kind!=='l'||ed.id)return;const k=known($('n').value);
 if(!k)return; if(!ed.touched)ed.c=k.ask?'':k.cat;if(!ed.touchedL)ed.l=k.place;setTimeout(reveal)}
function pick(m){$('n').value=m.n;sugs=[];$('sug').hidden=true;recall();chips();$('n').focus()}
$('n').oninput=()=>{sel=0;recall();suggest();chips()};
$('n').onkeydown=e=>{if($('sug').hidden)return;
 if(e.key==='ArrowDown'){sel=(sel+1)%sugs.length;suggest();e.preventDefault()}
 else if(e.key==='ArrowUp'){sel=(sel+sugs.length-1)%sugs.length;suggest();e.preventDefault()}
 else if(e.key==='Tab'){pick(sugs[sel]);e.preventDefault()}
 else if(e.key==='Escape'){$('sug').hidden=true;e.preventDefault()}};
$('n').onblur=()=>setTimeout(()=>{if(document.activeElement!==$('n'))$('sug').hidden=true},180);
for(const[b,n]of[['qm',-1],['qp',1]])$(b).onclick=()=>$('q').value=Math.min(9999,Math.max(0,(parseInt($('q').value)||0)+n));
$('itd').addEventListener('mousedown',e=>{if(e.target.closest('button'))e.preventDefault()});
$('q').onfocus=()=>$('q').select();
$('q').oninput=()=>$('q').value=$('q').value.replace(/\D/g,'');
$('itf').onsubmit=e=>{e.preventDefault();$('err').textContent='';
 const n=cap($('n').value.trim().replace(/\s+/g,' ')),list=ed.kind==='l',ops=[];
 if(!n){$('err').textContent='Falta el nombre del producto.';$('n').focus();return}
 const nc=$('cnew').hidden?'':cap($('cnew').value.trim()),nl=$('lnew').hidden?'':cap($('lnew').value.trim());
 let c=ed.c||SINC,l=ed.l||SINL;
 if(list){
  const dup=items().find(([id,i])=>id!==ed.id&&norm(i.n)===norm(n)&&i.st!==1);
  if(dup){$('err').textContent='"'+dup[1].n+'" ya está en tu lista.';return}
  const cf=conf(),up={};
  if(nc){c=same(cats(),nc);if(!cf.cats.includes(c)&&c!==SINC)up.cats=[...cf.cats,c]}
  if(nl){l=same(places(),nl);if(!cf.lugares.includes(l)&&l!==SINL)up.lugares=[...cf.lugares,l]}
  if(Object.keys(up).length)ops.push(merge('config/main',up));
  const it={n,c,l};
  if(ed.id)ops.push(merge('item/'+ed.id,{...it,st:ed.st}));
  else ops.push(newItem(it),learn([it]))
 }else{
  const dup=stock().find(([id,i])=>id!==ed.id&&norm(i.n)===norm(n));
  if(dup){$('err').textContent='"'+dup[1].n+'" ya está en el inventario. Hay '+dup[1].cant+'.';return}
  if(nc){c=same(dcats(),nc);if(!db.get('dcat/'+c)&&c!==SINC)ops.push({t:'add',key:'dcat/'+c,data:{n:c,o:Date.now()}})}
  const q=Math.min(9999,parseInt($('q').value)||0);
  if(ed.id){ops.push(merge('despensa/'+ed.id,{n,c}));if(q!==ed.cant)ops.push({t:'sum',key:'despensa/'+ed.id,n:q-ed.cant,op:nid()})}
  else ops.push({t:'add',key:'despensa/'+nid(),data:{n,c,cant:q,o:Date.now()}})
 }
 db.write(...ops);
 if(ed.id){$('itd').close();return}
 // queda abierta para cargar el siguiente, con la misma categoría y lugar
 $('added').textContent='✓ Agregado: '+n+(c===SINC?' (sin categoría)':'');$('n').value='';$('q').value=1;$('cnew').hidden=$('lnew').hidden=true;$('cnew').value=$('lnew').value='';
 ed.c=c===SINC?'':c;ed.l=l===SINL?'':l;ed.touched=ed.touchedL=0;chips();$('n').focus()};
// Listo también agrega lo que quedó escrito
$('icancel').onclick=()=>{if(!ed.id&&$('n').value.trim()){$('itf').requestSubmit();if($('err').textContent)return}$('itd').close()};
sure($('idel'),'Tocá de nuevo para borrar',()=>{db.write(del((ed.kind==='l'?'item/':'despensa/')+ed.id));$('itd').close()});

// ---------- cargar varios (PC) ----------
const lines=()=>$('bt').value.split('\n').map(s=>s.trim().replace(/^[-*•]\s*/,'').replace(/\s+/g,' ')).filter(Boolean).map(s=>({n:cap(s.slice(0,80))}));
$('bt').oninput=()=>{const n=lines().length;$('bgo').disabled=!n;$('bgo').textContent=n?'Agregar '+n+(n===1?' producto':' productos'):'Agregar productos';$('ok').textContent=''};
$('bt').onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();$('bulk').requestSubmit()}};
function addMany(list){const have=new Set(items().filter(([,i])=>i.st!==1).map(([,i])=>norm(i.n))),out=[];let rep=0;
 for(const i of list){const k=norm(i.n);if(have.has(k)){rep++;continue}have.add(k);out.push(i)}return{out,rep}}
const said=(n,rep)=>(n===1?'Se agregó 1 producto.':'Se agregaron '+n+' productos.')+(rep?' '+rep+(rep===1?' ya estaba.':' ya estaban.'):'');
$('bulk').onsubmit=e=>{e.preventDefault();if(!db?.ready)return;
 const{out,rep}=addMany(lines()),full=out.map(i=>{const k=known(i.n);return{...i,c:$('bc').value||k?.cat||SINC,l:$('bl').value||k?.place||SINL}});
 if(full.length)db.write(...full.map(newItem),learn(full));
 $('bt').value='';$('bt').oninput();$('ok').textContent=said(full.length,rep);$('bt').focus()};

// ---------- terminar compra ----------
$('finish').onclick=()=>{const l=items(),d=l.filter(([,i])=>i.st===1),r=l.length-d.length,m=l.filter(([,i])=>i.st===2).length;
 $('ftxt').textContent=(d.length?'Tachaste '+d.length+(d.length===1?' producto':' productos')+'. ':'No tachaste nada. ')+(r?'Quedan pendientes '+r+(m?', de los que '+m+' no estaban':'')+'.':'No queda nada pendiente.');
 $('fok').hidden=!d.length;$('fall').reset();$('fin').showModal()};
$('fok').onclick=()=>{db.write(...items().filter(([,i])=>i.st===1).map(([id])=>del('item/'+id)));$('fin').close();scrollTo(0,0)};
sure($('fall'),'Tocá de nuevo para vaciar',()=>{db.write(...items().map(([id])=>del('item/'+id)));$('fin').close();scrollTo(0,0)});
$('fno').onclick=()=>$('fin').close();

// ---------- plantillas: las de la lista son de cada uno; las del inventario, de los dos ----------
let tk='l', pickId=null, tplSig='';
const openAll=new Set(), many=n=>n+(n===1?' producto':' productos');
const TP={l:{all:tpls,key:'plantilla/',src:items,mine:()=>items().filter(([,i])=>i.st!==1),sub:'De tu lista de compras. Solo las ves vos.',save:'Guardar mi lista',ph:'Ej.: Compra semanal',
  none:'Guardá la compra que repetís siempre y volvé a cargarla con un toque.',hint:'Agregá productos a la lista y volvé acá para guardarla.',
  sum:'a mi lista',rep:'Borrar mi lista y usar esta',row:i=>({n:i.n,c:i.c,l:i.l}),side:i=>i.l&&i.l!==SINL?i.l:''},
 d:{all:itpls,key:'iplant/',src:stock,mine:stock,sub:'Del inventario. Las comparten los dos.',save:'Guardar el inventario',ph:'Ej.: Lo básico de casa',
  none:'Guardá lo que siempre tiene que haber en casa, con sus cantidades.',hint:'Agregá productos al inventario y volvé acá para guardarlo.',
  sum:'al inventario',rep:'Reemplazar el inventario de los dos',row:i=>({n:i.n,c:i.c,cant:i.cant}),side:i=>String(i.cant??0)}};
const missing=t=>{const have=new Set(TP[tk].mine().map(([,i])=>norm(i.n)));return t.items.filter(i=>{const k=norm(i.n);return!have.has(k)&&have.add(k)})};
function openTpls(k){if(!db?.ready)return;tk=k;pickId=null;openAll.clear();tplSig='';$('tps').textContent=TP[k].sub;$('tn').placeholder=TP[k].ph;saving(false);$('tmsg').textContent='';drawTpls();$('tpd').showModal();$('tpclose').focus()}
function ticket(id,t){
 const T=TP[tk],all=openAll.has(id)||t.items.length<=5,shown=all?t.items:t.items.slice(0,4),picking=pickId===id;
 const e=el('article',{className:'tk'},
  el('div',{className:'tkh'},el('h3',{textContent:t.n}),el('small',{textContent:many(t.items.length)}),
   F(trash(t.n,()=>db.write(del(T.key+id))),'b'+id)),
  el('ul',{},...shown.map(i=>el('li',{},catIcon(i.c),el('span',{textContent:i.n}),el('i',{}),el('small',{textContent:T.side(i)})))));
 if(!all)e.append(F(el('button',{type:'button',className:'more',textContent:'Ver '+(t.items.length-4)+' más',onclick:()=>{openAll.add(id);drawTpls(1)}}),'m'+id));
 if(!picking)e.append(F(el('button',{type:'button',className:'on',textContent:'Usar plantilla',ariaLabel:'Usar plantilla '+t.n,onclick:()=>{if(!T.src().length)return loadTpl(t,false);pickId=id;drawTpls(1);$('tlist').querySelector('.sel .tka button:not(:disabled)')?.focus()}}),'u'+id));
 else{const n=missing(t).length;
  e.append(el('div',{className:'tka'},
   F(el('button',{type:'button',className:'on',disabled:!n,textContent:n?'Sumar '+many(n)+' '+T.sum:'Ya tenés todos estos productos',onclick:()=>loadTpl(t,false)}),'s'+id),
   F(sure(el('button',{type:'button',className:'danger',textContent:T.rep}),'Tocá de nuevo para confirmar',()=>loadTpl(t,true)),'r'+id),
   F(el('button',{type:'button',className:'more',textContent:'Cancelar',onclick:()=>{pickId=null;drawTpls(1)}}),'x'+id)))}
 return el('div',{className:'tkw'+(picking?' sel':'')},e)}
function trash(name,fn,verb='Borrar plantilla '){const b=el('button',{type:'button',className:'bin',ariaLabel:verb+name});let t;const icon=()=>{delete b.dataset.sure;b.innerHTML=pix(BIN,BLUE)};icon();
 b.onclick=()=>{if(b.dataset.sure){clearTimeout(t);return fn()}b.dataset.sure=1;b.textContent='¿Borrar?';t=setTimeout(icon,4000)};return b}
function drawTpls(force){
 for(const k of['l','d'])$('tc'+k).textContent=TP[k].all().map(([,t])=>t.n).join(', ')||(k==='l'?'Guardá esta lista para repetirla':'Guardá lo que siempre tenés en casa');
 // con la lista vacía ya hay un botón grande para usar una plantilla
 document.querySelector('[data-tpl=l]').hidden=!items().length;
 const T=TP[tk],list=T.all(),n=T.src().length,sig=tk+n+(pickId?missing(list.find(x=>x[0]===pickId)?.[1]||{items:[]}).length:'')+JSON.stringify(list);
 if(!force&&sig===tplSig)return;tplSig=sig;
 $('topen').textContent=T.save+' como plantilla';$('topen').className=list.length?'':'on';
 if(!n&&!$('tsave').hidden)saving(false);$('topen').hidden=!n||!$('tsave').hidden;
 swap($('tlist'),list.length?list.map(([id,t])=>ticket(id,t)):[el('div',{className:'tkw'},el('div',{className:'tk ghost'},el('p',{textContent:T.none}),el('i',{}),el('i',{}),el('i',{})))]);
 if(!n&&!list.length)$('tmsg').textContent=T.hint}
function loadTpl(t,replace){const list=tk==='l',all=TP[tk].src(),out=replace?t.items:missing(t),rep=t.items.length-out.length,ops=replace?all.map(([id])=>del((list?'item/':'despensa/')+id)):[];
 if(list)ops.push(...out.map(newItem));
 else{const cs=db.all('dcat').map(([,c])=>c.n);
  [...new Set(out.map(i=>i.c))].filter(c=>c&&c!==SINC&&!cs.includes(c)).forEach((c,x)=>ops.push({t:'add',key:'dcat/'+c,data:{n:c,o:Date.now()+x}}));
  ops.push(...out.map((i,x)=>({t:'add',key:'despensa/'+nid()+x,data:{n:i.n,c:i.c||SINC,cant:i.cant||0,o:Date.now()+x}})))}
 $('tpd').close();db.write(...ops);if(!list){lift();drawStock()}scrollTo(0,0);info(said(out.length,rep))}
function saving(on){$('tsave').hidden=!on;$('topen').hidden=on||!TP[tk].src().length;$('tn').value='';resave();if(on)$('tn').focus()}
const resave=()=>{delete $('tgo').dataset.sure;$('tgo').textContent='Guardar'};
$('topen').onclick=()=>{$('tmsg').textContent='';saving(true)};$('tcancel').onclick=()=>{saving(false);$('tmsg').textContent='';$('topen').focus()};
$('tpclose').onclick=()=>$('tpd').close();document.querySelectorAll('[data-tpl]').forEach(b=>b.onclick=()=>openTpls(b.dataset.tpl));
$('tn').oninput=()=>{resave();$('tmsg').textContent=''};
$('tsave').onsubmit=e=>{e.preventDefault();const T=TP[tk],n=$('tn').value.trim(),l=T.src();
 if(!n){$('tmsg').textContent='Escribí un nombre para la plantilla.';$('tn').focus();return}if(!l.length)return;
 const old=T.all().find(([,t])=>norm(t.n)===norm(n));
 if(old&&!$('tgo').dataset.sure){$('tgo').dataset.sure=1;$('tgo').textContent='Reemplazar';$('tmsg').textContent='Ya existe "'+old[1].n+'". Tocá "Reemplazar" para pisarla.';return}
 const id=old?old[0]:nid();db.write({t:'set',key:T.key+id,data:{n,o:old?.[1].o||Date.now(),items:l.map(([,i])=>T.row(i))}});
 saving(false);$('tmsg').textContent='Guardaste "'+n+'" con '+many(l.length)+'.';$('tlist').lastElementChild?.scrollIntoView({block:'nearest'})};

// ---------- configuración ----------
const say=t=>$('cmsg').textContent=t;
const KIND={c:{list:cats,cfg:'cats',f:'c',sin:SINC,t:'Categorías de la lista',add:'Categoría nueva',ic:TAG,co:ORG},l:{list:places,cfg:'lugares',f:'l',sin:SINL,t:'Lugares de compra',add:'Lugar nuevo',ic:PIN,co:RED},d:{list:dcats,sin:SINC,t:'Categorías del inventario',add:'Categoría nueva',ic:JAR,co:TEAL}};
let ck='';
const face=(b,m,c)=>b.querySelector('.ri').innerHTML=pix(m,c);
face($('exp'),BARS,GREEN);face($('bak'),DOWN,BLUE);face($('imp'),UP,BLUE);face($('out'),EXIT,RED);
// dos pantallas: el menú y, adentro, la lista que se edita
function page(k){ck=k;say('');const K=KIND[k];$('cmain').hidden=!!k;$('csub').hidden=$('cback').hidden=!k;$('cfh').textContent=K?K.t:'Configuración';
 if(K){$('ca').value='';$('ca').placeholder=K.add;$('ca').ariaLabel=K.add;$('chelp').textContent='Tocá un nombre para cambiarlo. Si borrás uno, sus productos pasan a "'+K.sin+'".';fillCfg()}
 else $('korg').replaceChildren(...Object.entries(KIND).map(([key,x])=>{const b=el('button',{type:'button',onclick:()=>{page(key);$('cback').focus()}},el('span',{className:'ri'}),el('span',{},x.t,el('small',{textContent:x.list().join(', ')||'Ninguna todavía'})),el('i',{className:'go',textContent:'›'}));face(b,x.ic,x.co);return b}))}
function fillCfg(){if(!ck)return;const K=KIND[ck];
 $('clist').replaceChildren(...K.list().map(a=>{const inp=el('input',{value:a,maxLength:40,ariaLabel:'Cambiar nombre: '+a,enterKeyHint:'done'});
  inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();inp.blur()}else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();inp.value=a;inp.blur()}};
  inp.onblur=()=>{const b=cap(inp.value.trim());if(!b||b===a){inp.value=a;return}
   if([...K.list(),K.sin].some(x=>x!==a&&norm(x)===norm(b))){inp.value=a;return say('"'+b+'" ya existe.')}
   change(a,b);say('"'+a+'" ahora es "'+b+'".')};
  return el('li',{},catIcon(a),inp,trash(a,()=>{change(a,'');say('Borraste "'+a+'".')},'Borrar '))}))}
document.querySelectorAll('.gear').forEach(b=>{b.innerHTML=pix(GEAR,BLUE);b.onclick=()=>{page('');$('cfg').showModal();$('cclose').focus()}});
$('cclose').onclick=()=>$('cfg').close();$('cback').onclick=()=>{const k=ck;page('');$('korg').children[Object.keys(KIND).indexOf(k)]?.focus()};
$('cfg').addEventListener('cancel',e=>{if(ck){e.preventDefault();$('cback').click()}});
$('caf').onsubmit=e=>{e.preventDefault();const k=KIND[ck],n=cap($('ca').value.trim());if(!db?.ready||!n)return say('Escribí un nombre.');
 if([...k.list(),k.sin].some(x=>norm(x)===norm(n)))return say('"'+n+'" ya existe.');
 db.write(k.cfg?merge('config/main',{[k.cfg]:[...conf()[k.cfg],n]}):{t:'add',key:'dcat/'+n,data:{n,o:Date.now()}});$('ca').value='';fillCfg();say('Agregaste "'+n+'".')};
// b vacío = eliminar: los productos pasan a "Sin categoría" o "Sin lugar"
function change(a,b){const k=KIND[ck];
 if(!k.cfg)db.write({t:'cat',key:'dcat/'+a,a,b},...itpls().filter(([,t])=>t.items.some(i=>i.c===a)).map(([id,t])=>({t:'set',key:'iplant/'+id,data:{...t,items:t.items.map(i=>i.c===a?{...i,c:b||SINC}:i)}})));
 else{const to=b||k.sin,ops=[merge('config/main',{[k.cfg]:conf()[k.cfg].map(x=>x===a?b:x).filter(Boolean)})];
  items().forEach(([id,i])=>{if(i[k.f]===a)ops.push(merge('item/'+id,{[k.f]:to}))});
  tpls().forEach(([id,t])=>{if(t.items.some(i=>i[k.f]===a))ops.push(merge('plantilla/'+id,{items:t.items.map(i=>i[k.f]===a?{...i,[k.f]:to}:i)}))});
  const m={};for(const[key,x]of Object.entries(memo())){if(k.f==='l'&&x.last===a)m[key]={...x,last:b};if(k.f==='c'&&x.c?.[a]){const{[a]:n,...rest}=x.c;m[key]={...x,c:b?{...rest,[b]:(rest[b]||0)+n}:rest}}}
  if(Object.keys(m).length)ops.push(merge('config/memo',m));db.write(...ops)}
 fillCfg()}
$('out').onclick=async()=>{if(!db)return;if(navigator.onLine)await pushOff().catch(()=>{});db.signOut()};
function download(name,type,text){const a=el('a',{href:URL.createObjectURL(new Blob([text],{type})),download:name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}
$('exp').onclick=()=>{const q=s=>'"'+String(s??'').replace(/^[=+\-@]/,"'$&").replace(/"/g,'""')+'"',R=['Dónde;Producto;Categoría;Lugar;Estado;Cantidad'];
 items().forEach(([,i])=>R.push(['Mi lista',q(i.n),q(i.c),q(i.l),['pendiente','comprado','no estaba'][i.st||0],''].join(';')));
 stock().forEach(([,i])=>R.push(['Inventario',q(i.n),q(i.c),'','',i.cant].join(';')));
 tpls().forEach(([,t])=>t.items.forEach(i=>R.push([q('Plantilla de lista: '+t.n),q(i.n),q(i.c),q(i.l),'',''].join(';'))));
 itpls().forEach(([,t])=>t.items.forEach(i=>R.push([q('Plantilla de inventario: '+t.n),q(i.n),q(i.c),'','',i.cant].join(';'))));
 download('munilist.csv','text/csv;charset=utf-8','\ufeff'+R.join('\n'))};
$('bak').onclick=()=>download('respaldo-munilist-'+new Date().toLocaleDateString('sv')+'.json','application/json',JSON.stringify({munilist:1,config:conf(),memo:memo(),lista:items().map(x=>x[1]),plantillas:tpls().map(x=>x[1]),plantillasInventario:itpls().map(x=>x[1]),despensa:stock().map(x=>x[1])}));
$('imp').onclick=()=>$('impf').click();
$('impf').onchange=async()=>{const f=$('impf').files[0];$('impf').value='';if(!f||!db?.ready)return;
 try{const d=JSON.parse(await f.text());if(!d.munilist||!Array.isArray(d.lista)||!Array.isArray(d.config?.cats)||!Array.isArray(d.config?.lugares))throw 0;
  const ok=l=>(l||[]).filter(i=>i&&typeof i.n==='string'&&i.n.trim()),clean=i=>({n:i.n.slice(0,80),c:String(i.c||SINC),l:String(i.l||SINL)});
  const have=new Set(stock().map(([,i])=>norm(i.n))),ht=new Set(tpls().map(([,t])=>norm(t.n))),hi=new Set(itpls().map(([,t])=>norm(t.n))),cq=i=>Math.min(9999,Math.max(0,parseInt(i.cant)||0));
  db.write(...items().map(([id])=>del('item/'+id)),{t:'merge',key:'config/main',data:{cats:d.config.cats.map(String),lugares:d.config.lugares.map(String)}},...(d.memo&&typeof d.memo==='object'?[merge('config/memo',d.memo)]:[]),
   ...ok(d.lista).map((i,x)=>{const o=newItem(clean(i),x);o.data.st=[1,2].includes(i.st)?i.st:0;return o}),
   ...ok(d.plantillas).filter(t=>!ht.has(norm(t.n))&&Array.isArray(t.items)).map((t,x)=>({t:'set',key:'plantilla/'+nid()+x,data:{n:t.n,o:Date.now()+x,items:ok(t.items).map(clean)}})),
   ...ok(d.plantillasInventario).filter(t=>!hi.has(norm(t.n))&&Array.isArray(t.items)).map((t,x)=>({t:'set',key:'iplant/'+nid()+x,data:{n:t.n.slice(0,40),o:Date.now()+x,items:ok(t.items).map(i=>({n:i.n.slice(0,80),c:String(i.c||SINC),cant:cq(i)}))}})),
   ...ok(d.despensa).filter(i=>!have.has(norm(i.n))).map((i,x)=>({t:'add',key:'despensa/'+nid()+x,data:{n:i.n.slice(0,80),c:String(i.c||SINC),cant:cq(i),o:Date.now()+x}})));
  say('Listo: se importó el respaldo.')}catch(e){say('No se pudo importar: ese archivo no es un respaldo de MuniList.')}};

// ---------- avisos al teléfono ----------
const canPush='serviceWorker'in navigator&&'PushManager'in window&&'Notification'in window;
const getSub=async()=>{const r=await navigator.serviceWorker.getRegistration();return r?r.pushManager.getSubscription():null};
const saveSub=s=>{const j=s.toJSON();return db.sb.from('ml_equipos').upsert({endpoint:j.endpoint,user_id:db.uid,p256dh:j.keys.p256dh,auth:j.keys.auth})};
const psay=t=>$('pmsg').textContent=t;
async function pushState(){const s=canPush?await getSub().catch(()=>null):null,ok=canPush&&Notification.permission!=='denied',on=!!s&&Notification.permission==='granted';
 $('cpush').ariaChecked=String(on);$('cpush').disabled=!ok&&!on;$('ptest').hidden=!on;
 $('pst').textContent=!canPush?'Este navegador no permite avisos. En Android usá Chrome.':!ok?'Están bloqueados. Habilitá las notificaciones de MuniList en los ajustes del teléfono o del navegador.':'';
 document.querySelectorAll('.bell').forEach(b=>{b.innerHTML=pix(BELL,on?ORG:GRY);b.classList.toggle('off',!on);b.ariaLabel='Avisos: '+(on?'activados':'desactivados')});
 return on}
document.querySelectorAll('.bell').forEach(b=>{b.innerHTML=pix(BELL,GRY);b.onclick=()=>{if(!db)return;psay('');pushState();$('pd').showModal();$('cpush').focus()}});
$('pclose').onclick=()=>$('pd').close();
async function pushOn(){
 if(await Notification.requestPermission()!=='granted'){await pushState();throw new Error('No diste permiso para los avisos.')}
 const fail=new Error('No se pudieron activar. Revisá la conexión y probá de nuevo.');
 const{data,error}=await db.sb.functions.invoke('munilist-avisos',{body:{clave:1}});if(error||!data?.clave)throw fail;
 const k=Uint8Array.from(atob(data.clave.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
 const reg=await navigator.serviceWorker.ready;let s;try{s=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:k})}catch(e){console.error(e);throw fail}
 const r=await saveSub(s);if(r.error){await s.unsubscribe();throw fail}
 await pushState()}
async function pushOff(){const s=canPush&&await getSub();if(!s)return;await db.sb.from('ml_equipos').delete().eq('endpoint',s.endpoint);await s.unsubscribe()}
async function toggle(b,fn,out){b.disabled=true;out('Un momento…');let t='';try{await fn()}catch(e){t=e.message}b.disabled=false;await pushState();out(t)}
$('cpush').onclick=()=>toggle($('cpush'),async()=>{if($('cpush').ariaChecked==='true'){await pushOff();await pushState()}else await pushOn()},psay);
$('ptest').onclick=async()=>{const{error}=await db.sb.from('ml_avisos').insert({para:db.uid,titulo:'MuniList: aviso de prueba',texto:'Los avisos funcionan en este equipo.'});psay(error?'No se pudo mandar. Revisá la conexión.':'Enviado. Tiene que llegar en unos segundos.')};

// ---------- navegación ----------
const VIEWS={lista:'nl',despensa:'nd'};
let skip=false;
function go(to,back){
 if(to===view)return;
 if(!back){if(to==='lista'){skip=true;history.back()}else history[view==='lista'?'pushState':'replaceState']({v:to},'')}
 view=to;if(to==='despensa'){lift();drawStock()}
 for(const[v,b]of Object.entries(VIEWS)){const on=v===to;$(v).hidden=!on;$(b).classList.toggle('cur',on);on?$(b).setAttribute('aria-current','page'):$(b).removeAttribute('aria-current')}scrollTo(0,0)}
for(const[v,b]of Object.entries(VIEWS))$(b).onclick=()=>go(v);
// atrás del teléfono: primero cierra la ventana abierta, después vuelve a la lista
addEventListener('popstate',()=>{if(skip){skip=false;return}const d=document.querySelector('dialog[open]');if(d){d.close();if(view!=='lista')history.pushState({v:view},'');return}go('lista',true)});
$('plus').onclick=()=>{if(view==='despensa')return openItem('d');if(desk.matches){$('bt').focus();return}openItem('l')};
document.querySelectorAll('dialog').forEach(d=>d.addEventListener('pointerdown',e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}));
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]')||!$('gate').hidden||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
 if(e.key==='n'||e.key==='N'){e.preventDefault();$('plus').click()}
 else if('12'.includes(e.key))go(Object.keys(VIEWS)[e.key-1])});
desk.addEventListener('change',render);
const MONO={
nl:['##.#########','##.#########','............','##.#########','##.#########','............','##.#########','##.#########','............','##.#########','##.#########'],
plus:['.....##.....','....####....','....####....','....####....','.##########.','############','############','.##########.','....####....','....####....','....####....','.....##.....'],
nd:['..##########..','.####.##.####.','#####.##.#####','..............','######..######','######..######','##############','##############','###....#######','###....#######','##############','##############']};
for(const[id,m]of Object.entries(MONO)){let d='';m.forEach((r,y)=>[...r].forEach((c,x)=>{if(c==='#')d+='M'+x+' '+y+'h1v1h-1z'}));
 $(id).querySelector('span').innerHTML='<svg class="pi" viewBox="0 0 '+m[0].length+' '+m.length+'" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="'+d+'"/></svg>'}
document.querySelectorAll('.tplrow .ti').forEach(e=>e.innerHTML=pix(TICKET,ORG));
// Agregar queda marcado mientras su ventana está abierta
{const mark=()=>{const on=$('itd').open&&!ed.id;$('plus').classList.toggle('cur',on);for(const[v,b]of Object.entries(VIEWS))$(b).classList.toggle('cur',!on&&v===view)};
 new MutationObserver(mark).observe($('itd'),{attributes:true,attributeFilter:['open']})}

// ---------- arranque ----------
const hide=()=>$('splash').hidden=true;setTimeout(hide,3500);
(async()=>{
 db=await connect();if(!db){hide();return}
 const slow=setTimeout(()=>{if(!db.ready)$('msg').textContent='Está tardando. Revisá la conexión.'},10000);
 let first=true;
 db.on(()=>{if(db.ready&&first){first=false;clearTimeout(slow);$('msg').textContent='';lift();setTimeout(hide,300)}render()});
 if(location.hash==='#despensa'){history.replaceState(null,'','./');go('despensa')}
 const on=await pushState();if(on)getSub().then(s=>s&&saveSub(s)).catch(()=>{});
})();
if('serviceWorker'in navigator){navigator.serviceWorker.register('sw.js').catch(()=>{});
 navigator.serviceWorker.addEventListener('message',e=>{if(e.data?.ver==='despensa'&&db){document.querySelector('dialog[open]')?.close();go('despensa')}})}
