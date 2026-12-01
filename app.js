// Interaktivní mapa výsledků voleb do PS 2025 podle obcí.
// Data (DATA) se načítají z data.js. Mapa se kreslí na <canvas> bez externích knihoven.
// Souřadnice obcí jsou v S-JTSK (jednotka = 10 m, osa y směřuje dolů).
// Každá obec: k=kód, n=název, o=okres, r=kraj, g=okraje polygonů,
// v=[voliči, účast %, platné hlasy, ANO, SPOLU, STAN, Piráti, SPD, Motoristé, Stačilo! (v %)]
const P=[{n:'ANO',c:'#6a3fa0'},{n:'SPOLU',c:'#1e73be'},{n:'STAN',c:'#d9a600'},{n:'Piráti',c:'#4a4a55'},{n:'SPD',c:'#8a5a2e'},{n:'Motoristé',c:'#ee7d1a'},{n:'Stačilo!',c:'#b3202a'}];
const TURN='#1b8a7a';
const $=id=>document.getElementById(id);
const cv=$('cv'),ctx=cv.getContext('2d'),tip=$('tip'),panel=$('panel');
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmt=n=>n.toLocaleString('cs-CZ'),pct=v=>v==null?'–':v.toFixed(2).replace('.',',')+' %';
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const hex=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16));
const cssv=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const mix=(a,b,t)=>'rgb('+a.map((v,i)=>Math.round(v+(b[i]-v)*t)).join(',')+')';
let X0=1e9,Y0=1e9,X1=-1e9,Y1=-1e9;
const F=DATA.map((d,i)=>{const p=new Path2D();let a=1e9,b=1e9,c=-1e9,e=-1e9;
 for(const r of d.g){p.moveTo(r[0],r[1]);for(let j=2;j<r.length;j+=2)p.lineTo(r[j],r[j+1]);p.closePath();
  for(let j=0;j<r.length;j+=2){const x=r[j],y=r[j+1];if(x<a)a=x;if(x>c)c=x;if(y<b)b=y;if(y>e)e=y}}
 X0=Math.min(X0,a);Y0=Math.min(Y0,b);X1=Math.max(X1,c);Y1=Math.max(Y1,e);
 let w=-1,sh=0;if(d.v)for(let k=0;k<7;k++){const v=d.v[3+k]||0;if(v>sh){sh=v;w=k}}
 d.p=p;d.b=[a,b,c,e];d.w=w;d.sh=sh;d.i=i;d.nn=norm(d.n);return d});
const pctile=(arr,q)=>{arr=arr.filter(v=>v!=null).sort((x,y)=>x-y);return arr[Math.floor((arr.length-1)*q)]};
const modes=[{id:'win',name:'Vítězná strana'}].concat(P.map((p,k)=>({id:k,name:'Výsledek: '+p.n,k}))).concat([{id:'turn',name:'Volební účast'}]);
$('mode').innerHTML=modes.map(m=>'<option value="'+m.id+'">'+m.name+'</option>').join('');
let mode='win',sel=null,hov=null,W=0,H=0,s=1,tx=0,ty=0,dpr=1,raf=0,scale={};
function recolor(){
 const bg=hex(cssv('--bg')),nd=cssv('--nodata'),L=$('legend');
 if(mode==='win'){const cnt=P.map(()=>0);
  for(const d of F){if(d.w<0){d.col=nd;continue}cnt[d.w]++;const t=Math.max(0,Math.min(1,(d.sh-18)/42));d.col=mix(bg,hex(P[d.w].c),.4+.6*t)}
  L.innerHTML=P.map((p,k)=>'<span><i class="sw" style="background:'+p.c+'"></i>'+p.n+' ('+fmt(cnt[k])+' obcí)</span>').join('')+'<span>Sytost barvy = zisk vítěze v obci</span>';
 }else{const k=mode==='turn'?null:mode,col=k==null?TURN:P[k].c,rgb=hex(col),ix=k==null?1:3+k;
  const lo=k==null?pctile(F.map(d=>d.v&&d.v[1]),.02):0,hi=pctile(F.map(d=>d.v&&d.v[ix]),.97);scale={lo,hi};
  for(const d of F){const v=d.v&&(k==null?d.v[1]:(d.v[ix]||0));if(v==null){d.col=nd;continue}
   d.col=mix(bg,rgb,.1+.9*Math.max(0,Math.min(1,(v-lo)/(hi-lo))))}
  L.innerHTML='<span>'+(k==null?'Účast':P[k].n)+':</span><span>'+pct(lo)+'<i class="grad" style="background:linear-gradient(90deg,'+mix(bg,rgb,.1)+','+col+')"></i>'+pct(hi)+' a více</span><span><i class="sw" style="background:'+nd+'"></i>bez dat</span>';}
 draw();}
