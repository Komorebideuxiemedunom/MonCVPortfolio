import * as T from 'three';
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {seeded} from './materials.js';
import {grains,feuilles} from './particules.js';
import {BRUIT,monde,pierre,or_,B,tour,tube,pose,fond,volute,instances,M,feuilleGeo,cercle,viaduc,trainCourbe,chemin,vue,pause} from './outils.js';
import {personne,marcheur} from './vie.js';
// Nancy : viaduc en courbe au-dessus de la ville, place Stanislas au bord. Metres, Y en haut, sol de la place a 0.
const CX=95,CZ=-55,R=110,A0=Math.PI/6; // cercle de la voie ; A0 = position du nez de reference
const geo=cercle(CX,CZ,R,A0,-1,1),{arc,voie}=geo;
// ---------- facade : une travee ----------
function travee(){const w=4.2,st=[],ve=[],do_=[];
 const mur=new T.Shape();mur.moveTo(-w/2,0);mur.lineTo(w/2,0);mur.lineTo(w/2,15);mur.lineTo(-w/2,15);mur.closePath();
 const baie=(l,y0,y1,cintre)=>{const f=C=>{const p=new C();p.moveTo(-l/2,y0);p.lineTo(-l/2,y1);if(cintre)p.absarc(0,y1,l/2,Math.PI,0,true);else p.lineTo(l/2,y1);p.lineTo(l/2,y0);p.closePath();return p;};
  mur.holes.push(f(T.Path));const L=l+.44,cad=new T.Shape();cad.moveTo(-L/2,y0-.1);cad.lineTo(-L/2,y1);if(cintre)cad.absarc(0,y1,L/2,Math.PI,0,true);else{cad.lineTo(-L/2,y1+.22);cad.lineTo(L/2,y1+.22);}cad.lineTo(L/2,y0-.1);cad.closePath();cad.holes.push(f(T.Path));
  const g=new T.ExtrudeGeometry(cad,{depth:.14,bevelEnabled:true,bevelSize:.03,bevelThickness:.03,bevelSegments:1,curveSegments:8});st.push(g);
  const top=y1+(cintre?l/2:0);st.push(B(.34,.52,.3,0,top+.16,.14));st.push(B(l+.7,.13,.36,0,y0-.08,.16));
  const v=new T.PlaneGeometry(l,top-y0);v.translate(0,(top+y0)/2,-.32);ve.push(v);};
 baie(1.9,.9,3.55,true);baie(1.75,6.6,9.3,true);baie(1.5,11.6,13.2,false);
 st.push(new T.ExtrudeGeometry(mur,{depth:.4,bevelEnabled:false,curveSegments:8}).translate(0,0,-.4));
 for(const y of [.35,5.55,5.8])st.push(B(w,y===.35?.7:.22,y===5.8?.42:.24,0,y,.1));
 // pilastre colossal et chapiteau
 const px=-w/2;st.push(B(.62,8.2,.24,px,10.1,.12),B(.82,.35,.36,px,6.1,.16),B(.74,.16,.32,px,6.35,.14),B(.70,.12,.32,px,13.75,.14),B(.80,.42,.38,px,14.05,.17),B(.92,.12,.46,px,14.32,.2));
 for(const s of [-1,1]){const c=new T.CylinderGeometry(.13,.13,.16,10);c.rotateX(Math.PI/2);c.translate(px+s*.34,14.16,.36);st.push(c);}
 for(let i=0;i<5;i++)st.push(B(.62+.03,.05,.28,px,1.2+i*.9,.10));
 st.push(B(.66,5,.18,px,2.9,.09));
 // entablement, denticules, balustrade
 [[.35,.30,14.6],[.5,.55,14.95],[.22,.95,15.3],[.16,1.15,15.5]].forEach(([h,d,y])=>st.push(B(w,h,d,0,y,d/2-.2)));
 for(let i=0;i<9;i++)st.push(B(.2,.18,.18,-w/2+.24+i*.467,15.13,.45));
 st.push(B(w,.16,.42,0,15.72,.45),B(w,.17,.42,0,16.75,.45),B(.62,1.1,.5,px,16.25,.45));
 const ba=tour([[.07,0],[.09,.06],[.05,.14],[.115,.36],[.055,.66],[.08,.76],[.08,.84]],7);for(let i=0;i<8;i++)st.push(pose(ba,-w/2+.62+i*.43,15.82,.45));
 // balcon de fer dore
 st.push(B(2.3,.14,.7,0,6.42,.4));do_.push(B(2.3,.05,.05,0,7.35,.72),B(2.3,.04,.04,0,6.56,.72));for(let i=0;i<9;i++)do_.push(B(.025,.8,.025,-1.1+i*.275,6.95,.72));for(const s of [-1,1])for(const x of [-.55,.55])do_.push(volute(.2,1.4,.018,s,1).translate(x+s*.12,6.98,.74));
 return {st:fond(st),ve:fond(ve),do_:fond(do_)};}
const vitre=()=>monde(new T.MeshStandardMaterial({name:'Vitres de la place',color:0x0a0f18,roughness:.08,metalness:.2,envMapIntensity:1.3}),'',`
 float etage=floor(vW.y/5.);float al=h2(floor(vO.xz*.7)+etage*7.3);float on=step(.34,al);vec2 g=abs(fract(vU*vec2(2.,5.))-.5);vec2 ec=fwidth(vU*vec2(2.,5.));float cr=max(smoothstep(.455-ec.x,.475+ec.x,g.x)*(1.-smoothstep(.12,.4,ec.x)),smoothstep(.45-ec.y,.47+ec.y,g.y)*(1.-smoothstep(.12,.4,ec.y)));
 float rid=smoothstep(.30,.5,abs(vU.x-.5))*.55;totalEmissiveRadiance+=mix(vec3(.010,.016,.03),mix(vec3(1.,.42,.11),vec3(1.,.56,.21),h2(vO.xz+etage))*(.40+.75*al)*(1.-rid)*(.65+.5*(1.-vU.y)),on)*(1.-cr)+vec3(.05,.03,.012)*cr*on;`,'vitre');
function facades(scene,mats,stats){const t=travee(),bay=[],sol=[];const pl=(x,z,ry,n)=>{const c=Math.cos(ry),s=Math.sin(ry);for(let i=0;i<n;i++){const u=(i-(n-1)/2)*4.2;bay.push(M(x+u*c,0,z-u*s,ry));}sol.push([x,z,ry,n]);};
 pl(43,-108,0,13);pl(74,-62.5,-Math.PI/2,18);pl(15.7,-116,-Math.PI/2,4);
 instances(scene,t.st,mats.pierre,bay);instances(scene,t.ve,mats.vitre,bay,{ombre:false});instances(scene,t.do_,mats.or,bay,{ombre:false,couche:1});
 // toits d'ardoise, cheminees, statues et pots a feu
 const toits=[],chem=[],pots=[];
 for(const [x,z,ry,n] of sol){const L=n*4.2,D=n>10?14:12,s=new T.Shape();s.moveTo(-D/2,0);s.lineTo(-D/2+1.6,3.6);s.lineTo(0,5.2);s.lineTo(D/2-1.6,3.6);s.lineTo(D/2,0);s.closePath();const g=new T.ExtrudeGeometry(s,{depth:L,bevelEnabled:false});g.translate(0,0,-L/2);g.rotateY(Math.PI/2);g.translate(0,15.6,-D/2-.4);g.rotateY(ry);g.translate(x,0,z);toits.push(g);
  const c=Math.cos(ry),q=Math.sin(ry);for(let i=0;i<n;i+=2){const u=(i-(n-1)/2)*4.2+1;const dz=-D/2-.4+(i%4?2:-2);chem.push(M(x+u*c+dz*q,19.4,z-u*q+dz*c,ry));}
  for(let i=0;i<=n;i++){const u=(i-n/2)*4.2;pots.push([x+u*c+.45*q,16.85,z-u*q+.45*c,ry,i]);}}
 const to=new T.Mesh(fond(toits),mats.ardoise);to.castShadow=true;scene.add(to);instances(scene,fond([B(1.7,3.4,.9),B(1.9,.2,1.1,0,1.75,0),...[-.5,0,.5].map(x=>pose(new T.CylinderGeometry(.13,.16,.6,8),x,2.1,0))]),mats.brique,chem);
 const pot=fond([tour([[.0,0],[.26,0],[.26,.12],[.1,.22],[.1,.32],[.34,.62],[.38,.86],[.24,1.0],[.28,1.08],[.10,1.18],[.16,1.34],[.02,1.62]],12),B(.6,.2,.6,0,-.05,0)]);
 instances(scene,pot,mats.pierreClaire,pots.filter(p=>p[4]%2).map(p=>M(p[0],p[1],p[2],p[3],1.15)));
 return pots.filter(p=>p[4]%2===0);}
