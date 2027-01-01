// Guardado: copia en el equipo (sirve sin internet) + Supabase. Los cambios pendientes se envían al volver la conexión.
// base = lo que confirmó la nube; view = base + cambios todavía sin enviar (lo que se ve en pantalla)
window.connect=(()=>{
const NS='munilist:', SIN='Sin categoría';
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(NS+k))??d}catch(e){return d}};
const store=(k,v)=>{try{localStorage.setItem(NS+k,JSON.stringify(v));return true}catch(e){return false}};

function connect(){return new Promise(resolve=>{
 const $=id=>document.getElementById(id), gate=$('gate'), say=t=>$('gmsg').textContent=t;
 if(!window.supabase){$('msg').textContent='No se pudo cargar la app. Revisá la conexión y recargá.';return resolve(null)}
 // storageKey propio: cerrar sesión acá no la cierra en MuniFlow, y al revés
 const sb=window.supabase.createClient(CONFIG.url,CONFIG.key,{auth:{storageKey:NS+'sesion'}});
 let started=false;
 const start=uid=>{if(started)return;started=true;gate.hidden=true;store('uid',uid);resolve(makeStore(sb,uid))};
 sb.auth.onAuthStateChange((_,session)=>{if(session)setTimeout(()=>start(session.user.id),0)});
 sb.auth.getSession().then(({data})=>{
  if(data.session)return start(data.session.user.id);
  const last=load('uid');
  if(last&&!navigator.onLine)return start(last);
  $('splash').hidden=true;gate.hidden=false});
 const creds=()=>({email:$('mail').value.trim(),password:$('pass').value});
 $('login').onsubmit=async e=>{e.preventDefault();
  if(!$('invw').hidden)return signup();
  say('Ingresando…');
  const{error}=await sb.auth.signInWithPassword(creds());
  if(error)say(/confirm/i.test(error.message)?'Falta confirmar el correo: abrí el mail que te llegó y tocá el enlace.':/invalid/i.test(error.message)?'Correo o contraseña incorrectos.':'No se pudo ingresar. Revisá la conexión.')};
 async function signup(){say('Creando tu cuenta…');
  const{data,error}=await sb.auth.signUp({...creds(),options:{data:{invitacion:$('inv').value.trim()},emailRedirectTo:location.origin+location.pathname}});
  if(error)return say(/database|ya tiene/i.test(error.message)?'El código no sirve: puede estar mal escrito, usado o vencido. Pedí uno nuevo.':/registered/i.test(error.message)?'Ese correo ya tiene cuenta. Volvé y tocá "Ingresar".':'No se pudo crear la cuenta. Revisá la conexión y que la contraseña tenga 8 letras o más.');
  if(!data.session){const r=await sb.auth.signInWithPassword(creds());if(r.error)say('La cuenta se creó. Volvé y tocá "Ingresar".')}}
 $('signup').onclick=()=>{const on=$('invw').hidden;$('invw').hidden=!on;$('inv').required=on;say('');
  $('enter').textContent=on?'Crear mi cuenta':'Ingresar';$('signup').textContent=on?'Ya tengo cuenta':'Tengo una invitación';if(on)$('inv').focus()};
})}

