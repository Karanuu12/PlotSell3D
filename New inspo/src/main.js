import * as THREE from 'three';
import {MapControls} from 'three/examples/jsm/controls/MapControls.js';
import D from './layout.json';
import C from './config.js';
import {createImagery} from './imagery.js';
import {t,dirWord,statusWord,setLang,initLang,uiLang} from './i18n.js';
initLang();
const $=s=>document.querySelector(s), P=D.plots, FT=3.28084;
const num=n=>n.toLocaleString('en-IN'), sqft=m=>num(Math.round(m*10.7639));
const VEC={N:[0,-1],S:[0,1],E:[1,0],W:[-1,0]};
let saved=new Set();try{saved=new Set(JSON.parse(localStorage.getItem('saved')||'[]'))}catch{}
let filter='all',sel=null,view='above',homesOn=false,evening=false,touring=false,scene,camera,renderer,controls,fly=null,dirty=2;
const meshes={},picks=[];
const centroid=q=>q.reduce((a,p)=>[a[0]+p[0]/q.length,a[1]+p[1]/q.length],[0,0]);

/* ?align — hidden calibration mode: drag/twist/pinch the imagery under the
   layout, then "Copy config" and paste the result into config.js. */
const alignMode=new URLSearchParams(location.search).has('align');
let imagery=null, prevNow=0, skyCtx=null, skyTex=null, creditOk=false, layoutBBox=null;
// ?align&x=..&z=..&rot=..&scale=.. — rot in degrees, same unit as config.js
if(alignMode){const q=new URLSearchParams(location.search);
  const n=(k,d)=>{const v=q.get(k);return v!==null&&isFinite(+v)?+v:d};
  C.align.x=n('x',C.align.x);C.align.z=n('z',C.align.z);
  C.align.rot=n('rot',C.align.rot);C.align.scale=n('scale',C.align.scale);}

/* ---------- UI ---------- */
let tt;function toast(t){$('#toast').textContent=t;$('#toast').classList.add('on');clearTimeout(tt);tt=setTimeout(()=>$('#toast').classList.remove('on'),3200)}
const wa=t=>`https://wa.me/${C.whatsapp}?text=${encodeURIComponent(t)}`;
const sheet=$('#sheet');
function open(html){sheet.innerHTML=html;sheet.classList.add('open');sheet.scrollTop=0;$('#intro').classList.add('away');$('#bottom').classList.add('away')}
function close(){sel=null;sheetKind=null;sheet.classList.remove('open');$('#bottom').classList.remove('away');history.replaceState(null,'',location.pathname+location.search);paint()}
const closeBtn=`<button class="sq" data-a="close" data-i18n-aria="close" aria-label="Close">✕</button>`;
let sheetKind=null; // {type:'plot'|'area'|'about', n?, kind?, i?} — for re-render on language switch
function sideNames(p){ // as seen standing on the front road; k = Front/Back/Left/Right key
  return {N:['Front N','Back S','Left E','Right W'],S:['Front S','Back N','Left W','Right E'],E:['Front E','Back W','Left S','Right N'],W:['Front W','Back E','Left N','Right S']}[p.front].map(s=>s.split(' ')).filter(([,d])=>p.sides[d]).map(([k,d])=>({k,d,to:locSide(p.sides[d][0]),m:p.sides[d][1]}))}
