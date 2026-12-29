// [width,height, inner x0,y0,x1,y1] of img/n*.webp
export const FR=[[1184,954,92,92,1092,862],[958,1168,84,84,874,1084],[620,479,41,41,573,435],[484,615,43,41,438,573],[930,1140,70,70,860,1070],[1060,1060,80,80,980,980],[1168,908,84,84,1084,824],[1168,958,84,84,1084,874]];
export const ratio=f=>FR[f][1]/FR[f][0];
import{artUrl}from'./rotunda.js';
export const thumb=it=>it.th||(it.art?artUrl(it.art):'');
// frames that suit a drawing w x h
export const framesFor=(w,h)=>{const r=h/w;return r>1.08?[1,3,4]:r>.93?[5,0,1]:[0,2,6,7]};
// framed drawing as a DOM element, w px wide
export function frameEl(it,w){const[W,H,x0,y0,x1,y1]=FR[it.f],p=v=>v*100+'%',d=document.createElement('div');d.className='fr';d.style.cssText=`width:${w}px;height:${w*H/W}px`;
d.innerHTML=`<div class="paper" style="left:${p(x0/W-.003)};top:${p(y0/H-.003)};width:${p((x1-x0)/W+.006)};height:${p((y1-y0)/H+.006)}"><img alt="" draggable="false" decoding="async"></div><img alt="" draggable="false" class="g" src="img/n${it.f}.webp">`;const t=thumb(it),i=d.querySelector('.paper img');if(t)i.src=t;else i.remove();return d}
