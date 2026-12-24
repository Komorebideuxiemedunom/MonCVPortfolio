import * as T from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';
export const rand=(a,b)=>a+(b-a)*Math.random();
export function seeded(seed=44){return()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};}
export function box(parent,material,x,y,z,w,h,d){const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),material);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;}
export function curve(parent,points,radius,material){const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));const mesh=new T.Mesh(new T.TubeGeometry(path,Math.max(12,points.length*5),radius,6,false),material);parent.add(mesh);mesh.castShadow=true;return mesh;}
export async function makeMaterials(loader){
 const [color,normal,rough,indirect]=await Promise.all(['slab-color','slab-normal','slab-rough','platform-indirect'].map(n=>loader.loadAsync(`./assets/${n}.webp`)));
 color.colorSpace=T.SRGBColorSpace;
 for(const t of [color,normal,rough]){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(3.4,36.5);t.anisotropy=8;}
 indirect.channel=1;
 const ground=new T.MeshPhysicalMaterial({color:0x59616a,map:color,normalMap:normal,normalScale:new T.Vector2(.25,.25),roughness:.5,roughnessMap:rough,metalness:0,clearcoat:.55,clearcoatRoughness:.22,lightMap:indirect,lightMapIntensity:.75});
 const iron=new T.MeshStandardMaterial({color:0x131b1c,roughness:.34,metalness:.82});
 const [woodMap,woodNormal,woodRough,stoneMap,stoneNormal,stoneRough]=await Promise.all(['wood-color','wood-normal','wood-rough','stone-color','stone-normal','stone-rough'].map(n=>loader.loadAsync(`./assets/${n}.webp`)));
 for(const t of [woodMap,woodNormal,woodRough,stoneMap,stoneNormal,stoneRough]){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;}
 woodMap.colorSpace=stoneMap.colorSpace=T.SRGBColorSpace;
 const wood=new T.MeshStandardMaterial({map:woodMap,normalMap:woodNormal,roughnessMap:woodRough,color:0x5c5145,roughness:.9,normalScale:new T.Vector2(.3,.3)});
 const stone=new T.MeshStandardMaterial({map:stoneMap,normalMap:stoneNormal,roughnessMap:stoneRough,normalScale:new T.Vector2(.45,.45),color:0x837e72,roughness:.9});
 return {ground,iron,wood,stone,normal,rough,amber:new T.MeshStandardMaterial({color:0xffb862,emissive:0xff8a30,emissiveIntensity:2.5,roughness:.4}),brass:new T.MeshStandardMaterial({color:0x99805a,metalness:.8,roughness:.31})};
}
export function wetReflection(scene,materials,mobile){
 const sh={uniforms:{...T.UniformsUtils.clone(Reflector.ReflectorShader.uniforms),normalMap:{value:materials.normal},roughMap:{value:materials.rough},time:{value:0}},
 vertexShader:`uniform mat4 textureMatrix;varying vec4 vUv;varying vec2 tile;varying vec3 worldP;void main(){vUv=textureMatrix*vec4(position,1.);tile=uv*vec2(3.4,36.5);worldP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform sampler2D tDiffuse,normalMap,roughMap;uniform float time;varying vec4 vUv;varying vec2 tile;varying vec3 worldP;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){vec3 n=texture2D(normalMap,tile).rgb*2.-1.;float r=texture2D(roughMap,tile).r;float pool=smoothstep(.46,.60,noise(worldP.xz*vec2(.75,.5))*.7+noise(worldP.xz*2.3)*.3);
 vec3 V=normalize(cameraPosition-worldP);float fres=.10+.90*pow(1.-max(V.y,0.),3.2);
 vec2 uv=vUv.xy/vUv.w;uv+=n.xy*vec2(.016,.030)*(1.-pool*.93);float d=length(cameraPosition-worldP);
 float spread=mix(.030,.0025,pool);float jit=hash(gl_FragCoord.xy)-.5;vec3 c=vec3(0.);float w=0.;
 for(int i=0;i<17;i++){float k=(float(i)+jit*.6-8.)/8.;float g=exp(-k*k*2.);c+=min(texture2D(tDiffuse,uv+vec2(k*spread*.10,k*spread)).rgb,vec3(2.2))*g;w+=g;}
 c/=w;float a=fres*mix(.62,1.,pool);gl_FragColor=vec4(c*mix(.95,1.05,pool),clamp(a,0.,.94));}`};
 const reflector=new Reflector(new T.PlaneGeometry(9.7,104),{textureWidth:mobile?384:1024,textureHeight:mobile?256:640,clipBias:.003,multisample:0,shader:sh});
 reflector.rotation.x=-Math.PI/2;reflector.position.set(5.15,.016,28);reflector.material.transparent=true;reflector.material.depthWrite=false;reflector.renderOrder=2;scene.add(reflector);return reflector;
}
export async function loadNightEnvironment(renderer,loader){
 const image=await new T.ImageLoader().loadAsync('./assets/night-rgbe.webp');
 const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0);
 const bytes=ctx.getImageData(0,0,image.width,image.height).data,linear=new Float32Array(bytes.length);
 for(let i=0;i<bytes.length;i+=4){const scale=2**(bytes[i+3]-128)/255;linear[i]=bytes[i]*scale;linear[i+1]=bytes[i+1]*scale;linear[i+2]=bytes[i+2]*scale;linear[i+3]=1;}
 const t=new T.DataTexture(linear,image.width,image.height,T.RGBAFormat,T.FloatType);t.mapping=T.EquirectangularReflectionMapping;t.needsUpdate=true;t.flipY=false;
 const gen=new T.PMREMGenerator(renderer);const env=gen.fromEquirectangular(t).texture;gen.dispose();t.dispose();return env;
}