const locSide=s=>uiLang()==='mr'?s.replace('Neighbouring land','शेजारील जमीन').replace(/(\d+(?:\.\d+)? m) road/,'$1 रस्ता').replace(/^Plot (\d+)$/,'प्लॉट $1'):s;
function showPlot(n,keepView){
  stopTour();const p=P[n-1];sel=p;sheetKind={type:'plot',n};if(!keepView)view='above';
  if(location.hash!=='#plot-'+n)history[location.hash.startsWith('#plot')?'replaceState':'pushState'](null,'','#plot-'+n);
  open(`<div class="row"><h2>${t('plotWord')} ${n}</h2><span class="sp"></span><button class="sq" data-a="prev" data-i18n-aria="prevPlot" aria-label="Previous plot">‹</button><button class="sq" data-a="next" data-i18n-aria="nextPlot" aria-label="Next plot">›</button>${closeBtn}</div>
  <div><span class="big">${num(p.sqft)}</span> sq ft</div>
  <div class="mute">${dirWord(p.front)} ${t('facingWord')} · ${locSide(p.sides[p.front][0])}${p.roads>1?`, ${p.roads===2?t('roadsTwo'):p.roads+' '+t('roadsMany')}`:''}</div>
  <span class="tag">${p.status==='Available'?'● '+t('statusAvailable'):p.status==='Booked'?'◐ '+t('statusBooked'):'✕ '+t('statusSold')}${C.isDemoData?' ('+t('sample')+')':''}</span>${p.rec?`<span class="tag rec">${t('recTag')}</span>`:''}
  <div class="seg" id="views">${[['above',t('viewAbove')],['road',t('viewRoad')],['top',t('viewTop')]].map(([k,txt])=>`<button data-v="${k}" aria-pressed="${view===k}">${txt}</button>`).join('')}</div>
  <div class="row"><a class="btn cta" target="_blank" rel="noopener" href="${wa((uiLang()==='mr'?'नमस्कार '+C.builder+', मला प्लॉट ':'Hello '+C.builder+', I am interested in Plot ')+n+' ('+num(p.sqft)+' sq ft) at '+C.name+'. '+(uiLang()==='mr'?'कृपया तपशील पाठवा.':'Please share details.'))}">${t('askWa')}</a><a class="btn ghost" href="tel:${C.phone.replace(/ /g,'')}">${t('call')}</a><button class="ghost" data-a="save">${saved.has(n)?t('savedTag'):t('save')}</button></div>
  <dl>${sideNames(p).map(s=>`<div><dt>${t('side'+s.k)} (${dirWord(s.d)})</dt><dd>${s.to}<br>${(s.m*FT).toFixed(1)} ft · ${s.m.toFixed(2)} m</dd></div>`).join('')}
  <div><dt>${t('typeOnPlan')}</dt><dd>${p.type}</dd></div></dl><p class="mute">${t('disclaimer')}</p>`);
  paint();frame(p);
}
function showArea(kind,i){
  stopTour();sel=null;sheetKind={type:'area',kind,i};paint();
  const a=kind==='am'?D.amenities[i]:null, poly=a?a.poly:D.open, sqm=a?a.sqm:2170.419;
  open(`<div class="row"><h2>${a?t('amenitySpace')+' '+a.id:t('openSpace')}</h2><span class="sp"></span>${closeBtn}</div>
  <div><span class="big">${sqft(sqm)}</span> sq ft</div><p class="mute">${a?t('amenityDesc'):t('openDesc')}</p>`);
  const c=centroid(poly);go([c[0]+60,65,c[1]+25],[c[0]+14,0,c[1]]);
}
function about(){
  sheetKind={type:'about'};
  const rows=[];
  if(C.phone)rows.push(`<div><dt>${t('phone')}</dt><dd><a href="tel:${C.phone.replace(/ /g,'')}">${C.phone}</a></dd></div>`);
  if(C.email)rows.push(`<div><dt>${t('email')}</dt><dd><a href="mailto:${C.email}">${C.email}</a></dd></div>`);
  if(C.address)rows.push(`<div><dt>${t('office')}</dt><dd><a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(C.builder+', '+C.address)}">${C.address}</a></dd></div>`);
  if(C.website)rows.push(`<div><dt>${t('website')}</dt><dd><a target="_blank" rel="noopener" href="${C.website}">${C.website.replace(/^https?:\/\//,'').replace(/\/$/,'')}</a></dd></div>`);
  if(C.rera)rows.push(`<div><dt>${t('registration')}</dt><dd>${C.rera}</dd></div>`);
  open(`<div class="row"><h2>${C.builder}</h2><span class="sp"></span>${closeBtn}</div>
  <p class="mute">${t('aboutBlurb')}</p>
  <p class="mute" style="margin-top:8px">${t('protoAbout')}</p>
  <dl>${rows.join('')}</dl>
  <p class="mute">Proposed residential layout, ${C.place}, submitted for tentative approval. Homes, trees and lighting are illustrative.${C.isDemoData?' Plot availability shown is sample data.':''}</p>
  <button class="btn cta" id="aboutPamph" style="width:100%;margin-top:12px">${t('adTitle')}</button>`);
  const b=$('#aboutPamph');if(b)b.onclick=openPamph;
}
function openPamph(){$('#pamphImg').src=window.__PAMPH__||'';$('#pamphImg').alt=t('pamphAlt');$('#pamph').hidden=false}
function closePamph(){$('#pamph').hidden=true}
let nearbyOn=false;
function nearby(on){
  nearbyOn=on;
  $('#nearby').hidden=!on;$('#bottom').classList.toggle('away',on);$('#intro').classList.toggle('away',on);
  $('#credit').hidden=on;document.body.classList.toggle('nbon',on);
  $('#tPlots').setAttribute('aria-pressed',!on);$('#tNear').setAttribute('aria-pressed',on);if(on){stopTour();close();$('#bottom').classList.add('away');$('#intro').classList.add('away')}
  $('#nearby').innerHTML=`<h2>${t('nearbyTitle')}</h2><p class="mute">${t('nearbySub')}</p>`+t('nearItems').map(txt=>`<a class="item" target="_blank" rel="noopener" href="https://www.google.com/maps/search/${encodeURIComponent(txt+' near '+C.place)}">${txt}<span aria-hidden="true">↗</span></a>`).join('');
}
const match=p=>filter==='all'||(filter==='avail'&&p.status==='Available')||(filter==='rec'&&p.rec)||(filter==='saved'&&saved.has(p.n));
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;const {a,v,f}=b.dataset;
  if(a==='close')close();
  else if(a==='prev'||a==='next')showPlot((sel.n-1+(a==='next'?1:102))%103+1,true);
  else if(a==='save'){saved.has(sel.n)?saved.delete(sel.n):saved.add(sel.n);try{localStorage.setItem('saved',JSON.stringify([...saved]))}catch{}b.textContent=saved.has(sel.n)?t('savedTag'):t('save');paint()}
  else if(v){view=v;sheet.querySelectorAll('[data-v]').forEach(x=>x.setAttribute('aria-pressed',x===b));frame(sel)}
  else if(f){filter=f;document.querySelectorAll('[data-f]').forEach(x=>x.setAttribute('aria-pressed',x===b));paint();toast(`${P.filter(match).length} ${t('toastPlots')}`+(f==='rec'?' '+t('toastRec'):f==='avail'?' '+(C.isDemoData?t('toastAvailSample'):t('toastAvail')):f==='saved'?' '+t('toastSaved'):''))}
  else if(b.id==='brand')about();
  else if(b.id==='tPlots')nearby(false);else if(b.id==='tNear')nearby(true);
  else if(b.id==='langBtn')setLang(uiLang()==='mr'?'en':'mr');
  else if(b.id==='proto')openPamph();
  else if(b.id==='bHomes'){homesOn=!homesOn;b.setAttribute('aria-pressed',homesOn);setHomes();if(homesOn)toast(t('homesToast'))}
  else if(b.id==='bEve'){evening=!evening;b.setAttribute('aria-pressed',evening);setLight()}
  else if(b.id==='bTour')touring?stopTour():startTour();
  else if(b.id==='bAll'){stopTour();overview()}
  else if(b.closest('#list'))showPlot(+b.textContent);
});
addEventListener('popstate',()=>{const m=location.hash.match(/plot-(\d+)/);m&&P[m[1]-1]?showPlot(+m[1]):close()});