function fronton(scene,mats){ // avant-corps de l'hotel de ville : armes, horloge, fronton
 const st=[],s=new T.Shape();s.moveTo(-7,0);s.lineTo(7,0);s.lineTo(0,3.7);s.closePath();st.push(new T.ExtrudeGeometry(s,{depth:.9,bevelEnabled:true,bevelSize:.12,bevelThickness:.12,bevelSegments:2}).translate(0,16.9,-.1));st.push(B(14.6,.4,1.5,0,16.8,.3));
 const c=new T.CylinderGeometry(1.15,1.15,.35,32);c.rotateX(Math.PI/2);c.translate(0,18.35,.9);st.push(c);const a=fond(st);a.translate(43,0,-107.6);const m=new T.Mesh(a,mats.pierre);m.castShadow=true;scene.add(m);
 const or=[new T.TorusGeometry(1.05,.09,8,40).translate(0,18.35,1.12),B(.06,.75,.05,0,18.65,1.13),B(.5,.06,.05,.22,18.35,1.13)];for(const q of [-1,1]){or.push(volute(.75,1.5,.09,q,1).translate(q*2.4,18.0,1.05),volute(.45,1.4,.07,-q,-1).translate(q*1.75,17.6,1.05));}
 const o=new T.Mesh(fond(or).translate(43,0,-107.6),mats.or);scene.add(o);
 const ca=new T.Mesh(new T.CircleGeometry(1,32).translate(43,18.35,-106.52),new T.MeshBasicMaterial({color:new T.Color(1.5,1.15,.7)}));scene.add(ca);}
function cathedrale(scene,mats){const l=[],r=[],g=[];for(const s of [-1,1]){const x=s*9.5;l.push(B(8,34,8,x,17,0),B(9,.8,9,x,34.4,0),B(8.8,.6,8.8,x,20,0));
  const o=new T.CylinderGeometry(3.3,3.5,11,8);l.push(pose(o,x,40.3,0,Math.PI/8),pose(new T.CylinderGeometry(3.9,3.6,.7,8),x,46,0,Math.PI/8));for(let k=0;k<4;k++){const a=k*Math.PI/2+Math.PI/4;l.push(pose(tour([[0,0],[.5,0],[.3,.5],[.55,1.2],[.1,2.4],[0,3]],8),x+Math.cos(a)*5,34.8,Math.sin(a)*5));}
  r.push(pose(tour([[3.7,0],[3.6,1.2],[2.9,2.7],[1.6,3.7],[1.15,4.2]],16),x,46.3,0));l.push(pose(new T.CylinderGeometry(1.0,1.05,3,8),x,51.8,0));r.push(pose(tour([[1.35,0],[1.1,.8],[.3,1.5],[.1,3.6],[0,4.2]],12),x,53.2,0));
  for(let k=0;k<8;k++){const a=k*Math.PI/4;const p=new T.PlaneGeometry(1.15,5.4);p.translate(0,40.6,3.32);p.rotateY(a);p.translate(x,0,0);g.push(p);}const p=new T.PlaneGeometry(2,6);p.translate(x,27,4.05);g.push(p);}
 const s=new T.Shape();s.moveTo(-6,0);s.lineTo(6,0);s.lineTo(0,3.4);s.closePath();l.push(B(11.5,26,7,0,13,0),new T.ExtrudeGeometry(s,{depth:7,bevelEnabled:false}).translate(0,26,-3.5),B(24,22,46,0,11,-26));const pg=new T.CircleGeometry(2.2,24);pg.translate(0,20.5,3.56);g.push(pg);
 const G=new T.Group();G.add(new T.Mesh(fond(l),mats.pierreLoin),new T.Mesh(fond(r),mats.ardoise),new T.Mesh(fond(g),mats.baieLoin));G.position.set(52,-3,-175);G.scale.setScalar(1.08);scene.add(G);}
