// Ajuste la qualite en continu pour tenir la cadence. Logique pure (aucun acces a WebGL) : testee par blender/regul-test.mjs.
// echelle = liste de crans du plus leger au plus beau ; on ne descend que si ca sert, on remonte par petits essais.
const tri=l=>[...l].sort((a,b)=>a-b),q=(l,p)=>l[Math.min(l.length-1,Math.floor(l.length*p))];
export class Regulateur{constructor(crans,depart,change,max=crans-1){this.n=crans;this.i=depart;this.change=change;this.max=max;this.auto=true;this.cible=16.7;this.vide();this.interdit=[];this.lents=0;this.bons=0;this.essai=null;this.baisse=null;this.pics=0;this.gpu=0;this.ecran=16.7;this.fin=0;this.journal=[];}
 vide(){this.im=[];this.cpus=[];this.gpus=[];this.duree=0;this.bruts=[];}
 // Une image : intervalle, temps processeur, temps carte graphique (ou null), heure. gele = ne pas juger (chargement, tunnel, onglet cache)
 image(ms,cpu,gpu,t,gele=false){if(gpu!=null)this.gpu=this.gpu?this.gpu*.85+gpu*.15:gpu;if(gele||ms>600||t<this.fin){this.vide();this.pics=0;return;}
  this.pics=ms>48&&!this.travaux?this.pics+1:Math.max(0,this.pics-.34);this.im.push(ms);this.cpus.push(cpu);if(gpu!=null)this.gpus.push(gpu);this.duree+=ms;
  if(!this.auto)return;if(this.pics>=5&&this.plafond!==1&&ms>this.cible*1.9){this.pics=0;this.descend(3,t,'urgence');return;}
  if(this.duree<900||this.im.length<12)return;const l=tri(this.im),med=q(l,.5),haut=q(l,.9),longs=l.filter(x=>x>this.cible*1.45).length/l.length,c=q(tri(this.cpus),.5),g=this.gpus.length>3?q(tri(this.gpus),.6):null;this.vide();this.juge(med,haut,longs,c,g,t);}
 juge(med,haut,longs,c,g,t){
  // La derniere baisse a-t-elle servi ? Sinon la limite vient d'ailleurs (mode eco a 30 images/s, navigateur bride)
  if(this.baisse){const b=this.baisse;b.k++;if(b.k>=2){this.baisse=null;const net=med>b.med*.93&&med>this.cible*1.15;b.serie=net?(this.vains??0)+1:0;this.vains=b.serie;if(net&&(this.vains>=2||b.saut>=2)&&haut<med*1.12&&(g===null?c<med*.45:g<med*.5)){this.cible=med;this.bride=true;this.vains=0;this.lents=0;const r=this.butee=Math.min(this.n-1,this.origine??this.i);this.note(t,'cadence plafonnee a '+med.toFixed(1));if(r!==this.i)this.va(r,t);return;}}}
  const C=this.cible;this.proc=c>med*.6&&c>7&&(g===null||g<med*.5);const charge=!this.travaux&&g!==null&&g>C*.92,lent=med>C*1.12||(longs>.14&&!this.travaux)||charge;
  // Le plafond etait passager : on revise la cible
  if(C>17&&med<C*.8){this.cible=16.7;this.bride=false;}
  if(lent){this.bons=0;this.lents++;const fort=med>C*1.35||longs>.45;if(this.essai&&t-this.essai.t<9000){const e=this.essai;this.essai=null;this.interdit.push({i:e.i,t:t+Math.min(600000,45000*2**(this.echecs=(this.echecs??0)+1))});this.lents=0;this.va(e.i-1,t,'essai rate');return;}
   if(this.lents>=2||fort){this.lents=0;const r=Math.max(med/C,g!==null?g/C:0);this.descend(r>2?4:r>1.5?3:r>1.2?2:1,t,`${med.toFixed(1)} ms`,med);}return;}
  this.lents=0;this.vains=0;this.bons++;if(this.essai&&t-this.essai.t>9000){this.essai=null;}
  const large=g!==null?g<C*.42&&c<C*.5:haut<C*1.12&&c<C*.45,assez=this.prudent?8:g!==null?2:4;if(this.prudent&&(this.echecs??0)>=2)return;if(large&&this.bons>=assez&&this.i<(this.bride?this.butee:this.max)&&!this.interdit.some(x=>x.i<=this.i+1&&x.t>t)){this.bons=0;this.essai={i:this.i+1,t};this.va(this.i+1,t,'marge');}}
 descend(k,t,mot,med=null){if(this.i<=0)return;if(!this.baisse&&!(this.vains>0))this.origine=this.i;const i=Math.max(0,this.i-k);this.essai=null;this.baisse={med:med??this.cible*2,k:0,saut:this.i-i};this.va(i,t,mot);}
 note(t,m){this.journal.push(`${(t/1000).toFixed(1)}s ${m}`);if(this.journal.length>40)this.journal.shift();}
 va(i,t=0,mot=''){this.note(t,`${this.i} vers ${i} ${mot}`);this.i=i;this.gpu=0;this.vide();this.fin=t+350;this.change(i);}}
// Chronometre de la carte graphique, quand le navigateur le permet (pas sur Safari)
export class Chrono{constructor(gl){this.gl=gl;this.ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');this.k=0;this.dernier=null;}
 debut(){if(!this.ext||this.q||++this.k%5)return;this.q=this.gl.createQuery();this.gl.beginQuery(this.ext.TIME_ELAPSED_EXT,this.q);this.o=true;}
 fin(){const g=this.gl;if(this.o){g.endQuery(this.ext.TIME_ELAPSED_EXT);this.o=false;return null;}if(this.q&&g.getQueryParameter(this.q,g.QUERY_RESULT_AVAILABLE)){let ms=null;if(!g.getParameter(this.ext.GPU_DISJOINT_EXT))ms=g.getQueryParameter(this.q,g.QUERY_RESULT)/1e6;g.deleteQuery(this.q);this.q=null;if(ms!==null)this.dernier=ms;return ms;}return null;}}
