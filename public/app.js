{
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';'),rm=v=>'RM'+v.toFixed(2);
const SIZE=4590000; // names.txt 的大概字节数，只用来显示进度
const AL='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_',DEC=new Uint8Array(128);[...AL].forEach((c,i)=>DEC[c.charCodeAt()]=i);
// 坐标：东经 100.7、北纬 2.5 起，每度 50000 格；y 向上，画的时候翻转
const wx=l=>(l-100.7)*5e4,wy=l=>(l-2.5)*5e4;
function dec(s){const out=[];for(const p of s.split('.')){if(!p)continue;const a=[];let i=0,x=0,y=0;while(i<p.length){const r=[0,0];for(let k=0;k<2;k++){let v=0,sh=0,c;do{c=DEC[p.charCodeAt(i++)];v|=(c&31)<<sh;sh+=5}while(c&32);r[k]=(v>>>1)^-(v&1)}x+=r[0];y+=r[1];a.push(x,y)}out.push(Int32Array.from(a))}return out}
function box(ls){let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const l of ls)for(let i=0;i<l.length;i+=2){a=Math.min(a,l[i]);c=Math.max(c,l[i]);b=Math.min(b,l[i+1]);d=Math.max(d,l[i+1])}return[a,b,c,d]}
const norm=s=>/^[a-z ]+$/i.test(s)&&!/\b(jln|lrg|leboh)\b|  /i.test(s)?s.toLowerCase():s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’`.]/g,'').replace(/[-–‒—/]+/g,' ').replace(/\bjln\b/g,'jalan').replace(/\blrg\b/g,'lorong').replace(/\bleboh\b/g,'lebuh').replace(/([a-z])(?=\d)|(\d)(?=[a-z])/g,'$& ').replace(/\s+/g,' ').trim();
const TYPES=[['Jalan','路'],['Lorong','巷'],['Persiaran','林荫大路'],['Lebuhraya','大道'],['Lebuh','街'],['Lintang','横街'],['Solok','小巷'],['Bulatan','圆环'],['Lengkok','弯路'],['其他','']];
const CLS=['大道','联邦主干道','主要道路','次要道路','集散道路','地方道路'];
let R=[],M,T,view=[],shown=100,sel=null,hw=null,tab='road',net={};
const st={q:'',w:'',d:'',t:'',s:'az'};

// ---------- 地图 ----------
const cv=$('cv'),g=cv.getContext('2d');let W=1,H=1,D=1,S=.01,CX=4e5,CY=9e4,buf=document.createElement('canvas'),bv=null,timer=0,css={},cells=new Map();const CELL=1500;
const NEAR=.02,SMIN=.0003,home=()=>W<600?M.pen:M.box; // NEAR 以上才载入详细的路
const TL=[];let redo=0;
function need(i){const t=TL[i];return t.p||(t.p=fetch(`./t/${i}.txt`).then(r=>{if(!r.ok)throw Error(i);return r.text()}).then(x=>{const L=x.split('\n');t.base=L.slice(0,5).map(dec);t.r.forEach((r,k)=>geo(r,dec(L[k+5])));t.ok=1;clearTimeout(redo);redo=setTimeout(render,60)}).catch(e=>{console.error(e);setTimeout(()=>t.p=null,4000)}))}
function geo(r,l){r.l=l;r.b=box(l);let lg=l[0];for(const x of l)if(x.length>lg.length)lg=x;const mi=(lg.length>>2)*2;r.m=l.length===1&&lg.length===4?[(lg[0]+lg[2])/2,(lg[1]+lg[3])/2]:[lg[mi],lg[mi+1]];
 const s=new Set();for(const l of r.l)for(let k=0;k+3<l.length;k+=2)for(let i=Math.floor(Math.min(l[k],l[k+2])/CELL);i<=Math.floor(Math.max(l[k],l[k+2])/CELL);i++)for(let j=Math.floor(Math.min(l[k+1],l[k+3])/CELL);j<=Math.floor(Math.max(l[k+1],l[k+3])/CELL);j++)s.add(i*1e4+j);for(const c of s){let a=cells.get(c);if(!a)cells.set(c,a=[]);a.push(r)}}
const uname=i=>{const u=M.units[i];return u[2]?u[2]+(u[1]?'县':''):u[1]||M.states[u[0]][1]},sname=i=>M.states[i][1];
const px=x=>(x-CX)*S+W/2,py=y=>(CY-y)*S+H/2;
const cs=document.createElement('i');document.body.append(cs);cs.hidden=true;
function colors(){for(const k of['sea','land','out','r5','r4','r3','r1','r0','edge','halo','ink','y','bg','blue','green','dim']){cs.style.color=`var(--${k})`;css[k]=getComputedStyle(cs).color}}
function path(c,ls){for(const l of ls){c.moveTo(px(l[0]),py(l[1]));for(let i=2;i<l.length;i+=2)c.lineTo(px(l[i]),py(l[i+1]))}}
const vis=(b,p=0)=>px(b[2])>-p&&px(b[0])<W+p&&py(b[1])>-p&&py(b[3])<H+p;
function render(){if(!M)return;buf.width=cv.width;buf.height=cv.height;const c=buf.getContext('2d');c.setTransform(D,0,0,D,0,0);c.fillStyle=css.sea;c.fillRect(0,0,W,H);c.lineJoin=c.lineCap='round';
 const poly=(ls,f)=>{c.beginPath();path(c,ls);c.fillStyle=f;c.fill()};
 poly(M.nb,css.out);for(const [i,d]of M.ug.entries())if(vis(M.ub[i]))poly(d,css.land);
 const lw=[[1.6,3],[1.3,2.6],[1,2.2],[.7,1.8],[.5,1.4],[.35,1]].map(([a,b])=>k=>Math.max(S<.004?a*.6:a,Math.min(14,b*S*4*k)));
 const col=[css.r0,css.r1,css.r3,css.r3,css.r4,css.r5],by=[[],[],[],[],[],[]];
 const near=S>=NEAR,bs=[[],[],[],[],[]];let miss=false;
 if(near){for(const [i,b]of M.tb.entries())if(vis(b)){const t=TL[i];if(t.ok){for(const r of t.r)if(vis(r.b))by[r.c].push(r);for(let k=0;k<5;k++)if(t.base[k].length)bs[k].push(t.base[k])}else{miss=true;need(i)}}}
 for(let k=5;k>=0;k--){c.beginPath();if((!near||miss)&&M.ov[k])path(c,M.ov[k]);if(k<5)for(const b of bs[k])path(c,b);for(const r of by[k])path(c,r.l);if(!near&&k===3)c.globalAlpha=S<.004?.35:.7;c.strokeStyle=col[k];c.lineWidth=lw[k](1);c.stroke();c.globalAlpha=1}
 c.strokeStyle=css.edge;if(S>=.006){c.setLineDash([5,4]);c.lineWidth=1;for(const [i,d]of M.ug.entries())if(vis(M.ub[i])){c.beginPath();path(c,d);c.stroke()}c.setLineDash([])}if(S<.02){c.lineWidth=1.2;for(const d of M.sg){c.beginPath();path(c,d);c.stroke()}}
 // 选中
 const hi=tab==='trip'?tr&&tr.line?[tr.line]:null:sel?sel.l||[]:hw?M.ex[hw.e].l:null;
 if(hi){c.beginPath();path(c,hi);c.strokeStyle='#111';c.lineWidth=sel?10:7;c.stroke();c.strokeStyle='#ffcb05';c.lineWidth=sel?6:4;c.stroke()}
 labels(c,by);bv={S,CX,CY};paint()}
const FF='Overpass,"PingFang SC","Noto Sans SC",sans-serif';
const sqr=(c,x,y)=>{c.fillStyle='#111';c.strokeStyle='#fff';c.lineWidth=2.5;c.beginPath();c.rect(x-6,y-6,12,12);c.fill();c.stroke()};
function labels(c,by){const used=[],hit=(x,y,w,h)=>{for(const u of used)if(x<u[2]&&x+w>u[0]&&y<u[3]&&y+h>u[1])return true;used.push([x,y,x+w,y+h]);return false};
 c.textAlign='center';c.textBaseline='middle';
 const plate=(x,y,t,bg,fg,force)=>{c.font='800 13px '+FF;const w=c.measureText(t).width+12;if(hit(x-w/2,y-11,w,22)&&!force)return;c.fillStyle=bg;c.beginPath();c.roundRect(x-w/2,y-11,w,22,4);c.fill();c.strokeStyle='#fff';c.lineWidth=1.5;c.stroke();c.fillStyle=fg;c.fillText(t,x,y+1.5)};
 if(tab==='trip')tripLabels(c,plate);
 if(tab!=='trip'&&hw&&!sel){if(showE)for(const p of EP)if(p.e===hw.e){const x=px(p.x),y=py(p.y);if(x>-60&&x<W+60&&y>-20&&y<H+20){sqr(c,x,y);c.font='800 13px '+FF;const w=c.measureText(et(p)).width/2+10;plate(Math.max(w,Math.min(W-w,x)),y>H-34?y-22:y+22,et(p),'#111','#fff',true)}}
  for(const p of plazas(hw).sort((a,b)=>!!b.on-!!a.on)){const x=px(p.x),y=py(p.y);if(x>-60&&x<W+60&&y>0&&y<H){c.fillStyle='#fff';c.strokeStyle='#111';c.lineWidth=2;c.beginPath();c.arc(x,y,5,0,7);c.fill();c.stroke();plate(x,y-18,p.on?(p.on===1?'进 ':'出 ')+p.n:p.r==null?p.n:p.n+' '+rm(p.r),p.on?'#ffcb05':css.green,p.on?'#111':'#fff',p.on)}}}
 const sq=(x,y,r)=>{c.fillStyle='#111';c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.rect(x-r,y-r,2*r,2*r);c.fill();c.stroke()};
 let eon=[];if(showE&&!busy()){const on=eon=EP.filter(p=>{const x=px(p.x),y=py(p.y);return x>-60&&x<W+60&&y>-20&&y<H+20});const q=S<.004?2:S<.02?3:4.5;for(const p of on){const x=px(p.x),y=py(p.y);sq(x,y,q);if(S>=.02)used.push([x-q,y-q,x+q,y+q])}}
 if(showT&&!busy()){const rr=S<.004?2.2:S<.012?3.5:5.5,on=TP.filter(p=>{const x=px(p.x),y=py(p.y);return x>-60&&x<W+60&&y>-10&&y<H+20});for(const p of on){const x=px(p.x),y=py(p.y);c.beginPath();c.arc(x,y,rr,0,7);c.fillStyle='#e4002b';c.fill();c.strokeStyle='#fff';c.lineWidth=1.5;c.stroke();if(S>=.02)used.push([x-rr,y-rr,x+rr,y+rr])}
  if(S>=.02)for(const p of on)plate(px(p.x),py(p.y)-19,p.n+(S>=.035||p.r.length?'  '+tp(p):''),css.green,'#fff')}
 if(S>=.05)for(const p of eon)plate(px(p.x),py(p.y)+20,p.e+' '+et(p),'#111','#fff');
 if(sel&&sel.m){const m=sel.m;const x=px(m[0]),y=py(m[1]);if(x>0&&x<W&&y>0&&y<H)plate(x,y-20,sel.n,css.blue,'#fff',true)}
 {const big=S<.013,L=big?M.states.map((d,i)=>[d[1],M.sl[i]]):S<.09?M.units.map((u,i)=>[uname(i),M.ub[i]]):[];c.font='600 '+(big&&W>600?16:14)+'px '+FF;for(const [t,b]of L){const x=px((b[0]+b[2])/2),y=py((b[1]+b[3])/2);if(x<0||x>W||y<0||y>H)continue;const w=c.measureText(t).width;if(hit(x-w/2,y-10,w,20))continue;c.lineWidth=4;c.strokeStyle=css.halo;c.strokeText(t,x,y);c.fillStyle=css.ink;c.fillText(t,x,y)}}
 for(const h of T.h){if(tab!=='trip'&&hw&&h!==hw)continue;if(S<.004&&(tab==='trip'||!hw)&&h.reg==='klang')continue;const x0=M.ex[h.e];let best=null;for(const l of x0.l){const i=(l.length>>2)*2,x=px(l[i]),y=py(l[i+1]);if(x>20&&x<W-20&&y>20&&y<H-20&&(!best||l.length>best[2]))best=[x,y,l.length]}if(best){c.font='800 12px '+FF;const w=c.measureText(h.e).width+10;if(hit(best[0]-w/2,best[1]-9,w,18))continue;c.fillStyle='#ffcb05';c.beginPath();c.roundRect(best[0]-w/2,best[1]-9,w,18,3);c.fill();c.fillStyle='#111';c.fillText(h.e,best[0],best[1]+1)}}
 if(S<NEAR)return;const lim=S<.03?0:S<.08?2:S<.16?3:S<.3?4:5;c.font='600 13px '+FF;c.lineWidth=3.5;c.strokeStyle=css.halo;c.fillStyle=css.ink;let n=0;
 for(let k=0;k<=lim;k++)for(const r of by[k]){if(n>260)return;const need=r.n.length*6.6;if((r.b[2]-r.b[0]+r.b[3]-r.b[1])*S<need*.7)continue;
  let bs=null;for(const l of r.l)for(let i=0;i+3<l.length;i+=2){const ax=px(l[i]),ay=py(l[i+1]),bx=px(l[i+2]),b_=py(l[i+3]),mx=(ax+bx)/2,my=(ay+b_)/2;if(mx<30||mx>W-30||my<15||my>H-15)continue;const L=Math.hypot(bx-ax,b_-ay);if(!bs||L>bs[0])bs=[L,mx,my,Math.atan2(b_-ay,bx-ax)]}
  if(!bs||bs[0]<need*.35)continue;let a=bs[3];if(a>Math.PI/2)a-=Math.PI;if(a<-Math.PI/2)a+=Math.PI;const w=c.measureText(r.n).width,ww=Math.abs(Math.cos(a))*w+14,hh=Math.abs(Math.sin(a))*w+14;if(hit(bs[1]-ww/2,bs[2]-hh/2,ww,hh))continue;
  c.save();c.translate(bs[1],bs[2]);c.rotate(a);c.strokeText(r.n,0,1);c.fillText(r.n,0,1);c.restore();n++}}
function paint(){if(!bv)return;g.setTransform(1,0,0,1,0,0);g.fillStyle=css.sea;g.fillRect(0,0,cv.width,cv.height);const k=S/bv.S;g.setTransform(k,0,0,k,((bv.CX-CX)*S+W/2-W/2*k)*D,((CY-bv.CY)*S+H/2-H/2*k)*D);g.drawImage(buf,0,0)}
function move(){CX=Math.max(-6e4,Math.min(94e4,CX));CY=Math.max(-9e4,Math.min(26e4,CY));S=Math.max(SMIN,Math.min(1.6,S));requestAnimationFrame(paint);clearTimeout(timer);timer=setTimeout(render,110)}
function zoom(f,x=W/2,y=H/2){const ux=CX+(x-W/2)/S,uy=CY-(y-H/2)/S;S=Math.max(SMIN,Math.min(1.6,S*f));CX=ux-(x-W/2)/S;CY=uy+(y-H/2)/S;move()}
function fit(b,max=.5,pad=60){pad=Math.min(pad,W*.12,H*.2);S=Math.min(max,(W-2*pad)/Math.max(1,b[2]-b[0]),(H-2*pad)/Math.max(1,b[3]-b[1]));CX=(b[0]+b[2])/2;CY=(b[1]+b[3])/2;clearTimeout(timer);S=Math.max(SMIN,S);render()}
function size(){const r=cv.getBoundingClientRect();if(!r.width)return;const all=W===1;W=r.width;H=r.height;D=Math.min(2,devicePixelRatio||1);cv.width=W*D;cv.height=H*D;if(M&&all)fit(home());else render()}
function pick(x,y,tol){const ux=CX+(x-W/2)/S,uy=CY-(y-H/2)/S,t=tol/S;let best=null,bd=t*t;const seen=new Set();for(let i=Math.floor((ux-t)/CELL);i<=Math.floor((ux+t)/CELL);i++)for(let j=Math.floor((uy-t)/CELL);j<=Math.floor((uy+t)/CELL);j++)for(const r of cells.get(i*1e4+j)||[]){if(seen.has(r)||S<NEAR||(S<.03&&r.c>3))continue;seen.add(r);for(const l of r.l)for(let k=0;k+3<l.length;k+=2){const ax=l[k],ay=l[k+1],dx=l[k+2]-ax,dy=l[k+3]-ay,q=dx*dx+dy*dy,u=q?Math.max(0,Math.min(1,((ux-ax)*dx+(uy-ay)*dy)/q)):0,e=(ux-ax-u*dx)**2+(uy-ay-u*dy)**2;if(e<bd){bd=e;best=r}}}return best}
const ps=new Map();let moved=0,pd=0;const pos=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);ps.set(e.pointerId,pos(e));if(ps.size===1)moved=0;pd=0;$('tip').hidden=true});
cv.addEventListener('pointermove',e=>{const p=pos(e);if(!ps.has(e.pointerId)){if(e.pointerType==='mouse'&&R.length){const z=nearT(...p,11),ep=z?null:nearE(...p,11),r=z||ep||pick(...p,7),t=$('tip');t.hidden=!r;cv.style.cursor=r?'pointer':'';if(r){t.textContent=z?`收费站 ${z.n}\n${z.e} ${T.h.find(h=>h.e===z.e).short}，${tp(z)}`:ep?EP.filter(q=>Math.hypot(q.x-ep.x,q.y-ep.y)*S<11).map(q=>`${q.e} ${T.h.find(h=>h.e===q.e).short} ${et(q)}`).join('\n'):r.n;t.style.left=Math.min(p[0]+14,W-t.offsetWidth-6)+'px';t.style.top=Math.max(4,p[1]-34)+'px'}}return}
 const o=ps.get(e.pointerId);ps.set(e.pointerId,p);moved+=Math.abs(p[0]-o[0])+Math.abs(p[1]-o[1]);const a=[...ps.values()];if(a.length===2){const d=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]);if(pd)zoom(d/pd,(a[0][0]+a[1][0])/2,(a[0][1]+a[1][1])/2);pd=d;moved+=9}
 CX-=(p[0]-o[0])/S/a.length;CY+=(p[1]-o[1])/S/a.length;if(moved>5){cv.classList.add('drag');move()}});
const up=e=>{if(!ps.delete(e.pointerId))return;pd=0;cv.classList.remove('drag');if(e.type==='pointerup'&&moved<6&&!ps.size&&R.length){const p=pos(e);if(tab==='trip'&&tripTap(...p))return;if(tab==='toll'&&hw&&!sel){for(const z of plazas(hw))if(z.r==null&&Math.hypot(px(z.x)-p[0],py(z.y)-p[1])<22){setPlaza(z);return}}const z=nearT(...p,e.pointerType==='mouse'?12:20);if(z){if(z.k){net[z.k][0]=z.i;mine=true}const v=[S,CX,CY];open(z.e);[S,CX,CY]=[Math.max(v[0],.03),wx(100.7)+z.x,z.y];render();return}const ep=nearE(...p,e.pointerType==='mouse'?11:18);if(ep){open(ep.e);return}const r=pick(...p,e.pointerType==='mouse'?9:18);if(r)choose(r,false)}};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.addEventListener('pointerleave',()=>$('tip').hidden=true);
cv.addEventListener('wheel',e=>{e.preventDefault();$('tip').hidden=true;zoom(Math.exp(-e.deltaY*(e.ctrlKey?.01:.0016)),...pos(e))},{passive:false});
cv.addEventListener('keydown',e=>{const k={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];if(k){CX+=k[0]*90/S;CY+=k[1]*90/S;move();e.preventDefault()}else if(e.key==='+'||e.key==='=')zoom(1.5);else if(e.key==='-')zoom(1/1.5)});
$('zin').onclick=()=>zoom(1.8);$('zout').onclick=()=>zoom(1/1.8);$('zall').onclick=()=>fit(M.box,.5,20);

// ---------- 路名 ----------
const place=r=>{const w=M.units[r.d[0]];return[r.a,r.d.filter(i=>M.units[i][1]).map(uname).slice(0,3).join('、')+(r.d.length>3?'等':''),sname(w[0])].filter(Boolean).join(' · ')},km=v=>v<1?Math.max(10,Math.round(v*100)*10)+' 米':v.toFixed(1)+' 公里';
function filter(){const w=norm(st.q).split(' ').filter(Boolean),d=st.d===''?-1:+st.d,ws=st.w===''?-1:+st.w,full=w.join(' ');
 view=R.filter(r=>(d<0||r.d.includes(d))&&(ws<0||r.d.some(i=>M.units[i][0]===ws))&&(st.t===''||r.t===+st.t)&&w.every((x,i)=>{const y=' '+x+(/^\d+$/.test(x)&&i<w.length-1?' ':'');return(' '+r.kn+' ').includes(y)||r.ak.includes(y)||r.d.some(u=>M.uk[u].includes(y))}));
 if(full)for(const r of view)r.s=r.kn===full?0:r.kn.startsWith(full)?1:(' '+r.kn).includes(' '+full)?2:w.every(x=>r.kn.includes(x))?3:4;
 view.sort((a,b)=>(full&&a.s-b.s)||(st.s==='km'?b.km-a.km:(a.t===9)-(b.t===9)||a.o-b.o));shown=100;list()}
function list(){$('cnt').textContent=view.length?`${view.length.toLocaleString()} 条路`:'没有找到。试试少打几个字，或把州属、县和种类改回全部。';
 $('list').innerHTML=view.slice(0,shown).map(r=>`<li><button type="button" data-i="${r.i}"><b>${esc(r.n)}</b><span class="k">${km(r.km)}</span><span>${esc(place(r))}</span></button></li>`).join('');$('more').hidden=view.length<=shown}
$('list').addEventListener('click',e=>{const b=e.target.closest('button');if(b)choose(byI[b.dataset.i],true)});
$('more').onclick=()=>{shown+=100;list()};
let byI=[],deb=0;
async function choose(r,zoomTo){if(!r.l)await need(r.f);if(!r.l)return;sel=r;show('road');const ex=r.ref.split(' ').filter(x=>x[0]==='E').map(x=>T.h.find(h=>h.e===x)).filter(Boolean),same=R.filter(x=>x.kn===r.kn).length-1,lat=(r.m[1]/5e4+2.5).toFixed(5),lon=(r.m[0]/5e4+100.7).toFixed(5);
 $('one').innerHTML=`<div class="sign${r.c===0?' g':''}"><h2>${esc(r.n)}</h2><p>${esc(place(r))}</p><p>${CLS[r.c]}${r.ref?'，编号 '+esc(r.ref):''}，地图上约 ${km(r.km)}</p><div class="act"><button id="cp" type="button">复制路名</button><a href="https://www.google.com/maps/search/?api=1&query=${lat},${lon}" target="_blank" rel="noopener">Google 地图</a>${same?`<button id="same" type="button">另外 ${same} 条同名</button>`:''}${ex.map(h=>`<button type="button" data-e="${h.e}">看 ${h.short} 收费</button>`).join('')}<button id="cl" type="button">关闭</button></div></div>`;$('one').hidden=false;
 $('cp').onclick=e=>navigator.clipboard.writeText(r.n).then(()=>e.target.textContent='已复制',()=>e.target.textContent='复制不到，请长按选字');
 $('cl').onclick=()=>{sel=null;$('one').hidden=true;render()};if(same)$('same').onclick=()=>{st.q=r.n;st.w=st.d=st.t='';sync();filter();view=view.filter(x=>x.kn===r.kn);list()};
 for(const b of $('one').querySelectorAll('[data-e]'))b.onclick=()=>open(b.dataset.e);
 if(zoomTo)fit(r.b,.35);else render();if(innerWidth>760)$('panel').scrollTo({top:0});else scrollTo({top:0})}
const dists=()=>{$('fd').innerHTML='<option value="">全部县</option>'+(st.w===''?'':M.units.map((u,i)=>u[0]===+st.w&&u[1]?`<option value="${i}">${u[2]} ${u[1]}（${M.uc[i].toLocaleString()}）</option>`:'').join(''));$('fd').disabled=$('fd').options.length<2};
const sync=()=>{$('q').value=st.q;$('fw').value=st.w;dists();$('fd').value=st.d;$('ft').value=st.t;$('fs').value=st.s};
$('q').oninput=e=>{st.q=e.target.value;clearTimeout(deb);deb=setTimeout(filter,120)};$('f').onsubmit=e=>{e.preventDefault();filter();$('q').blur()};
$('fw').onchange=e=>{st.w=e.target.value;st.d='';dists();filter();fit(st.w===''?home():M.sb[+st.w],.5,20)};$('fd').onchange=e=>{st.d=e.target.value;filter();if(st.d!=='')fit(M.ub[+st.d],.5,20);else if(st.w!=='')fit(M.sb[+st.w],.5,20)};$('ft').onchange=e=>{st.t=e.target.value;filter()};$('fs').onchange=e=>{st.s=e.target.value;filter()};

// ---------- 大道 ----------
function plazas(h){const o=h.p.map(p=>({n:p[0],r:p[1],x:wx(p[2]),y:wy(p[3])}));for(const k of h.nets)T.nets[k].p.forEach((p,i)=>o.push({n:p[0],r:null,x:wx(p[1]),y:wy(p[2]),k,i,on:net[k][0]===i?1:net[k][1]===i?2:0}));return o}
// 全部收费站：同一个位置的合成一个点；按路程算的归到最近的那条大道
let TP=[],showT=true,mine=false; // mine：用户自己选过进出口
function tolls(){const o=new Map(),add=(e,n,r,x,y,k,i)=>{const id=Math.round(x)+','+Math.round(y),q=o.get(id);if(q){if(r!=null)q.r.push(r);return}o.set(id,{e,n:n.split('（')[0].replace(/ \((WCE|RRIM)\)$/,''),r:r==null?[]:[r],x,y,k,i})};
 for(const h of T.h)for(const p of h.p)add(h.e,p[0],p[1],wx(p[2]),wy(p[3]));
 for(const k in T.nets){const hs=T.h.filter(h=>h.nets.includes(k));T.nets[k].p.forEach((p,i)=>{const x=wx(p[1]),y=wy(p[2]);let best=hs[0].e,bd=1/0;for(const h of hs)for(const l of M.ex[h.e].l)for(let j=0;j<l.length;j+=2){const d=(l[j]-x)**2+(l[j+1]-y)**2;if(d<bd){bd=d;best=h.e}}add(best,p[0],null,x,y,k,i)})}
 return[...o.values()]}
// 起点、终点：贴到大道上最近的点
let EP=[],showE=true;const EN=['起点','终点','支线尽头'];
function ends(){return T.h.flatMap(h=>h.ends.map(([n,lo,la,t,out])=>{const X=wx(lo),Y=wy(la);let bx=X,by=Y,bd=1/0;for(const l of M.ex[h.e].l)for(let j=0;j<l.length;j+=2){const d=(l[j]-X)**2+(l[j+1]-Y)**2;if(d<bd){bd=d;bx=l[j];by=l[j+1]}}return{e:h.e,n,t,out,x:bx,y:by,gap:Math.sqrt(bd)}}))}
const nearE=(x,y,t)=>{let b=null,d=t;if(showE&&!busy())for(const p of EP){const q=Math.hypot(px(p.x)-x,py(p.y)-y);if(q<d){d=q;b=p}}return b};
const et=p=>EN[p.t]+'：'+(p.out?'往 ':'')+p.n;
$('zend').onclick=e=>{showE=!showE;e.currentTarget.setAttribute('aria-pressed',showE);render()};
const tp=p=>p.r.length?'RM'+p.r.map(v=>v.toFixed(2)).join(' / '):'按路程';
const nearT=(x,y,t)=>{let b=null,d=t;if(showT&&!busy())for(const p of TP){const q=Math.hypot(px(p.x)-x,py(p.y)-y);if(q<d){d=q;b=p}}return b};
$('ztol').onclick=e=>{showT=!showT;e.currentTarget.setAttribute('aria-pressed',showT);render()};
const fare=(k,a,b)=>T.nets[k].f[Math.min(a,b)+'-'+Math.max(a,b)];
const NN={plus:'PLUS 网络（E1、E2、E6 连在一起算）',skve:'SKVE 和 WCE 万津段（连在一起算）',wce:'WCE 巴生到 Assam Jawa',wcep:'WCE 霹雳段',lpt:'东海岸大道（加叻到瓜拉登嘉楼）',sde:'SDE',lekas:'LEKAS',ekve:'EKVE'};
function price(h){if(h.nets.length){const v=h.nets.flatMap(k=>Object.values(T.nets[k].f));return h.nets[0]==='plus'?'按路程':`${rm(Math.min(...v))} 起`}if(!h.p.length)return'免费';const v=h.p.map(p=>p[1]),a=Math.min(...v),b=Math.max(...v);return a===b?rm(a):`${a.toFixed(2)}–${b.toFixed(2)}`}
const REG=[['cross','跨州大道'],['klang','巴生谷'],['north','北部'],['south','南部']];
function hlist(){$('hw').innerHTML=`<p>全马 ${T.h.length} 条有 E 编号的大道，全部是第一类车（普通轿车、SUV、MPV）的收费，2026 年 12 月查的。沙巴、砂拉越和纳闽没有收费大道。</p>`+REG.map(([k,t])=>`<h3>${t}</h3>`+T.h.filter(h=>h.reg===k).map(h=>`<button type="button" class="h" data-e="${h.e}"><span class="e">${h.e}</span><span><b>${esc(h.short)}</b><small>${esc(h.ends.find(x=>x[3]===0)[0])} → ${esc(h.ends.filter(x=>x[3]===1).map(x=>x[0]).join('、'))}</small></span><strong>${price(h)}</strong></button>`).join('')).join('')+`<p class="note" style="margin-top:14px">政府已宣布华人新年半价：2027 年 2 月 4 日和 5 日，这里写的是平时价钱。摩托车在大部分大道免费。</p>`}
$('hw').addEventListener('click',e=>{const b=e.target.closest('[data-e]');if(b)open(b.dataset.e)});
function open(e,quiet){hw=T.h.find(h=>h.e===e);sel=null;$('one').hidden=true;if(!hw)return;const df={E1:['Jalan Duta','Juru'],E2:['Sungai Besi','Skudai'],E6:['Shah Alam','KLIA']}[e];if(df&&!mine)net.plus=df.map(n=>T.nets.plus.p.findIndex(p=>p[0]===n));show('toll');detail();fit(M.ex[e].b,.2,40);if(!quiet)try{history.replaceState(null,'','#'+e.toLowerCase())}catch{}if(innerWidth>760)$('panel').scrollTo({top:0});else scrollTo({top:0})}
function opts(k,j){const m=new Map();T.nets[k].p.forEach((p,i)=>{if(!m.has(p[3]))m.set(p[3],[]);m.get(p[3]).push(`<option value="${i}"${net[k][j]===i?' selected':''}>${esc(p[0])}</option>`)});return[...m].map(([s,o])=>`<optgroup label="${sname(s)}">${o.join('')}</optgroup>`).join('')}
function detail(){const h=hw,x=M.ex[h.e];$('hw').innerHTML=`<button id="back" type="button">← 全部大道</button><div class="sign g"><span class="e">${h.e}</span><h2 style="margin-top:8px">${esc(h.short)}</h2><p>${esc(h.name)}</p><p>${esc(h.zh)}</p><p>经过${[...new Set(x.u.map(i=>M.units[i][0]))].map(sname).join('、')}</p></div>`+(h.note?`<p class="note">${esc(h.note)}</p>`:'')+
 `<h3>起点和终点</h3>`+h.ends.map(x=>`<div class="en"><i>${x[3]===2?'支线':EN[x[3]]}</i><span>${esc(x[0])}</span></div>`).join('')+
 (h.p.length?`<h3>每过一个收费站付一次</h3>`+h.p.map(p=>`<div class="pl"><span>${esc(p[0])}<small>${sname(p[4])}</small></span><b>${rm(p[1])}</b></div>`).join(''):'')+
 h.nets.map(k=>`<div class="calc"><h3>按进出口算：${NN[k]}</h3>${['从哪里进','从哪里出'].map((t,j)=>`<label for="n-${k}-${j}">${t}</label><select id="n-${k}-${j}" data-k="${k}" data-j="${j}">${opts(k,j)}</select>`).join('')}<div class="fare" aria-live="polite" id="fa-${k}"></div></div>`).join('')+
 (h.nets.length?'<p class="note">也可以直接点地图上的收费站选进出口。</p>':'')+(h.src?`<p class="note">收费来源：<a href="${esc(h.url)}" target="_blank" rel="noopener">${esc(h.src)}</a>${h.src==='LAPAN Nav'?'（整理自大道局和大道公司，12 月 8 日核对）':''}。第一类车，实际以收费站显示为准。</p>`:'');
 $('back').onclick=()=>{hw=null;hlist();fit(home());try{history.replaceState(null,'','#toll')}catch{}};for(const s of $('hw').querySelectorAll('select'))s.onchange=()=>{mine=true;net[s.dataset.k][+s.dataset.j]=+s.value;fares();render()};fares()}
function fares(){for(const k of hw.nets){const[a,b]=net[k],v=fare(k,a,b);$('fa-'+k).innerHTML=a===b?'<span>请选两个不同的收费站</span>':v==null?`<span>官网没有这两站的价钱${/Ipoh|Yong Peng/.test(T.nets[k].p[a][0]+T.nets[k].p[b][0])?'。Ipoh 和 Yong Peng 分北、南两站，换另一站试试':''}</span>`:(x=>`<span>第一类车，单程${x?'，推算':''}</span><b>${x?'约 ':''}${rm(v)}</b>`)((T.nets[k].a||[]).includes(Math.min(a,b)+'-'+Math.max(a,b)))}}
let turn=1;function setPlaza(z){mine=true;net[z.k][turn]=z.i;turn=1-turn;for(const j of[0,1])$(`n-${z.k}-${j}`).value=net[z.k][j];fares();render()}

function show(t){tab=t;for(const k of['road','toll','trip']){$(k).hidden=k!==t;$('t-'+k).setAttribute('aria-selected',k===t)}}
$('t-road').onclick=()=>{const t=tab==='trip';show('road');render();if(t)try{history.replaceState(null,'',location.pathname+location.search)}catch{}};$('t-trip').onclick=()=>{openTrip();tripHash()};$('t-toll').onclick=()=>{sel=null;$('one').hidden=true;show('toll');if(!hw)hlist();render();try{history.replaceState(null,'','#'+(hw?hw.e.toLowerCase():'toll'))}catch{}};
function route(){const h=location.hash.slice(1).toLowerCase();if(/^trip\b/.test(h))openTrip(location.hash.slice(6));else if(h==='toll'){hw=null;show('toll');hlist();render()}else if(/^e\d+$/.test(h))open(h.toUpperCase(),true)}

// ---------- 算过路费 ----------
// 路网在 route.txt（约 2.5 MB），第一次打开这一页才载入；算法在 router.js
let N=null,nl=null,tr=null,tw=-1;const tp2=[null,null],TI=['ta','tb'],busy=()=>tab==='trip'?!!tr:hw&&!sel;
const ALIAS={kl:'kuala lumpur',jb:'johor bahru',pj:'petaling jaya',kk:'kota kinabalu',kb:'kota bharu',kt:'kuala terengganu',penang:'penang',pg:'penang',bkh:'bukit kayu hitam',melaka:'melaka',malacca:'malacca'};
const tripLoad=()=>nl||(nl=fetch('./route.txt').then(r=>{if(!r.ok)throw Error('route.txt');return r.text()}).then(x=>{N=Trip.load(x,T);for(const p of N.places)p.k=' '+norm(p.name)+' '}).catch(e=>{nl=null;throw e}));
const pname=p=>p.name+(p.zh&&!p.name.includes(p.zh)?` ${p.zh}`:'');
function hunt(q){let w=norm(q);w=ALIAS[w]||w;if(!w)return N.places.filter(p=>p.r===0).slice(0,40);const f=' '+w,out=[];for(const p of N.places){const s=p.k===f+' '?0:p.k.startsWith(f)||p.zh.startsWith(q.trim())?1:p.k.includes(f)?2:p.zh.includes(q.trim())?2:w.split(' ').every(x=>p.k.includes(' '+x))?3:-1;if(s>=0)out.push([s*1.5+p.r,p])}return out.sort((a,b)=>a[0]-b[0]||a[1].i-b[1].i).slice(0,40).map(x=>x[1])}
async function openTrip(h){sel=null;$('one').hidden=true;show('trip');if(!N){$('tout').innerHTML='<p>正在载入路网…</p>';try{await tripLoad()}catch(e){console.error(e);$('tout').innerHTML='<p>路网载入失败，请再点一次「算过路费」。</p>';return}}
 if(tab!=='trip')return;if(h){const q=h.split(';').map(x=>{const[a,b,...n]=x.split(',');return isFinite(a)&&isFinite(b)&&b?{x:wx(+a),y:wy(+b),name:decodeURIComponent(n.join(','))||'地图上的点',zh:''}:null});if(q[0]&&q[1]){tp2[0]=q[0];tp2[1]=q[1]}}trip(!!h||!tr)}
function tripHash(){const f=p=>`${(p.x/5e4+100.7).toFixed(4)},${(p.y/5e4+2.5).toFixed(4)},${encodeURIComponent(pname(p))}`;try{history.replaceState(null,'','#trip'+(tp2[0]&&tp2[1]?'='+tp2.map(f).join(';'):''))}catch{}}
const shortE=e=>{const h=T.h.find(h=>h.e===e);return h?`${e} ${h.short}`:e},money=t=>t.rm==null?'没有价钱':(t.about?'约 ':'')+rm(t.rm);
function trip(zoomTo){tr=null;TI.forEach((k,j)=>{if(tp2[j])$(k).value=pname(tp2[j])});const[a,b]=tp2,o=$('tout');
 if(!a||!b){tw=a?1:0;o.innerHTML=`<p>选两个地点，就会算出走哪条路、经过哪些收费站、一共多少钱。也可以直接点地图选${a?'终点':'起点'}。</p>`;render();return}tw=-1;
 const r=Trip.find(N,a,b);if(r.err){o.innerHTML=`<p class="note">${r.err==='apart'?'这两个地方没有公路相连，要过海或出国，算不出来。':'找不到能走的路。换个附近的地点试试。'}</p>`;render();return}
 tr=r;const far=[[a,r.A],[b,r.B]].filter(([,s])=>s.gap>3000).map(([p,s])=>`${esc(pname(p))} 离最近的主要道路约 ${(s.gap/1000).toFixed(0)} 公里`);
 o.innerHTML=`<div class="fare"><span>第一类车，单程${r.miss?'，有一段没有价钱':r.about?'，部分推算':''}</span><b>${r.miss?'至少 ':r.about?'约 ':''}${rm(r.rm)}</b></div><p>约 ${Math.max(1,Math.round(r.m/1000)).toLocaleString()} 公里${r.hw.length?'，走 '+r.hw.join('、'):''}。${r.items.length?'':'这条路不用给过路费。'}</p>`+
 (r.items.length?'<h3>在哪里付</h3>'+r.items.map(t=>`<div class="pl"><span>${esc(t.from.name)}${t.from.net?` → ${t.to?esc(t.to.name):'？'}`:''}<small>${t.from.net?esc(NN[t.from.net].split('（')[0])+'，按进出口算':esc(shortE(t.from.e))}</small></span><b>${money(t)}</b></div>`).join(''):'')+
 (far.length?`<p class="note">${far.join('；')}，那一段没有算进路程。</p>`:'')+`<p class="note">路线是这个网页挑的较快走法，没有看塞车；换一条路，价钱会不同。城市里短程差别最大，出发前请对一对导航走的是哪几个收费站。收费是 2026 年 12 月查的平时价钱，以收费站显示为准。</p>`;
 if(zoomTo)fitTrip();else render()}
function fitTrip(){const l=tr.line.length>2?tr.line:[tp2[0].x,tp2[0].y,tp2[1].x,tp2[1].y];fit(box([l]),.3,70)}
const setTrip=(j,p)=>{tp2[j]=p;trip(tp2[0]&&tp2[1]);tripHash()};
function tripLabels(c,plate){if(!N)return;const Z=[['起点',tp2[0]],['终点',tp2[1]]];for(const[t,p]of Z)if(p){const x=px(p.x),y=py(p.y);if(x>-60&&x<W+60&&y>-20&&y<H+20){sqr(c,x,y);plate(x,y>H-34?y-22:y+22,t,'#111','#fff',true)}}
 if(tr)for(const t of tr.items)for(const[p,s]of t.from.net?[[t.from,'进 '+t.from.name],[t.to,t.to&&`出 ${t.to.name} ${money(t)}`]]:[[t.from,`${t.from.name} ${money(t)}`]])if(p){const x=px(p.x),y=py(p.y);if(x>-60&&x<W+60&&y>0&&y<H){c.fillStyle='#e4002b';c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.arc(x,y,6,0,7);c.fill();c.stroke();plate(x,y-19,s,css.green,'#fff')}}}
// 点地图：还缺起点或终点时，用点到的位置
function tripTap(x,y){if(!N)return true;if(tw<0)return true;const X=CX+(x-W/2)/S,Y=CY-(y-H/2)/S;let b=null,bd=5e3;for(const p of N.places){const d=Math.hypot(p.x-X,p.y-Y)*(p.r>3?1.5:1);if(d<bd){bd=d;b=p}}setTrip(tw,{x:X,y:Y,name:b?pname(b)+' 附近':'地图上的点',zh:''});return true}
TI.forEach((k,j)=>{const i=$(k),l=$(k+'l');let L=[],at=-1;
 const close=()=>{l.hidden=true;i.setAttribute('aria-expanded','false');i.removeAttribute('aria-activedescendant')},mark=n=>{at=n;[...l.children].forEach((e,q)=>{e.setAttribute('aria-selected',q===n);if(q===n){e.scrollIntoView({block:'nearest'});i.setAttribute('aria-activedescendant',e.id)}})};
 const list=q=>{if(!N)return;L=hunt(q);l.innerHTML=L.map((p,n)=>`<li role="option" id="${k}o${n}" data-n="${n}" aria-selected="false">${esc(pname(p))}<span>${sname(p.s)}</span></li>`).join('')||'<li class="no" role="option" aria-disabled="true" aria-selected="false">没有找到。试试马来文名字，或直接点地图。</li>';l.hidden=false;l.scrollTop=0;i.setAttribute('aria-expanded','true');at=-1;if(q&&L.length)mark(0)};
 const take=n=>{const p=L[n];close();if(p){setTrip(j,p);if(!tp2[1-j])$(TI[1-j]).focus();else i.blur()}};
 i.onfocus=()=>{tw=j;i.select();list(tp2[j]?'':i.value)};i.oninput=()=>list(i.value);i.onblur=()=>{close();if(tp2[j])i.value=pname(tp2[j])};
 i.onkeydown=e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(l.hidden)list(i.value);else if(L.length)mark((at+(e.key==='ArrowDown'?1:-1)+L.length)%L.length)}else if(e.key==='Enter'){e.preventDefault();if(!l.hidden&&at>=0)take(at)}else if(e.key==='Escape')close()};
 l.onpointerdown=e=>e.preventDefault();l.onclick=e=>{const q=e.target.closest('[data-n]');if(q)take(+q.dataset.n)}});
$('tf').onsubmit=e=>e.preventDefault();$('tsw').onclick=()=>{if(!N)return;tp2.reverse();TI.forEach(k=>$(k).value='');trip(true);tripHash()};$('tcl').onclick=()=>{if(!N)return;tp2[0]=tp2[1]=null;TI.forEach(k=>$(k).value='');trip();tripHash();$('ta').focus()};

async function start(saved){show('road');colors();
 const get=u=>fetch(u).then(r=>{if(!r.ok)throw Error(u);return r});
 const [m,t,res]=await Promise.all([get('./map.json').then(r=>r.json()),get('./toll.json').then(r=>r.json()),get('./names.txt')]);
 const rd=res.body.getReader(),ch=[];let n=0;for(;;){const{done,value}=await rd.read();if(done)break;ch.push(value);n+=value.length;$('pct').textContent=Math.min(99,Math.round(n/SIZE*100))+'%'}
 const text=await new Blob(ch).text(),uni=a=>a.reduce((a,b)=>[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])]);T=t;
 const main=ls=>box([ls.reduce((a,b)=>{const f=l=>{const x=box([l]);return(x[2]-x[0])*(x[3]-x[1])};return f(b)>f(a)?b:a})]);
 m.ug=m.ug.map(dec);m.ub=m.ug.map(box);m.sg=m.sg.map(dec);m.sb=m.sg.map(box);m.sl=m.sg.map(main);m.nb=dec(m.nb);m.ov=m.ov.map(dec);for(const e in m.ex){m.ex[e].l=dec(m.ex[e].g);m.ex[e].b=box(m.ex[e].l)}m.box=uni(m.sb);m.pen=uni(m.sb.filter((_,i)=>m.states[i][2]!=='b'));m.uc=m.units.map(()=>0);
 m.uk=m.units.map(u=>' '+norm([u[1],u[2],u[2]&&u[1]?u[2]+'县':'',m.states[u[0]][0],m.states[u[0]][1]].join(' '))+' ');M=m;for(const _ of M.tb)TL.push({r:[],base:[]});
 {let u=0,a='',ak='';const sc=M.states.map(()=>0),ct=TYPES.map(()=>0),tn=TYPES.map(x=>x[0].toLowerCase());for(const x of text.split('\n')){if(x[0]==='#'){u=+x.slice(1);continue}if(x[0]==='@'){a=x.slice(1);ak=' '+norm(a)+' ';continue}
  const c=x.split('|'),kn=norm(c[0]);let ty=tn.indexOf(kn.split(' ',1)[0]);if(ty<0)ty=TYPES.length-1;const d=c[4]?[u,...c[4].split('.').map(Number)]:[u],r={i:R.length,n:c[0],c:+c[1],km:c[2]/100,f:+c[3],d,ref:c[5]||'',a,ak,kn,t:ty,s:0,o:0,l:null,b:null,m:null};R.push(r);TL[r.f].r.push(r);ct[ty]++;for(const i of d)M.uc[i]++;for(const i of new Set(d.map(i=>M.units[i][0])))sc[i]++}
  R.slice().sort((a,b)=>a.kn<b.kn?-1:a.kn>b.kn?1:a.i-b.i).forEach((r,i)=>r.o=i);byI=R;
  $('fw').insertAdjacentHTML('beforeend',M.states.map((d,i)=>`<option value="${i}">${d[1]} ${d[0]}（${sc[i].toLocaleString()}）</option>`).join(''));
  $('ft').insertAdjacentHTML('beforeend',TYPES.map((d,i)=>`<option value="${i}">${d[0]} ${d[1]}（${ct[i].toLocaleString()}）</option>`).join(''))}
 $('sum').textContent=`${R.length.toLocaleString()} 条有名字的路，${T.h.length} 条大道，还有车子的过路费`;
 const at=(k,n)=>T.nets[k].p.findIndex(p=>p[0]===n);net={plus:[at('plus','Sungai Besi'),at('plus','Skudai')],skve:[at('skve','Ayer Hitam'),at('skve','Pulau Indah')],wce:[0,2],wcep:[2,8],lekas:[0,5],ekve:[0,3],lpt:[0,7],sde:[0,3]};
 if(saved&&saved.st){Object.assign(st,saved.st);if(saved.net){net={...net,...saved.net};mine=true}}need(0);TP=tolls();EP=ends();sync();$('load').remove();filter();
 new ResizeObserver(size).observe(cv);size();route();if(saved&&saved.tab==='toll'&&!hw){show('toll');hlist()}
 document.fonts&&document.fonts.ready.then(render)}
addEventListener('hashchange',()=>M&&route());
const re=()=>{colors();render()};matchMedia('(prefers-color-scheme:dark)').addEventListener('change',re);new MutationObserver(re).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
const go=d=>start(d).catch(e=>{console.error(e);const l=$('load');if(l)l.textContent='道路资料载入失败，请刷新页面。'});
const hot=window.claude&&window.claude.hot;if(hot&&hot.snapshot)hot.snapshot(()=>({st,net,tab}));if(hot&&hot.ready)hot.ready(go);else go(hot&&hot.data);
}
