// Surroundings picture, garden surface and garden models. Positions come from the layout drawing.
import * as THREE from 'three';
import D from '../../data/layout3d.json';
const [ox,oy]=D.origin, W=(X,Y)=>[X-ox,-(Y-oy)];
// garden plan picture (2576 x 1209 reference) fitted onto the open space corners
const GW=2576,GH=1209,TL=W(-5716,-1227.5),TR=W(-5658.7,-1227.5),BR=W(-5646,-1261.6),BL=W(-5716,-1261.6);
const Q={l:v=>255-145*v,r:v=>1975+485*v};
const lerp=(a,b,t)=>a+(b-a)*t;
const world=(u,v)=>[lerp(lerp(TL[0],TR[0],u),lerp(BL[0],BR[0],u),v),lerp(lerp(TL[1],TR[1],u),lerp(BL[1],BR[1],u),v)];
export function at(px,py){const v=(py-150)/995;return world((px-Q.l(v))/(Q.r(v)-Q.l(v)),v)}
export const SPOTS=[
  {id:'temple',name:'Temple',at:at(1697,640),img:['temple','overview']},
  {id:'play',name:'Play area',at:at(1262,400),img:['play']},
  {id:'gym',name:'Open gym',at:at(1265,885),img:['gym']},
  {id:'stage',name:'Stage',at:at(920,385),img:['stage']},
  {id:'sit',name:'Sitting area',at:at(660,800),img:['sitting']},
  {id:'walls',name:'Photo walls',at:at(340,620),img:['entrance','mural','wall','pillar']}];

export function buildSurroundings(scene,D,renderer){
  const load=(k,cb)=>{const t=new THREE.TextureLoader().load(`/3d/${k}.webp`,cb);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=renderer.capabilities.getMaxAnisotropy();return t};
  const changed=()=>scene.userData.changed&&scene.userData.changed();
  /* surroundings picture, aligned on the plan's own roads: pixel = scale * metres */
  const px=X=>153+(X+6005.1)*6.105, py=Y=>840-(Y+1244.6)*7.76;
  const Xl=-6005.1-153/6.105, Xr=Xl+2576/6.105, Yt=-1244.6+840/7.76, Yb=Yt-1449/7.76;
  const [x0,z0]=W(Xl,Yt),[x1,z1]=W(Xr,Yb),w=x1-x0,h=z1-z0,N=5;
  const tg=load('ground',changed);tg.wrapS=tg.wrapT=THREE.MirroredRepeatWrapping;tg.repeat.set(N,N);tg.offset.set(-(N-1)/2,-(N-1)/2);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(w*N,h*N),new THREE.MeshLambertMaterial({map:tg}));
  ground.rotation.x=-Math.PI/2;ground.position.set((x0+x1)/2,-.3,(z0+z1)/2);scene.add(ground);
  /* garden surface */
  const nu=24,nv=14,pos=[],uv=[],ix=[];
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const u=i/nu,v=j/nv,[x,z]=world(u,v);pos.push(x,.42,z);
    const gv=150+995*v;uv.push(lerp(Q.l(v),Q.r(v),u)/GW,1-gv/GH)}
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+nu+1;ix.push(a,b,a+1,b,b+1,a+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
  const lawn=new THREE.Mesh(g.clone(),new THREE.MeshLambertMaterial({color:0x718c48}));lawn.position.y=-.04;scene.add(lawn);
  const garden=new THREE.Mesh(g,new THREE.MeshLambertMaterial({map:load('garden',changed),transparent:true,alphaTest:.1}));scene.add(garden);
  furnish(scene);
  return garden;
}