// ---------- grille de Jean Lamour ----------
function grille(){const fe=[],or=[];const montant=(x,z,h,lant)=>{fe.push(B(.62,h,.62,x,h/2,z),B(.95,.5,.95,x,.25,z));for(const y of [.55,h*.34,h*.68,h-.1])or.push(B(.76,.09,.76,x,y,z));
   for(const f of [0,1,2,3]){const a=f*Math.PI/2;for(const y of [h*.18,h*.51,h*.84]){for(const s of [-1,1])or.push(pose(volute(.13,1.3,.018,s,1),0,0,0).translate(s*.02,y,.33).rotateY(a).translate(x,0,z));}}
   or.push(pose(tour([[.0,0],[.5,0],[.55,.12],[.36,.3],[.5,.55],[.3,.66],[.0,.7]],10),x,h,z));if(!lant)or.push(pose(tour([[.0,0],[.2,.1],[.34,.5],[.2,.9],[.3,1.02],[.08,1.2],[.14,1.42],[0,1.8]],10),x,h+.6,z));};
 const arche=(x0,x1,h,crete)=>{const w=x1-x0,c=(x0+x1)/2,r=w/2-.31,y=h-r*.72;const haut=t=>y+r*.72*Math.sqrt(Math.max(0,1-t*t));
   for(const [d,e,l] of [[0,.075,fe],[.34,.045,or],[-.30,.05,or]]){const p=[];for(let i=0;i<=24;i++){const t=-1+i/12;p.push([c+t*r,haut(t*.9995)+d,0]);}l.push(tube(p,e,48,6));}
   const nb=Math.round(w/.27);for(let i=1;i<nb;i++){const t=-1+2*i/nb,xx=c+t*r,H=haut(t)-.1;fe.push(B(.045,H-.35,.045,xx,(H+.35)/2,0));if(i%2)or.push(pose(tour([[0,0],[.05,.05],[.02,.16],[0,.26]],6),xx,H*.64,0));or.push(B(.075,.05,.075,xx,2.3,0));}
   for(const yy of [.35,2.05,2.55])fe.push(B(w-.62,.07,.09,c,yy,0));
   const nv=Math.max(2,Math.round(w/1.15));for(let i=0;i<nv;i++){const xx=x0+.31+(w-.62)*(i+.5)/nv;for(const s of [-1,1]){or.push(volute(.22,1.6,.022,s,1).translate(xx+s*.03,1.2,.05),volute(.17,1.5,.02,s,-1).translate(xx+s*.03,1.0,.05));}or.push(volute(.13,1.4,.018,1,1).translate(xx+.1,2.3,.05));}
   for(let i=-3;i<=3;i++){const t=i/3.6,b=haut(t)+.36;for(const s of [-1,1])or.push(volute(.24+.10*(1-Math.abs(t)),1.6,.035,s,1).translate(c+t*r+s*.06,b+.2,0));}
   if(crete){const Y=y+r*.72+.5;or.push(new T.TorusGeometry(.62,.09,8,30).translate(c,Y+.75,0));const e=new T.CylinderGeometry(.55,.55,.14,24);e.rotateX(Math.PI/2);or.push(e.translate(c,Y+.75,0));
    for(const s of [-1,1])or.push(volute(.62,1.7,.07,s,1).translate(c+s*.75,Y+.55,0),volute(.42,1.6,.055,s,-1).translate(c+s*1.55,Y+.1,0),volute(.36,1.5,.045,-s,1).translate(c+s*.9,Y+1.45,0),volute(.5,1.5,.05,s,1).translate(c+s*2.3,Y-.35,0));
    or.push(tour([[.0,0],[.55,0],[.5,.2],[.62,.5],[.3,.62],[.12,.9],[.16,1.05],[0,1.25]],12).translate(c,Y+1.45,0));for(let k=0;k<7;k++){const a=k/7*6.283;or.push(new T.SphereGeometry(.07,8,6).translate(c+Math.cos(a)*.6,Y+2.02,Math.sin(a)*.6));}}
   else or.push(tour([[0,0],[.22,.1],[.3,.4],[.1,.6],[.16,.8],[0,1.1]],10).translate(c,y+r*.72+.55,0));};
 const X=[-9.4,-6.6,-3.5,3.5,6.6,9.4];X.forEach((x,i)=>montant(x,0,i===2||i===3?7.6:i===0||i===5?5.4:6.2,false));
 arche(-9.4,-6.6,5,false);arche(-6.6,-3.5,5.9,false);arche(-3.5,3.5,8.1,true);arche(3.5,6.6,5.9,false);arche(6.6,9.4,5,false);
 return {fe:fond(fe),or:fond(or)};}
function lampadaire(){const fe=[tour([[.0,0],[.52,0],[.52,.18],[.42,.26],[.44,.55],[.30,.70],[.34,.95],[.20,1.1],[.13,1.35],[.12,2.4],[.09,3.6],[.08,4.1]],14)],or=[tour([[.36,.70],[.40,.80],[.28,.98]],14),tour([[.14,1.32],[.24,1.42],[.14,1.56]],12),tour([[.12,2.36],[.19,2.45],[.11,2.56]],12),tour([[.08,3.9],[.24,4.08],[.10,4.22],[.2,4.34]],12)];
 for(let k=0;k<4;k++){const a=k*Math.PI/2;for(const s of [1,-1])or.push(volute(.24,1.5,.03,1,s).translate(.36,s>0?3.72:.98,0).rotateY(a));fe.push(tube([[.05,4.1,0],[.3,4.3,0],[.34,4.45,0]],.02,8,5).rotateY(a));}
 for(let k=0;k<6;k++){const a=k/6*6.283;fe.push(tube([[Math.cos(a)*.20,4.34,Math.sin(a)*.20],[Math.cos(a)*.34,5.05,Math.sin(a)*.34]],.018,4,4));}
 or.push(tour([[.38,5.04],[.42,5.1],[.24,5.3],[.13,5.36],[.18,5.5],[.05,5.62],[.09,5.72],[0,5.92]],6));const ve=new T.CylinderGeometry(.33,.19,.7,6,1,true);ve.translate(0,4.69,0);return {fe:fond(fe),or:fond(or),ve};}
function arbre(rnd){const l=[],f=[];l.push(tour([[.0,0],[.11,0],[.075,.6],[.07,1.9]],8));for(let i=0;i<9;i++){const a=i*2.4,q=.5+rnd()*.5;l.push(tube([[0,1.4+i*.06,0],[Math.cos(a)*.35*q,1.9+i*.07,Math.sin(a)*.35*q],[Math.cos(a)*.9*q,2.4+rnd()*.6,Math.sin(a)*.9*q]],.026,6,4));}
 const d=new T.Object3D(),g=feuilleGeo(),v=new T.Vector3();const N=900;for(let i=0;i<N;i++){const u=rnd()*2-1,a=rnd()*6.283,q=Math.sqrt(1-u*u),rr=.62+.38*Math.cbrt(rnd());v.set(q*Math.cos(a),u*.82,q*Math.sin(a));const bosse=1+.16*Math.sin(v.x*7+1)*Math.sin(v.y*6)*Math.sin(v.z*7+2);d.position.copy(v).multiplyScalar(1.28*rr*bosse);d.position.y+=2.72;d.lookAt(d.position.x+v.x+rnd()-.5,d.position.y+v.y+rnd()*.8,d.position.z+v.z+rnd()-.5);d.rotateZ(rnd()*6);d.scale.setScalar(.17+rnd()*.13);d.updateMatrix();f.push(g.clone().applyMatrix4(d.matrix));}
 const c=[];const bois=[B(1.15,.95,1.15,0,.5,0)];for(const x of [-1,1])for(const z of [-1,1]){bois.push(B(.13,1.15,.13,x*.55,.57,z*.55));bois.push(new T.SphereGeometry(.09,8,6).translate(x*.55,1.2,z*.55));}for(let i=-3;i<=3;i++)for(const s of [-1,1]){bois.push(B(.02,.8,.02,i*.15,.5,s*.585),B(.02,.8,.02,s*.585,.5,i*.15));}
 return {tronc:fond(l.map(q=>q.translate(0,.4,0))),feuilles:fond(f).translate(0,.4,0),bac:fond(bois)};}
