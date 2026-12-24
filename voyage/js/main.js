import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.module.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {TexturePass} from 'three/addons/postprocessing/TexturePass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {SMAAPass} from 'three/addons/postprocessing/SMAAPass.js';
import {RectAreaLightUniformsLib} from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {makeMaterials,wetReflection,loadNightEnvironment} from './materials.js';
import {buildStation,buildLandscape} from './station.js';
import {peinture,vitres,cabine,tissus} from './carrosserie.js';
import {installe} from './vie.js';
import {atmosphere,fogShader} from './atmosphere.js';
import {construitNancy} from './nancy.js';
import {creePost,NIVEAUX as BUREAU,NIVEAUX_MOBILE,premierNiveau,Regulateur} from './post.js';
import {commun,grains,vapeur} from './particules.js';
import {chemin,vue,pause,rythme} from './outils.js';
import {construitCannes} from './cannes.js';
// Les lieux suivants ne se telechargent qu'au moment de les preparer
const paresseux=(f,n)=>async a=>(await import(f))[n](a);

const canvas=document.querySelector('#scene'),tactile=matchMedia('(pointer:coarse)').matches,mobile=innerWidth<=700||(tactile&&Math.min(innerWidth,innerHeight)<=600);
const reducedQuery=matchMedia('(prefers-reduced-motion: reduce)');let reduced=reducedQuery.matches,paused=false;
const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',alpha:false});
renderer.setPixelRatio(1);renderer.setSize(innerWidth,innerHeight);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;renderer.outputColorSpace=T.SRGBColorSpace;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.info.autoReset=false;
const scene=new T.Scene();scene.background=new T.Color(0x213e5c);scene.environmentIntensity=.30;scene.scale.x=-1;
const camera=new T.PerspectiveCamera(48,innerWidth/innerHeight,.1,900);camera.layers.enable(1);
const manager=new T.LoadingManager();
// Telephone : memes ressources, en versions allegees
if(mobile)manager.setURLModifier(u=>/^\.\/assets\/[^/]+\.(webp|glb)$/.test(u)?u.replace('./assets/','./assets/m/'):u);
// Taille d'affichage : la hauteur ne suit pas la barre du navigateur mobile
const mesure=document.createElement('div');mesure.style.cssText='position:fixed;top:0;left:0;width:0;height:100vh;height:100lvh;visibility:hidden;pointer-events:none';document.body.append(mesure);let LV=innerWidth,HV=tactile?mesure.offsetHeight||innerHeight:innerHeight;
manager.onProgress=(url,n,total)=>{document.querySelector('#loadbar').style.width=`${Math.round(n/total*100)}%`;};
const gltf=new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder),textureLoader=new T.TextureLoader(manager);
const stats={ready:false,fps:0,frameMs:0,quality:'haute',frames:0,drawCalls:0,triangles:0,position:0,reducedMotion:reduced,errors:[]};if(new URLSearchParams(location.search).has('prof'))rythme.prof=window.__prof=[];
let targetProgress=0,currentProgress=0,forcedProgress=null,elapsed=0,hovered=null,dragging=false,dragX=0,dragY=0,lastX=0,lastY=0,mouseX=0,mouseY=0,mouseLookX=0,mouseLookY=0;
const raycaster=new T.Raycaster(),pointer=new T.Vector2(3,3),interactive=[],animated=[],train=new T.Group();scene.add(train);train.position.x=-2.2;
// Chaque lieu se prepare en coulisses ; lieux[i] = null tant qu'il n'est pas pret.
const LIEUX=['quai','nancy','cannes','luxembourg','salle','atelier','aurore','suite'],FABRIQUES=[null,construitNancy,construitCannes,...['luxembourg','salle','atelier','aurore','suite'].map(n=>paresseux(`./${n}.js`,'construit'))],N_LIEUX=LIEUX.length,lieux=LIEUX.map(()=>null);let voyage=0,voyageCible=0,iLieu=0,besoin=0;
const api=window.__scene={lieux,get lieu(){return LIEUX[iLieu];},allerA(p,lieu='quai'){const v=LIEUX.indexOf(lieu)+T.MathUtils.clamp(Number(p)||0,0,1);forcedProgress=v;window.scrollTo(0,v/N_LIEUX*(document.documentElement.scrollHeight-innerHeight));},reprendreScroll(){forcedProgress=null;},stats,scene,camera,renderer,ready:false};
const volQuaiP=chemin([[0,[-6.7,1.75,-18],[3.4,1.5,10]],[.25,[-7.3,1.7,-10.6],[2.6,2,6]],[.5,[-4.4,2.0,-5],[2.6,2.1,5]],[.75,[-1.9,2.45,3],[2.6,2.15,11]],[1,[-1.6,2.45,17],[2.4,2.2,26]]],.35,{regulier:.35,sigma:.06});
const volQuai=chemin([[0,[-4.8,1.1,-13.5],[8.4,1,14]],[.25,[-7,1.6,-8.6],[2,2,6]],[.5,[-3.2,1.9,-4],[2,2.1,4]],[.75,[-1.3,2.45,3],[2.2,2.15,10]],[1,[-1.2,2.45,17],[2,2.2,25]]],.35,{regulier:.35,sigma:.06});