const M=c=>new THREE.MeshLambertMaterial({color:c});
function furnish(scene){
  const cache={},mat=c=>cache[c]||(cache[c]=M(c));
  const add=(geo,c,x,y,z,p=scene)=>{const m=new THREE.Mesh(geo,mat(c));m.position.set(x,y,z);p.add(m);return m};
  const box=(w,h,d,c,x,y,z,p)=>add(new THREE.BoxGeometry(w,h,d),c,x,y,z,p);
  const cyl=(a,b,h,c,x,y,z,p,n=10)=>add(new THREE.CylinderGeometry(a,b,h,n),c,x,y,z,p);
  const group=([x,z])=>{const g=new THREE.Group();g.position.set(x,.45,z);scene.add(g);return g};
  const sign=(text,w,h,bg,fg,x,y,z,ry,p)=>{const c=document.createElement('canvas');c.width=512;c.height=Math.round(512*h/w);const k=c.getContext('2d');
    k.fillStyle=bg;k.fillRect(0,0,c.width,c.height);k.fillStyle=fg;k.textAlign='center';k.textBaseline='middle';let s=c.height*.45;k.font=`700 ${s}px sans-serif`;
    const tw=k.measureText(text).width;if(tw>470){s*=470/tw;k.font=`700 ${s}px sans-serif`}k.fillText(text,256,c.height/2);
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshLambertMaterial({map:t,side:2}));m.position.set(x,y,z);m.rotation.y=ry;p.add(m)};
  // temple, door facing the entrance (west)
  const t=group(at(1697,630));
  cyl(4.6,4.8,.5,0xd9ccb4,0,.25,0,t,32);box(4.6,.4,4.6,0xe8dcc4,0,.7,0,t);
  [0,1,2].forEach(i=>box(.45,.14*(3-i),2.4,0xd8cbb2,-2.5-i*.45,.07*(3-i)+.5,0,t));
  box(3,2.7,3,0xf0e3c8,.2,2.25,0,t);box(.1,1.9,1.1,0x6a3d22,-1.35,1.85,0,t);box(.05,1.4,.7,0xd9a441,-1.42,1.6,0,t);
  [-.8,.8].forEach(z=>cyl(.16,.18,2.6,0xd9b99a,-1.5,2.2,z,t));
  box(3.8,.3,3.8,0xe2d3b5,.2,3.75,0,t);
  [[1.45,.8],[1.15,.7],[.85,.7]].reduce((y,[r,h])=>{add(new THREE.CylinderGeometry(r*.75,r,h,8),0xf3e8d2,.2,y+h/2,0,t);return y+h},3.9);
  add(new THREE.ConeGeometry(.55,1.3,8),0xf3e8d2,.2,6.75,0,t);cyl(.04,.04,1.6,0x8a6a3f,.2,8.1,0,t);box(.9,.5,.03,0xf2761c,.65,8.6,0,t);
  // stage with red stone wall, facing west across the lawn
  const s=group(at(905,385));
  box(4,.8,9,0xa8482f,0,.4,0,s);[0,1,2].forEach(i=>box(.45,.6-i*.2,9,0xb5543a,-2.2-i*.45,.3-i*.1,0,s));box(.6,4,9,0xa9472d,1.9,2.8,0,s);
  // play area
  const p=group(at(1270,390));
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>cyl(.1,.1,3.4,0xd8322a,a,1.7,b,p));box(2.2,.15,2.2,0x8a8f96,0,1.6,0,p);
  add(new THREE.ConeGeometry(1.8,1.1,4),0xd8322a,0,3.9,0,p).rotation.y=Math.PI/4;
  box(.9,.1,3,0xd8322a,0,.95,-2.3,p).rotation.x=-.55;box(3,.1,.9,0xc7ccd1,-2.3,.95,0,p).rotation.z=.55;
  cyl(1.2,1.2,.2,0xf2c029,2.8,.45,2.2,p,16);cyl(.08,.08,1,0xd8322a,2.8,.9,2.2,p);
  box(3,.12,.25,0xf2c029,-.5,.7,3,p).rotation.z=.15;
  // open gym
  const y=group(at(1265,885));
  cyl(1.3,1.5,.7,0x6d6c68,0,.35,0,y,24);
  for(let i=0;i<7;i++){const a=i/7*Math.PI*2,g=new THREE.Group();g.position.set(Math.cos(a)*3.6,0,Math.sin(a)*3.6);g.rotation.y=-a;y.add(g);
    cyl(.1,.1,1.7,0x1f6a45,0,.85,0,g);add(new THREE.TorusGeometry(.42,.05,6,18),0xe9e2cc,0,1.55,0,g).rotation.y=Math.PI/2}
  // Vitthal pillar with lamps, at the path junction
  const v=group(at(1000,620));
  box(2,.4,2,0xd9d3c6,0,.2,0,v);sign('श्री विठ्ठल',1.5,3.2,'#8a3f1f','#fff4e2',-.2,2,0,-Math.PI/2,v);box(.25,3.2,1.5,0x8a3f1f,0,2,0,v);
  cyl(.1,.1,3,0x33322e,0,5.1,0,v);box(.15,.1,2.4,0x33322e,0,6.5,0,v);
  // builder's entrance wall and the mural wall
  const e=group(at(340,620));box(.6,3,6,0xd8c6a2,0,1.6,0,e);sign('सन्मित्र डेव्हलपर्स',5.6,2,'#e4d5b5','#10279a',-.32,1.9,0,-Math.PI/2,e);
  const m=group(at(1060,185));box(7,2.6,.3,0x222222,0,1.6,0,m);sign('॥ विठ्ठल ॥',6.8,2.4,'#f5a51d','#1d1405',0,1.6,.17,0,m);
  // round sitting platforms and benches
  [[480,745],[640,735],[845,825],[930,955]].forEach(([a,b])=>{const g=group(at(a,b));cyl(1.5,1.5,.55,0x77756f,0,.27,0,g,24);cyl(.8,.8,.35,0x5b5953,0,.7,0,g,20)});
  [[1670,390],[1945,620],[1690,865]].forEach(([a,b])=>{const g=group(at(a,b));box(2.2,.2,.7,0x9a5a2c,0,.55,0,g);box(2.2,.6,.12,0x9a5a2c,0,.95,-.32,g)});
  // palms around the garden and along its paths
  const spots=[];
  for(let x=330;x<1960;x+=110)spots.push([x,185]);for(let x=170;x<2440;x+=110)spots.push([x,1125]);
  for(let i=0;i<9;i++)spots.push([1990+i*52,190+i*105]);for(let i=1;i<9;i++)if(i<3||i>5)spots.push([255-i*16,150+i*110]);
  spots.push([1420,300],[1540,230],[1690,300],[1900,380],[2000,520],[2130,640],[2060,780],[1900,930],[1600,950],[1480,880],[1420,700],[1430,480],[2200,850],[1760,1010],[470,690],[630,680],[840,800],[920,920],[600,545],[750,540],[440,545],[1250,215],[1370,880]);
  const trunk=new THREE.CylinderGeometry(.13,.2,4.6,6);trunk.translate(0,2.3,0);
  const leaf=[];for(let i=0;i<9;i++){const a=i/9*Math.PI*2,pt=(r,h,o)=>[Math.cos(a+o)*r,h,Math.sin(a+o)*r];
    const A=pt(.1,4.7,0),B=pt(1.3,5,.2),C=pt(1.3,5,-.2),E=pt(2.6,3.9,0);leaf.push(...A,...B,...C,...B,...E,...C)}
  const crown=new THREE.BufferGeometry();crown.setAttribute('position',new THREE.Float32BufferAttribute(leaf,3));crown.computeVertexNormals();
  const n=spots.length,T=new THREE.InstancedMesh(trunk,M(0x8a7356),n),C=new THREE.InstancedMesh(crown,new THREE.MeshLambertMaterial({color:0x5f8f32,side:2}),n),o=new THREE.Object3D();
  spots.forEach(([a,b],i)=>{const[x,z]=at(a,b),k=.8+((i*37)%10)/28;o.position.set(x,.45,z);o.scale.setScalar(k);o.rotation.y=i*2.4;o.updateMatrix();T.setMatrixAt(i,o.matrix);C.setMatrixAt(i,o.matrix)});
  scene.add(T,C);
  // boundary wall around the layout
  const wall=[[-6011.3,-1197.4],[-5899,-1200.3],[-5666.4,-1206.6],[-5646,-1261.6],[-6011.2,-1261.6],[-6011.3,-1197.4]].map(q=>W(...q));
  for(let i=0;i<wall.length-1;i++){const[a,b]=[wall[i],wall[i+1]],dx=b[0]-a[0],dz=b[1]-a[1];
    box(Math.hypot(dx,dz),1.1,.3,0xe6e0d2,(a[0]+b[0])/2,.55,(a[1]+b[1])/2).rotation.y=-Math.atan2(dz,dx)}
}