// ---------- fontaine ----------
function fontaine(scene,mats,x,z,ry,fig,ech=1){const G=new T.Group();G.position.set(x,0,z);G.rotation.y=ry;G.scale.setScalar(ech);scene.add(G);const rnd=seeded(9+x|0);
 const st=[tour([[5.2,0],[5.2,.35],[5.0,.42],[4.9,.62],[5.05,.72],[5.0,.82],[4.55,.82],[4.5,.3],[0,.3]],56),tour([[0,1.0],[1.3,1.0],[2.2,1.5],[2.55,1.9],[2.6,2.02],[2.4,2.04],[2.2,1.9],[0,1.85]],40)];
 const ro=[];for(let i=0;i<34;i++){const a=rnd()*6.283,t=rnd(),q=(1-t)*1.9+.2;let g=new T.IcosahedronGeometry(.42+rnd()*.5,5);g.deleteAttribute('uv');g.deleteAttribute('normal');g=mergeVertices(g,1e-3);g.setAttribute('uv',new T.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));const p=g.attributes.position;for(let k=0;k<p.count;k++){const X=p.getX(k),Y=p.getY(k),Z=p.getZ(k),f=1+.30*Math.sin(X*7+i)*Math.sin(Y*6+i*2)*Math.sin(Z*8)+.13*Math.abs(Math.sin(X*13+Y*9+i))-.10*Math.abs(Math.sin(Z*17-Y*12+i));p.setXYZ(k,p.getX(k)*f,p.getY(k)*f*.8,p.getZ(k)*f);}g.computeVertexNormals();ro.push(g.translate(Math.cos(a)*q,.5+t*2.9,Math.sin(a)*q));}
 for(const [l,mt] of [[st,mats.marbre],[ro,mats.roche]]){const m=new T.Mesh(fond(l),mt);m.castShadow=m.receiveShadow=true;G.add(m);}
 const pose_=(n,px,py,pz,r,s,inc=0)=>{const q=new T.Mesh(fig[n],mats.marbre);q.position.set(px,py,pz);q.rotation.set(inc,r,0,'YXZ');q.scale.setScalar(s);q.castShadow=true;G.add(q);};pose_('nymphe',0,3.45,0,.2,1.55);pose_('nymphe',1.55,1.7,1.0,1.3,.95,-.16);pose_('nymphe',-1.6,1.75,.9,-1.1,.92,-.16);pose_('roi',.1,1.75,-1.7,3.1,1.0);
 const u={uT:{value:0}};const eau=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:u,vertexShader:'varying vec2 v;varying vec3 w;void main(){v=uv;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:BRUIT+`varying vec2 v;varying vec3 w;uniform float uT;void main(){float c=n2(vec2(v.x*150.,v.y*2.6+uT*2.6))*.6+n2(vec2(v.x*330.,v.y*5.+uT*4.2))*.4;float trou=smoothstep(.36,.66,n2(vec2(v.x*42.,3.))*.72+c*.4);float a=trou*(.22+.62*c*c)*(.55+.45*(1.-v.y));vec3 q=mix(vec3(.36,.43,.52),vec3(1.5,1.02,.58),smoothstep(.45,.9,c));gl_FragColor=vec4(q,a*.85);}`});
 const nappe=(r0,y0,r1,y1)=>{const p=[];for(let i=0;i<=8;i++){const t=i/8;p.push([r0+(r1-r0)*Math.sqrt(t),y0+(y1-y0)*t*t]);}return tour(p,72);};
 for(const g of [nappe(2.58,2.0,3.25,.62),nappe(.75,3.5,2.0,1.95)]){const q=new T.Mesh(g,eau);q.renderOrder=5;G.add(q);}
 const bassin=new T.Mesh(new T.CircleGeometry(4.55,48),new T.ShaderMaterial({uniforms:u,vertexShader:'varying vec2 v;varying vec3 w;void main(){v=position.xy;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:BRUIT+`varying vec2 v;varying vec3 w;uniform float uT;void main(){float r=length(v);float o=sin(r*13.-uT*7.+n2(v*3.)*3.)*.5+n2(v*7.+uT*1.6)*.7;vec3 V=normalize(cameraPosition-w);float f=.08+.9*pow(1.-max(V.y,0.),3.);vec3 c=mix(vec3(.006,.014,.022),vec3(.10,.10,.13),f)+vec3(1.,.55,.2)*smoothstep(.75,1.15,o)*.55*f+vec3(.8,.62,.42)*smoothstep(.45,.0,abs(r-3.2))*n2(v*16.-uT*3.)*.35;gl_FragColor=vec4(c,1.);}`}));bassin.rotation.x=-Math.PI/2;bassin.position.y=.62;G.add(bassin);
 // gouttelettes
 const N=520,p=new Float32Array(N*3),s=new Float32Array(N*2);for(let i=0;i<N;i++){const a=rnd()*6.283;p.set([Math.cos(a),0,Math.sin(a)],i*3);s[i*2]=rnd();s[i*2+1]=rnd();}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('s',new T.BufferAttribute(s,2));
 const gt=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:u,vertexShader:'attribute vec2 s;uniform float uT;varying float a;void main(){float t=fract(s.x+uT*(.8+s.y*.5));float r=3.15+t*(.25+s.y*.8);vec3 p=vec3(position.x*r,.65+(1.2+s.y*1.4)*t*(1.-t)*2.,position.z*r);a=(1.-t);vec4 m=modelViewMatrix*vec4(p,1.);gl_PointSize=min(5.,(14.+s.y*16.)/-m.z);gl_Position=projectionMatrix*m;}',fragmentShader:'varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,.8,.55,a*.35*smoothstep(.5,.1,d));}'}));gt.frustumCulled=false;G.add(gt);return u;}