function draw(){raf=0;ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cv.width,cv.height);
 ctx.setTransform(dpr*s,0,0,dpr*s,dpr*tx,dpr*ty);ctx.lineJoin='round';
 const x0=-tx/s,y0=-ty/s,x1=(W-tx)/s,y1=(H-ty)/s,zoomed=s>fit*2.6,bc=cssv('--border');
 for(const d of F){const b=d.b;if(b[2]<x0||b[0]>x1||b[3]<y0||b[1]>y1)continue;
  ctx.fillStyle=d.col;ctx.fill(d.p,'evenodd');
  ctx.strokeStyle=zoomed?bc:d.col;ctx.lineWidth=(zoomed?.6:.8)/s;ctx.stroke(d.p)}
 const o=(d,w)=>{if(!d)return;ctx.strokeStyle=cssv('--sel');ctx.lineWidth=w/s;ctx.stroke(d.p)};
 o(hov,1.5);o(sel,2.5)}
const redraw=()=>{if(!raf)raf=requestAnimationFrame(draw)};
let fit=1;
function size(){const r=cv.parentNode.getBoundingClientRect();dpr=window.devicePixelRatio||1;W=r.width;H=r.height;cv.width=W*dpr;cv.height=H*dpr;
 const nf=Math.min(W/(X1-X0),H/(Y1-Y0))*.95;if(!fit||fit===1||Math.abs(nf-fit)>1e-9){const first=fit===1;fit=nf;if(first)reset()}redraw()}
function reset(){s=fit;tx=(W-(X1-X0)*s)/2-X0*s;ty=(H-(Y1-Y0)*s)/2-Y0*s;redraw()}
function zoomAt(px,py,f){const ns=Math.max(fit*.8,Math.min(5,s*f));f=ns/s;tx=px-(px-tx)*f;ty=py-(py-ty)*f;s=ns;redraw()}
function inside(d,x,y){const b=d.b;if(x<b[0]||x>b[2]||y<b[1]||y>b[3])return false;let c=false;
 for(const r of d.g)for(let i=0,j=r.length-2;i<r.length;j=i,i+=2){const xi=r[i],yi=r[i+1],xj=r[j],yj=r[j+1];
  if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c}return c}
function pick(px,py){const x=(px-tx)/s,y=(py-ty)/s;for(const d of F)if(inside(d,x,y))return d;return null}
function info(d){if(!d.v)return '<b>'+esc(d.n)+'</b><br>bez výsledků';
 return '<b>'+esc(d.n)+'</b><br>'+(d.w<0?'bez platných hlasů':P[d.w].n+' '+pct(d.sh))+' · účast '+pct(d.v[1])}
function show(d){sel=d;if(!d){panel.style.display='none';redraw();return}
 let h='<h2>'+esc(d.n)+'</h2><div class="sub">'+(d.o?esc(d.o)+', '+esc(d.r):'bez zveřejněných výsledků')+'</div>';
 if(d.v){h+='<div class="kv"><span>Voliči v seznamu</span><span>'+fmt(d.v[0])+'</span></div><div class="kv"><span>Účast</span><span>'+pct(d.v[1])+'</span></div><div class="kv"><span>Platné hlasy</span><span>'+fmt(d.v[2])+'</span></div><div style="height:6px"></div>';
  const rows=P.map((p,k)=>({p,v:d.v[3+k]||0})).sort((a,b)=>b.v-a.v),oth=Math.max(0,100-rows.reduce((a,r)=>a+r.v,0)),mx=Math.max(rows[0].v,1);
  for(const r of rows)h+='<div class="row"><span>'+r.p.n+'</span><div class="bar"><i style="width:'+(r.v/mx*100)+'%;background:'+r.p.c+'"></i></div><b>'+pct(r.v)+'</b></div>';
  h+='<div class="kv" style="margin-top:6px"><span>ostatní</span><span>'+pct(oth)+'</span></div>'}
 $('pc').innerHTML=h;panel.style.display='block';redraw()}
