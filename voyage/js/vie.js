import * as T from 'three';
// Marche calculee sommet par sommet : hanche, genou, pan de manteau. x separe les jambes, +z est devant.
const MARCHE=`uniform float uPas,uAmp;
mat2 rotM(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
vec3 marcher(vec3 p,float tissu){
 float hanche=1.-smoothstep(.66,.94,p.y),genou=1.-smoothstep(.40,.55,p.y);
 float cote=clamp(p.x/mix(.025,.20,tissu),-1.,1.);float f=uPas;
 float av=sin(f)*uAmp*cote;float pli=uAmp*1.7*mix(max(0.,-cos(f)),max(0.,cos(f)),cote*.5+.5);
 vec3 q=p;
 if(tissu<.5){vec2 k=vec2(q.y-.47,q.z);k=rotM(pli*genou)*k;q.y=k.x+.47;q.z=k.y;}
 vec2 h=vec2(q.y-.88,q.z);h=rotM(-av*hanche*mix(1.,.62,tissu))*h;q.y=h.x+.88;q.z=h.y;return q;}
`;
const horloge={value:0};
export function marcheur(racine,h=1){const u={uPas:{value:0},uAmp:{value:0}};
 racine.traverse(o=>{if(!o.isMesh)return;o.frustumCulled=false;const m=o.material=o.material.clone(),avant=m.onBeforeCompile,n=m.name;const tissu=n==='Coat wool'?1:0,bas=['Coat wool','Trousers','Voyageur'].includes(n)||n.includes('leather')||n.includes('Graphite');
  if(!bas)return;m.onBeforeCompile=(s,r)=>{avant?.call(m,s,r);Object.assign(s.uniforms,u);s.vertexShader=MARCHE+s.vertexShader.replace('#include <project_vertex>',`transformed=marcher(transformed,${tissu}.);\n#include <project_vertex>`);};
  m.customProgramCacheKey=()=>'marche'+n;});
 return u;}
