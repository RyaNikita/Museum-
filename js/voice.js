// Recording (up to a minute) and playing of the child's story.
export const canRecord=()=>!!(navigator.mediaDevices?.getUserMedia&&window.MediaRecorder);
const kind=()=>['audio/mp4','audio/webm;codecs=opus','audio/webm'].find(t=>MediaRecorder.isTypeSupported?.(t))||'';
export const mmss=s=>{s=Math.max(0,Math.round(s));return`${s/60|0}:${String(s%60).padStart(2,'0')}`};
let rec=null;
export async function record(tick,done,max=60){stopPlay();const st=await navigator.mediaDevices.getUserMedia({audio:true}),type=kind(),r=new MediaRecorder(st,{...(type&&{mimeType:type}),audioBitsPerSecond:32000}),parts=[],t0=performance.now();let drop=false;
const iv=setInterval(()=>{const s=(performance.now()-t0)/1000;tick(Math.min(max,s));if(s>=max)r.state!='inactive'&&r.stop()},200);r.ondataavailable=e=>e.data.size&&parts.push(e.data);
r.onstop=async()=>{clearInterval(iv);st.getTracks().forEach(t=>t.stop());rec=null;const s=Math.min(max,(performance.now()-t0)/1000),b=new Blob(parts,{type:r.mimeType||type||'audio/mp4'});if(drop||s<.6||!b.size||b.size>9e5)return done(null);done({bytes:new Uint8Array(await b.arrayBuffer()),type:b.type,s:Math.max(1,Math.round(s))})};
r.start();rec={stop:()=>r.state!='inactive'&&r.stop(),cancel:()=>{drop=true;r.state!='inactive'&&r.stop()}}}
export const recording=()=>!!rec;export const stopRecord=()=>rec?.stop();export const cancelRecord=()=>rec?.cancel();
let au=null,url='',end=null;
// one element for all recordings; it is unlocked inside the tap, while the sound itself is still being fetched
export function stopPlay(){if(au)au.pause();if(url)URL.revokeObjectURL(url);url='';const e=end;end=null;e?.()}
export async function play(get,onend,ontime){stopPlay();au??=new Audio;end=onend;const me=onend;au.ontimeupdate=()=>end===me&&ontime?.(au.currentTime);au.onended=()=>end===me&&stopPlay();const b=await get();if(end!==me)return;if(!b){stopPlay();throw Error('no voice')}url=URL.createObjectURL(b);au.src=url;try{await au.play()}catch(e){if(end===me){stopPlay();throw e}}}
export const playing=()=>!!end;
