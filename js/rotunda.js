// Round hall under the glass dome. One painting is turned around its centre: a shader finds, for every screen point,
// the bay (column to column) and the height it belongs to, and reads the painting that much further along the circle.
export const PED=[[482,661,36],[604,411,42],[458,677,40]]; // width, height, depth of the top of sc/p*.webp
export const artUrl=a=>a.includes('/')?a:`art/${a}.jpg`;
export const pedFor=(w,h)=>h/w>1.2?1:h/w>.75?2:0;
const IW=1449,IH=2576,CX=727,BAY=231,TOP=898,FOOT=1505;
const img=(s,x,y,w,c='')=>{const i=document.createElement('img');i.src=s;i.alt='';i.draggable=false;i.className=c;i.style.cssText=`left:${x}px;top:${y}px;width:${w}px`;return i};
const shade=(x,y,w,h)=>{const d=document.createElement('div');d.className='sh';d.style.cssText=`left:${x-w/2}px;top:${y-h/2}px;width:${w}px;height:${h}px`;return d};
// figure on its pedestal: box, origin = middle of the pedestal's foot
export function stand(it,w,maxW,maxH,src){const[W,H,t]=PED[it.p||0],k=w/W,ph=H*k,g=document.createElement('div');g.className='stand';const r=(it.h||1)/(it.w||1),fw=Math.min(maxW,maxH/r),fh=fw*r,ty=-ph+t*k;g.append(shade(0,0,w*1.32,w*.2),img(`sc/p${it.p||0}.webp`,-w/2,-ph,w),shade(0,ty,fw*.92,fw*.13));const f=img(src,-fw/2,ty-fh+fw*.03,fw,'fig');f.style.height=fh+'px';g.append(f);g.style.setProperty('--z',w/60+'px');return g}
export class Rotunda{
constructor(el){this.el=el;this.s=0;this.v=0;this.target=null;this.items=[];this.n=6;const c=this.c=document.createElement('canvas');this.d=document.createElement('div');this.d.className='rot';el.append(c,this.d);
const g=this.g=c.getContext('webgl',{antialias:false,alpha:false});this.im=new Image();this.im.src='sc/hall.jpg';this.ready=this.im.decode().then(()=>this.gl()).catch(e=>{console.warn(e);this.g=null;c.replaceWith(this.flat=img('sc/hall.jpg',0,0,100,'hallflat'))})}
gl(){const g=this.g;if(!g)throw Error('no webgl');const sh=(t,s)=>{const o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(o));return o},p=g.createProgram();
g.attachShader(p,sh(g.VERTEX_SHADER,'attribute vec3 a;varying highp vec2 q;uniform float hw;void main(){gl_Position=vec4(a.xy,0.,1.);q=vec2(a.x*hw,a.z);}'));
g.attachShader(p,sh(g.FRAGMENT_SHADER,`precision highp float;varying highp vec2 q;uniform sampler2D t;uniform float f;
float lin(float a,float b,float v){return clamp((v-a)/(b-a),0.,1.);}
float A(float v){return 17.+7.*lin(333.,560.,v)+1.*lin(757.,898.,v)-6.*lin(898.,1060.,v)-6.*lin(1060.,1130.,v)-17.*lin(1130.,1395.,v)-4.*lin(1395.,1505.,v)-3.*lin(1505.,1520.,v);}
float S(float v){return 104.+68.*lin(333.,560.,v)+45.*lin(560.,757.,v)+14.*lin(757.,898.,v);}
float B(float v){return 5.*(1.-lin(560.,898.,v));}
vec3 at(float p,float v){return texture2D(t,vec2((${CX}.+p*(S(v)-B(v)*p*p))/${IW}.,(v-A(v)*p*p)/${IH}.)).rgb;}
void main(){float v=q.y,p=0.;for(int i=0;i<9;i++){float s=S(v);p=q.x/s;p=q.x/max(20.,s-B(v)*min(p*p,9.));v=mix(v,q.y+A(v)*p*p,.8);}
vec3 o=texture2D(t,vec2((${CX}.+q.x)/${IW}.,q.y/${IH}.)).rgb;float w=smoothstep(326.,340.,v)*(1.-smoothstep(1524.,1534.,v));
if(w>0.&&abs(f)>.0005){float d=sign(f),m=smoothstep(.28,.5,abs(f))*.5;vec3 c=mix(at(p+f,v),at(p+f-d,v),m);o=mix(o,c,w);}
gl_FragColor=vec4(o,1.);}`));g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error('link');g.useProgram(p);this.u={f:g.getUniformLocation(p,'f'),hw:g.getUniformLocation(p,'hw')};
g.bindTexture(g.TEXTURE_2D,g.createTexture());g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);g.texImage2D(g.TEXTURE_2D,0,g.RGB,g.RGB,g.UNSIGNED_BYTE,this.im);for(const[a,b]of[[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR]])g.texParameteri(g.TEXTURE_2D,a,b);
g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());const l=g.getAttribLocation(p,'a');g.enableVertexAttribArray(l);g.vertexAttribPointer(l,3,g.FLOAT,false,0,0);
this.c.addEventListener('webglcontextlost',e=>{e.preventDefault();this.lost=1});this.c.addEventListener('webglcontextrestored',()=>{this.lost=0;this.gl();this.layout()})}
set(items,s){this.items=items;this.n=Math.max(6,items.length);this.d.replaceChildren();this.nodes=new Map;this.s=s??Math.min(1,Math.max(0,items.length-1));this.target=null;this.scene();this.layout()}
// the dinosaur keeps this hall: one visit asleep by the couch, another on duty behind it
scene(){let n=0;try{n=+localStorage.getItem('museum-dino')||0;localStorage.setItem('museum-dino',n+1)}catch{}this.dino=n%3}
layout(){const W=this.el.clientWidth||innerWidth,H=this.el.clientHeight||innerHeight;this.W=W;this.H=H;const k=this.k=Math.max(W/1260,Math.min(W/696,.405*H/610)),wt=this.wt=H*.341;this.wb=wt+610*k;
// rows: the wall keeps its size, the dome and the floor take the space that is left
const pts=[[0,Math.max(28,898-wt/k*1.35)],[wt,898],[this.wb,1510],[H,Math.min(2380,1510+(H-this.wb)/k*2.3)]],m=[];const sl=i=>(pts[i+1][1]-pts[i][1])/(pts[i+1][0]-pts[i][0]);for(let i=0;i<4;i++)m[i]=i==0?sl(0):i==3?sl(2):2/(1/sl(i-1)+1/sl(i));
this.src=y=>{let i=y<pts[1][0]?0:y<pts[2][0]?1:2;const h=pts[i+1][0]-pts[i][0],t=(y-pts[i][0])/h;return(2*t**3-3*t*t+1)*pts[i][1]+(t**3-2*t*t+t)*h*m[i]+(3*t*t-2*t**3)*pts[i+1][1]+(t**3-t*t)*h*m[i+1]};
if(this.flat){this.flat.style.cssText=`left:${W/2-CX*k}px;top:${wt-898*k}px;width:${IW*k}px`}
else if(this.u){const d=Math.min(devicePixelRatio||1,2),N=96,v=[];this.c.width=W*d;this.c.height=H*d;for(let i=0;i<=N;i++){const y=1-2*i/N,s=this.src(H*i/N);v.push(-1,y,s,1,y,s)}const g=this.g;g.viewport(0,0,this.c.width,this.c.height);g.bufferData(g.ARRAY_BUFFER,new Float32Array(v),g.STATIC_DRAW);g.uniform1f(this.u.hw,W/2/k);this.nv=v.length/3}
this.front?.remove();const F=this.front=document.createElement('div');F.className='front';const R=182*k,fl=H-this.wb,cy=this.wb+fl*.44,cx=W/2,u=R/102,D=this.dino;this.couch=cy;
if(D==1)F.append(shade(cx+63*u,cy-28*u,120*u,24*u),img('sc/dino-stand.webp',cx-7*u,cy-214*u,128*u));F.append(shade(cx,cy+50*u,R*2.24,R*.5),img('sc/couch.webp',cx-R,cy-R*.95,R*2));if(D==0)F.append(shade(cx+99*u,cy+98*u,164*u,33*u),img('sc/dino-sleep.webp',cx+13*u,cy-24*u,172*u));
this.el.append(F);this.nodes?.forEach(n=>n.remove());this.nodes?.clear();this.draw()}
// offset of bay i from the middle of the screen, the short way round
off(i){const n=this.n;let d=((i-this.s)%n+n)%n;if(d>n/2)d-=n;return d}
draw(){const{k,W}=this;if(this.u&&!this.lost){const g=this.g;g.uniform1f(this.u.f,this.s-Math.round(this.s));g.drawArrays(g.TRIANGLE_STRIP,0,this.nv)}
this.items.forEach((it,i)=>{const o=this.off(i),x=W/2+o*BAY*k,on=Math.abs(o)*BAY*k<W/2+90*k;let e=this.nodes.get(i);if(!on){if(e){e.remove();this.nodes.delete(i)}return}if(!e){e=stand(it,100*k,112*k,150*k,it.th||artUrl(it.art));e.dataset.i=i;this.nodes.set(i,e);this.d.append(e)}e.style.transform=`translate(${x}px,${this.wt+(FOOT-4+8*o*o-898)*k}px)`});this.onmove?.()}
get current(){const n=this.n,i=((Math.round(this.s)%n)+n)%n;return i<this.items.length?i:-1}
goTo(s){this.target=s;this.start()}
start(){if(this.on)return;this.on=1;let l=performance.now();const f=t=>{if(!this.on)return;const dt=Math.min(.05,(t-l)/1000);l=t;if(this.target!=null){const d=this.target-this.s,k=8;this.v+=(d*k*k-this.v*k*1.9)*dt;this.s+=this.v*dt;if(Math.abs(d)<.002&&Math.abs(this.v)<.02){this.s=this.target;this.target=null;this.v=0;const n=this.n;this.s=((this.s%n)+n)%n}this.draw()}else if(!this.drag){this.on=0;return}requestAnimationFrame(f)};requestAnimationFrame(f)}
stop(){this.on=0;if(this.target!=null){this.s=((this.target%this.n)+this.n)%this.n;this.target=null;this.v=0;this.draw()}}
// screen place of figure i: middle and width
rect(i){const e=this.nodes.get(i)?.querySelector('.fig');if(!e)return null;const r=e.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2,w:r.width}}}