function flyTo(d){const b=d.b,bw=b[2]-b[0],bh=b[3]-b[1];const ns=Math.max(fit,Math.min(4,Math.min(W/bw,H/bh)*.3));
 s=ns;tx=W/2-(b[0]+bw/2)*s;ty=H/2-(b[1]+bh/2)*s;show(d)}
let ptr=new Map(),moved=0,last=null;
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);ptr.set(e.pointerId,[e.offsetX,e.offsetY]);moved=0;last=null;if(ptr.size===1)cv.classList.add('drag')});
cv.addEventListener('pointermove',e=>{const p=ptr.get(e.pointerId);
 if(!p){if(e.pointerType==='mouse'){const d=pick(e.offsetX,e.offsetY);if(d!==hov){hov=d;redraw()}
  if(d){tip.innerHTML=info(d);tip.style.display='block';const tw=tip.offsetWidth;tip.style.left=Math.min(e.offsetX+14,W-tw-6)+'px';tip.style.top=Math.max(4,e.offsetY-10-tip.offsetHeight)+'px'}else tip.style.display='none'}return}
 if(ptr.size===2){const o=[...ptr.entries()].find(([id])=>id!==e.pointerId)[1],d0=Math.hypot(p[0]-o[0],p[1]-o[1]);
  ptr.set(e.pointerId,[e.offsetX,e.offsetY]);const d1=Math.hypot(e.offsetX-o[0],e.offsetY-o[1]);
  if(d0>0)zoomAt((e.offsetX+o[0])/2,(e.offsetY+o[1])/2,d1/d0);moved=99;return}
 moved+=Math.abs(e.offsetX-p[0])+Math.abs(e.offsetY-p[1]);tx+=e.offsetX-p[0];ty+=e.offsetY-p[1];ptr.set(e.pointerId,[e.offsetX,e.offsetY]);tip.style.display='none';redraw()});
const up=e=>{if(ptr.has(e.pointerId)){const was=ptr.size;ptr.delete(e.pointerId);if(!ptr.size)cv.classList.remove('drag');
 if(e.type==='pointerup'&&was===1&&moved<6)show(pick(e.offsetX,e.offsetY))}};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
cv.addEventListener('pointerleave',()=>{tip.style.display='none';if(hov){hov=null;redraw()}});
cv.addEventListener('wheel',e=>{e.preventDefault();zoomAt(e.offsetX,e.offsetY,Math.exp(-e.deltaY*.0015))},{passive:false});
$('zi').onclick=()=>zoomAt(W/2,H/2,1.6);$('zo').onclick=()=>zoomAt(W/2,H/2,1/1.6);$('zr').onclick=()=>{reset();show(null)};
$('x').onclick=()=>show(null);
$('mode').onchange=e=>{mode=e.target.value==='win'||e.target.value==='turn'?e.target.value:+e.target.value;recolor()};
const q=$('q'),sug=$('sug');
q.addEventListener('input',()=>{const t=norm(q.value.trim());sug.innerHTML='';if(t.length<2){sug.hidden=true;return}
 const m=F.filter(d=>d.nn.startsWith(t)).concat(F.filter(d=>!d.nn.startsWith(t)&&d.nn.includes(t))).slice(0,8);
 for(const d of m){const b=document.createElement('button');b.innerHTML=esc(d.n)+(d.o?' <small>'+esc(d.o)+'</small>':'');b.onclick=()=>{sug.hidden=true;q.value=d.n;flyTo(d)};sug.appendChild(b)}
 sug.hidden=!m.length});
document.addEventListener('click',e=>{if(!e.target.closest('.search'))sug.hidden=true});
new ResizeObserver(size).observe(cv.parentNode);
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',recolor);
size();recolor();
