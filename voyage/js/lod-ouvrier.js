// Ouvrier : soude les sommets identiques puis calcule des versions allegees. Rien ne tourne dans la page.
import {MeshoptSimplifier as S} from '../vendor/meshopt_simplifier.module.js';
// attrs : [{a:Float32Array|Uint8Array.., k:composantes}] ; renvoie les sommets uniques et un index
function soude(attrs,n){const mots=attrs.map(({a,k})=>{const o=a.BYTES_PER_ELEMENT*k,u=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);if(o%4===0&&a.byteOffset%4===0)return {u:new Uint32Array(a.buffer,a.byteOffset,a.byteLength>>2),k:o>>2};return {u,k:o};});
 let c=1;while(c<n*1.6)c*=2;const T=new Int32Array(c).fill(-1),ix=new Uint32Array(n),un=new Uint32Array(n);let m=0;
 for(let i=0;i<n;i++){let h=2166136261;for(const {u,k} of mots)for(let j=0;j<k;j++){h^=u[i*k+j];h=Math.imul(h,16777619);h^=h>>>15;}let p=h&(c-1);for(;;){const v=T[p];if(v<0){T[p]=m;un[m]=i;ix[i]=m++;break;}const r=un[v];let e=true;for(const {u,k} of mots){for(let j=0;j<k;j++)if(u[i*k+j]!==u[r*k+j]){e=false;break;}if(!e)break;}if(e){ix[i]=v;break;}p=(p+1)&(c-1);}}
 return {ix,m,attrs:attrs.map(({a,k})=>{const b=new a.constructor(m*k);for(let i=0;i<m;i++)for(let j=0;j<k;j++)b[i*k+j]=a[un[i]*k+j];return b;})};}
onmessage=async({data:{id,pos,index,attrs}})=>{try{await S.ready;let ix=index,p=pos,neufs=null;const tr=[];
 if(!ix){const n=pos.length/3,r=soude(attrs,n);if(r.m<n*.92){ix=r.ix;neufs=r.attrs;p=r.attrs[0] instanceof Float32Array&&attrs[0].k===3?r.attrs[0]:null;if(!p){p=new Float32Array(r.m*3);for(let i=0;i<n;i++){const j=ix[i];p[j*3]=pos[i*3];p[j*3+1]=pos[i*3+1];p[j*3+2]=pos[i*3+2];}}neufs.forEach(a=>tr.push(a.buffer));}else{ix=new Uint32Array(n);for(let i=0;i<n;i++)ix[i]=i;}}
 const plein=new Uint32Array(ix),n0=plein.length,lods=[];let av=n0;
 for(const k of [.45,.18,.07,.025]){const but=Math.max(3,Math.floor(n0*k/3)*3);const [r,e]=S.simplify(plein,p,3,but,1e9,['ErrorAbsolute','Prune']);if(r.length&&r.length<av*.8){av=r.length;const out=p.length/3<65536?new Uint16Array(r):new Uint32Array(r);lods.push({ix:out,e});tr.push(out.buffer);}}
 let zero=null;if(neufs||!index){zero=p.length/3<65536?new Uint16Array(ix):new Uint32Array(ix);tr.push(zero.buffer);}
 postMessage({id,neufs,zero,lods},tr);}catch(e){postMessage({id,erreur:e.message});}};
