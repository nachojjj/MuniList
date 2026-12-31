// Íconos pixel art: k borde, l luz, m base, d sombra
function pix(map,c,cls){const col={k:'#0d2b45',l:c[0],m:c[1],d:c[2]};let h='';map.forEach((row,y)=>[...row].forEach((ch,x)=>{if(col[ch])h+=`<rect x="${x}" y="${y}" width="1.03" height="1.03" fill="${col[ch]}"/>`}));
 return`<svg class="${cls||'pi'}" viewBox="0 0 ${map[0].length} ${map.length}" aria-hidden="true">${h}</svg>`}
const BLUE=['#8d697a','#544e68','#203c56'],PINK=['#ffd4a3','#d08159','#8d697a'],GREEN=['#ffd4a3','#ffaa5e','#d08159'],ORG=['#ffecd6','#ffaa5e','#d08159'],PUR=['#d08159','#8d697a','#544e68'],TEAL=['#8d697a','#544e68','#203c56'],RED=['#ffaa5e','#d08159','#8d697a'],NAVY=['#544e68','#203c56','#203c56'],BRN=['#ffaa5e','#d08159','#8d697a'],GRY=['#ffd4a3','#8d697a','#544e68'],ALERT=['#ffecd6','#ffaa5e','#ffd4a3'];
const HOME=['......kk......','.....kllk.....','....klmmdk....','...klmmmmdk...','..klmmmmmmdk..','.klmmmmmmmmdk.','kkkmmmmmmmmkkk','..klmmmmmmdk..','..klmkkkkmdk..','..klmkllkmdk..','..klmkllkmdk..','..kkkkkkkkkk..'];
const CARD=['.kkkkkkkkkkkk.','klllllllllllmk','kmmmmmmmmmmmdk','kkkkkkkkkkkkkk','kkkkkkkkkkkkkk','kmmmmmmmmmmmdk','kmllllmmmmmmdk','kmmmmmmmmmmmdk','kdddddddddddkk','.kkkkkkkkkkkk.'];
const BAG=['.....kkkk.....','....k....k....','....k....k....','.kkkkkkkkkkkk.','.kllllllllmdk.','.klmkmmmmkmdk.','.klmmmmmmmmdk.','.klmmmmmmmmdk.','.klmmmmmmmmdk.','.kmddddddddkk.','..kkkkkkkkkk..'];
const BARS=['..........kkkk','..........klmk','..........kmmk','.....kkkk.kmdk','.....klmk.kmdk','.....kmmk.kmdk','kkkk.kmdk.kmdk','klmk.kmdk.kmdk','kmmk.kmdk.kmdk','kmdk.kmdk.kmdk','kkkk.kkkk.kkkk'];
const PLUS=['....kkkk....','....kllk....','....klmk....','....klmk....','kkkkklmkkkkk','klllllmllllk','kmmmmmmmmmdk','kkkkkmdkkkkk','....kmdk....','....kmdk....','....kddk....','....kkkk....'];
const GEAR=['.....kkkk.....','..kk.klmk.kk..','.klmkklmkkmdk.','.kmmmmmmmmmdk.','..kmmmkkmmmk..','kkkmmk..kmmkkk','klmmmk..kmmmdk','kkkmmmkkmmmkkk','..kmmmmmmmmk..','.klmkkmdkkmdk.','..kk.kmdk.kk..','.....kkkk.....'];
const BURGER=['...kkkkkk...','.kklllllmkk.','klmlmmlmmmdk','klmmmmmmmmdk','kkkkkkkkkkkk','kddddddddddk','kkkkkkkkkkkk','klmmmmmmmmdk','.kddddddddk.','..kkkkkkkk..'];
const APPLE=['......kk....','.....kk.....','..kkkkkkkk..','.kllmkkmmmk.','klllmmmmmmdk','kllmmmmmmmdk','klmmmmmmmmdk','klmmmmmmmddk','.kmmmmmmddk.','..kmmkkmdk..','...kk..kk...'];
const DROP=['.....kk.....','....klmk....','....klmk....','...klmmmk...','..klmmmmdk..','.kllmmmmmdk.','.klmmmmmmdk.','.klmmmmmmdk.','.kmlmmmmddk.','..kmmmmddk..','...kkkkkk...'];
const GLASS=['kkkkkkkkkkkk','klllllllllmk','.klmmmmmmdk.','..klmmmmdk..','...klmmdk...','....kmdk....','.....kk.....','.....kk.....','.....kk.....','...kkkkkk...'];
const BUS=['.kkkkkkkkkk.','klllllllllmk','kmkkkmmkkkdk','kmkllmmkllkk','kmkkkmmkkkdk','kmmmmmmmmmdk','kmlmmmmmmldk','kddddddddddk','.kkkkkkkkkk.','.kkk....kkk.'];
const HEALTH=['kkkkkkkkkkkk','kllllkklllmk','klmmkllkmmdk','klmmkllkmmdk','klkkkllkkkdk','kkllllllllkk','kkllllllllkk','klkkkllkkkdk','klmmkllkmmdk','kmdddkkdddkk','kkkkkkkkkkkk'];
const SHIRT=['..kkk..kkk..','.kllmkkmmmk.','klllmmmmmmdk','klmmmmmmmmdk','kkkmmmmmmkkk','..klmmmmdk..','..klmmmmdk..','..klmmmmdk..','..kmddddkk..','..kkkkkkkk..'];
const STAR=['.....kk.....','....kllk....','....klmk....','kkkkklmkkkkk','klllllmmmmdk','.kmmmmmmmdk.','..klmmmmdk..','..klmmmmdk..','.klmmkkmmdk.','.kmdk..kmdk.','.kkk....kkk.'];
const HEART=['.kkk....kkk.','kllmk..kmmmk','klllmkkmmmdk','kllmmmmmmmdk','klmmmmmmmmdk','.kmmmmmmmdk.','..kmmmmmdk..','...kmmmdk...','....kmdk....','.....kk.....'];
const GIFT=['..kk....kk..','.k..k..k..k.','..kkkkkkkk..','kkkkkllkkkkk','klmmkllkmmdk','kkkkkllkkkkk','.klmkllkmdk.','.klmkllkmdk.','.klmkllkmdk.','.kkkkkkkkkk.'];
const SCREEN=['kkkkkkkkkkkk','klllllllllmk','klkkkkkkkkdk','klklmmmmmkdk','klkmmmmmmkdk','klkkkkkkkkdk','kmddddddddkk','kkkkkkkkkkkk','....kmdk....','..kkkkkkkk..'];
const COIN=['...kkkkkk...','..kllllllk..','.klmmkkmmdk.','klmmkkkkmmdk','klmkkmmmmmdk','klmmkkkkmmdk','klmmmmmkkmdk','klmmkkkkmmdk','.klmmkkmmdk.','..kddddddk..','...kkkkkk...'];
const PAW=['...kk..kk...','..kmmkkmmk..','kk.kk..kk.kk','kmk......kmk','.kk..kk..kk.','...kkmmkk...','..klmmmmdk..','.klmmmmmmdk.','.kmmmkkmmdk.','..kkk..kkk..'];
const TAG=['kkkkkkk.....','klllllmk....','klkklmmmk...','klkklmmmmk..','klmmmmmmmmk.','kmmmmmmmmmdk','.kmmmmmmmdk.','..kmmmmmdk..','...kmmmdk...','....kkkk....'];
const CART=['kkk.........','k.kkkkkkkkkk','..klllllllmk','..kmkmkmkmdk','..kmkmkmkmdk','...kmmmmmdk.','...kkkkkkkk.','...k........','...kkkkkkkk.','...kk...kk..','...kk...kk..'];
const SPRAY=['.kkkkkk.....','.kllmmkkk...','.kkkmmdkk...','...kmdk.....','..kkkkkk....','.kllmmmmk...','.klmmmmdk...','.klkkkkdk...','.klkkkkdk...','.klmmmmdk...','.kmddddkk...','.kkkkkkkk...'];
const MEAT=['...kkkkkk...','..kllllmmkk.','.kllmmmmmmdk','kllmkkmmmmdk','klmkllkmmmdk','klmmkkmmmddk','klmmmmmmmdk.','.kmmmmmddk..','..kkkkkkk...'];
const CHEESE=['.......kkkk.','....kkkllmk.','..kkllllmmk.','kkllllmmmmdk','kkkkkkkkkkkk','kllmmmkkmmdk','klmkkmmmmmdk','klmkkmmmkkdk','kmmmmmmmkkdk','kkkkkkkkkkkk'];
const JAR=['..kkkkkkkk..','..klllllmk..','..kkkkkkkk..','.klllmmmmdk.','klllmmmmmmdk','klkkkkkkkkdk','klkllllllkdk','klkkkkkkkkdk','klmmmmmmmmdk','.kmdddddddk.','..kkkkkkkk..'];
const WARN=['.....kk.....','....kllk....','....klmk....','...klkkmk...','...klkkmk...','..kllkkmmk..','..klmkkmdk..','.kllmmmmmdk.','.klmmkkmmdk.','kddddddddddk','kkkkkkkkkkkk'];
const TICKET=['kkkkkkkkkk','klllllllmk','klkkkklkmk','klllllllmk','klkkklkkmk','klllllllmk','klkkkklkmk','klllllllmk','kmmmmmmmmk','kkmkkmkkmk','.k..k..k.k'];
const BIN=['....kkkk....','.kkkkkkkkkk.','.kllllllllk.','.kkkkkkkkkk.','..klmlmlmk..','..klklklkk..','..klklklkk..','..klklklkk..','..klklklkk..','..kmmmmmmk..','..kkkkkkkk..'];
const CATS=[[/pimpollo/,BAG,PUR],[/no estaba/,TAG,ORG],[/limpieza|lavander/,SPRAY,TEAL],[/carrefour|super|coto|disco|jumbo|dia\b|chino|mercado/,CART,BLUE],[/carnic|pollo|carne/,MEAT,RED],[/fiambr|queso|lacteo|heladera/,CHEESE,ORG],[/verdul|fruta|comida|alimento|almacen/,APPLE,GREEN],[/pigmento/,DROP,PINK],[/higiene|perfum|belleza|cuidado/,DROP,PINK],[/bebida|vino/,GLASS,PUR],[/farmacia|salud/,HEALTH,RED],[/hogar|casa|ferret/,HOME,BLUE],[/perro|mascota|gato/,PAW,BRN],[/panader/,BURGER,BRN]];
function look(name){const n=String(name).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 if(n==='sin categoria'||n==='sin lugar')return[TAG,GRY];
 const f=CATS.find(c=>c[0].test(n));if(f)return[f[1],f[2]];
 const all=[BLUE,PINK,ORG,PUR,TEAL,GREEN,NAVY];return[TAG,all[[...n].reduce((a,c)=>a+c.charCodeAt(0),0)%all.length]]}
const catColor=n=>look(n)[1][1];
function catIcon(n){const s=document.createElement('span');s.className='ci';const[m,c]=look(n);s.innerHTML=pix(m,c);return s}
