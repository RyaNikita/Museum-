// Museum storage. Items (captions + small thumbs) are listened to live; photos and voices are separate
// documents, fetched when needed and kept on the device, so everything once seen opens offline.
import{firebaseConfig}from'./config.js';
import{SAMPLES}from'./data.js';
const q=new URLSearchParams(location.search),dev=['localhost','127.0.0.1'].includes(location.hostname),emu=dev&&q.has('emu');
const cfg=emu?{apiKey:'demo',projectId:'demo-museum',authDomain:'localhost'}:dev&&q.has('local')?null:firebaseConfig;
export const S={mode:cfg?'cloud':'local',status:'loading',items:[],members:[],owner:false,email:''};
const subs=new Set();export const onChange=f=>subs.add(f);const ping=k=>subs.forEach(f=>f(k));

// ---- device storage: blobs (photo/voice bytes) and, without the cloud, the items too
const idb=new Promise((ok,no)=>{const r=indexedDB.open(emu?'museum-emu':'museum',1);r.onupgradeneeded=()=>{r.result.createObjectStore('blobs');r.result.createObjectStore('items',{keyPath:'id'})};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});idb.catch(()=>{});
const tx=async(s,m,f)=>{const d=await idb;return new Promise((ok,no)=>{const t=d.transaction(s,m),r=f(t.objectStore(s));t.oncomplete=()=>ok(r?.result);t.onerror=t.onabort=()=>no(t.error)})};
// bytes, not Blobs: older Safari loses Blobs kept in IndexedDB
const keep=(k,bytes,type)=>tx('blobs','readwrite',s=>s.put({bytes,type},k)).catch(()=>{});
const kept=async k=>{try{const r=await tx('blobs','readonly',s=>s.get(k));return r&&new Blob([r.bytes],{type:r.type})}catch{}};
const forget=id=>tx('blobs','readwrite',s=>{s.delete('p/'+id);s.delete('v/'+id)}).catch(()=>{});
export const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const norm=i=>({...i,year:+String(i.date).slice(0,4)});
const order=a=>a.map(norm).sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:(b.at||0)-(a.at||0));

