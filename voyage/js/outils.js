import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
// Outils communs aux lieux : materiaux en position monde, petites formes, voie courbe, viaduc, train articule.
export const BRUIT=`float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}\n`;
export function monde(m,couleur,emission='',cle=''){ // injecte la position monde, instances comprises
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,m.userData.u||{});
  s.vertexShader='varying vec3 vW,vWn,vO;varying vec2 vU;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  {vec4 w=vec4(position,1.);vec3 nn=normal;vec4 o=vec4(0.,0.,0.,1.);
  #ifdef USE_INSTANCING
  w=instanceMatrix*w;o=instanceMatrix*o;nn=mat3(instanceMatrix)*nn;
  #endif
  vW=(modelMatrix*w).xyz;vO=(modelMatrix*o).xyz;vWn=normalize(mat3(modelMatrix)*nn);vU=uv;}`);
  s.fragmentShader='varying vec3 vW,vWn,vO;varying vec2 vU;\n'+(m.userData.decl||'')+BRUIT+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+couleur).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+emission);};
 m.customProgramCacheKey=()=>'nancy-'+cle;return m;}
// Pierre de taille : assises, joints, taches, et projecteurs au pied des murs.
export function pierre(cle,{joint=.42,grain=1,teinte=0xd8c39c,H=.46,L=1.1,flood=0,pied=0,haut=7,rough=.82,env=.5}={}){
 return monde(new T.MeshStandardMaterial({name:'Pierre '+cle,color:teinte,roughness:rough,envMapIntensity:env}),`
 vec2 tg=length(vWn.xz)>.2?normalize(vec2(vWn.z,-vWn.x)):vec2(1.,0.);float al=dot(vW.xz,tg),ry=abs(vWn.y)>.7?dot(vW.xz,vec2(-tg.y,tg.x)):vW.y;
 float rr=ry/${H.toFixed(2)},ro=floor(rr),uu=al/${L.toFixed(2)}+.5*mod(ro,2.);float er=fwidth(rr),eu=fwidth(uu);
 float jo=(1.-smoothstep(.03,.03+er*1.5,abs(fract(rr+.5)-.5)))*(1.-smoothstep(.2,.7,er));jo=max(jo,(1.-smoothstep(.014,.014+eu*1.5,abs(fract(uu+.5)-.5)))*(1.-smoothstep(.1,.5,eu)));
 float bl=h2(vec2(ro,floor(uu)));float sal=n2(vec2(al*.7,ry*.35))*.6+n2(vec2(al*3.1,ry*1.2))*.4;
 diffuseColor.rgb*=(1.+${grain.toFixed(2)}*(.22*bl-.16))*(.80+.32*sal)*(1.-${joint.toFixed(2)}*jo);`,
 flood?`{float k=exp(-max(0.,vW.y-(${pied.toFixed(1)}))/${haut.toFixed(1)});float spot=.62+.38*cos(al*1.496);totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.60,.25)*${flood.toFixed(2)}*k*spot*(.45+.55*max(0.,-vWn.y+.4));}`:'','pierre'+cle);}
export const or_=()=>monde(new T.MeshStandardMaterial({name:'Or',color:0xe0a13a,metalness:1,roughness:.27,envMapIntensity:1.6}),'diffuseColor.rgb*=.72+.4*n2(vW.xy*6.+vW.z*4.);','totalEmissiveRadiance+=vec3(1.,.55,.16)*.055*(1.+max(0.,-vWn.y));','or');
// ---------- petites fabriques ----------
export const B=(w,h,d,x=0,y=0,z=0)=>{const g=new T.BoxGeometry(w,h,d);g.translate(x,y,z);return g;};
export const tour=(prof,seg=12)=>new T.LatheGeometry(prof.map(p=>new T.Vector2(p[0],p[1])),seg);
export const tube=(pts,r,seg,rad=5)=>new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),seg??Math.max(8,pts.length*4),r,rad,false);
export const pose=(g,x=0,y=0,z=0,ry=0,s=1)=>{const q=g.clone();if(s!==1)q.scale(s,s,s);if(ry)q.rotateY(ry);q.translate(x,y,z);return q;};
export const fond=l=>mergeGeometries(l.map(g=>{const q=g.index?g.toNonIndexed():g.clone();for(const k of Object.keys(q.attributes))if(!['position','normal','uv'].includes(k))q.deleteAttribute(k);return q;}));
export function volute(r=.5,tours=1.6,e=.03,sx=1,sy=1){const p=[];for(let i=0;i<=26;i++){const t=i/26,a=t*tours*6.283,q=r*(1-t*.86);p.push([sx*(Math.cos(a)*q-r),sy*Math.sin(a)*q,0]);}return tube(p,e,40,5);}
export function instances(scene,geo,mat,mats,{ombre=true,couche,densite=false}={}){const m=new T.InstancedMesh(geo,mat,mats.length);if(densite)m.userData.densite=mats.length;mats.forEach((q,i)=>m.setMatrixAt(i,q));m.castShadow=ombre;m.receiveShadow=true;m.frustumCulled=false;if(couche)m.layers.set(couche);scene.add(m);return m;}
export const M=(x,y,z,ry=0,sx=1,sy=sx,sz=sx)=>new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),ry),new T.Vector3(sx,sy,sz));
// Profil [r relatif, y] extrude le long de la voie
export function balaye(geo,profil,a0,a1,n=150){const p=[],u=[],ix=[];const v=new T.Vector3();for(let k=0;k<profil.length-1;k++){const [q0,q1]=[profil[k],profil[k+1]],b=p.length/3;for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;for(const q of [q0,q1]){geo.arc(geo.R+q[0],a,q[1],v);p.push(v.x,v.y,v.z);u.push(a*geo.R,q[1]);}}for(let i=0;i<n;i++){const j=b+i*2;ix.push(j,j+1,j+3,j,j+3,j+2);}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();return g;}
export const feuilleGeo=()=>{const s=new T.Shape();[[0,-.5],[.24,-.2],[.27,.08],[0,.55],[-.27,.08],[-.24,-.2]].forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));const g=new T.ShapeGeometry(s),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,-Math.abs(p.getX(i))*.4-p.getY(i)**2*.2);g.computeVertexNormals();return g;};
// Voie circulaire. ecart > 0 = cote vide (ville ou mer). dir = sens du vide par rapport au centre (+1 dehors, -1 dedans).
export function cercle(CX,CZ,R,A0,sx,dir){const g={R,A0,arc(r,a,y=0,v=new T.Vector3()){const q=R+dir*(r-R);return v.set(CX+sx*q*Math.cos(a),y,CZ+q*Math.sin(a));},ry:a=>Math.atan2(dir*sx*Math.cos(a),dir*Math.sin(a)),voie:(s,v)=>g.arc(R,A0-s/R,0,v)};return g;}
export function viaduc(scene,geo,mats,rnd,mobile,{a0=-1.25,a1=1.75,lierre=210}={}){const {R,A0,arc}=geo; // du fond de la courbe jusque derriere la camera
 // tablier, corniches, parapets, rails
 const sw=(p,m,n)=>{const q=new T.Mesh(balaye(geo,p,a0,a1,n),m);q.castShadow=q.receiveShadow=true;scene.add(q);return q;};
 sw([[-7,-.9],[4.6,-.9]],mats.ballast);sw([[4.6,-.9],[4.6,.05],[4.75,.12],[5.35,.12],[5.5,.02],[5.5,-.25],[5.75,-.4],[5.75,-.7],[5.45,-.9],[5.4,-1.6]],mats.viaduc);sw([[-7,-.9],[-7,.03],[-6.4,.03]],mats.viaduc);
 for(const c of [0,-4.6])for(const s of [-.75,.75])sw([[c+s-.036,-.9],[c+s-.036,-.545],[c+s+.036,-.545],[c+s+.036,-.9]],mats.rail,260);
 const L=13,n=Math.ceil((a1-a0)*R/L),dt=(a1-a0)/n,w=(R+5)*dt+.05,H=34,sh=new T.Shape(),pi=2.7;sh.moveTo(-w/2,-H);sh.lineTo(-w/2+pi/2,-H);sh.lineTo(-w/2+pi/2,-9);sh.absarc(0,-9,w/2-pi/2,Math.PI,0,true);sh.lineTo(w/2-pi/2,-H);sh.lineTo(w/2,-H);sh.lineTo(w/2,-1.2);sh.lineTo(-w/2,-1.2);sh.closePath();
 const g=new T.ExtrudeGeometry(sh,{depth:10.6,bevelEnabled:false,curveSegments:20}).translate(0,0,-5.2);const mats_=[];for(let i=0;i<n;i++){const a=a0+(i+.5)*dt,v=arc(R,a);mats_.push(M(v.x,0,v.z,geo.ry(a)));}
 instances(scene,g,[mats.viaduc,mats.intrados],mats_);
 // archivolte, cles et eperons
 const ar=[];const ra=w/2-pi/2;for(let k=0;k<=16;k++){const a=Math.PI*k/16;const b=B(.95,.62,.35);b.rotateZ(a);b.translate(Math.cos(a)*(ra+.42),-9+Math.sin(a)*(ra+.42),5.45);ar.push(b);}ar.push(B(1.5,H-2,1.0,-w/2,-H/2-1,5.5),B(1.5,H-2,1,w/2,-H/2-1,5.5),B(w,.4,.5,0,-1.5,5.5),B(2.0,.5,1.4,-w/2,-9,5.5),B(2.0,.5,1.4,w/2,-9,5.5));
 for(const f of ar)f.scale(1,1,1);const ag=fond(ar);
 // orientation : +z local = vers la ville (exterieur du cercle)
 instances(scene,ag,mats.viaduc,mats_);
 // traverses et garde-corps
 const tr=[],po=[];for(let s=-150;s<270;s+=.68){for(const c of [0,-4.6]){const a=A0-s/R;if(a<a0||a>a1)continue;const v=arc(R+c,a);tr.push(M(v.x,-.80,v.z,geo.ry(a)));}}instances(scene,B(.24,.14,2.6),mats.bois,tr,{ombre:false});
 for(let a=a0;a<a1;a+=1.7/R){const v=arc(R+5.05,a);po.push(M(v.x,.1,v.z,geo.ry(a)));}instances(scene,fond([B(.055,1.12,.055,0,.56,0),B(.13,.05,.13,0,.03,0),new T.SphereGeometry(.05,8,6).translate(0,1.17,0)]),mats.bronze,po);
 for(const y of [1.2,.78,.42]){const e=y===1.2?.045:.018;sw([[5.05-e,y],[5.05,y+e],[5.05+e,y],[5.05,y-e],[5.05-e,y]],mats.bronze,240);}
 // lierre qui retombe
 const fe=[],d=new T.Object3D(),co=[];const nb=mobile?lierre/3|0:lierre;for(let k=0;k<nb;k++){const a=a0+.35+rnd()*(a1-a0-.5),len=1.5+Math.pow(rnd(),1.6)*13;let aa=a,y=.0;const N=len*(mobile?7:15);for(let i=0;i<N;i++){y-=len/N;aa+=(rnd()-.5)*.0025;const v=arc(R+5.78+(y<-1.4?-.25:0)+rnd()*.28,aa+(rnd()-.5)*.006*(1+Math.abs(y)*.16));d.position.set(v.x,y,v.z);d.rotation.set(-.4+rnd()*.8,geo.ry(aa)+(rnd()-.5)*1.4,rnd()*6,'YXZ');d.scale.setScalar(.20+rnd()*.20);d.updateMatrix();fe.push(d.matrix.clone());}}
 instances(scene,feuilleGeo(),mats.lierre,fe,{ombre:false,couche:1});}
// Copie sans les donnees annexes (elles pointent vers d'autres objets), sauf le siege de chaque fenetre.
export function copie(o){const ud=[];o.traverse(n=>{ud.push([n,n.userData]);n.userData=n.userData.cible?{jeter:1}:n.userData.kind?{kind:n.userData.kind,siege:n.userData.siege}:{};});const c=o.clone();ud.forEach(([n,u])=>n.userData=u);const j=[];c.traverse(n=>{if(n.userData.jeter)j.push(n);});j.forEach(n=>n.removeFromParent());return c;}
export function trainCourbe(scene,geo,lead,coach,n){
 const train=new T.Group();scene.add(train);const v0=new T.Vector3(),v1=new T.Vector3();const vehicule=(modele,o,b1,b2)=>{const g=new T.Group(),m=copie(modele);m.position.set(0,0,0);g.add(m);g.scale.x=-1;g.userData={o,b1,b2};train.add(g);return g;};
 const tete=vehicule(lead,0,5.6,20.6);for(let i=0;i<n;i++)vehicule(coach[i%coach.length],24.05+i*22.9,3.2,19.3);
 const fenetres=[];tete.traverse(o=>{if(o.material?.name==='Marchepied'||o.name.startsWith('nez'))o.visible=false;if(o.material?.name==='Cabin window')fenetres.push(o);});
 return {train,fenetres,place(s0){for(const g of train.children){const {o,b1,b2}=g.userData;geo.voie(s0+o+b1,v0);geo.voie(s0+o+b2,v1);v1.sub(v0).normalize();g.rotation.y=Math.atan2(v1.x,v1.z);g.position.copy(v0).addScaledVector(v1,-b1);}}};}
// Trajectoire : passe par les cles, mais a vitesse reguliere et sans a-coup (le temps puis la courbe sont lisses).
export const vue={portrait:false};
function lisse(f,sigma){const n=f.length-1,r=Math.ceil(sigma*n*3),w=[];let s=0;for(let k=-r;k<=r;k++){const g=Math.exp(-.5*(k/(sigma*n))**2);w.push(g);s+=g;}const at=i=>i<0?2*f[0]-f[Math.min(n,-i)]:i>n?2*f[n]-f[Math.max(0,2*n-i)]:f[i];return f.map((_,i)=>{let v=0;for(let k=-r;k<=r;k++)v+=at(i+k)*w[k+r];return v/s;});}
export function chemin(cles,tension=.4,{regulier=.55,sigma=.07,arrondi=.022}={}){
 const mk=k=>new T.CatmullRomCurve3(cles.map(c=>new T.Vector3(...c[k])),false,'catmullrom',tension),oeil=mk(1),vise=mk(2),N=1400,P=[],A=[],dp=[0],da=[0],p=new T.Vector3(),d=new T.Vector3(),d0=new T.Vector3();
 for(let i=0;i<=N;i++){P.push(oeil.getPoint(i/N));A.push(vise.getPoint(i/N));d.copy(A[i]).sub(P[i]).normalize();if(i){dp.push(dp[i-1]+P[i].distanceTo(P[i-1]));da.push(da[i-1]+d.angleTo(d0));}d0.copy(d);}
 const S=dp.map((v,i)=>.5*v/(dp[N]||1)+.5*da[i]/(da[N]||1)),enS=t=>{const x=t*N,i=Math.min(N-1,x|0);return S[i]+(S[i+1]-S[i])*(x-i);};
 const brut=[];for(let i=0;i<=N;i++){const q=i/N;let k=0;while(k<cles.length-2&&q>cles[k+1][0])k++;const t=(k+T.MathUtils.clamp((q-cles[k][0])/(cles[k+1][0]-cles[k][0]),0,1))/(cles.length-1);brut.push(enS(t)*(1-regulier)+q*regulier);}
 const f=lisse(brut,sigma),a=f[0],b=f[N],X=[[],[],[],[],[],[]];let k=0;for(let i=0;i<=N;i++){const s=(f[i]-a)/(b-a);while(k<N-1&&S[k+1]<s)k++;const u=T.MathUtils.clamp((s-S[k])/Math.max(1e-9,S[k+1]-S[k]),0,1);p.lerpVectors(P[k],P[k+1],u);d.lerpVectors(A[k],A[k+1],u);[p.x,p.y,p.z,d.x,d.y,d.z].forEach((v,j)=>X[j].push(v));}
 const L=X.map(x=>lisse(x,arrondi));return (q,pos,aim)=>{const x=T.MathUtils.clamp(q,0,1)*N,i=Math.min(N-1,x|0),u=x-i,v=j=>L[j][i]+(L[j][i+1]-L[j][i])*u;pos.set(v(0),v(1),v(2));aim.set(v(3),v(4),v(5));};}

// Preparation en coulisses : on rend la main a chaque etape, et on attend si le visiteur defile
export const rythme={occupe:()=>false,prof:null,t:0};
export const pause=async()=>{if(rythme.prof)rythme.prof.push([Math.round(performance.now()-rythme.t),(new Error().stack.split('\n')[2]||'').replace(/.*\/js\//,'')]);await new Promise(r=>{const k=setTimeout(r,120);requestAnimationFrame(()=>{clearTimeout(k);setTimeout(r,0);});});while(rythme.occupe())await new Promise(r=>setTimeout(r,50));rythme.t=performance.now();};
// Un seul generateur de reflets pour toute la page : en recreer un par lieu recompile ses programmes et fige l'image
let reflets=null;export const pmrem=r=>reflets??=new T.PMREMGenerator(r);