// ---------- ville basse ----------
function ville(scene,mats,mobile){const rnd=seeded(77),corps=[],toits=[],hip=[],chem=[],arbres=[];const relief=(x,z)=>{const d=Math.hypot(x-CX,z-CZ);return -31+Math.max(0,d-260)*.085+7*Math.sin(x*.013+1)*Math.sin(z*.011)+Math.max(0,d-420)*.05*(1+Math.sin(x*.009+z*.006));};
 const pas=mobile?19:14.5;for(let i=-34;i<30;i++)for(let j=-26;j<12;j++){const rot=.32;const u=i*pas,w=j*pas*1.12;let x=u*Math.cos(rot)-w*Math.sin(rot)-90+(rnd()-.5)*3,z=u*Math.sin(rot)+w*Math.cos(rot)-60+(rnd()-.5)*3;const d=Math.hypot(x-CX,z-CZ);if(d<136||d>520||x>230)continue;if(z>75)continue;const y=relief(x,z);
  if((i%7===0||j%6===0)&&rnd()<.75){for(let k=0;k<3;k++)arbres.push(M(x+rnd()*9-4,y+2.6+rnd()*2,z+rnd()*9-4,rnd()*6,2.6+rnd()*2.6));continue;}
  const L=9+rnd()*6,D=8+rnd()*3,H=6.5+rnd()*6,ry=-rot+(rnd()<.5?0:Math.PI/2)+(rnd()-.5)*.12;corps.push(M(x,y+H/2-3,z,ry,L,H+6,D));(rnd()<.55?toits:hip).push(M(x,y+H,z,ry,L+.7,3.2+rnd()*2.4,D+.8));
  const n=1+(rnd()*3|0);for(let k=0;k<n;k++){const o=(rnd()-.5)*L*.8,q=(rnd()-.5)*2;chem.push(M(x+o*Math.cos(ry)+q*Math.sin(ry),y+H+2.6+rnd()*1.6,z-o*Math.sin(ry)+q*Math.cos(ry),ry,1,1,1));}}
 const s=new T.Shape();s.moveTo(-.5,0);s.lineTo(-.5,.02);s.lineTo(-.36,.62);s.lineTo(0,1);s.lineTo(.36,.62);s.lineTo(.5,.02);s.lineTo(.5,0);s.closePath();const toit=new T.ExtrudeGeometry(s,{depth:1,bevelEnabled:false}).translate(0,0,-.5).rotateY(Math.PI/2);
 const h=new T.BufferGeometry();{const P=[[-.5,0,-.5],[.5,0,-.5],[.5,0,.5],[-.5,0,.5],[-.24,1,0],[.24,1,0]],F=[[3,2,5],[3,5,4],[1,0,4],[1,4,5],[2,1,5],[0,3,4]],q=[];F.forEach(f=>f.forEach(i=>q.push(...P[i])));h.setAttribute('position',new T.Float32BufferAttribute(q,3));h.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(q.length/3*2),2));h.computeVertexNormals();}
 const opt={ombre:false};instances(scene,new T.BoxGeometry(1,1,1),mats.maison,corps,opt);instances(scene,toit,mats.tuile,toits,opt);instances(scene,h,mats.tuile,hip,opt);
 instances(scene,fond([B(1.1,2.6,.8),B(1.25,.18,.95,0,1.3,0),pose(new T.CylinderGeometry(.12,.14,.55,6),-.3,1.6,0),pose(new T.CylinderGeometry(.12,.14,.55,6),.3,1.6,0)]),mats.cheminee,chem,opt);
 // lucarnes eclairees
 const luc=[];for(const m of toits)if(rnd()<.6){const p=new T.Vector3(),q=new T.Quaternion(),e=new T.Vector3();m.decompose(p,q,e);for(const k of [-.25,.25]){const v=new T.Vector3(k*e.x,e.y*.30,e.z*.43).applyQuaternion(q).add(p);luc.push(new T.Matrix4().compose(v,q,new T.Vector3(1,1,1)));}}
 const lg=new T.Shape();lg.moveTo(-.65,0);lg.lineTo(.65,0);lg.lineTo(.65,1.2);lg.lineTo(0,1.75);lg.lineTo(-.65,1.2);lg.closePath();instances(scene,new T.ExtrudeGeometry(lg,{depth:1.4,bevelEnabled:false}).translate(0,0,-1),mats.lucarne,luc,opt);
 const boule=[];for(const [x,y,z,r] of [[0,0,0,.62],[.4,-.1,.1,.42],[-.35,.05,.2,.45],[.05,.3,-.3,.42],[-.1,-.15,-.4,.42]]){const g=new T.IcosahedronGeometry(r,2),p=g.attributes.position;for(let i=0;i<p.count;i++){const f=1+.16*Math.sin(p.getX(i)*17)*Math.sin(p.getY(i)*15+1)*Math.sin(p.getZ(i)*16+2);p.setXYZ(i,p.getX(i)*f,p.getY(i)*f,p.getZ(i)*f);}g.computeVertexNormals();boule.push(g.translate(x,y,z));}const bg=fond(boule);
 // coteau boise sous la place et derriere les palais
 for(let i=0;i<420;i++){const a=A0+.9-rnd()*4.3,r=R+13+rnd()*17;const v=arc(r,a);arbres.push(M(v.x,-28+rnd()*5-(r-R-13)*.1,v.z,rnd()*6,4+rnd()*3.4));}
 for(let i=0;i<150;i++){const x=-6+rnd()*125,z=-132-rnd()*26;if(Math.abs(x-52)<24&&z<-145)continue;arbres.push(M(x,2+rnd()*4,z,rnd()*6,5+rnd()*4));}
 instances(scene,bg,mats.feuillage,arbres,opt);
 // sol et collines
 const n=mobile?70:120,g=new T.PlaneGeometry(2600,2600,n,n);g.rotateX(-Math.PI/2);g.translate(-100,0,-100);const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),d=Math.hypot(x-CX,z-CZ);p.setY(i,relief(x,z)-1+Math.max(0,d-520)*.055*(1.1+Math.sin(x*.004+1.)*Math.cos(z*.005)));}g.computeVertexNormals();scene.add(new T.Mesh(g,mats.terrain));
 // lumieres lointaines
 const N=mobile?900:2600,q=new Float32Array(N*3),e=new Float32Array(N);for(let i=0;i<N;i++){const a=2.2+rnd()*3.6,d=260+Math.pow(rnd(),1.4)*620,x=CX+Math.cos(a)*d,z=CZ+Math.sin(a)*d*.9;q.set([x,relief(x,z)+3+rnd()*6+Math.max(0,d-520)*.055*(1.1+Math.sin(x*.004+1.)*Math.cos(z*.005)),z],i*3);e[i]=rnd();}
 const pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(q,3));pg.setAttribute('e',new T.BufferAttribute(e,1));const u={uT:{value:0}};const pts=new T.Points(pg,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:u,vertexShader:'attribute float e;uniform float uT;varying float a;void main(){vec4 m=modelViewMatrix*vec4(position,1.);a=(.35+.65*e)*(.85+.15*sin(uT*2.+e*60.));gl_PointSize=1.1+e*e*e*2.4;gl_Position=projectionMatrix*m;}',fragmentShader:'varying float a;void main(){gl_FragColor=vec4(vec3(1.,.50,.18)*1.1,a*smoothstep(.5,.15,length(gl_PointCoord-.5)));}'}));pts.frustumCulled=false;scene.add(pts);return u;}
export const BROUILLARD_NANCY=`uniform sampler2D tDiffuse,tDepth;uniform mat4 inverseProjection,cameraWorld;uniform vec3 cameraPositionWorld,uSoleil;uniform float time,flou;uniform vec2 resolution;varying vec2 vUv;
 float hash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+1.),f.x),f.y),f.z);}
 void main(){float depth=texture2D(tDepth,vUv).x;vec4 view=inverseProjection*vec4(vUv*2.-1.,depth*2.-1.,1.);view/=view.w;vec3 world=(cameraWorld*view).xyz,ray=world-cameraPositionWorld;float dist=length(ray);vec3 dir=ray/max(dist,.001);
 vec3 col=texture2D(tDiffuse,vUv).rgb;if(!(dot(col,vec3(1.))<1e4&&dot(col,vec3(1.))>=0.))col=vec3(0.);
 float vd=-view.z;float coc=(clamp((5.0-vd)*2.6,0.,9.)+min(flou,max(0.,vd-60.)*.012))*resolution.y/1080.;float jit=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 if(coc>.3){vec3 b=col;float w=1.;for(int i=0;i<20;i++){float a=float(i)*2.39996+jit;float rr=sqrt((float(i)+.5)/20.)*coc;vec3 t=texture2D(tDiffuse,vUv+vec2(cos(a),sin(a))*rr/resolution).rgb;t=min(t,vec3(6.));float k=1.+dot(t,vec3(.6));b+=t*k;w+=k;}col=b/w;}
 // brume froide sur la ville basse, voile dore cote place
 float fin=min(dist,900.);float trans=1.;vec3 sc=vec3(0.);float prev=0.;for(int i=0;i<16;i++){float f=(float(i)+1.)/16.;float nx=fin*f*f;float st=nx-prev;vec3 p=cameraPositionWorld+dir*(prev+jit*st);prev=nx;float bas=exp(-max(0.,p.y+30.)*.075)*.0042;float m=noise(p*vec3(.018,.05,.018)+vec3(time*.02,0.,time*.01));float place=smoothstep(116.,96.,length(p.xz-vec2(95.,-55.)))*exp(-max(0.,p.y)*.16)*.0055*step(-1.,p.y);float den=bas*(.3+1.3*m)+place*(.4+m)+.00016;vec3 c=mix(vec3(.040,.060,.115),vec3(.95,.52,.20)*.62,place/(den+1e-5)*.9);float a=1.-exp(-den*st);sc+=c*a*trans;trans*=1.-a;}
 col=col*trans+sc;
 // rayons rasants venus du haut a droite
 float al=max(0.,dot(dir,uSoleil));vec3 tx=normalize(cross(uSoleil,vec3(0.,1.,0.))),ty=cross(tx,uSoleil);float an=atan(dot(dir,ty),dot(dir,tx));float raie=noise(vec3(an*11.,time*.05,1.))*.6+noise(vec3(an*27.,time*.08,4.))*.4;float ry=pow(al,7.)*smoothstep(.38,.78,raie)*smoothstep(8.,70.,dist);col+=vec3(1.,.58,.22)*(ry*.115+pow(al,14.)*.06);
 gl_FragColor=vec4(col,1.);}`;