let api;
if(S.mode==='local'){
const load=async()=>{const own=await tx('items','readonly',s=>s.getAll()).catch(()=>[]);let gone=[];try{gone=JSON.parse(localStorage.getItem('museum-gone'))||[]}catch{}
const ids=new Set(own.map(i=>i.id));S.items=order([...own,...SAMPLES.filter(i=>!gone.includes(i.id)&&!ids.has(i.id))])};
const reload=async()=>{await load();ping('items')};
api={async start(){await load();S.status='ready';S.owner=true;ping('auth');ping('items')},
async add(it,photo,voice){if(photo)await tx('blobs','readwrite',s=>s.put({bytes:photo.bytes,type:photo.type},'p/'+it.id));if(voice)await tx('blobs','readwrite',s=>s.put({bytes:voice.bytes,type:voice.type},'v/'+it.id));await tx('items','readwrite',s=>s.put(it));await reload()},
async edit(id,p,voice){const{year,...it}=S.items.find(i=>i.id===id);if(voice)await keep('v/'+id,voice.bytes,voice.type);await tx('items','readwrite',s=>s.put({...it,...p}));await reload()},
async remove(id){if(S.items.find(i=>i.id===id)?.art){let g=[];try{g=JSON.parse(localStorage.getItem('museum-gone'))||[]}catch{}localStorage.setItem('museum-gone',JSON.stringify([...g,id]))}await tx('items','readwrite',s=>s.delete(id));await forget(id);await reload()},
fetch:async()=>null,async addMember(){},async removeMember(){},async login(){},async logout(){}}
}else{
const F=await import('./lib/firebase.js'),app=F.initializeApp(cfg),auth=F.initializeAuth(app,{persistence:[F.indexedDBLocalPersistence,F.browserLocalPersistence],popupRedirectResolver:F.browserPopupRedirectResolver});auth.languageCode='uk';
const db=F.initializeFirestore(app,{localCache:F.persistentLocalCache({tabManager:F.persistentMultipleTabManager()})}),D=(c,i)=>F.doc(db,c,i);
if(emu){F.connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});F.connectFirestoreEmulator(db,'127.0.0.1',8080);window.__login=e=>F.signInWithCredential(auth,F.GoogleAuthProvider.credential(JSON.stringify({sub:e,email:e,email_verified:true})))}
let off=[];const stop=()=>{off.forEach(f=>f());off=[]};
// writes are not awaited: offline they queue on the device and leave when the net is back
const w=p=>{p.catch(e=>{console.error(e);ping('error')});return Promise.resolve()};
const blob=b=>({b:F.Bytes.fromUint8Array(b.bytes),type:b.type});
const listen=()=>{stop();
// includeMetadataChanges: for a museum that is still empty the server's answer changes nothing but fromCache, and without it no event comes
off.push(F.onSnapshot(F.collection(db,'items'),{includeMetadataChanges:true},s=>{const was=S.status,first=was!='ready';if(first||s.docChanges().length)S.items=order(s.docs.map(d=>({...d.data(),id:d.id})));if(!(s.empty&&s.metadata.fromCache)||!navigator.onLine)S.status='ready';if(was!=S.status||s.docChanges().length)ping('items')},e=>{console.error(e);S.err=e.code||'помилка';S.status=e.code==='permission-denied'?'denied':'broken';ping('auth')}));
off.push(F.onSnapshot(F.collection(db,'members'),s=>{S.members=s.docs.map(d=>d.id);S.owner=true;ping('members')},()=>{S.owner=false;ping('members')}))};
api={start(){F.onAuthStateChanged(auth,u=>{S.email=u?.email||'';S.owner=false;if(u){S.status='loading';listen()}else{stop();Object.assign(S,{items:[],members:[],status:'out'})}ping('auth')})},
async add(it,photo,voice){const{id,...d}=it,b=F.writeBatch(db);if(photo){await keep('p/'+id,photo.bytes,photo.type);b.set(D('photos',id),blob(photo))}if(voice){await keep('v/'+id,voice.bytes,voice.type);b.set(D('voices',id),blob(voice))}b.set(D('items',id),d);return w(b.commit())},
async edit(id,p,voice){const b=F.writeBatch(db);if(voice){await keep('v/'+id,voice.bytes,voice.type);b.set(D('voices',id),blob(voice))}b.update(D('items',id),p);return w(b.commit())},
async remove(id){const b=F.writeBatch(db);for(const c of['items','photos','voices'])b.delete(D(c,id));forget(id);return w(b.commit())},
async fetch(c,id){const s=await F.getDoc(D(c,id));if(!s.exists())return null;const d=s.data();return{bytes:d.b.toUint8Array(),type:d.type}},
addMember:e=>w(F.setDoc(D('members',e),{added:Date.now()})),removeMember:e=>w(F.deleteDoc(D('members',e))),
async login(){const p=new F.GoogleAuthProvider();p.setCustomParameters({prompt:'select_account'});await F.signInWithPopup(auth,p)},
async logout(){stop();await F.signOut(auth);await F.terminate(db);await F.clearIndexedDbPersistence(db).catch(()=>{});await tx('blobs','readwrite',s=>s.clear()).catch(()=>{});location.reload()}}
}
// ---- photo / voice of an item as a Blob: device first, then the cloud (null = not reachable now)
const flying=new Map();
const get=(pre,col,id,ver)=>{const k=pre+id;if(!flying.has(k))flying.set(k,(async()=>{let b=await kept(k);if(b&&!(ver&&b.size!==ver))return b;const r=await api.fetch(col,id);if(!r)return b||null;await keep(k,r.bytes,r.type);return new Blob([r.bytes],{type:r.type})})().finally(()=>flying.delete(k)));return flying.get(k)};
export const photoOf=async it=>it.art?(await fetch(it.art.includes('/')?it.art:`art/${it.art}.jpg`)).blob():get('p/','photos',it.id);
export const voiceOf=it=>get('v/','voices',it.id,it.vb); // vb = size of the current recording: a new one replaces the kept copy
export default api;
