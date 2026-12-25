// Details selon la taille a l'ecran. La camera suit un rail connu : pour les objets repetes, on calcule une fois
// pour toutes d'ou chacun sera vu au plus pres ; pour les autres, le choix se fait a chaque image.
import * as T from 'three';
export const reglage={tol:1,px:1000,camera:null,miroir:3,ombre:.045,actif:true};
let ouvriers=null,num=0;const attente=new Map();
function demande(msg,tr){ouvriers??=Array.from({length:Math.min(2,Math.max(1,(navigator.hardwareConcurrency??4)>>2))},()=>{const w=new Worker(new URL('./lod-ouvrier.js',import.meta.url),{type:'module'});w.onmessage=({data})=>{attente.get(data.id)?.(data);attente.delete(data.id);};w.onerror=()=>{for(const f of attente.values())f({erreur:'ouvrier'});attente.clear();reglage.actif=false;};return w;});
 return new Promise(ok=>{const id=++num;msg.id=id;attente.set(id,ok);ouvriers[id%ouvriers.length].postMessage(msg,tr);});}
const nbTri=g=>(g.index?g.index.count:g.attributes.position.count)/3;
async function calcule(g){if(g.__lod!==undefined)return g.__lod;g.__lod=null;const P=g.attributes.position,n=P.count,pos=new Float32Array(n*3);for(let i=0;i<n;i++){pos[i*3]=P.getX(i);pos[i*3+1]=P.getY(i);pos[i*3+2]=P.getZ(i);}
 const noms=Object.keys(g.attributes),simple=noms.every(k=>g.attributes[k].isBufferAttribute&&!g.attributes[k].isInstancedBufferAttribute);if(!g.index&&!simple)return null;
 const msg={pos,index:g.index?new Uint32Array(g.index.array):null,attrs:g.index?null:noms.map(k=>({a:g.attributes[k].array.slice(),k:g.attributes[k].itemSize}))};
 const r=await demande(msg,[pos.buffer]);if(r.erreur){console.warn('allegement',r.erreur);return null;}
 if(r.neufs){noms.forEach((k,i)=>{const a=g.attributes[k];g.setAttribute(k,new T.BufferAttribute(r.neufs[i],a.itemSize,a.normalized));});}
 if(r.zero)g.setIndex(new T.BufferAttribute(r.zero,1));
 if(!g.boundingSphere)g.computeBoundingSphere();
 return g.__lod=r.lods.length?[{ix:g.index,e:0},...r.lods.map(l=>({ix:new T.BufferAttribute(l.ix,1),e:l.e}))]:null;}
const choisit=(L,err)=>{let j=0;while(j<L.length-1&&L[j+1].e<=err)j++;return j;};
const V=new T.Vector3();
// Erreur admise, en unites de l'objet, a cette distance
function avant(r,s,camera,g){const L=g.__lod;if(!L)return;const o=this,m=o.matrixWorld,k=o.__ech??=m.getMaxScaleOnAxis(),b=g.boundingSphere,e=camera.matrixWorld.elements;V.copy(b.center).applyMatrix4(m);const d=Math.max(.05,Math.hypot(V.x-e[12],V.y-e[13],V.z-e[14])-b.radius*k),t=reglage.tol*(camera===reglage.camera?1:reglage.miroir);g.index=L[choisit(L,t*d/(reglage.px*camera.projectionMatrix.elements[5]*k))].ix;}
function ombre(r,o,c,sc,g){const L=g.__lod;if(!L)return;const k=this.__ech??=this.matrixWorld.getMaxScaleOnAxis();g.index=L[choisit(L,reglage.ombre*(this.__eLieu??1)/k)].ix;}
// Objets repetes : un maillage par niveau de detail
function repartit(o){const D=o.__rail,L=D.L,n=D.n,tol=Math.min(reglage.tol,L[0].ix.count<900?.9:9)/reglage.px,par=L.map(()=>[]);for(let i=0;i<n;i++)par[choisit(L,D.score[i]===0?1e9:tol/(D.score[i]))].push(i);
 D.m.forEach((m,j)=>{const l=par[j],a=new Float32Array(Math.max(1,l.length)*16);l.forEach((i,q)=>a.set(D.mat.subarray(i*16,i*16+16),q*16));if(m.instanceMatrix.count!==Math.max(1,l.length)){m.dispose();m.instanceMatrix=new T.InstancedBufferAttribute(a,16);}else{m.instanceMatrix.array.set(a);m.instanceMatrix.needsUpdate=true;}
  if(D.col){const c=new Float32Array(Math.max(1,l.length)*3);l.forEach((i,q)=>c.set(D.col.subarray(i*3,i*3+3),q*3));m.instanceColor=new T.InstancedBufferAttribute(c,3);}
  m.count=l.length;m.visible=l.length>0;if(D.dense)m.userData.densite=l.length;else delete m.userData.densite;});}
