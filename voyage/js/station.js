import * as T from 'three';
import {box,curve,seeded} from './materials.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
// Lierre suspendu au bord de la marquise et hortensias : vraies feuilles, vrais petales, en instances.
function vegetation(scene){
 const rnd=seeded(311),d=new T.Object3D(),col=new T.Color();
 const s=new T.Shape();[[0,-.5],[.16,-.42],[.46,-.36],[.34,-.08],[.5,.2],[.2,.2],[0,.55],[-.2,.2],[-.5,.2],[-.34,-.08],[-.46,-.36],[-.16,-.42]].forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));
 const lg=new T.ShapeGeometry(s);const p=lg.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,-Math.abs(p.getX(i))*.35-p.getY(i)**2*.25);lg.computeVertexNormals();
 const leaf=new T.InstancedMesh(lg,new T.MeshPhysicalMaterial({color:0xffffff,roughness:.42,clearcoat:.5,clearcoatRoughness:.25,side:T.DoubleSide}),5200);let n=0;const twigs=[];
 for(let k=0;k<150&&n<5000;k++){const z=-12.6+Math.pow(rnd(),1.5)*30,x=3.05+rnd()*.35,len=.25+Math.pow(rnd(),2.2)*1.55;let px=x,py=5.55,pz=z;const pts=[[px,py,pz]];
  for(let l=0;l<len;l+=.05){px+=(rnd()-.5)*.035;pz+=(rnd()-.5)*.035;py-=.05;if(n%4==0)pts.push([px,py,pz]);d.position.set(px+(rnd()-.5)*.16,py,pz+(rnd()-.5)*.16);d.rotation.set(-.5+rnd()*.9,rnd()*6.28,(rnd()-.5)*1.5);d.scale.setScalar(.075+rnd()*.075);d.updateMatrix();leaf.setMatrixAt(n,d.matrix);col.setHSL(.27+rnd()*.07,.42+rnd()*.2,.10+rnd()*.13).multiplyScalar(.55);leaf.setColorAt(n,col);n++;}
 }leaf.count=n;leaf.castShadow=false;scene.add(leaf);
 const pg=[];for(let i=0;i<4;i++){const g=new T.CircleGeometry(.5,10);g.scale(1,.85,1);g.translate(.45,0,0);const q=g.attributes.position;for(let j=0;j<q.count;j++)q.setZ(j,.35*q.getX(j)**2);g.rotateZ(i*Math.PI/2);pg.push(g);}const fg=mergeGeometries(pg);fg.computeVertexNormals();
 const petit=matchMedia('(max-width:700px)').matches,heads=[];for(const z of [-14,-3,9,23,37,51])for(let i=0;i<17;i++)heads.push([8.3+(rnd()-.5)*1.0,1.0+rnd()*.42,z+(rnd()-.5)*1.75,.12+rnd()*.05]);
 for(const [x,y,z] of [[4.93,.52,-12.02],[5.12,.63,-11.9],[4.78,.40,-12.12],[5.25,.46,-12.1],[5.0,.36,-12.25],[5.35,.72,-11.75],[5.45,.55,-11.9]])if(!petit)heads.push([x,y,z,.105]);else if(x<5.2)heads.push([x,y-.24,z,.085]);
 const per=petit?70:130,fl=new T.InstancedMesh(fg,new T.MeshPhysicalMaterial({color:0xffffff,roughness:.6,sheen:.5,side:T.DoubleSide}),heads.length*per);let f=0;const v=new T.Vector3(),o=new T.Vector3();
 for(const h of heads){const hue=.955+rnd()*.03;for(let i=0;i<per;i++){const y=1-1.65*(i+.5)/per,r=Math.sqrt(Math.max(0,1-y*y)),a=i*2.39996;v.set(r*Math.cos(a),y,r*Math.sin(a));o.set(h[0],h[1],h[2]).addScaledVector(v,h[3]*(.92+rnd()*.12));d.position.copy(o);d.lookAt(o.clone().add(v));d.rotateZ(rnd()*6);d.scale.setScalar(h[3]*(petit?.25:.185));d.updateMatrix();fl.setMatrixAt(f,d.matrix);col.setHSL(hue,.62+rnd()*.12,.42+rnd()*.22);fl.setColorAt(f++,col);}}
 scene.add(fl);
 const lf2=new T.InstancedMesh(lg,leaf.material,heads.length*16);let m=0;for(const h of heads)for(let i=0;i<16;i++){d.position.set(h[0]+(rnd()-.5)*.42,h[1]-.08-rnd()*.25,h[2]+(rnd()-.5)*.42);d.rotation.set(-1.2+rnd()*.8,rnd()*6.28,rnd());d.scale.set(.13+rnd()*.06,.19+rnd()*.06,.15);d.updateMatrix();lf2.setMatrixAt(m,d.matrix);col.setHSL(.29+rnd()*.05,.4,.05+rnd()*.07);lf2.setColorAt(m++,col);}scene.add(lf2);
}
export function buildStation(scene,m){
 const group=new T.Group();group.name='Station architecture';scene.add(group);const random=seeded(88);
 const g=new T.PlaneGeometry(9.7,104);g.setAttribute('uv1',g.attributes.uv.clone());const floor=new T.Mesh(g,m.ground);floor.rotation.x=-Math.PI/2;floor.position.set(5.15,0,28);floor.receiveShadow=true;group.add(floor);
 box(group,m.stone,5.2,-.4,28,10,.79,104);
 // Individually set coping stones and the two steel running rails.
 const edge=new T.InstancedMesh(new T.BoxGeometry(.37,.2,.96),m.stone,106);const dummy=new T.Object3D();
 for(let i=0;i<106;i++){dummy.position.set(.35,-.04,-24+i);dummy.updateMatrix();edge.setMatrixAt(i,dummy.matrix);}edge.castShadow=true;edge.receiveShadow=true;group.add(edge);
 const railmat=new T.MeshStandardMaterial({color:0x788591,metalness:.94,roughness:.22});
 const ballastMat=new T.MeshStandardMaterial({color:0x202c36,roughness:.89});box(group,ballastMat,-2.1,-.9,40,4.7,.32,160);
 for(const x of [-2.95,-1.45]){box(group,railmat,x,-.54,40,.075,.09,160);box(group,m.iron,x,-.66,40,.045,.18,160);box(group,m.iron,x,-.765,40,.17,.045,160);}
 const sleepers=new T.InstancedMesh(new T.BoxGeometry(2.85,.13,.23),m.wood,220);
 for(let i=0;i<220;i++){dummy.position.set(-2.2,-.79,-40+i*.7);dummy.updateMatrix();sleepers.setMatrixAt(i,dummy.matrix);}sleepers.receiveShadow=true;group.add(sleepers);
 const stones=new T.InstancedMesh(new T.IcosahedronGeometry(.065,0),ballastMat,5200);
 for(let i=0;i<5200;i++){dummy.position.set(-4.3+random()*4.1,-.78+random()*.035,-30+random()*130);dummy.rotation.set(random()*6,random()*6,random()*6);dummy.scale.set(.5+random(),.5+random(),.5+random());dummy.updateMatrix();stones.setMatrixAt(i,dummy.matrix);}stones.receiveShadow=true;group.add(stones);dummy.scale.setScalar(1);
 // Masonry facade, each block catches grazing lamplight.
 const facade=new T.InstancedMesh(new T.BoxGeometry(.42,.42,.83),m.stone,13*120);let count=0;
 for(let row=0;row<13;row++)for(let i=0;i<120;i++){
  dummy.position.set(9.7+(random()-.5)*.045,.24+row*.43,-23+i*.86+(row%2)*.43);dummy.rotation.set(0,0,0);dummy.updateMatrix();facade.setMatrixAt(count,dummy.matrix);facade.setColorAt(count,new T.Color().setRGB(.70+random()*.3,.67+random()*.26,.58+random()*.27));count++;
 }facade.receiveShadow=true;facade.castShadow=true;group.add(facade);
 box(group,m.stone,9.55,.18,28,.62,.35,104);box(group,m.stone,9.55,5.5,28,.65,.25,104);
 const interiorMat=new T.MeshStandardMaterial({color:0x2c1809,emissive:0xff9b3b,emissiveIntensity:1.1,roughness:.34});
 for(let z=-15;z<80;z+=7){
  // Arched frame with real depth, inset glass and wooden muntins.
  const arch=new T.Shape();arch.moveTo(-.85,0);arch.lineTo(.85,0);arch.lineTo(.85,2);arch.absarc(0,2,.85,0,Math.PI,false);arch.closePath();
  const hole=new T.Path();hole.moveTo(-.73,.12);hole.lineTo(-.73,2);hole.absarc(0,2,.73,Math.PI,0,true);hole.lineTo(.73,.12);hole.closePath();arch.holes.push(hole);
  const frame=new T.Mesh(new T.ExtrudeGeometry(arch,{depth:.13,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.025,bevelThickness:.02}),m.wood);frame.rotation.y=-Math.PI/2;frame.position.set(9.44,.8,z);group.add(frame);frame.castShadow=true;
  box(group,interiorMat,9.39,1.9,z,.04,2.2,1.47);
  for(const dz of [-.36,0,.36])box(group,m.wood,9.27,1.92,z+dz,.13,2.3,.04);
  for(const y of [1.35,2.0,2.65])box(group,m.wood,9.27,y,z,.13,.045,1.52);
  box(group,m.stone,9.24,.78,z,.65,.15,2.0);
 }
 // Timber canopy: roof above, deep rafters and wrought iron brackets below.
 box(group,m.wood,6.6,5.7,28,7,.2,104);
 for(let x=3.25;x<10;x+=.29)box(group,m.wood,x,5.55,28,.025,.08,104);
 for(const x of [3.3,6.6,9.2])box(group,m.wood,x,5.36,28,.16,.3,104);
 for(let z=-17;z<82;z+=6){
  box(group,m.wood,6.6,5.4,z,6.8,.22,.21);
  curve(group,[[9.25,3.8,z],[8.8,4.35,z],[7.6,4.95,z],[5.3,5.28,z],[3.3,5.3,z]],.055,m.iron);
  curve(group,[[9.25,4.25,z],[8.85,4.25,z],[8.6,4.5,z],[8.85,4.75,z],[9.1,4.55,z]],.024,m.iron);
  curve(group,[[6.2,5.25,z],[6.35,4.95,z],[6.65,4.9,z],[6.8,5.2,z]],.022,m.iron);
  box(group,m.iron,9.19,4.5,z,.1,1.7,.15);
 }
 // Warm lanterns: glass chamber, six iron ribs, shaped caps and suspension.
 const interactives=[],lights=[],bulbs=[];
 const paneMat=new T.MeshPhysicalMaterial({color:0xffd18a,emissive:0xff9a3c,emissiveIntensity:1.5,roughness:.23,metalness:.05,transparent:true,opacity:.42,side:T.DoubleSide});
 for(let z=-5;z<80;z+=10){
  const lantern=new T.Group();lantern.name='Lanterne du quai';lantern.position.set(4.6,4.05,z);group.add(lantern);
  const chain=curve(lantern,[[0,.54,0],[.025,.85,0],[0,1.35,0]],.018,m.iron);
  for(const [y,r1,r2,h] of [[.35,.27,.12,.16],[-.35,.12,.24,.14],[.46,.11,.015,.11]]){
   const cap=new T.Mesh(new T.CylinderGeometry(r2,r1,h,6),m.iron);cap.position.y=y;lantern.add(cap);
  }
  const chamber=new T.Mesh(new T.CylinderGeometry(.235,.165,.58,6,1,true),paneMat.clone());lantern.add(chamber);chamber.name='lantern';chamber.userData.kind='lantern';interactives.push(chamber);
  for(let i=0;i<6;i++){const a=i/6*Math.PI*2;curve(lantern,[[Math.cos(a)*.165,-.3,Math.sin(a)*.165],[Math.cos(a)*.235,.3,Math.sin(a)*.235]],.013,m.iron);}
  const bulb=new T.Mesh(new T.SphereGeometry(.055,12,8),m.amber);lantern.add(bulb);bulbs.push(bulb);
  if(z>30)continue; // au loin, le halo et la carte de lumiere suffisent
  const light=new T.PointLight(0xffaa5c,27,18,2);light.position.set(4.6,4.04,z);scene.add(light);lights.push(light);chamber.userData.light=light;
  if(z===-5||z===5){light.castShadow=true;light.shadow.mapSize.set(512,512);light.shadow.bias=-.002;light.shadow.normalBias=.035;light.shadow.camera.near=.3;light.shadow.camera.far=16;}
 }
 // Planters and flowers: instanced stems, leaves and petal meshes, never a scene billboard.
 const leafMat=new T.MeshStandardMaterial({color:0x263e16,roughness:.58,side:T.DoubleSide});const flowerMat=new T.MeshStandardMaterial({color:0xa33158,roughness:.78,side:T.DoubleSide});
 const leaves=new T.InstancedMesh(new T.SphereGeometry(1,6,4),leafMat,1400);const flowers=new T.InstancedMesh(new T.SphereGeometry(1,7,5),flowerMat,900);let li=0,fi=0;
 for(const z of [-14,-3,9,23,37,51]){
  box(group,m.wood,8.35,.38,z,1.0,.76,1.65);
  for(let dz=-.75;dz<.85;dz+=.19)box(group,m.wood,7.83,.38,z+dz,.055,.78,.045);
  for(const y of [.12,.66])box(group,m.iron,7.79,y,z,.035,.035,1.74);
  for(let i=0;i<0;i++){
   const a=random()*6.28,r=Math.sqrt(random());dummy.position.set(8.35+Math.cos(a)*r*.65,.75+random()*.65,z+Math.sin(a)*r*.9);dummy.rotation.set(random()*4,random()*6,random()*3);dummy.scale.set(.15,.025,.075);dummy.updateMatrix();leaves.setMatrixAt(li++,dummy.matrix);
  }
  for(let i=0;i<0;i++){
   const a=random()*6.28,r=Math.sqrt(random());dummy.position.set(8.35+Math.cos(a)*r*.54,1.0+random()*.4,z+Math.sin(a)*r*.74);dummy.rotation.set(random()*6,random()*6,random()*6);dummy.scale.set(.065,.033,.08);dummy.updateMatrix();flowers.setMatrixAt(fi,dummy.matrix);flowers.setColorAt(fi,new T.Color().setHSL(.94+random()*.035,.6,.35+random()*.2));fi++;
  }
 }leaves.count=li;flowers.count=fi;leaves.castShadow=true;flowers.castShadow=true;group.add(leaves,flowers);
 // Merge static opaque pieces by material to avoid hundreds of draw calls.
 const buckets=new Map();group.updateMatrixWorld(true);
 group.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&o!==floor&&!o.material.transparent&&!interactives.includes(o)&&!bulbs.includes(o)){const k=o.material.uuid;if(!buckets.has(k))buckets.set(k,{mat:o.material,geos:[],meshes:[]});const b=buckets.get(k);const geo=o.geometry.clone().applyMatrix4(o.matrixWorld);geo.deleteAttribute('uv1');b.geos.push(geo);b.meshes.push(o);}});
 for(const b of buckets.values()){const geom=mergeGeometries(b.geos.map(g=>g.index?g.toNonIndexed():g),false);if(!geom)continue;const combined=new T.Mesh(geom,b.mat);combined.castShadow=true;combined.receiveShadow=true;scene.add(combined);for(const o of b.meshes)o.removeFromParent();}
 vegetation(scene);
 return {group,interactives,lights,bulbs};
}
export function buildLandscape(scene){
 const random=seeded(18),group=new T.Group();group.name='Real geometry / distant valley';scene.add(group);
 const stone=new T.MeshStandardMaterial({color:0x283c4a,roughness:1});
 // A continuous terrain surface across the lake with ridges, not layered images.
 const nx=110,nz=50,verts=[],colors=[],indices=[];
 function height(x,z){const ridge=18+15*Math.sin(x*.018+2)+5*Math.sin(x*.051)+3*Math.sin(z*.04+x*.024);const slope=T.MathUtils.smoothstep(z,60,150);return Math.max(-3,(ridge+Math.sin(z*.018)*22+Math.sin(x*.08+z*.035)*3)*slope-2);}
 for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
  const x=-330+i*5,z=60+j*6,y=height(x,z);verts.push(x,y,z);
  const c=new T.Color().setRGB(.015+random()*.009,.03+random()*.012,.045+random()*.012);colors.push(c.r,c.g,c.b);
 }
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const k=j*(nx+1)+i;indices.push(k,k+1,k+nx+1,k+1,k+nx+2,k+nx+1);}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();const terrain=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide}));group.add(terrain);
 // Village composed of houses, roofs, lit window openings and a church spire.
 const wall=new T.MeshStandardMaterial({color:0x7a7364,roughness:1});const roof=new T.MeshStandardMaterial({color:0x202e3b,roughness:.8});const lit=new T.MeshStandardMaterial({color:0xffc274,emissive:0xffac50,emissiveIntensity:2.2});
 for(let i=0;i<48;i++){
  const x=-110+random()*105,z=112+random()*35,y=height(x,z);const w=2+random()*2,h=2+random()*2,d=2.8+random()*2;
  box(group,wall,x,y+h/2,z,w,h,d);
  const r=new T.Mesh(new T.ConeGeometry(1,1,4),roof);r.scale.set(w*.79,h*.45,d*.79);r.rotation.y=Math.PI/4;r.position.set(x,y+h+h*.225,z);group.add(r);
  for(let a=0;a<3;a++)if(random()>.35)box(group,lit,x-w*.32+a*w*.32,y+h*.55,z-d/2-.015,.25,.48,.025);
 }
 const cx=-64,cz=125,cy=height(cx,cz);box(group,wall,cx,cy+5,cz,3.5,10,3.3);box(group,wall,cx+3.1,cy+2,cz+2,6,4,7);
 const spire=new T.Mesh(new T.ConeGeometry(2.5,8,4),roof);spire.rotation.y=Math.PI/4;spire.position.set(cx,cy+14,cz);group.add(spire);box(group,lit,cx,cy+8,cz-1.67,.65,1.8,.03);
 const treeMat=new T.MeshStandardMaterial({color:0x142d2d,roughness:1});const treeParts=[];for(const [x,y,z,s] of [[0,.1,0,.42],[-.2,0,.03,.3],[.2,-.08,-.03,.31],[0,-.2,.15,.3]]){const g=new T.IcosahedronGeometry(s,1);g.scale(1,1.4,1);g.translate(x,y,z);treeParts.push(g);}const trees=new T.InstancedMesh(mergeGeometries(treeParts),treeMat,1800);const dummy=new T.Object3D();
 for(let i=0;i<1800;i++){const x=-280+random()*350,z=75+random()*220,y=height(x,z),h=1.5+random()*4;dummy.position.set(x,y+h/2,z);dummy.scale.set(h*.8,h,h*.8);dummy.rotation.y=random()*6;dummy.updateMatrix();trees.setMatrixAt(i,dummy.matrix);}group.add(trees);
 // Lac : houle fine, reflet du ciel selon l'angle et trainees des lumieres du village.
 const water=new T.Mesh(new T.PlaneGeometry(1000,900),new T.ShaderMaterial({uniforms:{uTime:{value:0}},vertexShader:'varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
 fragmentShader:`uniform float uTime;varying vec3 p;float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
 float hh(vec2 q){return n(q+uTime*.12)*.6+n(q*2.1-uTime*.17)*.4;}
 void main(){vec3 V=normalize(cameraPosition-p);float d=length(cameraPosition-p);vec2 q=p.xz*vec2(.9,1.7);float e=.12;float amp=1./(1.+d*.02);vec3 N=normalize(vec3((hh(q)-hh(q+vec2(e,0)))*amp*1.3,1.,(hh(q)-hh(q+vec2(0,e)))*amp*1.3));
 float F=.03+.97*pow(1.-max(dot(N,V),0.),4.);vec3 R=reflect(-V,N);vec3 ciel=mix(vec3(.034,.062,.120),vec3(.012,.028,.07),smoothstep(0.,.6,abs(R.y)));vec3 c=mix(vec3(.004,.010,.020),ciel,clamp(F,0.,1.));
 float az=atan(p.x-cameraPosition.x,p.z-cameraPosition.z);float s=0.;for(int i=0;i<9;i++){float a=.36+float(i)*.052+.02*sin(float(i)*7.);s+=exp(-pow((az-a+N.x*.35)/.0032,2.))*(.5+.5*h(vec2(float(i),2.)));}
 c+=vec3(1.,.55,.2)*s*.30*smoothstep(8.,60.,d)*(.35+.65*n(vec2(az*40.,p.z*.8+uTime*.5)));gl_FragColor=vec4(c,1.);}`}));water.rotation.x=-Math.PI/2;water.position.set(-340,-1.15,0);scene.add(water);
 // Merge village opaque geometry to a few draws.
 group.updateMatrixWorld(true);for(const mat of [wall,roof,lit]){const objects=[];group.traverse(o=>{if(o.isMesh&&o.material===mat)objects.push(o);});const geos=objects.map(o=>o.geometry.clone().applyMatrix4(o.matrixWorld));const merged=mergeGeometries(geos);if(merged){group.add(new T.Mesh(merged,mat));objects.forEach(o=>o.removeFromParent());}}
 group.position.set(-70,0,130);return {group,water};
}
