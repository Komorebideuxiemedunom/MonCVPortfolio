// Agrandissement FSR 1 : on calcule l'image en plus petit, puis on la remonte a la taille de l'ecran en gardant les bords nets.
// Adapte d'AMD FidelityFX Super Resolution 1.0 (EASU et RCAS).
// Copyright (c) 2021 Advanced Micro Devices, Inc. All rights reserved.
// Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal
// in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
// copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice
// and this permission notice shall be included in all copies or substantial portions of the Software.
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS
// FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER
// IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
import * as T from 'three';
import {Pass,FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
const VS='void main(){gl_Position=vec4(position.xy,0.,1.);}';
export class Fsr extends Pass{constructor(renderer){super();this.r=renderer;this.enabled=false;this.rt=new T.WebGLRenderTarget(8,8,{depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter});this.e=new T.Vector2(1,1);this.taille=new T.Vector2();
  this.u={tDiffuse:{value:null},entree:{value:this.e},sortie:{value:this.taille},force:{value:.6},grain:{value:1},t:{value:0}};const m=f=>new T.ShaderMaterial({uniforms:this.u,vertexShader:VS,fragmentShader:'uniform highp sampler2D tDiffuse;uniform highp vec2 entree,sortie;uniform float force,grain,t;\n'+f,depthTest:false,depthWrite:false});
  this.easu=m(`
void tap(inout vec3 aC,inout float aW,vec2 off,vec2 dir,vec2 len,float lob,float clp,vec3 c){vec2 v=vec2(dot(off,dir),dot(off,vec2(-dir.y,dir.x)))*len;float d2=min(dot(v,v),clp);float wB=.4*d2-1.,wA=lob*d2-1.;wB*=wB;wA*=wA;wB=1.5625*wB-.5625;float w=wB*wA;aC+=c*w;aW+=w;}
void pose(inout vec2 dir,inout float len,float w,float lA,float lB,float lC,float lD,float lE){float x=max(abs(lD-lC),abs(lC-lB)),dx=lD-lB;dir.x+=dx*w;x=clamp(abs(dx)/max(x,1e-5),0.,1.);len+=x*x*w;float y=max(abs(lE-lC),abs(lC-lA)),dy=lE-lA;dir.y+=dy*w;y=clamp(abs(dy)/max(y,1e-5),0.,1.);len+=y*y*w;}
float L(vec3 c){return c.b*.5+(c.r*.5+c.g);}
void main(){highp vec2 pp=gl_FragCoord.xy*entree/sortie-.5;highp vec2 fp=floor(pp);pp-=fp;ivec2 o0=ivec2(fp),mx=ivec2(entree)-1;
#define F(x,y) texelFetch(tDiffuse,clamp(o0+ivec2(x,y),ivec2(0),mx),0).rgb
 vec3 b=F(0,-1),c=F(1,-1),e=F(-1,0),f=F(0,0),g=F(1,0),h=F(2,0),i=F(-1,1),j=F(0,1),k=F(1,1),l=F(2,1),n=F(0,2),o=F(1,2);
 float bL=L(b),cL=L(c),eL=L(e),fL=L(f),gL=L(g),hL=L(h),iL=L(i),jL=L(j),kL=L(k),lL=L(l),nL=L(n),oL=L(o);vec2 dir=vec2(0.);float len=0.;
 pose(dir,len,(1.-pp.x)*(1.-pp.y),bL,eL,fL,gL,jL);pose(dir,len,pp.x*(1.-pp.y),cL,fL,gL,hL,kL);pose(dir,len,(1.-pp.x)*pp.y,fL,iL,jL,kL,nL);pose(dir,len,pp.x*pp.y,gL,jL,kL,lL,oL);
 float dR=dot(dir,dir);bool z=dR<1./32768.;dir=z?vec2(1.,0.):dir*inversesqrt(max(dR,1e-9));len=len*.5;len*=len;float st=dot(dir,dir)/max(abs(dir.x),abs(dir.y));vec2 len2=vec2(1.+(st-1.)*len,1.-.5*len);float lob=.5-.29*len,clp=1./lob;
 vec3 mi=min(min(f,g),min(j,k)),ma=max(max(f,g),max(j,k)),aC=vec3(0.);float aW=0.;
 tap(aC,aW,vec2(0.,-1.)-pp,dir,len2,lob,clp,b);tap(aC,aW,vec2(1.,-1.)-pp,dir,len2,lob,clp,c);tap(aC,aW,vec2(-1.,1.)-pp,dir,len2,lob,clp,i);tap(aC,aW,vec2(0.,1.)-pp,dir,len2,lob,clp,j);tap(aC,aW,-pp,dir,len2,lob,clp,f);tap(aC,aW,vec2(-1.,0.)-pp,dir,len2,lob,clp,e);tap(aC,aW,vec2(1.,1.)-pp,dir,len2,lob,clp,k);tap(aC,aW,vec2(2.,1.)-pp,dir,len2,lob,clp,l);tap(aC,aW,vec2(2.,0.)-pp,dir,len2,lob,clp,h);tap(aC,aW,vec2(1.,0.)-pp,dir,len2,lob,clp,g);tap(aC,aW,vec2(1.,2.)-pp,dir,len2,lob,clp,o);tap(aC,aW,vec2(0.,2.)-pp,dir,len2,lob,clp,n);
 gl_FragColor=vec4(min(ma,max(mi,aC/aW)),1.);}`);
  this.rcas=m(`float a(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){ivec2 p=ivec2(gl_FragCoord.xy),mx=ivec2(sortie)-1;
#define G(x,y) texelFetch(tDiffuse,clamp(p+ivec2(x,y),ivec2(0),mx),0).rgb
 vec3 b=G(0,-1),d=G(-1,0),e=G(0,0),f=G(1,0),h=G(0,1);vec3 mn=min(min(b,d),min(f,h)),mm=max(max(b,d),max(f,h));vec3 A=min(mn,e)/max(4.*mm,1e-4),B=(1.-max(mm,e))/min(4.*mn-4.,-1e-4);vec3 r=max(-A,B);float lobe=max(-.1875,min(max(r.r,max(r.g,r.b)),0.))*force;vec3 o=((b+d+f+h)*lobe+e)/(4.*lobe+1.);
 float l=dot(o,vec3(.2126,.7152,.0722));o+=(a(gl_FragCoord.xy+fract(t)*vec2(311.,173.))-.5)*.022*grain*(1.-.6*l);gl_FragColor=vec4(o,1.);}`);
  this.q=new FullScreenQuad(this.easu);}
 setSize(w,h){this.e.set(w,h);this.r.getDrawingBufferSize(this.taille);this.rt.setSize(this.enabled?this.taille.x:8,this.enabled?this.taille.y:8);}
 render(r,w,l){this.u.tDiffuse.value=l.texture;this.q.material=this.easu;r.setRenderTarget(this.rt);this.q.render(r);this.u.tDiffuse.value=this.rt.texture;this.q.material=this.rcas;r.setRenderTarget(this.renderToScreen?null:w);this.q.render(r);}
 dispose(){this.rt.dispose();this.easu.dispose();this.rcas.dispose();this.q.dispose();}}