function makeStore(sb,uid){
 const BK='base:'+uid, QK='pend:'+uid;
 let base=load(BK,{}), queue=load(QK,[]), view={}, synced=false, sending=false, last=0, touched=null;
 const subs=new Set(), msg=t=>document.getElementById('msg').textContent=t;
 let slow=0;const note=()=>{const s=document.getElementById('sync');
  if(!queue.length){clearTimeout(slow);slow=0;s.hidden=true;return}
  if(!slow)slow=setTimeout(()=>{s.textContent=navigator.onLine?'Guardando tus cambios…':'Sin conexión. Tus cambios se envían cuando vuelva.';s.hidden=false},4000)};
 function apply(m,op){const k=op.key,cur=m[k];
  if(op.t==='merge'){if(cur)m[k]={...cur,d:{...cur.d,...op.data}}}
  else if(op.t==='set')m[k]={...cur,d:op.data};
  else if(op.t==='add'){if(!cur)m[k]={d:op.data}}
  else if(op.t==='del')delete m[k];
  else if(op.t==='sum'){if(cur&&!cur.ops?.includes(op.op))m[k]={...cur,d:{...cur.d,cant:Math.min(9999,Math.max(0,cur.d.cant+op.n))}}}
  else if(op.t==='cat'){const old=m['dcat/'+op.a];delete m['dcat/'+op.a];if(op.b&&old&&!m['dcat/'+op.b])m['dcat/'+op.b]={d:{...old.d,n:op.b}};
   for(const j of Object.keys(m))if(j.startsWith('despensa/')&&m[j].d.c===op.a)m[j]={...m[j],d:{...m[j].d,c:op.b||SIN}}}}
 const paint=()=>{view={...base};queue.forEach(o=>apply(view,o));store(BK,base);note();subs.forEach(f=>f())};
 const persist=()=>{if(!store(QK,queue))msg('El equipo no deja guardar sin conexión.')};
 // fila de la nube -> clave y contenido
 const FROM={ml_docs:r=>[r.col+'/'+r.id,{d:r.data,v:r.v}],ml_despensa:r=>['despensa/'+r.id,{d:{n:r.n,c:r.c,cant:r.cant,o:r.o},v:r.v,ops:r.ops}],ml_despensa_cats:r=>['dcat/'+r.n,{d:{n:r.n,o:r.o},v:1}],ml_inv_plantillas:r=>['iplant/'+r.id,{d:{n:r.n,o:r.o,items:r.items},v:r.v}]};
 function take(table,row){const[k,x]=FROM[table](row);if(base[k]?.v>x.v)return;base[k]=x;touched?.add(k)}
 const drop=k=>{delete base[k];touched?.add(k)};
 async function send(op){
  const i=op.key.indexOf('/'),col=op.key.slice(0,i),id=op.key.slice(i+1),shared=col==='despensa';
  const T={despensa:'ml_despensa',dcat:'ml_despensa_cats',iplant:'ml_inv_plantillas'}[col]||'ml_docs';let r;
  if(op.t==='merge')r=shared?await sb.from(T).update(op.data).eq('id',id).select():await sb.rpc('ml_merge',{p_col:col,p_id:id,p_patch:op.data});
  else if(op.t==='sum')r=await sb.rpc('ml_sumar',{p_id:id,p_d:op.n,p_op:op.op});
  else if(op.t==='set')r=await sb.from(T).upsert(T==='ml_docs'?{user_id:uid,col,id,data:op.data}:{id,...op.data}).select();
  else if(op.t==='add')r=await sb.from(T).upsert(shared?{id,...op.data}:op.data,{ignoreDuplicates:true}).select();
  else if(op.t==='cat')r=await sb.rpc('ml_cambiar_categoria',{p_a:op.a,p_b:op.b||null});
  else{let q=sb.from(T).delete();q=T==='ml_docs'?q.eq('user_id',uid).eq('col',col).eq('id',id):q.eq('id',id);r=await q}
  if(r.error)return r;
  if(op.t==='del')drop(op.key);
  else if(op.t==='cat')apply(base,op);
  else if(r.data?.length)r.data.forEach(x=>take(T,x));
  else if(op.t!=='add')drop(op.key); // lo borraron desde otro equipo
  return r}
 async function flush(){
  if(sending)return;sending=true;
  while(queue.length){
   let r;try{r=await send(queue[0])}catch(e){r={error:e}}
   if(r.error){console.error(r.error);
    // un dato inválido no puede trabar los cambios que vienen atrás
    if(/^(22|23)/.test(r.error.code||'')){queue.shift();persist();msg('Un cambio no se pudo guardar porque tenía un dato inválido.');continue}
    if(navigator.onLine&&r.error.code)msg('No se pudo guardar en la nube. Tu cambio queda en este equipo.');break}
   queue.shift();persist();paint();
  }
  sending=false;note()}
 async function refresh(){
  if(touched)return;last=Date.now();await flush();if(touched)return;touched=new Set();
  try{
   const T=Object.keys(FROM),R=await Promise.all(T.map(t=>sb.from(t).select('*').limit(1000)));
   if(R.some(r=>r.error))return;
   const next={};R.forEach((r,x)=>r.data.forEach(row=>{const[k,v]=FROM[T[x]](row);next[k]=v}));
   for(const k of touched)if(base[k])next[k]=base[k];else delete next[k];
   base=next;synced=true
  }catch(e){console.error(e)}finally{touched=null;paint()}}
 function write(...ops){ops.forEach(o=>queue.push(o));persist();paint();flush()}
 const ch=sb.channel('munilist');
 for(const t of Object.keys(FROM))ch.on('postgres_changes',{event:'*',schema:'public',table:t},p=>{
  if(t==='ml_docs'&&(p.eventType==='DELETE'?p.old:p.new)?.user_id!==uid)return; // lo personal de la otra persona
  if(p.eventType==='DELETE'){const o=p.old||{};
   drop(t==='ml_docs'?o.col+'/'+o.id:t==='ml_despensa_cats'?'dcat/'+o.n:(t==='ml_despensa'?'despensa/':'iplant/')+o.id)}
  else take(t,p.new);
  paint()});
 ch.subscribe(s=>{if(s==='SUBSCRIBED'&&synced)refresh()});
 addEventListener('online',refresh);addEventListener('offline',note);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-last>3000)refresh()});
 setInterval(()=>{if(queue.length&&navigator.onLine)flush()},15000);
 setTimeout(()=>{paint();refresh()},0);
 return{sb,uid,write,refresh,get ready(){return synced||Object.keys(base).length>0},get synced(){return synced},
  get:k=>view[k]?.d,
  all:col=>Object.entries(view).filter(([k])=>k.startsWith(col+'/')).map(([k,x])=>[k.slice(col.length+1),x.d]).sort((a,b)=>(a[1].o||0)-(b[1].o||0)),
  on:f=>{subs.add(f);f()},
  async signOut(){
   await flush();
   if(queue.length&&!confirm('Hay cambios sin sincronizar que se van a perder. ¿Cerrar sesión igual?'))return false;
   await sb.auth.signOut({scope:'local'});
   ['uid',BK,QK].forEach(k=>localStorage.removeItem(NS+k));location.reload()}
 }}
return connect;
})();
