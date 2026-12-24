import * as T from 'three';
// Peinture calculee sur la coque : lignes nettes a toute distance, raccordees a la verriere.
export function peinture(gouttes,rugo,voiture,battant=false){const ouverture={value:0};
 const m=new T.MeshPhysicalMaterial({name:'Carbody paint',color:0xffffff,roughness:.34,metalness:.05,clearcoat:1,clearcoatRoughness:.06,normalMap:gouttes,normalScale:new T.Vector2(.035,.035),envMapIntensity:1.15});
 if(!voiture&&!battant)m.userData.ouverture=ouverture;m.onBeforeCompile=s=>{s.uniforms.ouverture=ouverture;s.vertexShader='varying vec3 vCoque;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCoque=position;');
 s.fragmentShader='uniform float ouverture;varying vec3 vCoque;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 float cx=clamp(abs(vCoque.x)/1.64,0.,1.),cy=clamp((vCoque.y-1.96)/1.94,-1.,1.);
 float th=atan(pow(cx,1.3889),sign(cy)*pow(abs(cy),1.3889)+1e-5);float z=vCoque.z;
 float e=max(fwidth(th),.0015),ez=max(fwidth(z),.004);
 vec3 creme=vec3(.80,.765,.68),rouge=vec3(.46,.018,.022);
 float bas=${voiture?'1.76':'min(1.76,1.47+max(0.,z-4.55)*.075)'};float avant=${voiture?'-9.':'7.62-2.9*pow(min(th,1.47)/1.47,1.5)'};
 float r=smoothstep(.80-e,.80+e,th)*(1.-smoothstep(bas-e,bas+e,th))*smoothstep(avant-ez,avant+ez,z);
 float filet=smoothstep(bas+.022-e,bas+.022+e,th)*(1.-smoothstep(bas+.036-e,bas+.036+e,th))*smoothstep(avant,avant+.4,z);
 vec3 c=mix(creme,rouge,r);c=mix(c,vec3(.55,.36,.13),filet*.8);
 c=mix(c,vec3(.33,.34,.36),(1.-smoothstep(.60-e,.60+e,th))*smoothstep(7.5,7.52,z+${voiture?'9.':'0.'}));
 c=mix(c,vec3(.03,.034,.04),smoothstep(2.62,2.62+e*2.,th)*step(${voiture?'-9.':'1.2'},z));
 float joint=1.-smoothstep(.006,.006+ez,abs(mod(z+.4,5.)-2.5));c*=1.-.6*joint*step(4.8,z+${voiture?'9.':'0.'});
 ${voiture?'':`vec2 pq=abs(vec2(z-7.85,vCoque.y-2.02))-vec2(.40,1.0)+.16;float pd=length(max(pq,0.))+min(max(pq.x,pq.y),0.)-.16;float pw=fwidth(pd)+.001;${battant?'if(pd>0.)discard;':'if(ouverture>.5&&vCoque.x>.5&&pd<0.)discard;'}c*=1.-.8*(1.-smoothstep(.009,.009+pw*1.5,abs(pd)))*step(.5,cx);
 vec2 hq=abs(vec2(z-7.85,vCoque.y-2.42))-vec2(.21,.40)+.1;float hd=length(max(hq,0.))+min(max(hq.x,hq.y),0.)-.1;c=mix(c,vec3(.012,.014,.018),(1.-smoothstep(-pw,pw,hd))*step(.5,cx));`}
 diffuseColor.rgb=c;`);};
 m.customProgramCacheKey=()=>'peinture'+voiture+battant;return m;
}
// Vitre : cadre noir a coins arrondis, cabine chaude visible derriere.
export function vitres(){
 const m=new T.MeshPhysicalMaterial({name:'Cabin window',color:0x05070a,roughness:.05,clearcoat:1,clearcoatRoughness:.03,transparent:true,depthWrite:false,side:T.FrontSide,envMapIntensity:1});
 m.defines={...m.defines,USE_UV:''};m.userData.allume={value:1};
 m.onBeforeCompile=s=>{s.uniforms.allume=m.userData.allume;s.fragmentShader='uniform float allume;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec2 q=abs(vUv-.5)*vec2(2.25,1.16)-vec2(1.045,.50)+.13;float sd=length(max(q,0.))+min(max(q.x,q.y),0.)-.13;float w=fwidth(sd)+.002;float cadre=smoothstep(-w,w,sd);diffuseColor.a=mix(.16,1.,cadre);`)
 .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 totalEmissiveRadiance+=(1.-cadre)*allume*vec3(1.,.50,.17)*(.035+.16*pow(clamp(vUv.y,0.,1.),1.6)+.25*(allume-1.));`);};
 m.customProgramCacheKey=()=>'vitres';return m;
}
export function cabine(m){const n=m.name;if(m.userData.fait)return;m.userData.fait=true;
 if(n==='Lampe'){m.emissive=new T.Color(1,.52,.2);m.emissiveIntensity=3.2;return;}
 if(n==='Marchepied'||n==='Girouette')return;
 if(n.startsWith('Cab | ')){m.emissive=m.color.clone().multiply(new T.Color(1,.80,.56));m.emissiveIntensity=1.25;
  m.onBeforeCompile=s=>{s.vertexShader='varying vec3 vNo,vPo;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPo=position;vNo=objectNormal;');
   s.fragmentShader='varying vec3 vNo,vPo;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`vec3 q=normalize(vNo);float haut=.30+.70*smoothstep(1.1,3.0,vPo.y);
   float zl=mod(vPo.z-9.675+1.25,2.5)-1.25;vec3 dl=vPo-vec3(sign(vPo.x)*1.36,2.02,vPo.z-zl);float lampe=exp(-dot(dl,dl)*3.2);
   totalEmissiveRadiance*=haut*(.22+.50*max(q.y,0.)+.26*abs(q.x)+.17*abs(q.z)+.5*max(-q.y,0.))+lampe*1.5;`);};
  m.customProgramCacheKey=()=>'cab';return;}
 const c={'Cabin ceiling':[1,.62,.28,1.5],'Upholstery tobacco':[.30,.045,.02,.8],'Seat shell':[.62,.40,.2,.7],'Antique brass':[.6,.35,.1,.8]}[n];
 if(c){m.emissive=new T.Color(c[0],c[1],c[2]);m.emissiveIntensity=c[3]*.8;m.onBeforeCompile=s=>{s.vertexShader='varying vec3 vNo;\n'+s.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nvNo=objectNormal;');s.fragmentShader='varying vec3 vNo;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','vec3 q=normalize(vNo);totalEmissiveRadiance*=.16+.62*max(q.y,0.)+.30*abs(q.z)*(q.z<0.?1.:.45)+.10*abs(q.x)+.8*max(-q.y,0.);');};}
 if(n.includes('Ivory LED')){m.emissive=new T.Color(1,.62,.27);m.emissiveIntensity=9;}
}
function relief(n,f){const c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d'),d=x.createImageData(n,n);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const h=(a,b)=>f(((a+n)%n)/n,((b+n)%n)/n),dx=h(i-1,j)-h(i+1,j),dy=h(i,j-1)-h(i,j+1),k=(j*n+i)*4;d.data[k]=128+dx*110;d.data[k+1]=128+dy*110;d.data[k+2]=235;d.data[k+3]=255;}
 x.putImageData(d,0,0);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t;}
let maille,serge;
export function tissus(o,vent){const n=o.material.name;
 maille??=relief(256,(u,v)=>{const a=v*24,c=Math.abs(a%1-.5)*2,b=(u*24+c*.5)%1;return (1-c*c)*(.55+.45*Math.sin(b*Math.PI));});
 serge??=relief(128,(u,v)=>.5+.5*Math.sin((u+v)*Math.PI*2*16));
 const P=(p)=>new T.MeshPhysicalMaterial({name:n,...p});
 if(n==='Coat wool')o.material=vent(P({color:0x15181c,roughness:.7,normalMap:serge,normalScale:new T.Vector2(.35,.35),sheen:.7,sheenRoughness:.5,sheenColor:new T.Color(.07,.08,.10),clearcoat:.12,clearcoatRoughness:.5}),'coat');
 else if(n==='Scarf knit')o.material=vent(P({color:0x9c0f16,roughness:.92,normalMap:maille,normalScale:new T.Vector2(1.1,1.1),sheen:1,sheenRoughness:.6,sheenColor:new T.Color(.5,.06,.05)}),'scarf');
 else if(n.startsWith('Hair'))o.material=P({color:n.includes('fine')?0x3a2010:0x1d0f08,roughness:.42,sheen:.6,sheenColor:new T.Color(.10,.05,.02)});
 else if(n.includes('leather'))o.material=P({color:0x140d09,roughness:.42,clearcoat:.4,clearcoatRoughness:.35});
 else if(n==='Trousers')o.material=P({color:0x14171c,roughness:.8});
}