export async function construitNancy({renderer,camera,gltf,env,materials,lead,coach,modeles,aplati,mobile}){
 const scene=new T.Scene();scene.background=new T.Color(0x0a1530);scene.environment=env;scene.environmentIntensity=.34;const rnd=seeded(5);
 const [roi,nymphe]=(await Promise.all(['roi','nymphe'].map(n=>gltf.loadAsync(`./assets/p-${n}.glb`)))).map(g=>{let q;aplati(g.scene).traverse(o=>{if(o.isMesh)q=o.geometry;});q.deleteAttribute('color');q.setAttribute('uv',new T.BufferAttribute(new Float32Array(q.attributes.position.count*2),2));return q;});const fig={roi,nymphe};
 const std=(c,r=.85,o={})=>new T.MeshStandardMaterial({color:c,roughness:r,...o});
 const lumLoin=(prob,force)=>`{vec2 g=vec2(dot(vW.xz,normalize(vec2(vWn.z,-vWn.x)+1e-4))/2.5,(vW.y+31.)/3.1);vec2 f=fract(g)-.5;float d=max(abs(f.x)/.20,abs(f.y)/.30);float e=max(fwidth(g.x),fwidth(g.y))*3.;float o=1.-smoothstep(1.-e,1.+e,d);float k=h2(floor(g)+floor(vO.xz));float mur=step(abs(vWn.y),.3);diffuseColor.rgb*=1.-.55*o*mur;totalEmissiveRadiance+=vec3(1.,.52,.18)*o*mur*step(${(1-prob).toFixed(2)},k)*${force.toFixed(1)}*(.5+k);}`;
 const mats={pierre:pierre('palais',{teinte:0xeed9b0,joint:.16,grain:.35,H:.62,L:1.7,flood:1.15,haut:10}),pierreClaire:std(0xe2cfa9,.7,{emissive:0x6b3c14,emissiveIntensity:.18}),pierreLoin:pierre('loin',{teinte:0xc9b28a,H:.9,L:2,flood:.55,pied:-3,haut:26}),marbre:monde(new T.MeshPhysicalMaterial({name:'Marbre',color:0xe6dcc9,roughness:.42,clearcoat:.35,clearcoatRoughness:.3}),'diffuseColor.rgb*=.70+.45*n2(vW.xy*3.+vW.z*2.);diffuseColor.rgb*=.75+.25*smoothstep(-.4,.5,vWn.y);','totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.6,.28)*.16*max(0.,.6-vWn.y);','marbre'),
  roche:monde(std(0x8c8172,.55),'float ro=n2(vW.xy*5.+vW.z*3.)*.6+n2(vW.zy*13.)*.4;diffuseColor.rgb*=.35+.9*ro;','','roche'),socle:pierre('socle',{teinte:0xd9c6a2,joint:.12,grain:.3,H:.8,L:1.6,flood:.16,haut:4}),
  viaduc:pierre('viaduc',{teinte:0xa3957c,H:.55,L:1.25,rough:.9}),intrados:pierre('intrados',{teinte:0xb09a74,H:.55,L:1.25,flood:2.3,pied:-30,haut:15}),
  vitre:vitre(),or:or_(),fer:std(0x0b0d0f,.38,{metalness:.7}),ardoise:monde(std(0x2b3440,.46),'float r=vW.y/.28;diffuseColor.rgb*=.72+.5*h2(vec2(floor(r),floor((vW.x+vW.z)/.3+.5*mod(floor(r),2.))));','','ardoise'),brique:std(0x9a7a5c,.9),
  bronze:std(0x7a4f24,.32,{metalness:.9}),rail:std(0x8a8f96,.24,{metalness:.95}),ballast:std(0x3a3a40,.95),bois:std(0x2b2119,.95),
  maison:monde(std(0x8d8069,.95),'diffuseColor.rgb*=.22+.20*h2(floor(vO.xz));'+lumLoin(.17,1.35),'','maison'),tuile:monde(std(0xffffff,.75),'float t=h2(floor(vO.xz*1.3));diffuseColor.rgb=mix(vec3(.030,.040,.058),vec3(.070,.030,.024),step(.80,t))*(.7+.6*h2(vec2(floor(vW.y*3.2),floor(vO.x))))*(.8+.4*n2(vW.xz*.9));','','tuile'),
  cheminee:std(0x4a3a31,.95),lucarne:monde(std(0x39352f,.9),'',`{float o=step(.6,vWn.y*0.+abs(dot(vWn,normalize(vec3(vWn.x,0.,vWn.z)+1e-4))))*step(length(vec2(vU.x*1.6,(vU.y-.62)*1.2)),.48);totalEmissiveRadiance+=vec3(1.,.5,.17)*o*step(.45,h2(floor(vO.xz*2.)))*1.5;}`,'lucarne'),
  feuillage:monde(std(0x1a2a14,.95),'diffuseColor.rgb*=.35+.9*n2(vW.xz*1.3+vW.y)*smoothstep(-.6,.8,vWn.y)+.15;','','feuillage'),terrain:std(0x0b1016,1),
  baieLoin:new T.MeshBasicMaterial({color:new T.Color(1.15,.62,.24)}),bac:std(0x1d3b22,.55),ecorce:std(0x33261b,.9)};
 const feuille=(c,cle)=>{const m=monde(new T.MeshPhysicalMaterial({color:c,roughness:.45,side:T.DoubleSide,sheen:.3}),'diffuseColor.rgb*=.55+.9*h2(floor(vW.xz*9.)+floor(vW.y*9.));','totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.72,.25)*.20*(.5+.5*n2(vW.xy*2.));',cle);return m;};mats.lierre=feuille(0x3c5a20,'lierre');mats.feuilles=feuille(0x5d7f24,'feuilles');
 // Ciel de fin de jour
 const soleil=new T.Vector3(.70,.46,-.55).normalize();const ciel=new T.Mesh(new T.SphereGeometry(1500,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{uT:{value:0},s:{value:soleil}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:BRUIT+`varying vec3 d;uniform float uT;uniform vec3 s;void main(){vec3 v=normalize(d);vec2 q=v.xz/(abs(v.y)+.16)*1.1+uT*.004;float f=0.,a=.5;for(int i=0;i<5;i++){f+=n2(q)*a;q=q*2.1+7.3;a*=.5;}float h=max(v.y,0.);vec3 c=mix(vec3(.050,.066,.135),vec3(.010,.020,.062),smoothstep(0.,.5,h));c+=vec3(.26,.11,.045)*exp(-h*7.)*smoothstep(-.35,.9,dot(normalize(v.xz),normalize(s.xz)))*.55;c+=mix(vec3(.018,.024,.042),vec3(.40,.19,.08),pow(max(0.,dot(v,s)),3.))*smoothstep(.46,.78,f)*.8;gl_FragColor=vec4(c,1.);}`}));ciel.frustumCulled=false;ciel.renderOrder=-20;scene.add(ciel);
 // Lumieres
 scene.add(new T.HemisphereLight(0x6d8fd0,0x2a2118,.42));const cle=new T.DirectionalLight(0xffb469,3.1);cle.position.set(CX-40+110,78,CZ+62);cle.target.position.set(38,0,-50);cle.castShadow=true;cle.shadow.mapSize.setScalar(mobile?1024:3072);Object.assign(cle.shadow.camera,{left:-95,right:95,top:70,bottom:-70,near:10,far:320});cle.shadow.bias=-.0004;cle.shadow.normalBias=.08;scene.add(cle,cle.target);
 const bleu=new T.DirectionalLight(0x5f86d8,.55);bleu.position.set(-80,60,40);scene.add(bleu);
 // Sol mouille de la place : dalles claires, croix sombre
 const forme=new T.Shape();{const a0=-.62,a1=1.62;for(let i=0;i<=60;i++){const v=arc(R-6.4,a0+(a1-a0)*i/60);i?forme.lineTo(v.x,-v.z):forme.moveTo(v.x,-v.z);}forme.lineTo(150,-60);forme.lineTo(150,150);forme.closePath();}
 const solGeo=new T.ShapeGeometry(forme);const solM=new T.MeshPhysicalMaterial({name:'Dalles',color:0xffffff,roughness:.5,clearcoat:.5,clearcoatRoughness:.2,envMapIntensity:.8});
 monde(solM,`vec2 q=(vW.xz-vec2(45.,-62.));vec2 dq=vec2(q.x+q.y,q.x-q.y)*.7071;float croix=smoothstep(3.1,3.,min(abs(dq.x),abs(dq.y)));vec2 t=vW.xz/vec2(1.5,.9);t.x+=.5*mod(floor(t.y),2.);vec2 e=fwidth(t);vec2 j=abs(fract(t)-.5);float jo=max(smoothstep(.475-e.x,.485+e.x,j.x),smoothstep(.465-e.y,.48+e.y,j.y))*(1.-smoothstep(.1,.5,max(e.x,e.y)));float b=h2(floor(t));vec3 c=mix(vec3(.30,.255,.19),vec3(.095,.09,.09),croix)*(.75+.4*b)*(.8+.35*n2(vW.xz*.6));diffuseColor.rgb=c*(1.-.6*jo);`,'','dalles');
 const sol=new T.Mesh(solGeo,solM);sol.rotation.x=-Math.PI/2;sol.receiveShadow=true;scene.add(sol);
 const refl=new Reflector(solGeo,{textureWidth:mobile?384:1024,textureHeight:mobile?256:640,clipBias:.003,multisample:0,shader:{uniforms:T.UniformsUtils.clone(Reflector.ReflectorShader.uniforms),vertexShader:'uniform mat4 textureMatrix;varying vec4 q;varying vec3 w;void main(){q=textureMatrix*vec4(position,1.);w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:BRUIT+`uniform sampler2D tDiffuse;varying vec4 q;varying vec3 w;void main(){float pool=smoothstep(.40,.60,n2(w.xz*.33)*.7+n2(w.xz*1.4)*.3);vec2 t=w.xz/vec2(1.5,.9);t.x+=.5*mod(floor(t.y),2.);float inc=h2(floor(t))-.5;vec3 V=normalize(cameraPosition-w);float f=.07+.93*pow(1.-max(V.y,0.),3.);vec2 uv=q.xy/q.w+vec2(inc*.004,inc*.012)*(1.-pool);float sp=mix(.045,.006,pool);float jit=h2(gl_FragCoord.xy)-.5;vec3 c=vec3(0.);float s=0.;for(int i=0;i<15;i++){float k=(float(i)+jit*.7-7.)/7.;float g=exp(-k*k*2.);c+=min(texture2D(tDiffuse,uv+vec2(k*sp*.08,k*sp)).rgb,vec3(2.4))*g;s+=g;}gl_FragColor=vec4(c/s,clamp(f*mix(.6,1.,pool),0.,.92));}`}});
 refl.rotation.x=-Math.PI/2;refl.position.y=.014;refl.material.transparent=true;refl.material.depthWrite=false;refl.renderOrder=2;scene.add(refl);
 // Architecture
 viaduc(scene,geo,mats,rnd,mobile);await pause();const pots=facades(scene,mats);await pause();fronton(scene,mats);cathedrale(scene,mats);await pause();const uVille=ville(scene,mats,mobile);
 {const l=pots.map((p,i)=>M(p[0],p[1],p[2],p[3],1.35));instances(scene,nymphe,mats.marbre,l.filter((_,i)=>i%2),{ombre:false});instances(scene,roi,mats.marbre,l.filter((_,i)=>!(i%2)),{ombre:false});}
 await pause();const gr=grille(),grilles=[M(33,0,-27,-.62,1.12),M(8.5,0,-104,.42,1.12),M(68,0,-14,-.95,1)];instances(scene,gr.fe,mats.fer,grilles);instances(scene,gr.or,mats.or,grilles);
 await pause();const uF=[fontaine(scene,mats,29.2,-21.6,-.62,fig,.86)];await pause();if(!mobile)uF.push(fontaine(scene,mats,11.2,-97.8,.42,fig,.8));
 // Stanislas, au centre, le doigt pointe
 {const pd=fond([B(5.4,.4,5.4,0,.2,0),B(4.4,.4,4.4,0,.6,0),B(2.7,.5,2.7,0,1.05,0),B(2.2,3.0,2.2,0,2.8,0),B(2.7,.25,2.7,0,4.4,0),B(2.4,.2,2.4,0,4.6,0),B(2.45,.18,2.45,0,1.4,0),B(2.4,.14,2.4,0,4.18,0),...[0,1,2,3].flatMap(k=>[B(1.5,1.9,.08,0,2.8,1.12),B(1.2,1.6,.08,0,2.8,1.16)].map(g=>g.rotateY(k*Math.PI/2)))]);const p=new T.Mesh(pd,mats.socle);p.position.set(45,0,-62);p.castShadow=p.receiveShadow=true;scene.add(p);const s=new T.Mesh(roi,std(0x7d7a5c,.5,{metalness:.35,envMapIntensity:1.3}));s.position.set(45,4.7,-62);s.scale.setScalar(2.1);s.rotation.y=-.5;s.castShadow=true;scene.add(s);const l=new T.PointLight(0xffb062,60,16,2);l.position.set(41,3.2,-53);scene.add(l);}
 // Lampadaires, bornes, arbres en caisse
 const la=lampadaire(),pl=[];for(const a of [.42,.28,.13,-.02,-.17,-.32])pl.push(arc(R-13.5,a));for(const [x,z] of [[27.5,-58],[57,-52],[33,-74],[57,-74],[24,-90],[43,-97],[62,-90]])pl.push(new T.Vector3(x,0,z));const lm=pl.map((v,i)=>M(v.x,0,v.z,i*.7,1.08));
 instances(scene,la.fe,mats.fer,lm);instances(scene,la.or,mats.or,lm);const verres=[],lumieres=[];pl.forEach((v,i)=>{const m=new T.Mesh(la.ve,new T.MeshPhysicalMaterial({color:0xffd18a,emissive:0xff9a3c,emissiveIntensity:2.2,transparent:true,opacity:.6,roughness:.25,side:T.DoubleSide}));m.position.copy(v);m.scale.setScalar(1.08);m.userData.kind='lantern';m.userData.centre=new T.Vector3(0,4.69,0);scene.add(m);verres.push(m);if(i<4){const l=new T.PointLight(0xffa550,mobile?26:34,22,2);l.position.set(v.x,5.1,v.z);scene.add(l);lumieres.push(l);m.userData.light=l;}});
 const fo=new T.PointLight(0xffb66a,46,20,2);fo.position.set(24.5,2.6,-17.5);scene.add(fo);
 const bo=[];for(let a=-.45;a<.8;a+=3.1/R){const v=arc(R-8.2,a);bo.push(M(v.x,0,v.z));}instances(scene,tour([[0,0],[.15,0],[.15,.12],[.09,.18],[.085,.72],[.13,.78],[.12,.9],[.05,.98],[0,1.02]],10),mats.fer,bo);
 const ab=arbre(rnd),at=[];for(const a of [.35,.205,.055,-.095,-.245])at.push(arc(R-15.5,a));at.push(new T.Vector3(66,0,-46),new T.Vector3(66,0,-34),new T.Vector3(66,0,-78),new T.Vector3(66,0,-90));const am=at.map((v,i)=>M(v.x,0,v.z,i*1.9,1.45+.2*(i%3)));instances(scene,ab.tronc,mats.ecorce,am);instances(scene,ab.bac,mats.bac,am);instances(scene,ab.feuilles,mats.feuilles,am);
 // Premier plan : pilier de balustrade, pot a feu et volutes dorees
 {const g=new T.Group();g.position.set(2.2,3.1,10.7);g.rotation.y=.35;const s=new T.Mesh(fond([B(1.7,9,1.7,0,-4.4,0),B(2.1,.25,2.1,0,.2,0),B(1.9,.2,1.9,0,0,0),tour(new T.SplineCurve([[.6,.3],[.6,.42],[.30,.55],[.20,.72],[.34,.92],[.66,1.2],[.80,1.55],[.74,1.86],[.60,2.0],[.66,2.1],[.5,2.18],[.02,2.2]].map(p=>new T.Vector2(...p))).getPoints(70).map(p=>[Math.max(0,p.x),p.y]),48),...Array.from({length:14},(_,k)=>tube([[.36,.95,0],[.69,1.22,0],[.82,1.55,0],[.77,1.8,0]],.055,14,6).rotateY(k*Math.PI/7))]),mats.socle);s.castShadow=true;const o=[];for(const q of [-1,1]){o.push(volute(.42,1.7,.06,q,1).translate(q*.12,-.75,.93),volute(.30,1.6,.05,q,-1).translate(q*.10,-1.35,.93),volute(.42,1.7,.06,q,1).rotateY(-Math.PI/2).translate(-.93,-.75,q*.12),volute(.30,1.6,.05,q,-1).rotateY(-Math.PI/2).translate(-.93,-1.35,q*.1));}for(let k=0;k<9;k++){const a=k*.698,q=.34-.02*(k%3),h=1.15+.35*(k%2);o.push(tube([[Math.cos(a)*q,2.1,Math.sin(a)*q],[Math.cos(a+.5)*q*1.15,2.1+h*.35,Math.sin(a+.5)*q*1.15],[Math.cos(a+1.1)*q*.6,2.1+h*.72,Math.sin(a+1.1)*q*.6],[Math.cos(a+1.8)*.05,2.1+h,Math.sin(a+1.8)*.05]],.12,18,8));}for(const [r,y,e] of [[.66,2.08,.05],[.30,.55,.04],[.62,.38,.05]])o.push(new T.TorusGeometry(r,e,10,48).rotateX(Math.PI/2).translate(0,y,0));g.add(s,new T.Mesh(fond(o),mats.or));scene.add(g);}
 // Train : memes voitures, inscrites dans la courbe
 feuilles(scene,{n:90,forme:'feuille',boite:[34,18,34],vent:[.7,-.5,.3],turb:[.9,.4,.9],taille:.10,couleurs:[0xc98a2a,0xd9a441,0x8f7a2c],y:[-1,40]});grains(scene,{n:1100,boite:[40,20,40],vent:[.12,.04,.08],turb:[.6,.5,.6],taille:.020,couleur:0xffe0a8,couleur2:0xffc070,alpha:.8,soleil:1.5,scint:.35,y:[-1,60]});
 const {train,fenetres:cibles,place}=trainCourbe(scene,geo,lead,coach,mobile?5:7);place(0);const v0=new T.Vector3();
 const lisse=new T.PointLight(0xffc27a,7,9,2);scene.add(lisse);
 // Promeneurs
 const gens=[];[['marche',22,-46,60,-50,0],['marche',56,-84,26,-70,9],['steward',38,-46,38,-92,17],['marche',64,-60,30,-94,26],['marche',18,-60,24,-88,33]].slice(0,mobile?2:5).forEach(([n,x0,z0,x1,z1,ph])=>{if(n==='steward')n='marche';const p=personne(modeles[n],{cou:1.411,lueur:.05});const u=marcheur(p);p.traverse(o=>{if(o.isMesh)o.castShadow=true;});scene.add(p);gens.push({p,u,a:new T.Vector3(x0,0,z0),b:new T.Vector3(x1,0,z1),ph});});
 // Feuilles dans le vent
 const nf=mobile?60:170,fv=new T.InstancedMesh(feuilleGeo(),mats.feuilles,nf),graines=[];for(let i=0;i<nf;i++)graines.push([rnd()*70-12,rnd(),rnd()*95-85,rnd()]);fv.frustumCulled=false;fv.layers.set(1);scene.add(fv);const d=new T.Object3D();
 // Camera : [avancee, oeil, visee]
 const cles=[[0,[-4.6,5.0,17],[3,-1,-22]],[.30,[-2,7.2,14.5],[6.5,-1.3,-26]],[.52,[7,9.8,6],[27,2.5,-42]],[.74,[17.5,3.0,-12],[34,4.4,-44]],[1,[35,2.0,-42],[45,8.2,-96]]];
 const vole=chemin(cles);
 const V=new T.Vector3();
 return {scene,train,cache:[train,refl],sonde:[9,5,-6],brouillard:BROUILLARD_NANCY,allume:1.8,near:.25,far:2500,mats,interactifs:[...verres.slice(0,mobile?3:13),...cibles],
  camera(q,pos,aim){vole(q,pos,aim);if(vue.portrait){aim.x+=1.5-7*(1-T.MathUtils.smoothstep(q,.2,.5));pos.y+=.6;}},
  soleil,uniforms:{uSoleil:{value:soleil},flou:{value:1.6}},
  maj(dt,temps,q,reduit){ciel.position.copy(camera.position);ciel.material.uniforms.uT.value=temps;uVille.uT.value=temps;uF.forEach(u=>u.uT.value=temps);
   const s=reduit?0:74*Math.pow(1-T.MathUtils.clamp(q/.30,0,1),1.7)-150*Math.pow(T.MathUtils.clamp((q-.34)/.66,0,1),1.35);place(s);voie(s-4,v0);lisse.position.set(v0.x,.7,v0.z);
   for(const g of gens){const L=g.a.distanceTo(g.b),c=((temps*1.05+g.ph)%(2*L))/L,al=c<1;V.lerpVectors(g.a,g.b,al?c:2-c);g.p.position.copy(V);const dx=(g.b.x-g.a.x)*(al?1:-1),dz=(g.b.z-g.a.z)*(al?1:-1);g.p.rotation.y=Math.atan2(dx,dz);g.u.uPas.value=temps*1.05*Math.PI/.70;g.u.uAmp.value=reduit?0:.42;}
   graines.forEach((g,i)=>{const t=(g[1]+temps*(.035+.03*g[3]))%1;d.position.set(g[0]+t*16+Math.sin(temps*.8+i)*.8,9*(1-t)+.05,g[2]+Math.sin(temps*.5+i*2)*1.4);d.rotation.set(temps*(1+g[3])+i,temps*.8+i,i);d.scale.setScalar(.13+.08*g[3]);d.updateMatrix();fv.setMatrixAt(i,d.matrix);});fv.instanceMatrix.needsUpdate=true;}};
}
