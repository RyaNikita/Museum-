// 3D corridor. Position is one number s: 0 = at the wing entrance, n = in front of picture n (1-based).
import * as T from './lib/three.js';
import{FR,ratio,thumb}from'./frames.js';
import{photoOf}from'./store.js';
const L=4,FLOOR=-.55,EYE=.12,WALL=.995;
const S=u=>{u=Math.min(1,Math.max(0,u));return u*u*(3-2*u)},mix=(a,b,u)=>a+(b-a)*u;
// files are fetched and turned into blobs, so textures work in a sandboxed frame too
// a photo for the wall: full copy, or the small one while the full is out of reach
const loadArt=async it=>{for(const f of[()=>photoOf(it),async()=>(await fetch(thumb(it))).blob()])try{const b=await f();if(!b)continue;const u=URL.createObjectURL(b),i=new Image();i.src=u;try{await i.decode();return i}finally{URL.revokeObjectURL(u)}}catch{}const c=document.createElement('canvas');c.width=c.height=8;return c};
const loadImg=async u=>{const r=await fetch(u);if(!r.ok)throw Error(u+' '+r.status);const i=new Image();i.src=URL.createObjectURL(await r.blob());await i.decode();return i};
export class Hall{
constructor(el){this.el=el;this.s=0;this.v=0;this.target=null;this.items=[];this.G={};this.img={};this.live=new Map();this.stops=[];
const r=this.r=new T.WebGLRenderer({antialias:true});r.setPixelRatio(Math.min(devicePixelRatio||1,2));el.append(r.domElement);
this.S=new T.Scene();this.S.background=new T.Color('#f6eedb');this.S.fog=new T.Fog('#f6eedb',4,14.5);this.cam=new T.PerspectiveCamera(60,1,.03,40)}
tex(im){const t=new T.Texture(im);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.needsUpdate=true;return t}
canvas(w,h,d){const c=document.createElement('canvas');c.width=w;c.height=h;d(c.getContext('2d'),w,h);return this.tex(c)}
mat(map,o={}){return new T.MeshBasicMaterial({map,side:T.DoubleSide,...o})}
async load(progress){const a=['wl.jpg','wr.jpg','fl.jpg','va.jpg','end.jpg','arch.webp','k6.webp','k7.webp','k8.webp'];let n=0;
await Promise.all([...a.map(async u=>{this.G[u]=this.tex(await loadImg('img/'+u));progress?.(++n/a.length)}),document.fonts.load('700 20px al','Даa1')]);this.room();this.actors()}
image(u){return this.img[u]??=loadImg(u)}
room(){const G=this.G,M=(m,o)=>this.mat(m,o),mw=M(G['wl.jpg']),mr=M(G['wr.jpg']),mf=M(G['fl.jpg']),mv=M(G['va.jpg']);this.ma=M(G['arch.webp'],{transparent:true,alphaTest:.03});
const vp=Array.from({length:33},(_,i)=>{const t=Math.PI*i/32;return[-Math.cos(t),1.37+.84*Math.sin(t)]});
const geo=(pts,a,b,uv)=>{const p=[],q=[],ix=[],n=pts.length;for(let j=0;j<2;j++)for(let i=0;i<n;i++){p.push(pts[i][0],pts[i][1],-(a+(b-a)*j));q.push(...uv(i/(n-1),j))}for(let i=0;i<n-1;i++)ix.push(i,i+1,i+n,i+1,i+n+1,i+n);const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(q,2));g.setIndex(ix);return g};
const parts=[];for(const s of[1,-1]){const b=s*L/2;parts.push([geo([[-1,-.56],[-1,1.4]],0,b,(u,w)=>[w,u]),mw],[geo([[1,-.56],[1,1.4]],0,b,(u,w)=>[w,u]),mr],[geo(vp,0,b,(u,w)=>[u,1-w]),mv])}
for(let i=0;i<12;i++)for(const h of[0,1]){const a=(i-6)*L/12;parts.push([geo([[h-1,FLOOR],[h,FLOOR]],a,a+L/12,(u,w)=>[(h+(i>>1))%2?1-u:u,i%2?1-w:w]),mf])}
const ag=new T.PlaneGeometry(2.04,2.84);this.seg=[];for(let k=0;k<6;k++){const g=new T.Group();for(const[a,m]of parts)g.add(new T.Mesh(a,m));const ar=new T.Mesh(ag,this.ma);ar.position.set(0,.82,-L/2);ar.renderOrder=2;g.add(ar);this.S.add(g);this.seg.push(g)}
this.end=new T.Mesh(new T.PlaneGeometry(2,2.76),M(G['end.jpg'],{fog:false}));this.S.add(this.end);
const hatch=(x,n,l)=>{x.filter='none';x.globalCompositeOperation='destination-out';for(let i=0;i<n;i++){x.globalAlpha=.35;x.lineWidth=1+Math.random();x.beginPath();const a=Math.random()*330-40,b=Math.random()*256;x.moveTo(a,b);x.lineTo(a+26,b-l);x.stroke()}};
// soft shadows from gradients: canvas blur filters do not exist in Safari
this.shP=this.canvas(256,256,x=>{const n=14;for(let i=0;i<n;i++){x.fillStyle=`rgba(84,60,66,${.075})`;const q=6+i*2.2;x.beginPath();x.roundRect?x.roundRect(q,q,256-2*q,256-2*q,20-i):x.rect(q,q,256-2*q,256-2*q);x.fill()}hatch(x,420,34)});
this.shE=this.canvas(256,256,x=>{const g=x.createRadialGradient(128,128,40,128,128,126);g.addColorStop(0,'rgba(84,54,40,.66)');g.addColorStop(1,'rgba(84,54,40,0)');x.fillStyle=g;x.fillRect(0,0,256,256);hatch(x,260,22)})}
// --- the wing: pictures zigzag, each year starts in its own room behind an arch with its number
setWing(child,items){for(const[k]of this.live)this.drop(k);this.items=items;this.child=child;(this.boards||[]).forEach(b=>{b.material.map.dispose();this.S.remove(b)});this.boards=[];
let room=-1,slot=9,yr=null,side=-1;this.pos=items.map(it=>{if(it.year!==yr||slot>2){room++;slot=0;if(it.year!==yr){yr=it.year;this.board(yr,room*L-2)}}
const h=ratio(it.f),mid=slot==1,w=h>1.05?(mid?.92:.86):h>.95?(mid?1:.93):(mid?1.3:1.04);const p={z:room*L+(slot-1)*1.36,side,w,h:w*h,y:h>1.05?.44:.45};slot++;side=-side;return p});
this.end.position.set(0,.83,-(room*L+L+1.9));this.rooms=room+1;this.layout();this.jump(0)}
board(t,Z){const q=new T.Mesh(new T.PlaneGeometry(.52,.2),this.mat(this.canvas(520,200,x=>{x.fillStyle='#fffaf0';x.strokeStyle='#4a383a';x.lineWidth=6;x.beginPath();x.moveTo(8,12);x.lineTo(511,6);x.lineTo(514,192);x.lineTo(6,194);x.closePath();x.fill();x.stroke();x.fillStyle='#c4503c';x.font='700 140px al';x.textAlign='center';x.fillText(t,260,148)})));q.position.set(0,1.98,-Z+.02);q.renderOrder=6;this.S.add(q);this.boards.push(q)}
// screen geometry: camera distance is chosen so the frame fills the screen and the floor with the cat stays visible
layout(){const W=this.el.clientWidth||innerWidth,H=this.el.clientHeight||innerHeight;this.W=W;this.H=H;this.r.setSize(W,H);const u=Math.min(W/390,H/700),F=this.F=250*u,hz=this.hz=H*.62;
this.cam.fov=2*Math.atan(H/2/F)*180/Math.PI;this.cam.aspect=W/H;this.cam.setViewOffset(W,H,0,H/2-hz,W,H);this.cam.updateProjectionMatrix();
const foot=F*(EYE-FLOOR)/(H-16*u-hz);
this.stops=[{z:-3.35,yaw:0,x:0,foot:1.05},...(this.pos||[]).map(p=>{const top=(p.y+p.h/2-EYE)*F/(hz-66),d=Math.min(1.7,Math.max(p.w*F/(W<500?W-26:560*u),top,foot+.1));return{z:p.z,yaw:-p.side*88*Math.PI/180,x:p.side*(WALL-d),foot,side:p.side}})];this.draw&&this.G['wl.jpg']&&this.dirty()}
dirty(){this.need=1}
pose(s){const n=this.stops.length-1;s=Math.min(n+.35,Math.max(-.2,s));if(s<0||s>n){const q=this.stops[s<0?0:n],e=s<0?s:s-n;return{z:q.z+(s<0?e*.8:0),x:q.x,yaw:q.yaw+(s>n?-Math.sign(q.yaw)*e*.9:0)}}
const i=Math.min(n-1,s|0),u=s-i,a=this.stops[i],b=this.stops[i+1];if(!b)return a;const far=Math.abs(b.z-a.z)>2.2,k=far?.36:.5;
return{z:mix(a.z,b.z,S(u*.86+.07+(u-.5)*.14)),x:mix(a.x,b.x,S(u)),yaw:a.yaw*(1-S(u/k))+b.yaw*S((u-1+k)/k)}}
jump(s){this.s=this.shown=s;this.v=0;this.target=null;const c=this.catSpot(Math.round(s));this.cat&&Object.assign(this.cat,c,{tx:c.x,tz:c.z,t0:0});this.dirty()}
goTo(n){this.target=Math.min(this.stops.length-1,Math.max(0,n));this.dirty()}
year(){const i=Math.round(this.s);return this.items[Math.max(0,i-1)]?.year}
// --- pictures are created near the camera and dropped behind it
async hang(i){if(this.live.has(i))return;const it=this.items[i],p=this.pos[i],g=new T.Group();this.live.set(i,g);const[W,H,x0,y0,x1,y1]=FR[it.f],wing=this.items;
const[art,fr]=await Promise.all([loadArt(it),this.image(`img/n${it.f}.webp`)]);if(this.items!==wing||this.live.get(i)!==g)return;
const{w,h}=p,k=w/W,own=[],add=(m,ww,hh,x,y,z,o)=>{const q=new T.Mesh(new T.PlaneGeometry(ww,hh),m);q.position.set(x,y,z);q.renderOrder=o;g.add(q);return q};
add(this.mat(this.shP,{transparent:true,depthWrite:false}),w*1.13,h*1.13,.012,-.03,.003,3);
const aw=(x1-x0)*k*1.012,ah=(y1-y0)*k*1.012,ch=640,at=this.canvas(Math.round(ch*aw/ah),ch,(x,cw)=>{x.fillStyle='#fdfaf1';x.fillRect(0,0,cw,ch);const s=Math.min(cw/art.width,ch/art.height)*.97,a=art.width*s,b=art.height*s;x.globalCompositeOperation='multiply';x.drawImage(art,(cw-a)/2,(ch-b)/2,a,b);x.globalCompositeOperation='source-over';for(let j=0;j<8;j++){x.fillStyle='rgba(60,40,50,.05)';x.fillRect(0,0,cw,j*2+2);x.fillRect(0,0,j*1.6+2,ch)}});own.push(at);
add(this.mat(at),aw,ah,((x0+x1)/2-W/2)*k,-((y0+y1)/2-H/2)*k,.008,4);
const ft=this.G['n'+it.f]??=this.tex(fr);add(this.mat(ft,{transparent:true}),w,h,0,0,.02,5);
const top=1.04-p.y;for(const s of[-.3,.3])add(new T.MeshBasicMaterial({color:'#6d5a5c',side:T.DoubleSide}),.005,top-h/2+.02,s*w,(top+h/2-.02)/2,.006,3);
const lb=this.canvas(420,104,x=>{x.fillStyle='#fffaf0';x.strokeStyle='#4a383a';x.lineWidth=4;x.beginPath();x.moveTo(5,7);x.lineTo(414,4);x.lineTo(416,99);x.lineTo(4,97);x.closePath();x.fill();x.stroke();x.fillStyle='#24513f';x.textAlign='center';x.font='700 48px al';x.fillText(it.t||it.year,210,67,392)});own.push(lb);
add(this.mat(lb),.36,.089,0,-h/2-.075,.006,4);
g.userData={own,i};g.position.set(p.side*WALL,p.y,-p.z);g.rotation.y=-p.side*Math.PI/2;this.S.add(g);this.dirty()}
drop(i){const g=this.live.get(i);this.live.delete(i);if(!g)return;this.S.remove(g);(g.userData.own||[]).forEach(t=>t.dispose());g.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})}
// --- the cat
actors(){const mk=(h)=>{const g=new T.Group(),ms=[6,7,8].map((i,j)=>{const t=this.G[`k${i}.webp`],hh=h*[1,.9,1.05][j],m=new T.Mesh(new T.PlaneGeometry(hh*t.image.width/t.image.height,hh),this.mat(t,{transparent:true,fog:false}));m.position.y=hh/2;m.renderOrder=20;g.add(m);return m});this.S.add(g);return{g,ms}};
const sh=o=>{const m=new T.Mesh(new T.PlaneGeometry(1,1),this.mat(this.shE,{transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;m.renderOrder=o;this.S.add(m);return m};
this.cat={...mk(.33),sh:sh(10),sc:sh(11),x:0,z:0,tx:0,tz:0,t0:0,run:0}}
catSpot(n){const q=this.stops[Math.min(this.stops.length-1,Math.max(0,n))];if(!q)return{x:0,z:0};if(!n)return{x:.12,z:q.z+1.35};const d=q.foot;return{x:q.x+q.side*d,z:q.z+d*Math.min(.52,(this.W/2-46)/this.F)}}
moveCat(dt,t,cam){const c=this.cat,n=Math.round(this.target??(this.s+Math.max(-.45,Math.min(.45,this.v*.25)))),q=this.catSpot(n);c.tx=q.x;c.tz=q.z;const dx=c.tx-c.x,dz=c.tz-c.z,D=Math.hypot(dx,dz);let pose=2,up=0,sx=1,sy=1,rz=0,flip=1;
if(D>.03){const st=Math.min(D,Math.max(1.5,D*2.4)*dt);c.x+=dx/D*st;c.z+=dz/D*st;c.run+=dt;c.t0=t;const yw=cam.yaw,fw=-Math.sin(yw)*dx+Math.cos(yw)*dz,rt=Math.cos(yw)*dx+Math.sin(yw)*dz,p=(c.run*2.3)%1,h=Math.sin(Math.PI*p);up=h*.024;if(fw>Math.abs(rt)*.8){pose=0;sx=1.07-.12*h;sy=.91+.15*h;rz=Math.sin(c.run*2.3*Math.PI)*.06}else{pose=1;flip=rt>0?-1:1;up=h*.045;rz=.1*(p-.5)*flip}}
else{const a=(t-c.t0)/1000,d=Math.exp(-a*7)*Math.cos(a*24)*.13+Math.sin(t*.0022)*.008;sx=1+d;sy=1-d;c.run=0}
const Q=[{sink:.004,w:.2,d:.12,dx:0,cw:.15,cd:.06},{sink:0,w:.36,d:.12,dx:.02,cw:0,cd:0},{sink:.034,w:.27,d:.13,dx:-.018,cw:.19,cd:.065}][pose],yw=cam.yaw,l=Math.hypot(c.x-cam.x,c.z-cam.z)||1,ux=(c.x-cam.x)/l,uz=(c.z-cam.z)/l;
c.g.position.set(c.x,FLOOR-Q.sink+up,-c.z);c.g.rotation.set(0,yw,rz,'YXZ');c.g.scale.set(sx*flip,sy,1);c.ms.forEach((m,j)=>m.visible=j==pose);
const k=1-up*5,rx=Math.cos(yw)*Q.dx,rr=-Math.sin(yw)*Q.dx;for(const[m,w,d,y]of[[c.sh,Q.w,Q.d,FLOOR+.002],[c.sc,Q.cw,Q.cd,FLOOR+.003]]){m.position.set(c.x+ux*.022+rx,y,-(c.z+uz*.022)+rr);m.rotation.z=yw;m.scale.set(Math.max(.001,w*k),Math.max(.001,d*k),1);m.visible=w>0}c.sc.material.opacity=Math.max(0,1-up*30);c.sh.material.opacity=.85-up*4;return D>.03}
// --- frame loop
start(){if(this.on)return;this.on=1;this.last=performance.now();const f=t=>{if(!this.on)return;requestAnimationFrame(f);this.tick(t)};requestAnimationFrame(f)}
stop(){this.on=0}
tick(t){const dt=Math.min(.05,(t-this.last)/1000);this.last=t;
if(this.target!=null){const d=this.target-this.s,k=5.2;this.v+=(d*k*k*.62-this.v*k*1.62)*dt;const m=1.55;this.v=Math.max(-m*Math.max(1,Math.abs(d)),Math.min(m*Math.max(1,Math.abs(d)),this.v));this.s+=this.v*dt;if(Math.abs(d)<.002&&Math.abs(this.v)<.02){this.s=this.target;this.v=0;this.target=null}}
this.shown+=(this.s-this.shown)*Math.min(1,dt*22);if(Math.abs(this.s-this.shown)<1e-4)this.shown=this.s;this.render(t,dt)}
render(t,dt){const c=this.pose(this.shown),moving=Math.min(1,Math.abs(this.v));this.cam.position.set(c.x,EYE+Math.sin(t*.007)*.004*moving,-c.z);this.cam.rotation.set(0,c.yaw,0);this.cam.updateMatrixWorld();
const kc=Math.round(c.z/L);this.seg.forEach((g,j)=>{const k=kc-1+j;g.position.z=-k*L;g.visible=k<=this.rooms});
this.pos.forEach((p,i)=>{const d=p.z-c.z;if(d>-3.5&&d<11)this.hang(i);else if((d<-6||d>14)&&this.live.has(i))this.drop(i)});
this.moveCat(dt,t,c);this.r.render(this.S,this.cam);this.onmove?.()}
get current(){const n=Math.round(this.s);return n>0&&Math.abs(this.s-n)<.2?n-1:-1}
// frame rectangle on the screen: centre and width
rect(i){const p=this.pos[i],P=z=>{const v=new T.Vector3(p.side*(WALL-.02),p.y,-z).project(this.cam);return[(v.x+1)*this.W/2,(1-v.y)*this.H/2]},a=P(p.z-p.w/2),b=P(p.z+p.w/2);return{x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,w:Math.abs(b[0]-a[0])}}
show(i,v){const g=this.live.get(i);if(g)g.visible=v}
hit(px,py){const r=new T.Raycaster();r.setFromCamera(new T.Vector2(px/this.W*2-1,1-py/this.H*2),this.cam);const h=r.intersectObjects([...this.live.values()],true)[0];return h?h.object.parent.userData.i:-1}
}