/* ---------- 3D ---------- */
const mat=c=>new THREE.MeshLambertMaterial({color:c});
function slab(poly,h,y,color){
  const s=new THREE.Shape(poly.map(([x,z])=>new THREE.Vector2(x,-z)));
  const g=new THREE.ExtrudeGeometry(s,{depth:h,bevelEnabled:false});g.rotateX(-Math.PI/2);
  const m=new THREE.Mesh(g,mat(color));m.position.y=y;scene.add(m);return m;
}
const line=(poly,y,color)=>{const l=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(poly.map(([x,z])=>new THREE.Vector3(x,y,z))),new THREE.LineBasicMaterial({color}));scene.add(l);return l};
function text(t,x,z,w,h,{color='#211f1b',rot=Math.PI/2,y=1,size=62}={}){
  const c=document.createElement('canvas');c.width=256;c.height=Math.round(256*h/w);const k=c.getContext('2d');
  k.fillStyle=color;k.textAlign='center';k.textBaseline='middle';
  const lines=t.split('\n');let fs=Math.min(size*c.height/128,c.height/lines.length*.8);k.font=`700 ${fs}px Manrope,sans-serif`;
  const max=Math.max(...lines.map(l=>k.measureText(l).width));if(max>240){fs*=240/max;k.font=`700 ${fs}px Manrope,sans-serif`}
  lines.forEach((l,i)=>k.fillText(l,128,c.height/2+(i-(lines.length-1)/2)*fs*1.15));
  const tx=new THREE.CanvasTexture(c);tx.anisotropy=4;tx.colorSpace=THREE.SRGBColorSpace;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false}));
  m.rotation.set(-Math.PI/2,0,rot);m.position.set(x,y,z);scene.add(m);return m;
}
let sun,hemi,homes,glows=[],lamps;
/* --- sky + time of day -------------------------------------------------
   A vertical gradient painted onto an equirectangular background so the
   horizon tracks the camera. Colours are lerped between day and dusk. */