function mergeOpaque(root){
 root.updateMatrixWorld(true);const buckets=new Map(),inverse=new T.Matrix4().copy(root.matrixWorld).invert();
 root.traverse(o=>{if(o.isMesh&&!o.material.transparent&&!o.name.toLowerCase().includes('window')){const key=o.material.uuid;if(!buckets.has(key))buckets.set(key,{material:o.material,geometries:[],objects:[]});const b=buckets.get(key);const geometry=o.geometry.clone();
  // EXT_meshopt_compression can expose normalized integer attributes. Matrix
  // transforms must happen on float attributes, otherwise coordinates overflow.
  for(const name of Object.keys(geometry.attributes)){
   if(!['position','normal','uv'].includes(name)){geometry.deleteAttribute(name);continue;}
   const a=geometry.getAttribute(name),arr=new Float32Array(a.count*a.itemSize);for(let i=0;i<a.count;i++){arr[i*a.itemSize]=a.getX(i);if(a.itemSize>1)arr[i*a.itemSize+1]=a.getY(i);if(a.itemSize>2)arr[i*a.itemSize+2]=a.getZ(i);}geometry.setAttribute(name,new T.BufferAttribute(arr,a.itemSize));
  }
  if(!geometry.getAttribute('uv'))geometry.setAttribute('uv',new T.BufferAttribute(new Float32Array(geometry.getAttribute('position').count*2),2));
  geometry.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld));b.geometries.push(geometry);b.objects.push(o);}});
 for(const b of buckets.values()){const geo=mergeGeometries(b.geometries.map(g=>g.index?g.toNonIndexed():g));if(geo){const mesh=new T.Mesh(geo,b.material);mesh.castShadow=true;mesh.receiveShadow=true;mesh.name=b.material.name;root.add(mesh);b.objects.forEach(o=>o.removeFromParent());}}
}
// Un seul maillage en coordonnees metriques, couleurs par sommet conservees.
function aplati(racine){racine.updateMatrixWorld(true);const g=new T.Group();racine.traverse(o=>{if(!o.isMesh)return;const q=new T.BufferGeometry();for(const n of ['position','normal','color']){const a=o.geometry.getAttribute(n);if(!a)continue;const k=3,f=new Float32Array(a.count*k);for(let i=0;i<a.count;i++){f[i*k]=a.getX(i);f[i*k+1]=a.getY(i);f[i*k+2]=a.getZ(i);}q.setAttribute(n,new T.BufferAttribute(f,k));}q.setIndex(o.geometry.index);q.applyMatrix4(o.matrixWorld);g.add(new T.Mesh(q,o.material));});return g;}
function prepareModel(root){root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.material.map)o.material.map.anisotropy=8;}});return root;}
function windMaterial(material,kind){const m=material.clone();m.onBeforeCompile=s=>{s.uniforms.windTime={value:0};animated.push(s.uniforms.windTime);s.vertexShader='uniform float windTime;\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\n${kind==='scarf'?'float influence=smoothstep(.12,.8,length(position.xz))*smoothstep(1.62,1.3,position.y);transformed.y+=sin(windTime*2.2+position.x*5.)*.045*influence;transformed.z+=sin(windTime*1.7+position.x*6.)*.055*influence;':'float influence=1.-smoothstep(.52,1.15,position.y);transformed.x+=sin(windTime*1.4+position.z*7.)*.018*influence;transformed.z+=sin(windTime*1.8+position.x*9.)*.025*influence;'}`);};return m;}

try{
 const [materials,lead,coach,person,lamp,bench,env]=await Promise.all([
  makeMaterials(textureLoader),...['train','coach','traveller','street_lamp_01','painted_wooden_bench'].map(n=>gltf.loadAsync(`./assets/${n}.glb`)),loadNightEnvironment(renderer,textureLoader)
 ]);
 const NOMS=['lit','tel','dort','regarde','cafe','tricote','marche','steward'];const modeles=Object.fromEntries(await Promise.all(NOMS.map(async n=>[n,aplati((await gltf.loadAsync(`./assets/p-${n}.glb`)).scene)])));
performance.mark('ressources');
 scene.environment=env;
 const station=buildStation(scene,materials);if(mobile)station.lights.forEach(l=>l.castShadow=false);interactive.push(...station.interactives);const landscape=buildLandscape(scene);const weather=atmosphere(scene,mobile);
 vapeur(scene,{sources:[[-3.6,-.3,-1],[-.9,-.3,0],[-.9,-.3,6],[-.9,-.3,13],[-3.6,-.3,9],[-.9,-.3,24]],n:70,taille:2.6,vent:[.14,.42,-.10],vie:6,couleur:0xd9b795,alpha:.13});grains(scene,{n:900,boite:[26,9,34],vent:[.10,-.02,-.12],turb:[.5,.4,.5],taille:.016,couleur:0xffc98a,couleur2:0x9fc0ea,alpha:.55,scint:.6,y:[-.4,12]});
 const reflector=wetReflection(scene,materials,mobile);
 const hemi=new T.HemisphereLight(0x6f9ae0,0x1c2838,.42);scene.add(hemi);
 const moon=new T.DirectionalLight(0x7ea9ec,.45);moon.position.set(-25,40,-8);moon.castShadow=false;moon.shadow.mapSize.set(mobile?1024:2048,mobile?1024:2048);moon.shadow.camera.left=-28;moon.shadow.camera.right=28;moon.shadow.camera.top=30;moon.shadow.camera.bottom=-25;moon.shadow.camera.far=130;moon.shadow.bias=-.0002;moon.shadow.normalBias=.035;moon.target.position.set(1,0,10);scene.add(moon,moon.target);
 const leadRoot=prepareModel(lead.scene);train.add(leadRoot);
 const [drops,dropsRough]=await Promise.all(['droplets-normal','droplets-rough'].map(n=>textureLoader.loadAsync(`./assets/${n}.webp`)));for(const t of [drops,dropsRough]){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(12,2);t.anisotropy=8;}
 const habille=(root,voiture)=>{root.traverse(o=>{if(!o.isMesh)return;const n=o.material.name;
   if(n==='Carbody paint')o.material=peinture(drops,dropsRough,voiture);
   else if(n==='Carbody leaf'){o.material=peinture(drops,dropsRough,false,true);o.material.name='Carbody leaf';}
   else if(n==='Cabin window'){o.material=vitres();o.userData.kind='window';const w=/Window_(-?1)_(\d+)/.exec(o.name);if(w)o.userData.siege={cote:+w[1],fen:+w[2]};if(!voiture)interactive.push(o);}
   else if(n.includes('Cockpit'))o.material=new T.MeshPhysicalMaterial({name:n,color:0x060a10,normalMap:drops,normalScale:new T.Vector2(.12,.12),roughness:.06,metalness:0,clearcoat:1,clearcoatRoughness:.03,envMapIntensity:1.5});
   else cabine(o.material);
  });mergeOpaque(root);root.traverse(o=>{if(!o.isMesh)return;const n=o.material.name;if(n.startsWith('Cab | ')||n==='Lampe')o.castShadow=false;if(/porcelaine|vert|papier|cuir|noyer|laiton/.test(n))o.layers.set(1);});};
 habille(leadRoot,false);habille(coach.scene,true);
 const cabines=[];for(let i=0;i<4;i++){const c=prepareModel(coach.scene.clone());cabines.push(c);c.position.z=24.05+i*22.9;train.add(c);}
 for(const z of [11,22]){const l=new T.PointLight(0xffa552,34,13,2);l.position.set(-2.2,2.5,z);scene.add(l);}
 for(const [x,y,z,i] of [[-1.2,.75,-6.2,5],[-3.2,.75,-6.2,4]]){const l=new T.PointLight(0xffc27a,i,7,2);l.position.set(x,y,z);scene.add(l);}
 for(const x of [-3.05,-1.35]){const light=new T.SpotLight(0xffd69a,8,25,.4,.7,1.7);light.position.set(x,1,-2.5);light.target.position.set(x,-.3,-18.5);scene.add(light,light.target);}
 const traveller=prepareModel(person.scene);traveller.position.set(5.25,.0,-9.2);traveller.rotation.y=-.30;
 mergeOpaque(traveller);const silhouette=traveller.clone(true);silhouette.traverse(o=>{if(o.isMesh)tissus(o,windMaterial);});traveller.traverse(o=>{if(o.isMesh)tissus(o,windMaterial);});const contre=new T.PointLight(0xffb060,3.5,5,2);contre.position.set(6.6,2.7,-7.4);scene.add(contre);scene.add(traveller);const vie=installe({scene,train,lead:leadRoot,coach:coach.scene,modeles,traveller,cabines});
 for(let z=18;z<80;z+=20){const b=prepareModel(bench.scene.clone());b.position.set(8,0,z);b.rotation.y=-Math.PI/2;scene.add(b);}
 const lb=new T.Box3().setFromObject(lamp.scene),ls=4.8/lb.getSize(new T.Vector3()).y;
 for(let z=28;z<100;z+=20){const l=prepareModel(lamp.scene.clone());l.scale.setScalar(ls);l.position.set(.85,-lb.min.y*ls,z);scene.add(l);}
performance.mark('scene');
 {const rt=new T.WebGLRenderTarget(8,8,{type:T.HalfFloatType});renderer.setRenderTarget(rt);scene.updateMatrixWorld(true);await renderer.compileAsync(scene,camera);renderer.setRenderTarget(null);rt.dispose();performance.mark('shaders');}
 // Local HDR reflection probe sees the actual lanterns, canopy and landscape.
 // The train itself is excluded to avoid self-intersection in the cubemap.
 scene.updateMatrixWorld(true);const probeTarget=new T.WebGLCubeRenderTarget(256,{type:T.HalfFloatType});const probe=new T.CubeCamera(.2,400,probeTarget);probe.position.set(2.2,2.1,6);probe.updateMatrixWorld(true);train.visible=false;reflector.visible=false;weather.rain.visible=false;weather.impacts.visible=false;probe.update(renderer,scene);train.visible=true;reflector.visible=true;
 const pmrem=new T.PMREMGenerator(renderer);const localEnv=pmrem.fromCubemap(probeTarget.texture).texture;pmrem.dispose();probeTarget.dispose();train.traverse(o=>{if(o.isMesh){o.material.envMap=localEnv;if('envMapIntensity' in o.material)o.material.envMapIntensity=Math.max(o.material.envMapIntensity,1);o.material.needsUpdate=true;}});
performance.mark('sonde');
 const renderTarget=new T.WebGLRenderTarget(innerWidth,innerHeight,{type:T.HalfFloatType,samples:mobile?0:4});renderTarget.depthTexture=new T.DepthTexture(innerWidth,innerHeight,T.UnsignedIntType);
 const composer=new EffectComposer(renderer);const texturePass=new TexturePass(renderTarget.texture);composer.addPass(texturePass);
 const fogPass=new ShaderPass(fogShader(camera));fogPass.uniforms.tDepth.value=renderTarget.depthTexture;composer.addPass(fogPass);
 const brumes=new Array(N_LIEUX).fill(null);brumes[0]=fogPass;const ajouteBrume=(i,s)=>{const m=fogShader(camera),f=new ShaderPass({uniforms:{...T.UniformsUtils.clone(m.uniforms),...s.uniforms},vertexShader:m.vertexShader,fragmentShader:s.brouillard});for(const [k,v] of [['tDepth',renderTarget.depthTexture],['inverseProjection',camera.projectionMatrixInverse],['cameraWorld',camera.matrixWorld],['cameraPositionWorld',camera.position]])f.uniforms[k].value=v;f.enabled=false;composer.insertPass(f,1);f.uniforms.resolution.value.set(innerWidth*scale,innerHeight*scale);brumes[i]=f;};
 const sortie=new OutputPass(),smaa=new SMAAPass();
 // Tunnel entre deux lieux : l'obscurite, puis les lampes qui filent
 const tunnel=new ShaderPass({uniforms:{tDiffuse:{value:null},k:{value:0},v:{value:0},ratio:{value:1}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`uniform sampler2D tDiffuse;uniform float k,v,ratio;varying vec2 u;void main(){vec2 p=(u-.5)*vec2(ratio,1.);float r=length(p*vec2(.8,1.)),a=atan(p.y,p.x);vec3 c=texture2D(tDiffuse,u).rgb;float ouv=1.-smoothstep(0.,.5,k-.62*r);float z=1.15/(r+.03)+v*34.;float fondu=smoothstep(.03,.30,r);float arc=pow(.5+.5*sin(z*2.2),6.);float nerv=smoothstep(.90,.99,sin(z*2.2+1.2));float haut=.35+.65*smoothstep(-.6,.9,sin(a));float lampe=exp(-pow((abs(a-1.5708)-.70)/.050,2.))*pow(.5+.5*sin(z*2.2),14.);float cable=exp(-pow((abs(abs(a)-1.5708)-1.25)/.012,2.));vec3 t=(vec3(.030,.036,.055)+vec3(.34,.17,.065)*arc*haut)*(1.-.6*nerv)*(1.-.5*cable)*fondu+vec3(1.,.74,.42)*lampe*fondu*1.5+vec3(.55,.33,.16)*exp(-r*9.)*.5;gl_FragColor=vec4(mix(c,t,smoothstep(0.,.75,k)*(1.-ouv*(1.-k))),1.);}`});tunnel.enabled=false;const post=creePost({camera,cible:renderTarget,sortie,smaa,tunnel}),PP=post.passes;composer.insertPass(PP.ao,1);for(const x of [PP.file,PP.rayons,PP.bloom,sortie,smaa,PP.etalon,tunnel])composer.addPass(x);
 // La qualite suit la machine : niveau de depart devine, puis ajuste en continu
 const NIVEAUX=mobile?NIVEAUX_MOBILE:BUREAU;let Q=NIVEAUX[premierNiveau(renderer,mobile)];const forceQ=new URLSearchParams(location.search).get('qualite');if(forceQ!==null&&NIVEAUX[+forceQ])Q=NIVEAUX[+forceQ];
 let scale=Q.scale;
 function resize(){const w=LV,h=HV;vue.portrait=w/h<.85;document.body.classList.toggle('portrait',vue.portrait);const k=Math.min(devicePixelRatio||1,Q.dpr);camera.aspect=w/h;if(vue.portrait)camera.setViewOffset(w,h,0,Math.round(h*.13),w,h);else camera.clearViewOffset();camera.updateProjectionMatrix();renderer.setPixelRatio(k);renderer.setSize(w,h,false);scale=Q.scale*k;const a=Math.round(w*scale),b=Math.round(h*scale);renderTarget.setSize(a,b);composer.setSize(a,b);brumes.forEach(f=>f?.uniforms.resolution.value.set(a,b));post.taille(a,b);tunnel.uniforms.ratio.value=w/h;commun.uPx.value=b*.5;commun.uAsp.value=w/h;}
 const reglables=(sc)=>{sc.traverse(o=>{if(o.userData.part){const n=Math.max(1,Math.round(o.userData.part*Q.part));if(o.isPoints)o.geometry.setDrawRange(0,n);else o.geometry.instanceCount=n;}if(o.userData.densite){o.count=Math.max(1,Math.round(o.userData.densite*Q.herbe));}if(o.isLight&&o.castShadow){const s=o.shadow;o.userData.carte??=s.mapSize.x;const c=Math.max(512,o.userData.carte*Q.carte);if(s.mapSize.x!==c){s.mapSize.setScalar(c);s.map?.dispose();s.map=null;}}if(o.isReflector||o.userData.miroir){o.userData.miroirL??=o.getRenderTarget?.().width;o.userData.miroirH??=o.getRenderTarget?.().height;const k=[.35,.5,.75,1,1][Q.n];o.getRenderTarget?.().setSize(Math.round(o.userData.miroirL*k),Math.round(o.userData.miroirH*k));}});};
 function applique(q){Q=q;if(renderTarget.samples!==q.samples){renderTarget.samples=q.samples;renderTarget.dispose();}post.niveau(q);reglables(scene);lieux.forEach(l=>{if(l){reglables(l.scene);l.qualite?.(q);}});brumes.forEach(f=>{if(f?.uniforms.quality)f.uniforms.quality.value=q.pas;});stats.quality=q.nom;stats.niveau=q.n;resize();}
 let enAttente=null;const regul=new Regulateur(renderer,Q.n,q=>{if(q.n>Q.n&&stats.frames>5&&regul.auto)enAttente=q;else{enAttente=null;applique(q);}},mobile);if(forceQ!==null)regul.auto=false;
 addEventListener('resize',()=>{const w=innerWidth,h=tactile?mesure.offsetHeight||innerHeight:innerHeight;if(w===LV&&Math.abs(h-HV)<(tactile?120:1))return;LV=w;HV=h;resize();});
 api.setQuality=(q)=>{if(q==='auto'){regul.auto=true;return;}regul.auto=false;regul.va(typeof q==='number'?q:({low:0,medium:2,high:3,ultra:4})[q]??3);};
 post.regarde('quai');applique(Q);
 api.regard=(x,y)=>{dragX=x;dragY=y;dragging=true;};api.getInteractiveTargets=()=>(iLieu?lieux[iLieu].interactifs:interactive).map(o=>{const p=new T.Box3().setFromObject(o).getCenter(new T.Vector3()).project(camera);return {kind:o.userData.kind,x:(p.x*.5+.5)*LV,y:(-.5*p.y+.5)*HV,visible:p.z>0&&p.z<1&&Math.abs(p.x)<1&&Math.abs(p.y)<1};});
performance.mark('fin');
 api.ready=stats.ready=true;document.querySelector('#loading').classList.add('done');
 let sx=3,sy=3,saut=0,sautK=0,attente=false;const SOL0=new T.Vector3(.3,.5,-.8).normalize();const pos=new T.Vector3(),aim=new T.Vector3(),look=new T.Vector3();let last=performance.now(),frameTimes=[],rayTime=0,noticeTimer;
 const hit=new T.MeshBasicMaterial({side:T.DoubleSide});const faitCibles=l=>l.map(o=>{const g=o.userData.kind==='projet'?new T.SphereGeometry(o.userData.rayon,10,8):o.userData.kind==='lantern'?new T.SphereGeometry(.42,10,8):o.geometry;const m=new T.Mesh(g,hit);m.visible=false;if(o.userData.centre)m.position.copy(o.userData.centre);m.userData.cible=o;o.add(m);return m;});const cibles=faitCibles(interactive);const matsTrain=new Set();train.traverse(o=>{if(o.isMesh)matsTrain.add(o.material);});
 // Infobulle des projets : suit le voilier, reste ouverte quand on va dessus, se ferme avec Echap
 const bulle=document.querySelector('#bulle'),lienB=bulle.querySelector('a'),pB=new T.Vector3();let bulleA=0,bObj=null,bDessus=false,bFin=0;
 function montre(o){bFin=0;if(bObj===o)return;cache(true);bObj=o;const u=o.userData;bulle.querySelector('b').textContent=u.nom;bulle.querySelector('small').textContent=u.role;bulle.querySelector('p').textContent=u.texte;lienB.href=u.lien;lienB.setAttribute('aria-label',`En savoir plus sur ${u.nom} (nouvel onglet)`);bulle.hidden=false;placeBulle();requestAnimationFrame(()=>bulle.classList.add('show'));highlight(o,true);}
 function cache(net){if(!bObj)return;highlight(bObj,false);bObj=null;bDessus=false;bulle.classList.remove('show');bulle.hidden=true;}
 function placeBulle(){if(!bObj||bDessus)return;const s=bObj.scale.x;bObj.getWorldPosition(pB);pB.y+=(bObj.userData.hautBulle??8.5)*s;pB.project(camera);const w=bulle.offsetWidth,h=bulle.offsetHeight,x=(pB.x*.5+.5)*LV,y=(-.5*pB.y+.5)*HV;if(pB.z>1||x<-60||x>innerWidth+60||y>innerHeight+60){cache();return;}bulle.style.transform=`translate(${T.MathUtils.clamp(x-w/2,12,innerWidth-w-12).toFixed(1)}px,${T.MathUtils.clamp(y-h-6,76,innerHeight-h-12).toFixed(1)}px)`;}
 bulle.addEventListener('pointerenter',()=>{bDessus=true;bFin=0;});bulle.addEventListener('pointerleave',()=>{if(tactile)return;bDessus=false;bFin=performance.now()+350;});lienB.addEventListener('focus',()=>{bDessus=true;});lienB.addEventListener('blur',()=>{if(tactile)return;bDessus=false;bFin=performance.now()+350;});addEventListener('keydown',e=>{if(e.key==='Escape')cache();});
 for(const a of document.querySelectorAll('.projets a')){const o=()=>lieux[iLieu]?.interactifs.find(f=>f.userData.lien===a.getAttribute('href'));for(const [e,v] of [['pointerenter',true],['focus',true],['pointerleave',false],['blur',false]])a.addEventListener(e,()=>{const f=o();if(f)highlight(f,v);});}
 function notice(text){const n=document.querySelector('#notice');n.textContent=text;n.classList.add('show');clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>n.classList.remove('show'),3500);}
 function highlight(object,on){if(!object)return;if(object.userData.kind==='projet'){object.userData.survol=on;return;}if(object.userData.kind==='lantern'){object.material.emissiveIntensity=on?4:1.5;if(object.userData.light)object.userData.light.intensity=on?70:27;}else{object.material.userData.allume.value=on?2.6:lieux[iLieu]?.allume??1;}}
 canvas.addEventListener('click',e=>{pointer.set(e.clientX/LV*2-1,-e.clientY/HV*2+1);if(tactile)setTimeout(()=>pointer.set(3,3),60);if(Math.abs(dragX)+Math.abs(dragY)>.08)return;{raycaster.setFromCamera(pointer,camera);const h=raycaster.intersectObjects(iLieu?lieux[iLieu].cibles:cibles,false)[0]?.object.userData.cible??null;if(h?.userData.kind==='projet'){montre(h);bulleA=voyage;return;}if(tactile)cache();}if(hovered){highlight(hovered,true);notice(hovered.userData.kind==='lantern'?'Une lumière. Un nouveau départ.':'La suite du voyage s’écrit ici.');}});
 const HAUT=new T.Vector3(0,1,0),REGARD=[.30,.30,.14,.10],REGARD_QUAI=[.26,.16,.12,.08];let ilAvant=0,filtre=0,elan=0,lacet=0,capAvant=null,roulis=0;const RAIDEUR=tactile?9:6.2;
 function suivre(dt){filtre=T.MathUtils.damp(filtre,voyageCible,tactile?22:13,dt);const x=voyage-filtre,e=Math.exp(-RAIDEUR*dt),k=(elan+RAIDEUR*x)*dt;elan=T.MathUtils.clamp((elan-RAIDEUR*k)*e,-1.6,1.6);const v=filtre+(x+k)*e,m=1.6*dt;return T.MathUtils.clamp(v,voyage-m,voyage+m);}
 // Repetition generale : avant d'ouvrir un lieu, on le rend pour de vrai a plusieurs endroits, juste avant l'image affichee qui recouvre tout.
 // Le premier rendu (compilation du pilote, envoi des tampons) coute cher : il se fait a l'arret ou dans un tunnel.
 const repet=[];let kTunnel=0;
 function repete(i,s,q){const act=brumes.map(f=>f?.enabled),ne=camera.near,fa=camera.far,sauve=[...matsTrain].map(m=>[m,m.envMap,m.userData.allume?.value]);brumes.forEach((f,k)=>{if(f)f.enabled=k===i;});for(const m of matsTrain){m.envMap=s.env;if(m.userData.allume)m.userData.allume.value=s.allume??1;}
  camera.near=s.near??.1;camera.far=s.far??900;camera.fov=s.fov?s.fov(q,vue.portrait):vue.portrait?64:48;s.camera(q,camera.position,look);camera.lookAt(look);camera.updateProjectionMatrix();camera.updateMatrixWorld();s.maj(0,elapsed,q,reduced);post.regarde(LIEUX[i]);post.maj(0,elapsed,s.source??s.soleil,true);post.chauffe();tunnel.enabled=true;
  renderer.shadowMap.autoUpdate=true;renderer.setRenderTarget(renderTarget);renderer.clear();renderer.render(s.scene,camera);renderer.setRenderTarget(null);composer.render(0);
  brumes.forEach((f,k)=>{if(f)f.enabled=act[k]??false;});for(const [m,e,a] of sauve){m.envMap=e;if(m.userData.allume)m.userData.allume.value=a;}camera.near=ne;camera.far=fa;post.regarde(LIEUX[iLieu]);}
 function frame(now){
  requestAnimationFrame(frame);const brut=now-last,dt=Math.max(0,Math.min(.04,brut/1000));last=now;if(document.hidden)return;if(repet.length&&(Math.abs(elan)<.002||attente||kTunnel>.9))repet.shift()();
  const active=!reduced&&!paused;if(active)elapsed+=dt;
  voyageCible=forcedProgress??window.scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)*N_LIEUX;voyageCible=T.MathUtils.clamp(voyageCible,0,N_LIEUX-.0001);{const m=Math.floor(voyageCible);besoin=m;if(m>0&&!lieux[m]){let k=m-1;while(k>0&&!lieux[k])k--;voyageCible=k+.999;attente=true;}else attente=false;}
  // Un grand saut (menu) passe par le tunnel, sans traverser tous les lieux
  if(!reduced&&!saut&&Math.abs(voyageCible-voyage)>1.15)saut=1;if(saut){sautK+=dt*(saut===1?2.6:-2.0);if(saut===1&&sautK>=1){sautK=1;voyage=voyageCible;filtre=voyage;elan=0;saut=2;}else if(saut===2&&sautK<=0){sautK=0;saut=0;}}
  // Animations reduites : une vue fixe par lieu, sans travelling
  voyage=reduced?(voyageCible<1?0:Math.min(N_LIEUX-1,Math.floor(voyageCible))+.3):saut===1?voyage:suivre(dt);if(reduced)voyageCible=Math.min(voyageCible,N_LIEUX);
  const il=Math.min(N_LIEUX-1,Math.max(0,Math.floor(voyage))),ailleurs=il>0,lieu=lieux[il];if(il!==iLieu)passe(il);const textePos=reduced?voyageCible:voyage;textes(textePos);
  const joint=T.MathUtils.clamp(Math.round(voyage),1,N_LIEUX-1),kt=reduced?0:T.MathUtils.smoothstep(voyage,joint-.07,joint-.008)*(1-T.MathUtils.smoothstep(voyage,joint+.008,joint+.07));const kk=Math.max(kt,T.MathUtils.smoothstep(sautK,0,1),reduced?0:attente&&voyage>voyageCible-.02?1:0);kTunnel=kk;tunnel.enabled=kk>.001;tunnel.uniforms.k.value=kk*1.35;tunnel.uniforms.v.value=voyage*3+elapsed*(attente||saut?.12:.03);
  targetProgress=Math.min(1,voyageCible);currentProgress=Math.min(1,voyage-il);
  if(!dragging){dragX=T.MathUtils.damp(dragX,0,2.3,dt);dragY=T.MathUtils.damp(dragY,0,2.3,dt);}mouseLookX=T.MathUtils.damp(mouseLookX,reduced?0:mouseX,3.4,dt);mouseLookY=T.MathUtils.damp(mouseLookY,reduced?0:mouseY,3.4,dt);
  if(ailleurs){lieu.camera(currentProgress,pos,aim);camera.fov=lieu.fov?lieu.fov(currentProgress,vue.portrait):vue.portrait?64:48;}else{(vue.portrait?volQuaiP:volQuai)(currentProgress,pos,aim);if(vue.portrait){camera.fov=60;}else camera.fov=48;}
  // Regard libre mais borne : la camera reste sur son rail, la tete tourne avec une butee souple
  const e0=ailleurs?lieu.echelle??1:1,[lg,ld,lh,lb]=ailleurs?lieu.regard??REGARD:REGARD_QUAI;const vx=reduced?0:dragX,vy=reduced?0:dragY,ax=vx>0?lg*Math.tanh(vx/lg):-ld*Math.tanh(-vx/ld),ay=vy>0?lh*Math.tanh(vy/lh):-lb*Math.tanh(-vy/lb);
  {const rel=aim.clone().sub(pos),dr=new T.Vector3(-rel.z,0,rel.x).normalize();rel.applyAxisAngle(HAUT,ax);rel.applyAxisAngle(dr,ay);aim.copy(pos).add(rel);pos.addScaledVector(dr,-ax*.5*e0);}
  camera.position.copy(pos);look.copy(aim);{const e=ailleurs?lieu.echelle??1:1;look.x+=mouseLookX*1.1*e;look.y-=mouseLookY*.55*e;}if(!reduced){const e=(ailleurs?lieu.echelle??1:1)*.022,t=elapsed;camera.position.x+=e*(Math.sin(t*.43)+.5*Math.sin(t*.91+2));camera.position.y+=e*(Math.sin(t*.37+1)+.5*Math.sin(t*.83));look.x+=e*1.4*Math.sin(t*.29+3);look.y+=e*Math.sin(t*.33);}camera.lookAt(look);
  // La camera s'incline un peu dans les virages et s'ouvre avec la vitesse
  if(!reduced){const cap=Math.atan2(look.x-camera.position.x,look.z-camera.position.z);let dc=capAvant===null?0:cap-capAvant;dc=Math.atan2(Math.sin(dc),Math.cos(dc));capAvant=cap;if(Math.abs(dc)>.3||il!==ilAvant)dc=0;ilAvant=il;lacet=T.MathUtils.damp(lacet,dt?dc/Math.max(dt,.004):0,3,dt);roulis=T.MathUtils.damp(roulis,T.MathUtils.clamp(lacet*.05,-.028,.028),3,dt);camera.rotateZ(roulis);camera.fov+=Math.min(3.2,Math.abs(elan)*7);}camera.updateProjectionMatrix();camera.updateMatrixWorld();
  if(ailleurs){lieu.maj(active?dt:0,elapsed,currentProgress,reduced);brumes[il].uniforms.time.value=elapsed;}
  train.position.z=-2.5+(reduced?0:58*Math.exp(-elapsed*.95));fogPass.uniforms.trainZ.value=train.position.z;
  const bouge=vie.maj(active?dt:0,elapsed,ailleurs?1:currentProgress,reduced,hovered?.userData.siege);
  weather.rain.visible=active;weather.impacts.visible=active;weather.update(elapsed);animated.forEach(u=>u.value=elapsed);landscape.water.material.uniforms.uTime.value=elapsed;
  fogPass.uniforms.time.value=elapsed;fogPass.uniforms.inverseProjection.value=camera.projectionMatrixInverse;
  const op=1-T.MathUtils.smoothstep(textePos,.04,.32);document.querySelector('#intro').style.opacity=op;document.querySelector('#intro').style.transform=`translateY(${-currentProgress*75}px)`;
  if(bObj){if(bFin&&!bDessus&&performance.now()>bFin)cache();else placeBulle();}
  if(tactile&&bObj&&Math.abs(voyage-bulleA)>.05)cache();rayTime+=dt;if(rayTime>.1&&!tactile){rayTime=0;raycaster.setFromCamera(pointer,camera);const hit=(ailleurs&&!lieu)?null:raycaster.intersectObjects(ailleurs?lieu.cibles:cibles,false)[0]?.object.userData.cible??null;if(hit!==hovered){highlight(hovered,false);hovered=hit;if(hit?.userData.kind==='projet')montre(hit);else if(bObj&&!bDessus)bFin=performance.now()+350;if(hit!==bObj||!hit)highlight(hovered,true);canvas.style.cursor=hovered?'pointer':dragging?'grabbing':'grab';}}
  commun.uT.value=elapsed;const vs=commun.uVs.value;if(active){vs.x=T.MathUtils.damp(vs.x,T.MathUtils.clamp((pointer.x-sx)/Math.max(dt,.004)*.35,-1.2,1.2),5,dt);vs.y=T.MathUtils.damp(vs.y,T.MathUtils.clamp((pointer.y-sy)/Math.max(dt,.004)*.35,-1.2,1.2),5,dt);}sx=pointer.x;sy=pointer.y;commun.uSouris.value.copy(pointer);commun.uSol.value.copy(ailleurs&&lieu.soleil?lieu.soleil:SOL0);
  post.maj(dt,elapsed,ailleurs?lieu.source??lieu.soleil:null,reduced,!paused);regul.debut();
  renderer.shadowMap.autoUpdate=ailleurs?stats.frames%Q.ombre===0:elapsed<9||(bouge&&stats.frames%Q.ombre===0);renderer.info.reset();renderer.setRenderTarget(renderTarget);renderer.clear();renderer.render(ailleurs?lieu.scene:scene,camera);renderer.setRenderTarget(null);composer.render(dt);regul.fin();
  frameTimes.push(dt*1000);if(frameTimes.length>120)frameTimes.shift();stats.frames++;stats.position=currentProgress;stats.frameMs=frameTimes.reduce((a,b)=>a+b,0)/frameTimes.length;stats.fps=1000/stats.frameMs;stats.drawCalls=renderer.info.render.calls;stats.triangles=renderer.info.render.triangles;stats.scale=scale;
  stats.scale=scale;stats.gpuMs=+regul.gpu.toFixed(2);if(elapsed>3||reduced)regul.pas(brut,document.hidden||kk>.01||!!enAttente);if(enAttente&&(kk>.9||Math.abs(elan)<.0015)){const q=enAttente;enAttente=null;applique(q);}
 }
 requestAnimationFrame(frame);
 // Textes des etapes : chaque bloc connait son intervalle dans le voyage
 const blocs=[...document.querySelectorAll('[data-de]')].map(e=>({e,de:+e.dataset.de,a:+e.dataset.a}));
 // Au depart, tous les textes sont dessines une fois, quasi invisibles, pour que leur apparition ne coute plus rien
 let encre=true;const intro=document.querySelector('#intro');intro.style.willChange='opacity,transform';for(const b of blocs)b.e.style.visibility='visible';document.body.classList.add('encre');setTimeout(()=>{encre=false;document.body.classList.remove('encre');},1400);
 function textes(v){for(const b of blocs){if(encre)continue;const pret=!mobile||(v>b.de-.45&&v<b.a+.2);if(pret!==b.pret){b.pret=pret;b.e.style.visibility=pret?'visible':'hidden';}const o=T.MathUtils.smoothstep(v,b.de,b.de+.05)*(1-T.MathUtils.smoothstep(v,b.a-.05,b.a));if(Math.abs((b.o??-1)-o)<.002)continue;b.o=o;b.e.style.opacity=o;b.e.inert=o<=.01;b.e.style.transform=reduced||b.e.classList.contains('contact')?'none':`translate3d(0,${((v-(b.de+b.a)/2)*(mobile?-70:-160)).toFixed(2)}px,0)`;}}
 function allege(l){l.scene.traverse(o=>{for(let p=o;p;p=p.parent)if(p===l.train)return;if(o.isLight){o.shadow?.map?.dispose();if(o.shadow)o.shadow.map=null;return;}if(!o.geometry)return;o.geometry.dispose();for(const m of [].concat(o.material)){for(const v of Object.values(m))if(v?.isTexture&&!v.isRenderTargetTexture&&v!==env)v.dispose();for(const u of Object.values(m.userData.u??{}))if(u.value?.isTexture)u.value.dispose();}});}
 function passe(i){cache();highlight(hovered,false);hovered=null;iLieu=i;const l=lieux[i];brumes.forEach((f,k)=>{if(f)f.enabled=k===i;});camera.near=l?.near??.1;camera.far=l?.far??900;const e=l?l.env:localEnv,a=l?.allume??1;for(const m of matsTrain){m.envMap=e;if(m.userData.allume)m.userData.allume.value=a;}document.body.dataset.lieu=LIEUX[i];if(mobile)lieux.forEach((l,k)=>{if(l&&Math.abs(k-i)>1&&!l.repos){l.repos=true;allege(l);}else if(l&&Math.abs(k-i)<=1)l.repos=false;});for(const a of document.querySelectorAll('nav a'))a.dataset.i==i?a.setAttribute('aria-current','step'):a.removeAttribute('aria-current');post.regarde(LIEUX[i]);leadRoot.traverse(o=>{if(o.material?.userData.ouverture)o.material.userData.ouverture.value=0;});}
 // Les autres lieux se preparent l'un apres l'autre, une fois le quai affiche
 const rate=new Set(),suivant=()=>{const l=[];for(let i=1;i<N_LIEUX;i++)if(!lieux[i]&&!rate.has(i))l.push(i);l.sort((a,b)=>(Math.abs(a-besoin-.3)-Math.abs(b-besoin-.3)));const i=l[0];return i===undefined?0:((Q.n<=1||mobile)&&Math.abs(i-besoin)>1?-1:i);};
 const prepare=async()=>{for(;;){const i=suivant();if(!i)break;if(i<0){await new Promise(r=>setTimeout(r,600));continue;}const t0=performance.now();rythme.t=t0;rythme.occupe=()=>Math.abs(elan)>.012&&Math.abs(i-besoin)>1;await pause();try{const s=await FABRIQUES[i]({renderer,camera,gltf,env,materials,lead:leadRoot,coach:cabines,modeles,aplati,mobile,textureLoader,silhouette,lampe:lamp.scene});await pause();
  // Chauffe par petits lots : textures, programmes, puis geometries, en rendant la main entre chaque
  const rt=new T.WebGLRenderTarget(8,8,{type:T.HalfFloatType});s.scene.updateMatrixWorld(true);const obj=[],tx=new Set();s.scene.traverse(o=>{if(o.isMesh||o.isPoints||o.isLine){obj.push(o);for(const m of [].concat(o.material)){for(const v of Object.values(m))if(v?.isTexture&&!v.isRenderTargetTexture&&v.image)tx.add(v);for(const u of Object.values({...m.uniforms,...m.userData.u}))if(u?.value?.isTexture&&!u.value.isRenderTargetTexture&&u.value.image)tx.add(u.value);}}});
  let tl=performance.now();const souffle=async()=>{if(performance.now()-tl>9){await pause();tl=performance.now();}};for(const v of tx){renderer.initTexture(v);await souffle();}
  const lots=[...s.scene.children].filter(o=>!o.isLight);const attente_=[];for(const o of lots){renderer.setRenderTarget(rt);attente_.push(renderer.compileAsync(o,camera,s.scene));renderer.setRenderTarget(null);await souffle();}await Promise.all(attente_);await pause();
  {const c=camera.clone(),v=new T.Vector3();c.far=s.far;c.near=s.near;c.fov=95;c.updateProjectionMatrix();s.maj(0,.01,.3,true);s.camera(.05,c.position,v);c.lookAt(v);const vis=obj.filter(o=>o.visible&&!o.isReflector),cul=vis.map(o=>o.frustumCulled);vis.forEach(o=>{o.visible=false;});const mir=obj.filter(o=>o.isReflector&&o.visible);mir.forEach(o=>o.visible=false);
   for(let k=0;k<vis.length;k+=8){const l=vis.slice(k,k+8);l.forEach(o=>{o.visible=true;o.frustumCulled=false;});const au=renderer.shadowMap.autoUpdate;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=k===0;renderer.setRenderTarget(rt);renderer.render(s.scene,c);renderer.setRenderTarget(null);renderer.shadowMap.autoUpdate=au;l.forEach(o=>o.visible=false);await souffle();}
   vis.forEach((o,k)=>{o.visible=true;o.frustumCulled=cul[k];});mir.forEach(o=>o.visible=true);await pause();const au=renderer.shadowMap.autoUpdate;renderer.shadowMap.needsUpdate=true;renderer.setRenderTarget(rt);renderer.render(s.scene,c);renderer.setRenderTarget(null);renderer.shadowMap.autoUpdate=au;}rt.dispose();await pause();
  const ct=new T.WebGLCubeRenderTarget(256,{type:T.HalfFloatType}),cc=new T.CubeCamera(.3,s.far,ct);cc.position.set(...s.sonde);cc.updateMatrixWorld(true);s.cache.forEach(o=>o.visible=false);renderer.shadowMap.autoUpdate=true;cc.update(renderer,s.scene);s.cache.forEach(o=>o.visible=true);await pause();const pg=new T.PMREMGenerator(renderer);s.env=pg.fromCubemap(ct.texture).texture;pg.dispose();ct.dispose();await pause();
  s.uniforms.uSoleil.value=s.soleil;ajouteBrume(i,s);s.cibles=faitCibles(s.interactifs);reglables(s.scene);s.qualite?.(Q);if(brumes[i].uniforms.quality)brumes[i].uniforms.quality.value=Q.pas;await Promise.all([.02,.16,.3,.45,.6,.75,.9,.99].map(q=>new Promise((ok,ko)=>repet.push(()=>{try{repete(i,s,q);ok();}catch(e){ko(e);}}))));lieux[i]=s;stats[LIEUX[i]]=true;performance.mark(LIEUX[i]);(stats.prepa??={})[LIEUX[i]]=Math.round(performance.now()-t0);}catch(e){stats.errors.push(LIEUX[i]+' '+e.message);console.error(e);rate.add(i);}}};
 setTimeout(prepare,mobile?2500:1200);
}catch(error){stats.errors.push(error.message);console.error(error);document.querySelector('#loading p').textContent='La scène n’a pas pu être chargée.';document.querySelector('#loading').setAttribute('role','alert');}

addEventListener('scroll',()=>{forcedProgress=null;},{passive:true});
const nav=document.querySelector('header nav'),bn=document.querySelector('#etapes');bn.addEventListener('click',()=>{const o=nav.classList.toggle('ouvert');bn.setAttribute('aria-expanded',String(o));});
const ferme=()=>{nav.classList.remove('ouvert');bn.setAttribute('aria-expanded','false');};addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('ouvert')){ferme();bn.focus();}});
document.addEventListener('click',e=>{const a=e.target.closest('header nav a,.monogram');if(a){e.preventDefault();ferme();window.scrollTo(0,(a.dataset.i?+a.dataset.i+.16:0)/N_LIEUX*(document.documentElement.scrollHeight-innerHeight));}else if(!e.target.closest('#etapes'))ferme();});
canvas.addEventListener('pointerdown',e=>pointer.set(e.clientX/LV*2-1,-e.clientY/HV*2+1));canvas.addEventListener('pointermove',e=>{pointer.set(e.clientX/LV*2-1,-e.clientY/HV*2+1);mouseX=e.clientX/LV-.5;mouseY=e.clientY/HV-.5;if(dragging){dragX=T.MathUtils.clamp(dragX+(e.clientX-lastX)*.0011,-.9,.9);dragY=T.MathUtils.clamp(dragY+(e.clientY-lastY)*.0009,-.5,.5);}lastX=e.clientX;lastY=e.clientY;});
canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')return;dragging=true;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(e.pointerId);});
canvas.addEventListener('pointerup',()=>{dragging=false;});canvas.addEventListener('pointercancel',()=>{dragging=false;});canvas.addEventListener('pointerleave',()=>{mouseX=mouseY=0;pointer.set(3,3);});
document.querySelector('#motion').addEventListener('click',()=>{paused=!paused;const b=document.querySelector('#motion');b.setAttribute('aria-pressed',String(paused));b.textContent=paused?'Reprendre':'Pause';});
reducedQuery.addEventListener('change',e=>{reduced=e.matches;stats.reducedMotion=reduced;});
