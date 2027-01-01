// 算路线和过路费。资料在 route.txt：第 1 行是说明（JSON），第 2 行是路口坐标，第 3 行是路段，之后每行一个地名
// 网页和 scripts/check-trips.mjs 都用这个文件
globalThis.Trip=(()=>{
const AL='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_',DEC=new Uint8Array(128);[...AL].forEach((c,i)=>DEC[c.charCodeAt()]=i);
const reader=s=>{let i=0;const u=()=>{let v=0,sh=0,c;do{c=DEC[s.charCodeAt(i++)];v|=(c&31)<<sh;sh+=5}while(c&32);return v},z=()=>{const v=u();return(v>>>1)^-(v&1)};return{u,z,more:()=>i<s.length}};
const M=5e4/111320; // 一米等于几格（坐标每度 50000 格）

function load(text,toll){
 const a=text.indexOf('\n'),b=text.indexOf('\n',a+1),c=text.indexOf('\n',b+1),head=JSON.parse(text.slice(0,a));
 let rd=reader(text.slice(a+1,b));const X=[],Y=[];let x=0,y=0;while(rd.more()){x+=rd.z();y+=rd.z();X.push(x);Y.push(y)}
 const n=X.length,G=new Uint8Array(n);{let i=0;head.nodes.forEach((k,g)=>{for(const e=i+k;i<e;i++)G[i]=g})}
 // 路段：起点、终点、方向（1 顺 2 逆 4 普通路）、米、秒、收费站、大道、中间的点
 rd=reader(text.slice(b+1,c));const E=[],near=new Uint8Array(n),deg=new Uint32Array(n+1);let u=0;
 while(rd.more()){u+=rd.u();const v=u+rd.u(),d=rd.u(),m=rd.u()*10,s=rd.u(),k=rd.u(),h=rd.u(),pts=[];let px=X[u],py=Y[u];for(let q=rd.u();q--;){px+=rd.z();py+=rd.z();pts.push(px,py)}
  E.push([u,v,d,m,s,k,h,pts]);if(d&4)near[u]=near[v]=1;if(d&1)deg[u]++;if(d&2)deg[v]++}
 const at=new Uint32Array(n+1);for(let i=0;i<n;i++)at[i+1]=at[i]+deg[i];const to=new Uint32Array(at[n]),by=new Uint32Array(at[n]),w=at.slice();
 const keys=['',...head.keys],P=keys.map(k=>k&&plaza(k,toll));
 // Jitra 列在 PLUS 的表里，其实是过一次付一次
 for(const p of P)if(p&&p.k in head.open){p.net=null;p.e='E1';p.rate=head.open[p.k]}
 E.forEach((e,i)=>{const p=P[e[5]];if(p)e[4]+=20+(p.net?0:10+30*p.rate);if(e[2]&1){to[w[e[0]]]=e[1];by[w[e[0]]++]=i}if(e[2]&2){to[w[e[1]]]=e[0];by[w[e[1]]++]=i}});
 const places=text.slice(c+1).trim().split('\n').map((l,i)=>{const[r,name,zh,p,s]=l.split('|'),q=reader(p);return{i,r:+r,name,zh,x:q.z(),y:q.z(),s:+s}});
 return{X,Y,G,E,near,at,to,by,P,hw:head.hw,places,toll,less:head.less}}

// 收费站代号：E8:0 是大道自己的收费站，plus:10 是按进出口算的
function plaza(k,toll){const[a,i]=k.split(':'),h=toll.h.find(h=>h.e===a);if(h){const p=h.p[+i];return{k,e:a,name:p[0],rate:p[1],x:(p[2]-100.7)*5e4,y:(p[3]-2.5)*5e4}}const p=toll.nets[a].p[+i];return{k,net:a,i:+i,name:p[0],x:(p[1]-100.7)*5e4,y:(p[2]-2.5)*5e4}}

// 一个地点附近能上路的路口（不直接接到大道上）
function snap(N,p){let bd=1/0,g=0;const ds=new Float64Array(N.X.length).fill(1/0);for(let i=0;i<ds.length;i++)if(N.near[i]){const d=ds[i]=Math.hypot(N.X[i]-p.x,N.Y[i]-p.y);if(d<bd){bd=d;g=N.G[i]}}
 const lim=bd*1.3+300*M,c=[];for(let i=0;i<ds.length;i++)if(ds[i]<=lim&&N.G[i]===g)c.push([i,ds[i]/M/4]);c.sort((a,b)=>a[1]-b[1]);return{g,gap:bd/M,c:c.slice(0,12)}}

// 最短时间的路线。a、b：{x,y}
function find(N,a,b){const A=snap(N,a),B=snap(N,b);if(A.g!==B.g)return{err:'apart',A,B};
 const n=N.X.length,D=new Float64Array(n).fill(1/0),pr=new Int32Array(n).fill(-1),pe=new Int32Array(n).fill(-1),end=new Map(B.c),H=[];
 const push=(d,i)=>{let k=H.length;H.push(0);for(;k;){const p=(k-1)>>1;if(H[p][0]<=d)break;H[k]=H[p];k=p}H[k]=[d,i]};
 const pop=()=>{const t=H[0],l=H.pop();if(H.length){let k=0;for(;;){let q=2*k+1;if(q>=H.length)break;if(q+1<H.length&&H[q+1][0]<H[q][0])q++;if(H[q][0]>=l[0])break;H[k]=H[q];k=q}H[k]=l}return t};
 for(const[i,d]of A.c){D[i]=d;push(d,i)}let best=1/0,last=-1;
 while(H.length){const[d,i]=pop();if(d>=best)break;if(d>D[i])continue;if(end.has(i)&&d+end.get(i)<best){best=d+end.get(i);last=i}
  for(let k=N.at[i];k<N.at[i+1];k++){const j=N.to[k],q=d+N.E[N.by[k]][4];if(q<D[j]){D[j]=q;pr[j]=i;pe[j]=N.by[k];push(q,j)}}}
 if(last<0)return{err:'none',A,B};
 const es=[];for(let i=last;pr[i]>=0;i=pr[i])es.push([pe[i],pr[i]]);es.reverse();
 const line=[];let m=0;const seen=[],hw=[];for(const[i,from]of es){const e=N.E[i],f=e[0]===from,q=e[7];line.push(N.X[from],N.Y[from]);if(f)line.push(...q);else for(let k=q.length-2;k>=0;k-=2)line.push(q[k],q[k+1]);m+=e[3];if(e[5]&&seen[seen.length-1]!==e[5])seen.push(e[5]);if(e[6]&&hw[hw.length-1]!==N.hw[e[6]])hw.push(N.hw[e[6]])}
 line.push(N.X[last],N.Y[last]);return{A,B,m,line,hw:[...new Set(hw)],...bill(N,seen.map(k=>N.P[k]))}}

// 依次经过的收费站 → 账单。按进出口算的，第一次遇到是进、第二次是出
function bill(N,ps){const items=[],open={};for(const p of ps){if(!p.net){items.push({from:p,rm:p.rate});continue}
  const o=open[p.net];if(!o){items.push(open[p.net]={from:p,to:null,rm:null});continue}
  const t=N.toll.nets[p.net],k=Math.min(o.from.i,p.i)+'-'+Math.max(o.from.i,p.i);o.to=p;o.rm=t.f[k]??null;
  // 官网北边各站到 Bandar Cassia 的价钱已经含第二大桥，桥费另外列，所以先扣掉
  for(const[q,z]of[[p,o.from],[o.from,p]]){const c=N.less[q.k];if(c&&o.rm!==null&&z.i<=c[0])o.rm-=c[1]}o.about=!!t.a&&t.a.includes(k);open[p.net]=null}
 return{items,rm:items.reduce((a,t)=>a+(t.rm||0),0),about:items.some(t=>t.about),miss:items.some(t=>t.rm===null)}}
return{load,find}})();