const DAY={top:'#9dbcd8',hor:'#e9e4d6',fog:0xe9e4d6,tint:0xffffff};
const EVE={top:'#1e2340',hor:'#dd8a58',fog:0xdd8a58,tint:0x5c4d61};
const lerpC=(a,b,k)=>new THREE.Color(a).lerp(new THREE.Color(b),k);
function makeSky(){
  const c=document.createElement('canvas');c.width=8;c.height=256;skyCtx=c.getContext('2d');
  skyTex=new THREE.CanvasTexture(c);skyTex.colorSpace=THREE.SRGBColorSpace;
  skyTex.mapping=THREE.EquirectangularReflectionMapping;
  skyTex.minFilter=skyTex.magFilter=THREE.LinearFilter;
  scene.background=skyTex;
}
function paintSky(top,hor){
  const g=skyCtx.createLinearGradient(0,0,0,256);
  g.addColorStop(0,top);g.addColorStop(.5,hor);g.addColorStop(1,hor);
  skyCtx.fillStyle=g;skyCtx.fillRect(0,0,8,256);skyTex.needsUpdate=true;
}
function build(){
  renderer=new THREE.WebGLRenderer({canvas:$('#c'),antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(38,1,.5,16000);
  makeSky();
  scene.fog=new THREE.Fog(DAY.fog,1400,6500);
  hemi=new THREE.HemisphereLight();sun=new THREE.DirectionalLight();sun.position.set(80,140,90);scene.add(hemi,sun);
  // last-resort ground: shows only if the imagery never arrives, and fog
  // dissolves it into the sky so no edge is ever visible
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(30000,30000),mat(0x8f8a70));ground.rotation.x=-Math.PI/2;ground.position.y=-.3;scene.add(ground);
  // layout bbox, used to work out which imagery tiles to fetch
  {
    const xs=P.flatMap(p=>p.poly.map(v=>v[0])).concat(...D.open.map(v=>v[0]),...D.amenities.flatMap(a=>a.poly.map(v=>v[0])));
    const zs=P.flatMap(p=>p.poly.map(v=>v[1])).concat(...D.open.map(v=>v[1]),...D.amenities.flatMap(a=>a.poly.map(v=>v[1])));
    const bbox={x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)};
    bbox.cx=(bbox.x0+bbox.x1)/2;bbox.cz=(bbox.z0+bbox.z1)/2;
    layoutBBox=bbox;
    try{
      imagery=createImagery({scene,renderer,site:C.site,align:C.align,bbox,key:window.__ESRI_KEY__||'',attribution:C.imagery.attribution});
      $('#credit').textContent=C.imagery.attribution;
    }catch(e){console.warn('[imagery] unavailable, plain ground only:',e);$('#credit').hidden=true}  }
  const road=0x4a4741;D.roads.forEach(q=>slab(q,.2,0,road));slab(D.main,.2,0,0x3d3b36);
  // centre lines and road names
  const dash=(x1,z1,x2,z2)=>{const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x1,.32,z1),new THREE.Vector3(x2,.32,z2)]),new THREE.LineDashedMaterial({color:0xe8e0cc,dashSize:3,gapSize:3}));l.computeLineDistances();scene.add(l)};
  const xs=(a,b)=>P.slice(a-1,b).flatMap(p=>p.poly.map(v=>v[0])), zs=(a,b)=>P.slice(a-1,b).flatMap(p=>p.poly.map(v=>v[1]));
  const top=Math.min(...zs(1,72)), low=Math.max(...zs(1,72)), rz=low+4.5;
  const gaps=[[1,5,-1,12],[10,6,1,9],[20,16,1,9],[30,26,1,9],[40,36,1,9],[50,46,1,9],[60,56,1,12],[72,69,1,9]];
  gaps.forEach(([a,b,s,w])=>{const ids=P.slice(Math.min(a,b)-1,Math.max(a,b));const all=ids.flatMap(p=>p.poly.map(v=>v[0]));const x=s<0?Math.min(...all)-w/2:Math.max(...all)+w/2;dash(x,top+2,x,low);text(`${w} M ROAD`,x+2.4,(top+low)/2,22,3,{color:'#f2ecdd'})});
  dash(Math.min(...xs(1,72))-12,rz,Math.max(...xs(1,72))+9,rz);text('9 M ROAD',(Math.min(...xs(1,103))+Math.max(...xs(1,72)))/2,rz+2.2,26,3.2,{color:'#f2ecdd',rot:0});
  const mc=centroid(D.main);text('18 M ROAD',mc[0],mc[1],34,6,{color:'#f2ecdd',rot:Math.atan2(D.main[3][1]*-1+D.main[0][1],D.main[3][0]-D.main[0][0])});
  // plots
  P.forEach(p=>{
    const m=slab(p.poly,.5,0,0xffffff);m.userData={plot:p.n};picks.push(m);
    const o=line(p.poly,.56,0x8d8269);const xsz=p.poly.map(v=>v[0]),zz=p.poly.map(v=>v[1]);
    const w=Math.max(...xsz)-Math.min(...xsz),d=Math.max(...zz)-Math.min(...zz);
    const label=text(String(p.n)+(p.status==='Available'?'':'\n'+statusWord(p.status)),p.c[0],p.c[1],Math.min(d,7)*.95,Math.min(w,8)*.7,{y:.62,size:80});
    meshes[p.n]={m,o,label};
    if(p.rec){const c=p.c,inner=p.poly.map(([x,z])=>[c[0]+(x-c[0])*.9,c[1]+(z-c[1])*.9]);
      const sh=new THREE.Shape(p.poly.map(([x,z])=>new THREE.Vector2(x,-z)));sh.holes.push(new THREE.Path(inner.map(([x,z])=>new THREE.Vector2(x,-z))));
      const g=new THREE.ShapeGeometry(sh);g.rotateX(-Math.PI/2);const r=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0xffc247,transparent:true,side:2}));r.position.y=.58;r.userData.n=p.n;scene.add(r);glows.push(r)}
  });
  // shared spaces
  const am=(a,i)=>{const m=slab(a.poly,.35,0,0xc3ab8c);m.userData={am:i};picks.push(m);line(a.poly,.42,0x7c674b);const c=centroid(a.poly);text(`AMENITY\nSPACE ${a.id}`,c[0],c[1],18,9,{y:.5})};D.amenities.forEach(am);
  const os=slab(D.open,.35,0,0x7f8f62);os.userData={open:1};picks.push(os);const oc=centroid(D.open);text('OPEN SPACE',oc[0],oc[1],28,5,{y:.5,color:'#fbf8ef'});
  slab(D.mseb,3,0,0x8b8a85);
  // trees
  let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
  const inside=(x,z,q)=>{let c=false;for(let i=0,j=q.length-1;i<q.length;j=i++){const[a,b]=q[i],[e,f]=q[j];if((b>z)!==(f>z)&&x<(e-a)*(z-b)/(f-b)+a)c=!c}return c};
  const pts=[];const ox=D.open.map(v=>v[0]),oz=D.open.map(v=>v[1]);
  while(pts.length<55){const x=Math.min(...ox)+rnd()*(Math.max(...ox)-Math.min(...ox)),z=Math.min(...oz)+rnd()*(Math.max(...oz)-Math.min(...oz));if(inside(x,z,D.open)&&inside(x+2,z,D.open)&&inside(x-2,z,D.open)&&Math.abs(z-oc[1])>4)pts.push([x,z])}
  for(let x=Math.min(...xs(1,103));x<Math.max(...xs(1,103));x+=9)pts.push([x,top-6-rnd()*3]);
  const crown=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2,1),mat(0xffffff),pts.length),trunk=new THREE.InstancedMesh(new THREE.CylinderGeometry(.25,.35,2.4,5),mat(0x6e5a45),pts.length),o=new THREE.Object3D();
  pts.forEach(([x,z],i)=>{const k=.7+rnd()*.55;o.scale.setScalar(k);o.position.set(x,3.4*k,z);o.updateMatrix();crown.setMatrixAt(i,o.matrix);crown.setColorAt(i,new THREE.Color([0x5d7449,0x6f8552,0x4f6842,0x8a9460][i%4]));o.position.y=1.2*k;o.updateMatrix();trunk.setMatrixAt(i,o.matrix)});
  scene.add(crown,trunk);
  // street lamps
  const lp=[];for(let x=Math.min(...xs(1,103));x<Math.max(...xs(1,72));x+=22)lp.push([x,rz-4]);
  const pole=new THREE.InstancedMesh(new THREE.CylinderGeometry(.12,.12,5,5),mat(0x55524c),lp.length);lamps=new THREE.InstancedMesh(new THREE.SphereGeometry(.55,8,8),new THREE.MeshBasicMaterial(),lp.length);
  lp.forEach(([x,z],i)=>{o.scale.setScalar(1);o.position.set(x,2.5,z);o.updateMatrix();pole.setMatrixAt(i,o.matrix);o.position.y=5.2;o.updateMatrix();lamps.setMatrixAt(i,o.matrix)});scene.add(pole,lamps);
  // sample homes
  homes=new THREE.Group();const body=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),mat(0xffffff),103),roof=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),mat(0x9a6b4f),103),win=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial(),103);
  P.forEach((p,i)=>{const x=p.poly.map(v=>v[0]),z=p.poly.map(v=>v[1]),w=(Math.max(...x)-Math.min(...x))*.7,d=(Math.max(...z)-Math.min(...z))*.82,h=i%3?6.2:4;const[fx,fz]=VEC[p.front];
    const put=(mesh,sx,sy,sz,px,py,pz)=>{o.scale.set(sx,sy,sz);o.position.set(px,py,pz);o.updateMatrix();mesh.setMatrixAt(i,o.matrix)};
    put(body,w,h,d,p.c[0],h/2+.5,p.c[1]);body.setColorAt(i,new THREE.Color([0xf4efe4,0xe9dfcc,0xfbfaf6,0xddd3c2][i%4]));
    put(roof,w*1.04,.4,d*1.04,p.c[0],h+.7,p.c[1]);put(win,fx?.15:w*.5,1.4,fz?.15:d*.5,p.c[0]+fx*w/2,2.4,p.c[1]+fz*d/2)});
  homes.add(body,roof,win);homes.visible=false;homes.userData.win=win;scene.add(homes);
  controls=new MapControls(camera,renderer.domElement);controls.enableDamping=true;controls.maxPolarAngle=1.42;controls.minDistance=18;controls.maxDistance=900;controls.screenSpacePanning=false;
  controls.addEventListener('change',()=>dirty=2);controls.addEventListener('start',()=>{fly=null;stopTour()});
  let down=null,fingers=0,multi=false;const el=renderer.domElement;
  el.addEventListener('pointerdown',e=>{fingers++;if(fingers>1)multi=true;else{multi=false;down=[e.clientX,e.clientY]}});
  addEventListener('pointercancel',()=>{fingers=0;down=null});
  addEventListener('pointerup',e=>{if(!fingers)return;fingers--;if(e.target!==el||multi||!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>10)return;tap(e.clientX,e.clientY)});
  if(alignMode)setupAlign();
  setLight();resize();home(true);addEventListener('resize',()=>{resize();if(!alignMode)(sel?frame(sel):home(true))});loop();
}
function tap(x,y){
  if(alignMode)return;
  const r=new THREE.Raycaster();r.setFromCamera(new THREE.Vector2(x/innerWidth*2-1,-y/innerHeight*2+1),camera);
  const h=r.intersectObjects(picks)[0];if(!h){if(sheet.classList.contains('open'))close();return}
  const u=h.object.userData;u.plot?showPlot(u.plot):u.am!==undefined?showArea('am',u.am):showArea('open');
}
function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();dirty=2}
function setHomes(){homes.visible=homesOn;P.forEach(p=>meshes[p.n].label.visible=!homesOn);dirty=2}
function applyTimeOfDay(k){
  const top=lerpC(DAY.top,EVE.top,k), hor=lerpC(DAY.hor,EVE.hor,k);
  paintSky('#'+top.getHexString(),'#'+hor.getHexString());
  if(scene.fog)scene.fog.color.copy(hor);
  if(imagery)imagery.setTint(lerpC(DAY.tint,EVE.tint,k));
  hemi.color.copy(lerpC(0xfffaf0,0x6d6f9c,k));hemi.groundColor.copy(lerpC(0x8b8266,0x2a2420,k));hemi.intensity=2.2-.2*k;
  sun.color.copy(lerpC(0xfff1d6,0xff9a5c,k));sun.intensity=1.4+.2*k;
  sun.position.set(80-240*k,140-95*k,90);
  lamps.material.color.copy(lerpC(0xe9e4d8,0xffd58a,k));
  homes.userData.win.material.color.copy(lerpC(0x596670,0xffc870,k));
  document.body.classList.toggle('eve',k>.5);
  dirty=2;
}
function setLight(){applyTimeOfDay(evening?1:0)}
function paint(){
  if(!scene)return;const col={Available:0xe9e0c9,Booked:0xc7a27a,Sold:0x968e82};
  P.forEach(p=>{const s=sel&&sel.n===p.n,on=match(p),m=meshes[p.n];m.m.material.color.set(s?0xf0b64a:col[p.status]);if(!s&&(!on||sel))m.m.material.color.multiplyScalar(on&&sel?.55:.42);m.m.position.y=s?.25:0;m.o.material.color.set(s?0xffffff:saved.has(p.n)?0x8a2f2f:0x8d8269);m.label.position.y=s?.87:.62});
  if(!sel)$('#labels').innerHTML='';dirty=2;
}
function go(pos,target,instant){
  const p=new THREE.Vector3(...pos),t=new THREE.Vector3(...target);
  if(instant||matchMedia('(prefers-reduced-motion:reduce)').matches){camera.position.copy(p);controls.target.copy(t);controls.update();fly=null}
  else fly={p0:camera.position.clone(),t0:controls.target.clone(),p,t,s:performance.now()};dirty=2;
}
function overview(instant){
  if(sel||sheet.classList.contains('open'))close();$('#intro').classList.remove('away');
  // camera stands east, so the long side of the layout runs up a phone screen
  const wide=innerWidth>innerHeight, pts=[...P.flatMap(p=>p.poly),...D.open,...D.amenities.flatMap(a=>a.poly)];
  const dir=(wide?new THREE.Vector3(0,.82,.57):new THREE.Vector3(.62,.78,0)).normalize(), tg=new THREE.Vector3(wide?0:14,0,0);
  const cam=camera.clone(),v=new THREE.Vector3();let dist=80;
  for(;dist<1000;dist+=6){cam.position.copy(tg).addScaledVector(dir,dist);cam.lookAt(tg);cam.updateMatrixWorld();
    if(pts.every(([x,z])=>{v.set(x,0,z).project(cam);return Math.abs(v.x)<.96&&v.y<(wide?.6:.48)&&v.y>-.6}))break}
  go(tg.clone().addScaledVector(dir,dist).toArray(),tg.toArray(),instant);
}
// opening view: close and angled, so numbers are readable on a phone
function home(instant){
  if(innerWidth>innerHeight)return overview(instant);
  go([-25,105,82],[-92,0,-12],instant);
}
function frame(p){
  if(!controls||!p)return;const[cx,cz]=p.c,[fx,fz]=VEC[p.front];
  // shift the target so the plot sits in the clear area above the sheet
  let pos,tg=[cx,0,cz];
  if(view==='road')pos=[cx+fx*30,13,cz+fz*30];else if(view==='top')pos=[cx+fx*2,82,cz+fz*2];else pos=[cx+fx*40,48,cz+fz*40];
  if(innerWidth<800){const d=Math.hypot(pos[0]-cx,pos[1],pos[2]-cz),sh=d*.2;tg=[cx+fx*sh,0,cz+fz*sh];pos=[pos[0]+fx*sh,pos[1],pos[2]+fz*sh]}
  go(pos,tg);
}
function labels(){
  const box=$('#labels');if(!sel||fly){box.innerHTML='';return}
  const v=new THREE.Vector3(),h=innerHeight-(innerWidth<800?sheet.offsetHeight:0);
  box.innerHTML=sideNames(sel).map(s=>{const[dx,dz]=VEC[s.d],x=sel.poly.map(q=>q[0]),z=sel.poly.map(q=>q[1]);
    v.set(sel.c[0]+dx*((Math.max(...x)-Math.min(...x))/2+2),1,sel.c[1]+dz*((Math.max(...z)-Math.min(...z))/2+2)).project(camera);
    const px=Math.min(innerWidth-58,Math.max(58,(v.x+1)/2*innerWidth)),py=(1-v.y)/2*innerHeight;
    return py>60&&py<h-18&&v.z<1?`<div class="lbl ${s.k==='Front'?'f':''}" style="left:${px}px;top:${py}px"><b>${t('side'+s.k)}</b> ${s.to}<br>${(s.m*FT).toFixed(1)} ft</div>`:''}).join('');
}
let tour=null;
/* ---------- ?align: calibrate the imagery under the layout ---------- */
function setupAlign(){
  document.body.classList.add('aligning');
  $('#align').hidden=false;$('#aopen').hidden=false;
  controls.enabled=false;
  const el=renderer.domElement,pts=new Map();let prev=null;
  const mPerPx=()=>2*camera.position.distanceTo(controls.target)*Math.tan(camera.fov*Math.PI/360)/innerHeight;
  const ground=(dx,dy)=>{
    const dir=new THREE.Vector3();camera.getWorldDirection(dir);dir.y=0;
    if(dir.lengthSq()<1e-6)dir.set(0,0,-1);dir.normalize();
    const right=new THREE.Vector3().crossVectors(dir,new THREE.Vector3(0,1,0)).normalize();
    const k=mPerPx();
    return right.multiplyScalar(dx*k).addScaledVector(dir,-dy*k);
  };
  const snap=()=>{const a=[...pts.values()];if(a.length<2)return null;
    return{d:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y),
      ang:Math.atan2(a[1].y-a[0].y,a[1].x-a[0].x),
      cx:(a[0].x+a[1].x)/2,cy:(a[0].y+a[1].y)/2}};
  function sync(){
    const r=(id,v)=>{const e=$(id);if(e&&document.activeElement!==e)e.value=v};
    r('#ax',C.align.x.toFixed(1));r('#az',C.align.z.toFixed(1));
    r('#ar',(C.align.rot*180/Math.PI).toFixed(1));r('#as',C.align.scale.toFixed(3));
    const o=(id,t)=>{const e=$(id);if(e)e.value=t};
    o('#axv',C.align.x.toFixed(1)+' m');o('#azv',C.align.z.toFixed(1)+' m');
    o('#arv',(C.align.rot*180/Math.PI).toFixed(1)+'°');o('#asv',C.align.scale.toFixed(3)+'×');
  }
  function apply(){
    C.align.x=Math.max(-1500,Math.min(1500,C.align.x));
    C.align.z=Math.max(-1500,Math.min(1500,C.align.z));
    C.align.rot=Math.max(-1,Math.min(1,C.align.rot));
    C.align.scale=Math.max(.5,Math.min(2,C.align.scale));
    if(imagery)imagery.applyAlign();
    sync();
  }
  const zoom=f=>{const d=camera.position.clone().sub(controls.target);
    d.setLength(Math.max(18,Math.min(900,d.length()*f)));
    camera.position.copy(controls.target).add(d);dirty=2};
  el.addEventListener('pointerdown',e=>{pts.set(e.pointerId,{x:e.clientX,y:e.clientY});prev=snap();try{el.setPointerCapture(e.pointerId)}catch{}});
  el.addEventListener('pointermove',e=>{
    if(!pts.has(e.pointerId))return;
    const o=pts.get(e.pointerId),n={x:e.clientX,y:e.clientY};
    pts.set(e.pointerId,n);
    if(pts.size===1){const g=ground(n.x-o.x,n.y-o.y);C.align.x+=g.x;C.align.z+=g.z;apply()}
    else{const c=snap();
      if(c&&prev){C.align.scale*=c.d/prev.d;C.align.rot+=c.ang-prev.ang;
        const g=ground(c.cx-prev.cx,c.cy-prev.cy);
        camera.position.x+=g.x;camera.position.z+=g.z;controls.target.x+=g.x;controls.target.z+=g.z;apply()}}
    prev=snap();
  });
  const end=e=>{pts.delete(e.pointerId);prev=snap()};
  el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);
  el.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY>0?1.12:1/1.12)},{passive:false});
  const bind=(id,k,mul)=>{const e=$(id);if(e)e.addEventListener('input',()=>{C.align[k]=parseFloat(e.value)*(mul||1);apply()})};
  bind('#ax','x');bind('#az','z');bind('#ar','rot',Math.PI/180);bind('#as','scale');
  $('#azin').onclick=()=>zoom(1/1.25);$('#azout').onclick=()=>zoom(1.25);
  $('#atop').onclick=()=>{const t=controls.target.clone(),d=520;
    camera.position.set(t.x+0.6,t.y+d,t.z+0.6);camera.lookAt(t);dirty=2};
  $('#ahome').onclick=()=>{home(true)};
  $('#areset').onclick=()=>{C.align.x=0;C.align.z=0;C.align.rot=0;C.align.scale=1;apply()};
  $('#amin').onclick=()=>$('#align').classList.add('min');
  $('#aopen').onclick=()=>$('#align').classList.remove('min');
  $('#acopy').onclick=async()=>{
    const v=n=>Math.round(n*1000)/1000;
    const txt=`align:{ x:${v(C.align.x)}, z:${v(C.align.z)}, rot:${v(C.align.rot)}, scale:${v(C.align.scale)} }`;
    try{await navigator.clipboard.writeText(txt)}catch{const t=document.createElement('textarea');t.value=txt;document.body.appendChild(t);t.select();try{document.execCommand('copy')}catch{};t.remove()}
    toast('Copied — paste into src/config.js:\n'+txt);
  };
  sync();
}
function startTour(){
  close();nearby(false);touring=true;$('#bTour').setAttribute('aria-pressed','true');$('#bTour span').textContent=t('stop');$('#intro').classList.add('away');$('#chips').style.display='none';
  const oc=centroid(D.open),n=P.filter(p=>p.status==='Available').length;
  const stops=[[[230,130,90],[60,0,0],t('tour1',{n:P.length,min:num(Math.min(...P.map(p=>p.sqft))),max:num(Math.max(...P.map(p=>p.sqft)))})],
    [[oc[0]+75,45,oc[1]+55],[oc[0],0,oc[1]],t('tour2',{area:sqft(2170.419)})],
    [[60,60,95],[30,0,0],t('tour3')],
    [[-40,40,85],[-70,0,0],t('tour4')],
    [[-95,70,75],[-140,0,0],C.isDemoData?t('tour5a'):t('tour5b',{n})]];
  let i=0;const step=()=>{if(i>=stops.length){stopTour();overview();return}const[p,tt,c]=stops[i++];go(p,tt);$('#cap').textContent=c;tour=setTimeout(step,4200)};step();
}
function stopTour(){if(!touring)return;touring=false;clearTimeout(tour);fly=null;$('#cap').textContent='';$('#bTour').setAttribute('aria-pressed','false');$('#bTour span').textContent=t('tour');$('#chips').style.display=''}
let last=0;
function loop(now=0){
  requestAnimationFrame(loop);
  const dt=prevNow?Math.min(.05,(now-prevNow)/1000):.016;prevNow=now;
  if(!$('#nearby').hidden)return;
  if(fly){const k=Math.min(1,(now-fly.s)/(touring?2600:900)),e=k<.5?4*k*k*k:1-(-2*k+2)**3/2;camera.position.lerpVectors(fly.p0,fly.p,Math.max(0,e));controls.target.lerpVectors(fly.t0,fly.t,Math.max(0,e));if(k>=1)fly=null;dirty=2}
  controls.update();
  if(imagery){
    if(imagery.update(dt))dirty=2;
    if(!creditOk&&imagery.stats.loaded>0){creditOk=true;$('#credit').hidden=false}
  }
  const pulse=now-last>66&&!matchMedia('(prefers-reduced-motion:reduce)').matches;
  if(dirty<=0&&!pulse)return;
  if(pulse){last=now;const a=.65+.35*Math.sin(now/600);glows.forEach(g=>{g.material.opacity=a;g.visible=!homesOn&&match(P[g.userData.n-1])})}
  dirty--;renderer.render(scene,camera);labels();
}
(async()=>{
  try{await Promise.all([document.fonts.load('700 40px Manrope'),document.fonts.load('600 40px Fraunces')])}catch{}
  $('#sum').textContent=t('sumLine',{n:P.length,min:num(Math.min(...P.map(p=>p.sqft))),max:num(Math.max(...P.map(p=>p.sqft)))})+(C.isDemoData?t('sumSample'):'');
  try{build()}catch(e){console.error(e);$('#c').remove();$('#list').hidden=false;$('#list').innerHTML=P.map(p=>`<button>${p.n}</button>`).join('');$('#bar').style.display=$('#chips').style.display='none'}
  $('#load').remove();
  const m=location.hash.match(/plot-(\d+)/);if(m&&P[m[1]-1])showPlot(+m[1]);
})();
/* language switch: re-render whatever is on screen; pamphlet lightbox close */
addEventListener('langchange',()=>{
  $('#sum').textContent=t('sumLine',{n:P.length,min:num(Math.min(...P.map(p=>p.sqft))),max:num(Math.max(...P.map(p=>p.sqft)))})+(C.isDemoData?t('sumSample'):'');
  $('#bTour span').textContent=touring?t('stop'):t('tour');
  if(nearbyOn)nearby(true);
  else if(sheetKind){const sk=sheetKind;if(sk.type==='plot')showPlot(sk.n,true);else if(sk.type==='area')showArea(sk.kind,sk.i);else if(sk.type==='about')about()}
  if(!$('#pamph').hidden)$('#pamphImg').alt=t('pamphAlt');
});
$('#pamphClose').onclick=closePamph;
$('#pamph').addEventListener('click',e=>{if(e.target.id==='pamph')closePamph()});
addEventListener('keydown',e=>{if(e.key==='Escape')closePamph()});