const avantI=function(r,s,camera,g){const D=this.__niv;g.index=D.L[camera===reglage.camera?D.j:Math.min(D.L.length-1,D.j+1)].ix;};
const ombreI=function(r,o,c,sc,g){const D=this.__niv;g.index=D.L[Math.max(D.j,D.o)].ix;};
export function retend(scene){scene.traverse(o=>{if(o.__rail&&o.__rail.m[0]===o)repartit(o);});}
export async function allege(scene,{rail=null,echelle=1,sauf=()=>false,souffle=async()=>{}}={}){if(!reglage.actif||typeof Worker==='undefined')return;scene.updateMatrixWorld(true);const l=[];scene.traverse(o=>{if(!o.isMesh||o.isSkinnedMesh||o.isReflector||o.__lodFait||sauf(o))return;const g=o.geometry;if(!g?.attributes.position||g.isInstancedBufferGeometry||g.groups.length>1||g.morphAttributes.position||g.drawRange.count!==Infinity||g.drawRange.start)return;const n=nbTri(g);if(o.isInstancedMesh?(n<24||n*o.count<12000||!rail):n<500)return;l.push(o);});
 const geos=[...new Set(l.map(o=>o.geometry))];await Promise.all(geos.map(async g=>{await souffle();await calcule(g);}));
 const pr=[];if(rail)for(let i=0;i<=56;i++){const p=new T.Vector3(),a=new T.Vector3(),q=i/56;rail.camera(q,p,a);pr.push({p,d:a.sub(p).normalize(),cot:1/Math.tan(rail.fov(q)*Math.PI/360),cone:Math.atan(Math.tan(rail.fov(q)*Math.PI/360)*Math.hypot(1,rail.asp()))+.42});}
 const c=new T.Vector3(),mt=new T.Matrix4(),d=new T.Vector3();
 for(const o of l){const g=o.geometry,L=g.__lod;if(!L)continue;o.__lodFait=true;
  if(!o.isInstancedMesh){o.__eLieu=echelle;o.onBeforeRender=avant;if(o.castShadow)o.onBeforeShadow=ombre;continue;}
  await souffle();const n=o.count,score=new Float32Array(n);let kMax=0;const b=g.boundingSphere;for(let i=0;i<n;i++){mt.fromArray(o.instanceMatrix.array,i*16).premultiply(o.matrixWorld);const k=mt.getMaxScaleOnAxis(),r=b.radius*k;kMax=Math.max(kMax,k);c.copy(b.center).applyMatrix4(mt);let s=0;for(const x of pr){d.copy(c).sub(x.p);const D=d.length();if(D>r&&D>1e-3){const ang=Math.acos(Math.min(1,Math.max(-1,d.dot(x.d)/D)))-Math.asin(Math.min(1,r/D));if(ang>x.cone)continue;}s=Math.max(s,x.cot*k/Math.max(.05*echelle,D-r));}score[i]=s;}
  const jo=choisit(L,reglage.ombre*echelle/kMax),D={L,n,score,mat:o.instanceMatrix.array.slice(0,n*16),col:o.instanceColor?.array.slice(0,n*3)??null,dense:!!o.userData.densite,m:[o]};
  const faux=j=>{const h=new T.BufferGeometry();for(const k in g.attributes)h.setAttribute(k,g.attributes[k]);h.setIndex(L[j].ix);h.boundingSphere=g.boundingSphere;h.__lod=L;return h;};
  for(let j=1;j<L.length;j++){const m=new T.InstancedMesh(faux(j),o.material,1);m.castShadow=o.castShadow;m.receiveShadow=o.receiveShadow;m.frustumCulled=false;m.layers.mask=o.layers.mask;m.renderOrder=o.renderOrder;m.name=o.name;m.matrixAutoUpdate=o.matrixAutoUpdate;m.position.copy(o.position);m.quaternion.copy(o.quaternion);m.scale.copy(o.scale);m.matrix.copy(o.matrix);if(o.customDepthMaterial)m.customDepthMaterial=o.customDepthMaterial;m.__lodFait=true;m.__rail=D;o.parent.add(m);D.m.push(m);}
  o.geometry=faux(0);o.__rail=D;D.m.forEach((m,j)=>{m.__niv={L,j,o:jo};m.onBeforeRender=avantI;m.onBeforeShadow=ombreI;});repartit(o);}
 scene.updateMatrixWorld(true);}