// Personnage : respiration, petits gestes, tete qui se tourne. Les couleurs viennent des sommets.
export function personne(modele,{cou,phase=0,lueur=.36,assis=true}){
 const g=modele.clone(),u={uT:horloge,uTour:{value:0},uPh:{value:phase}};
 g.traverse(o=>{if(!o.isMesh)return;o.castShadow=false;o.receiveShadow=false;o.frustumCulled=true;
  const m=new T.MeshPhysicalMaterial({name:'Voyageur',vertexColors:true,roughness:.68,sheen:.25,sheenRoughness:.6,envMapIntensity:.5});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader='uniform float uT,uTour,uPh;varying vec3 vNo;\n'+s.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nvNo=objectNormal;').replace('#include <begin_vertex>',`#include <begin_vertex>
   {float t=uT+uPh;float C=${cou.toFixed(3)};float r=length(transformed.xz-vec2(0.,.03));float w=smoothstep(C-.02,C+.07,transformed.y)*(1.-smoothstep(.21,.29,r));
   float regard=sin(t*.37)*sin(t*.23+1.7);float yaw=(uTour+.30*smoothstep(.25,.8,abs(regard))*sign(regard)*(1.-min(1.,abs(uTour))))*w;float c=cos(yaw),s=sin(yaw);transformed.xz=mat2(c,-s,s,c)*transformed.xz;
   float hoche=(.035*sin(t*.9)+.05*sin(t*.31))*w;vec2 k=vec2(transformed.y-C,transformed.z);float c2=cos(hoche),s2=sin(hoche);k=mat2(c2,s2,-s2,c2)*k;transformed.y=k.x+C;transformed.z=k.y;
   float buste=smoothstep(C-.42,C-.18,transformed.y)*(1.-w);transformed+=objectNormal*.0045*sin(t*1.5)*buste;
   transformed.x+=.012*sin(t*.41)*smoothstep(C-.5,C,transformed.y);
   float mains=smoothstep(.20,.36,transformed.z)*step(C-.45,transformed.y)*(1.-w);transformed.y+=.010*sin(t*1.1+uPh)*mains+.006*max(0.,sin(t*5.))*step(.6,sin(t*.5))*mains;}`);
   s.fragmentShader='varying vec3 vNo;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`vec3 q=normalize(vNo);totalEmissiveRadiance+=vColor.rgb*vec3(1.,.80,.58)*${lueur.toFixed(2)}*(.14+.34*max(q.y,0.)+.62*pow(max(dot(q,vec3(.52,.36,.775)),0.),1.3)+.16*abs(q.x));totalEmissiveRadiance+=max(vColor.rgb-1.,0.)*1.5;`);};
  m.customProgramCacheKey=()=>'pers'+cou.toFixed(3)+lueur;o.material=m;});
 g.userData.u=u;return g;}
export function girouette(){const c=document.createElement('canvas');c.width=1024;c.height=48;const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,1024,48);x.fillStyle='#ffb347';x.font='700 38px Barlow, sans-serif';x.textBaseline='middle';
 x.fillText('Nancy   >   Cannes   >   Luxembourg   >   la suite',12,26);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=T.RepeatWrapping;t.repeat.x=.19;t.flipY=false;t.anisotropy=8;

 const m=new T.MeshPhysicalMaterial({name:'Girouette',color:0x050505,roughness:.12,clearcoat:1,emissive:0xffffff,emissiveMap:t,emissiveIntensity:2.6,side:T.DoubleSide});m.userData.t=t;return m;}

export function installe({scene,train,lead,coach,modeles,traveller,cabines}){
 const COU={lit:.527,tel:.588,dort:.546,regarde:.492,cafe:.568,tricote:.545,marche:1.411,steward:1.384};
 const gens=[];let graine=5;const rnd=()=>{graine=(graine*16807)%2147483647;return graine/2147483647;};
 const assoit=(voiture,z0,fen,cote,rangee,place,nom)=>{const p=personne(modeles[nom],{cou:COU[nom],phase:rnd()*40});const zc=z0+fen*2.5;
  p.position.set(cote*(place?1.12:.63),1.71,zc+rangee*.80);p.rotation.y=rangee<0?0:Math.PI;p.userData.info={fen,cote,rangee,voiture};voiture.add(p);gens.push(p);return p;};
 // Voiture de tete : cote quai d'abord
 [[0,1,1,1,'cafe'],[0,1,-1,1,'lit'],[1,1,-1,1,'dort'],[1,1,1,1,'regarde'],[2,1,1,1,'tel'],[2,1,-1,0,'steward0'],[3,1,1,1,'tricote'],[3,1,-1,1,'cafe'],[4,1,1,1,'lit'],[4,1,-1,1,'tel'],[5,1,1,1,'regarde'],[5,1,-1,1,'dort'],
  [0,-1,1,1,'tel'],[1,-1,-1,1,'tricote'],[2,-1,1,1,'lit'],[4,-1,-1,1,'cafe'],[5,-1,1,1,'dort']].forEach(([f,c,r,p,n])=>modeles[n]&&assoit(lead,9.675,f,c,r,p,n));
 cabines.slice(0,2).forEach((v,k)=>[[0,1,'lit'],[1,-1,'tel'],[2,1,'cafe'],[4,1,'regarde'],[5,-1,'tricote'],[7,1,'dort']].forEach(([f,r,n],i)=>(i+k)%4!==3&&assoit(v,2.275,f,1,r,1,n)));
 for(const g of gens)g.traverse(o=>o.layers.set(1));
 const hotesse=personne(modeles.steward,{cou:COU.steward,lueur:.4});hotesse.position.set(0,1.06,21);lead.add(hotesse);
 // Passant sur le quai, valise a la main
 const passant=personne(modeles.marche,{cou:COU.marche,lueur:.02});const pu=marcheur(passant);hotesse.traverse(o=>o.layers.set(1));scene.add(passant);passant.traverse(o=>{if(o.isMesh)o.castShadow=true;});
 // Voyageur : quelques pas tout seul, puis il monte dans le train au fil du scroll
 const vu=marcheur(traveller);const route=new T.CatmullRomCurve3([[5.25,0,-9.2],[4.95,0,-7.2],[3.9,0,-3],[2.2,0,2.2],[1.0,0,4.75],[.35,0,5.3],[-.5,0,5.35],[-1.55,0,5.35]].map(p=>new T.Vector3(...p)),false,'catmullrom',.5);const L=route.getLength();
 let s=0,v=0,pas=0,face=0;const P=new T.Vector3(),D=new T.Vector3();
 // Porte, marchepied, girouette
 const pieces={porte:[],marche:[]};lead.traverse(o=>{if(!o.isMesh)return;if(o.material.name==='Carbody leaf'){pieces.porte.push(o);}if(o.material.name==='Marchepied'||o.name.startsWith('nez'))pieces.marche.push(o);});
 const gir=girouette();lead.traverse(o=>{if(o.isMesh&&o.material.name==='Girouette')o.material=gir;});
 const lum=new T.PointLight(0xffb266,0,9,2);lum.position.set(-1.35,2.7,5.35);scene.add(lum);
 const ouverture={value:0};lead.traverse(o=>{if(o.isMesh&&o.material.userData.ouverture)o.material.userData.ouverture.value=0;});
 return {gens,ouverture,maj(dt,temps,progres,reduit,survol){
  if(!reduit)horloge.value+=dt;
  const ouv=reduit?1:T.MathUtils.smootherstep(temps,5.6,7.4);
  lead.traverse(o=>{if(o.isMesh&&o.material.userData.ouverture)o.material.userData.ouverture.value=ouv>.02?1:0;});
  for(const o of pieces.porte){o.position.x=.10*T.MathUtils.smoothstep(ouv,0,.22);o.position.z=-.83*T.MathUtils.smoothstep(ouv,.2,1);}
  for(const o of pieces.marche){o.position.x=-.75*(1-T.MathUtils.smoothstep(ouv,.1,.8));o.visible=ouv>.03;}
  lum.intensity=11*ouv;if(!reduit)gir.userData.t.offset.x=(.2+temps*.018)%1;
  const seul=reduit?0:1.15*T.MathUtils.smootherstep(temps,7.0,9.6);
  const cible=reduit?0:Math.max(seul,L*Math.min(1,Math.max(0,(progres-.03)/.67)));
  const veut=T.MathUtils.clamp((cible-s)*2.6,-5.5,5.5);v=T.MathUtils.damp(v,veut,7,dt);const ds=v*dt;s=T.MathUtils.clamp(s+ds,0,L);
  const allure=Math.min(1,Math.abs(v)/1.25);pas+=Math.abs(ds)*Math.PI/.70;vu.uPas.value=pas;vu.uAmp.value=.44*allure*allure*(3-2*allure);
  route.getPointAt(s/L,P);route.getTangentAt(Math.min(.999,s/L),D);const haut=T.MathUtils.clamp((.62-P.x)/1.0,0,1)*1.06;
  face=T.MathUtils.damp(face,v<-.35?Math.PI:0,5,dt);const debut=T.MathUtils.smoothstep(s,.05,1.0);const cap=Math.atan2(D.x,D.z);
  traveller.position.set(P.x,haut+Math.abs(Math.sin(pas))*.028*allure+.004*Math.sin(horloge.value*1.4),P.z);
  traveller.rotation.set(.03*allure,T.MathUtils.lerp(-.30,cap,debut)+face+(1-allure)*.05*Math.sin(horloge.value*.45),.012*Math.sin(horloge.value*.6)*(1-allure)+.02*Math.sin(pas)*allure);
  // Hotesse : aller-retour dans l'allee, avec des pauses
  const T1=34,h=(horloge.value%T1)/T1,aller=h<.5,k=T.MathUtils.smoothstep(aller?h*2:(h-.5)*2,.06,.92);hotesse.position.z=aller?22.6-k*12.8:9.8+k*12.8;hotesse.position.y=1.06+.018*Math.abs(Math.sin(hotesse.position.z*4.3));
  const viser=aller?Math.PI:0;hotesse.rotation.y=T.MathUtils.damp(hotesse.rotation.y,viser,3,dt);
  const q=(horloge.value*1.15)%46;passant.position.set(6.9,0,44-q);passant.rotation.y=Math.PI;pu.uPas.value=q*Math.PI/.70;pu.uAmp.value=.42;passant.position.y=Math.abs(Math.sin(pu.uPas.value))*.025;
  // Les passagers de la fenetre survolee tournent la tete vers toi
  for(const g of gens){const i=g.userData.info,oui=survol&&i.voiture===lead&&survol.fen===i.fen&&survol.cote===i.cote;g.userData.u.uTour.value=T.MathUtils.damp(g.userData.u.uTour.value,oui?-i.cote*i.rangee*1.05:0,4,dt);}
  return Math.abs(v)>.05||ouv>0&&ouv<1;}};
}
