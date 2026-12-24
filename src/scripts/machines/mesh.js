// Ported from the design prototype. Kept as drawn there, only the imports and exports changed.
import earcut from 'earcut';
// Bausteine sammeln Flächen und Kanten in ein Netz; "Bild" zeichnet Netze mit WebGL im Linienstil der Website.
export const Netz3=(()=>{
const INK='#171131',HELL='#ffffff';
const mix=(a,b,t)=>a+(b-a)*t,mem={};
const farbe=h=>mem[h]??=(h[0]==='#'?[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)):h.match(/[\d.]+/g).slice(0,3).map(Number)).map(v=>v/255);
const tint=farbe(INK);
const ton=(f,k)=>f.map((v,i)=>mix(v,k<0?tint[i]:1,Math.min(1,Math.abs(k))));
let z=null,M=null,nr=0,um={};
const neu=()=>({p:[],l:[],r:[]});
// Matrix: Drehung um z, Maßstab, Verschiebung
const eins={c:1,s:0,m:1,x:0,y:0,z:0};M=eins;
const welt=q=>[M.x+(q[0]*M.c-q[1]*M.s)*M.m,M.y+(q[0]*M.s+q[1]*M.c)*M.m,M.z+q[2]*M.m];
function an(x,y,h,grad,m,mal){const a=M,w=grad*Math.PI/180,c=Math.cos(w),s=Math.sin(w),o=welt([x,y,h]);M={c:a.c*c-a.s*s,s:a.s*c+a.c*s,m:a.m*m,x:o[0],y:o[1],z:o[2]};try{mal()}finally{M=a}}
function sammle(ziel,mal,farben){const a=z,b=nr,u=um;z=ziel;nr=0;um=farben||{};try{mal()}finally{z=a;nr=b;um=u}return ziel}
// Licht wie auf der Website: oben hell, rechts und links dunkler
const licht=n=>{const s=-.2-.19*(n[0]-n[1])*.707/(Math.hypot(n[0],n[1])||1);return n[2]>=0?mix(s,.3,n[2]):mix(s,-.42,-n[2])};
function normale(P){const n=[0,0,0];P.forEach((a,i)=>{const b=P[(i+1)%P.length];n[0]+=(a[1]-b[1])*(a[2]+b[2]);n[1]+=(a[2]-b[2])*(a[0]+b[0]);n[2]+=(a[0]-b[0])*(a[1]+b[1])});const l=Math.hypot(...n);return l>1e-9?n.map(v=>v/l):null}
let LOCH=null;
function ecken(P,f,H=[]){ // P, H in Weltkoordinaten
 const n=normale(P);if(!n)return;const b=nr*.004,v=q=>z.p.push(q[0],q[1],q[2],f[0],f[1],f[2],b);
 if(P.length<5&&!H.length){for(let i=1;i<P.length-1;i++){v(P[0]);v(P[i]);v(P[i+1])}return}
 const g=n.map(Math.abs),k=g[0]>g[1]&&g[0]>g[2]?[1,2]:g[1]>g[2]?[0,2]:[0,1],A=[P,...H].flat(),fl=A.flatMap(q=>[q[k[0]],q[k[1]]]),hs=[];let o=P.length;for(const h of H){hs.push(o);o+=h.length}
 for(const i of earcut(fl,hs))v(A[i])}
// seite=true: f ist die Grundfarbe eines Körpers und bekommt Licht, n ist die Außennormale (lokal)
// Wände und Tafeln werfen kaum Schatten, sonst wirkt der Raum düster
const SANFT={'#fbfaff':.3,'#fcfcff':.25};
// Benannte Teile wie 'teil:bett': Farbe aus der Farbliste des Geräts, sonst wie der übrige Körper
const teil=f=>typeof f==='string'&&f.startsWith('teil:')?um[f.slice(5)]:0;
// Farben mit '~' davor sind getöntes Glas: durchsichtig, wird zuletzt über alles dahinter gelegt
const GLAS=.17;
function koerper(P,f){const q=teil(f);if(q!==0)f=q||HELL;const W=P.map(welt);let n=normale(W);if(!n)return;if(f[0]==='~'){const c=farbe(f.slice(1));for(let i=1;i<W.length-1;i++)for(const e of[W[0],W[i],W[i+1]])(z.g??=[]).push(...e,...c,0);return}ecken(W,ton(farbe(um[f]||f),licht(n)*(SANFT[f]||1)),LOCH?LOCH.filter(h=>inEbene(h,W,n)):[])}
const inEbene=(h,W,n)=>h.every(q=>Math.abs((q[0]-W[0][0])*n[0]+(q[1]-W[0][1])*n[1]+(q[2]-W[0][2])*n[2])<.05)&&[0,1,2].every(k=>Math.min(...h.map(q=>q[k]))>=Math.min(...W.map(q=>q[k]))-.02&&Math.max(...h.map(q=>q[k]))<=Math.max(...W.map(q=>q[k]))+.02);
function flaeche(P,f,s=INK,w=1.2){nr++;const q=teil(f);if(q!==0)f=q||HELL;const W=P.map(welt);if(P.length>2&&f){let g;if(f===HELL){let n=normale(W);if(n){if(n[0]+n[1]+n[2]*3<0)n=n.map(v=>-v);g=ton(farbe(um.blatt||f),licht(n))}}else{g=farbe(f);if(q){const m=normale(W);if(m)g=ton(g,licht(m[0]+m[1]+m[2]*3<0?m.map(v=>-v):m))}}if(g)ecken(W,g)}
 if(s&&s!==f&&!(typeof f==='string'&&f[0]==='r'&&s===f))for(let i=0;i<W.length;i++)kante(W[i],W[(i+1)%W.length],s,w)}
function kante(a,b,s,w){const q=teil(s);if(q!==0)s=q||INK;z.l.push([a,b,farbe(s),w*M.m,nr*.004+.25*M.m])}
function linie(P,s=INK,w=1.2){nr++;const W=P.map(welt);for(let i=1;i<W.length;i++)kante(W[i-1],W[i],s,w)}
function schlauch(P,w,f){nr++;const q=teil(f);if(q!==0)f=q||um.rohr||HELL;for(const p of P){const W=p.map(q=>welt([q[0],q[1],q[2]||0]));for(let i=1;i<W.length;i++){z.r.push([W[i-1],W[i],farbe(INK),w*M.m+Math.max(1.8*M.m,.7),0]);z.r.push([W[i-1],W[i],farbe(f),w*M.m,.4+M.m])}}}
const rohr=(P,w)=>schlauch(P,w,um.rohr||HELL),pfad=(p,f,w)=>schlauch([p],w,f);
const ku=(P,s,w)=>{const W=P.map(welt);for(let i=0;i<W.length;i++)kante(W[i],W[(i+1)%W.length],s,w)};
const kreis=(x,y,r,n=28)=>Array.from({length:n},(_,i)=>[x+r*Math.cos(i*2*Math.PI/n),y+r*Math.sin(i*2*Math.PI/n)]);
const flae=u=>u.reduce((s,p,i)=>{const q=u[(i+1)%u.length];return s+p[0]*q[1]-q[0]*p[1]},0);
// gerader Körper: Umriss u, e(p,k) legt ihn in den Raum; rund = Seitenkanten nur dort, wo der Umriss knickt
function saeule(u,e,a,b,f,rund,extra){nr++;const A=u.map(p=>e(p,a)),B=u.map(p=>e(p,b)),n=u.length;
 koerper([...A].reverse(),f);koerper(B,f);
 for(let i=0;i<n;i++){const j=(i+1)%n;koerper([A[i],A[j],B[j],B[i]],f)}
 ku(A,INK,1.2);ku(B,INK,1.2);
 if(rund){const w=i=>{const p=u[(i+n-1)%n],q=u[i],r=u[(i+1)%n];return Math.abs(Math.atan2((q[0]-p[0])*(r[1]-q[1])-(q[1]-p[1])*(r[0]-q[0]),(q[0]-p[0])*(r[0]-q[0])+(q[1]-p[1])*(r[1]-q[1])))};
  for(let i=0;i<n;i++){if(w(i)>.6)kante(welt(A[i]),welt(B[i]),INK,1.2);else if(z.s!==null){const p=u[(i+n-1)%n],q=u[(i+1)%n];(z.s??=[]).push([welt(A[i]),welt(B[i]),quer(e,u[i],p,a),quer(e,q,u[i],a),farbe(INK),1.2*M.m,nr*.004+.25*M.m])}}}
 else for(let i=0;i<n;i++)kante(welt(A[i]),welt(B[i]),INK,1.2);
 nr++;extra?.(p=>e(p,b))}
// Außennormale der Seitenfläche zwischen zwei Umrisspunkten; damit lassen sich Umrisslinien runder Körper je Blickrichtung wählen
function quer(e,q,p,a){const o=welt(e(p,a)),r=welt(e(q,a)),t=welt(e(p,a+1)),x=r.map((v,i)=>v-o[i]),y=t.map((v,i)=>v-o[i]);return[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]]}
const gut=u=>flae(u)<0?[...u].reverse():u;
const kasten=(x0,y0,z0,x1,y1,z1,f,extra)=>({b:[x0,y0,z0,x1,y1,z1],mal(){saeule([[x0,y0],[x1,y0],[x1,y1],[x0,y1]],(p,k)=>[p[0],p[1],k],z0,z1,f);nr++;extra?.(0)}});
const prisma=(u,z0,z1,f,rund)=>{u=gut(u);const X=u.map(p=>p[0]),Y=u.map(p=>p[1]);return{b:[Math.min(...X),Math.min(...Y),z0,Math.max(...X),Math.max(...Y),z1],mal(){saeule(u,(p,k)=>[p[0],p[1],k],z0,z1,f,rund)}}};
const zug=(u,ax,a,b,f,rund,extra)=>{u=gut(u);const e=ax==='x'?(p,k)=>[k,p[0],p[1]]:(p,k)=>[p[0],k,p[1]],X=u.map(p=>p[0]),Y=u.map(p=>p[1]),A=Math.min(...X),B=Math.max(...X),C=Math.min(...Y),D=Math.max(...Y);
 return{b:ax==='x'?[a,A,C,b,B,D]:[A,a,C,B,b,D],mal(){saeule(ax==='x'?u:[...u].reverse(),e,a,b,f,rund,extra)}}};
const kegel=(x,y,r0,r1,z0,z1,f)=>({b:[x-r0,y-r0,z0,x+r0,y+r0,z1],mal(){nr++;const A=kreis(x,y,r0,16).map(p=>[...p,z0]),B=kreis(x,y,r1,16).map(p=>[...p,z1]);for(let i=0;i<16;i++)koerper([A[i],A[(i+1)%16],B[(i+1)%16],B[i]],f);koerper(B,f);ku(A,INK,1.2);ku(B,INK,1.2)}});
// Öffnungen werden wirklich ausgeschnitten, das Innere ist echt dahinter
const fenster=(k,O,innen,extra)=>({b:k.b,mal(){const a=LOCH;LOCH=O.map(u=>u.map(welt));try{k.mal(0)}finally{LOCH=a}for(const q of innen)q.mal(0);for(const u of O)flaeche(u,null,INK,1.1);extra?.()}});
return{GLAS,neu,sammle,an,welt,flaeche,linie,rohr,pfad,schlauch,kasten,prisma,zug,kegel,kreis,fenster,farbe,INK,HELL,get m(){return M}};
})();

// ---------- Zeichnen
export const Bild=function(cv){
const gl=cv.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'low-power'});if(!gl)return null;
const prog=(v,f)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const o=gl.createShader(t);gl.shaderSource(o,'#version 300 es\nprecision highp float;\n'+s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));gl.attachShader(p,o)}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i).name;u[a]=gl.getUniformLocation(p,a)}return{p,u}};
const kopf=`uniform vec3 R,U,D,Z;uniform vec2 G;uniform float K;
vec4 lage(vec3 q,float b){vec3 d=q-Z;return vec4(dot(d,R)*K*2./G.x,dot(d,U)*K*2./G.y,-(dot(d,D)+b)/4000.,1.);}`;
const F=prog(kopf+`layout(location=0)in vec3 a;layout(location=1)in vec3 c;layout(location=2)in float b;out vec3 f;void main(){gl_Position=lage(a,b);f=c;}`,
`in vec3 f;out vec4 o;uniform vec4 T;uniform vec3 M;uniform float A;void main(){o=vec4(mix(f*M,T.rgb,T.a),A);}`);
const LI=prog(kopf+`layout(location=0)in vec2 e;layout(location=1)in vec3 a;layout(location=2)in vec3 b;layout(location=3)in vec3 c;layout(location=4)in float w;layout(location=5)in float h;layout(location=6)in vec3 n1;layout(location=7)in vec3 n2;
uniform float P,V,Q,X;out vec4 f;out vec2 s;out float hw;out float len;void main(){vec4 p=lage(a,h),q=lage(b,h);vec2 g=G*.5,d=(q.xy-p.xy)*g;float l=length(d);d=l>1e-4?d/l:vec2(1,0);
 float br=V>.5?w*K:clamp(w*K*1.1,0.,2.6*P)*1.,al=1.;if(V<.5){br=max(br,.0);if(w>.9)br=max(br,1.05*P);if(br<P){al=clamp(br/P,.0,1.);al=al*al*.5+al*.5;br=P;}}
 if(X>.5){float x=dot(n1,D),y=dot(n2,D);if(x*y>0.||(x==0.&&y==0.))al=-1.;}
 vec4 r=e.x<.5?p:q;float m=br*.5+(V>.5?0.:.5*P);vec2 o=d*(e.x*2.-1.)*(V>.5?m:min(m,.5*P))+vec2(-d.y,d.x)*(e.y*2.-1.)*m;gl_Position=al<0.?vec4(2,2,2,1):vec4(r.xy+o/g,r.z,1.);f=vec4(c,V>.5?(h>0.?1.:0.):al);hw=br*.5;len=l;s=vec2(e.x<.5?-m:l+m,(e.y*2.-1.)*m);}`,
`in vec4 f;in vec2 s;in float hw,len;out vec4 o;uniform vec4 T;uniform vec3 Y,M;uniform float A,V,P;void main(){if(V>.5){float x=s.x<0.?s.x:max(0.,s.x-len);if(x*x+s.y*s.y>hw*hw)discard;o=vec4(mix(f.rgb*M,f.a>.5?T.rgb:Y,T.a),A);return;}float a=clamp((hw+.5*P-abs(s.y))/P,0.,1.);o=vec4(mix(f.rgb,T.rgb,T.a),f.a*a*A);if(o.a<.02)discard;}`);
const eck=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,eck);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW);
const att=(i,n,st,o,t)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,st*4,o*4);gl.vertexAttribDivisor(i,t)};
function lade(n,g){g??={f:[gl.createVertexArray(),gl.createBuffer(),0],l:[gl.createVertexArray(),gl.createBuffer(),0],r:[gl.createVertexArray(),gl.createBuffer(),0],s:[gl.createVertexArray(),gl.createBuffer(),0],g:[gl.createVertexArray(),gl.createBuffer(),0],neu:true};
 const setz=(o,d,st,ein,inst)=>{gl.bindVertexArray(o[0]);if(g.neu&&inst){gl.bindBuffer(gl.ARRAY_BUFFER,eck);att(0,2,2,0,0)}gl.bindBuffer(gl.ARRAY_BUFFER,o[1]);gl.bufferData(gl.ARRAY_BUFFER,d instanceof Float32Array?d:new Float32Array(d),gl.DYNAMIC_DRAW);if(g.neu)ein();o[2]=d.length/st};
 for(const[o,d]of[[g.f,n.p],[g.g,n.g||[]]])setz(o,d,7,()=>{att(0,3,7,0,0);att(1,3,7,3,0);att(2,1,7,6,0)});
 const li=(o,A)=>{const d=new Float32Array(A.length*17);let i=0;for(const q of A){const s=q.length>5,f=s?q[4]:q[2],u=q[0],v=q[1];d[i]=u[0];d[i+1]=u[1];d[i+2]=u[2];d[i+3]=v[0];d[i+4]=v[1];d[i+5]=v[2];d[i+6]=f[0];d[i+7]=f[1];d[i+8]=f[2];d[i+9]=s?q[5]:q[3];d[i+10]=s?q[6]:q[4];if(s){const m=q[2],n=q[3];d[i+11]=m[0];d[i+12]=m[1];d[i+13]=m[2];d[i+14]=n[0];d[i+15]=n[1];d[i+16]=n[2]}i+=17}setz(o,d,17,()=>{att(1,3,17,0,1);att(2,3,17,3,1);att(3,3,17,6,1);att(4,1,17,9,1);att(5,1,17,10,1);att(6,3,17,11,1);att(7,3,17,14,1)},true)};
 li(g.l,n.l);li(g.r,n.r);li(g.s,n.s||[]);g.neu=false;gl.bindVertexArray(null);return g}
// szene: [{g, geist}] geist = nur zarte Kanten; B: {R,U,D,Z,K,dpr,grund,linien}
function male(szene,B){const w=cv.width,h=cv.height;gl.viewport(0,0,w,h);gl.clearColor(...B.grund,1);gl.clearDepth(1);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 const setz=q=>{gl.useProgram(q.p);const u=q.u;gl.uniform3fv(u.R,B.R);gl.uniform3fv(u.U,B.U);gl.uniform3fv(u.D,B.D);gl.uniform3fv(u.Z,B.Z);gl.uniform2f(u.G,w,h);gl.uniform1f(u.K,B.K*B.dpr);gl.uniform1f(u.A,1);if(u.P)gl.uniform1f(u.P,B.dpr);if(u.M)gl.uniform3fv(u.M,B.licht||[1,1,1])};
 gl.disable(gl.BLEND);setz(F);gl.uniform4f(F.u.T,...B.grund,B.linien?1:0);for(const{g,geist,ton}of szene)if(geist===undefined&&g.f[2]){gl.uniform4f(F.u.T,...(ton||[0,0,0,0]));gl.bindVertexArray(g.f[0]);gl.drawArrays(gl.TRIANGLES,0,g.f[2])}
 setz(LI);const li=(o)=>{if(o[2]){gl.bindVertexArray(o[0]);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,o[2])}};
 gl.uniform1f(LI.u.V,1);gl.uniform3fv(LI.u.Y,B.strich);gl.uniform1f(LI.u.X,0);gl.uniform4f(LI.u.T,...B.grund,B.linien?1:0);for(const{g,geist,ton}of szene)if(geist===undefined){gl.uniform4f(LI.u.T,...(ton||[0,0,0,0]));gl.uniform3fv(LI.u.Y,ton?ton.slice(0,3):B.strich);li(g.r)}
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.uniform1f(LI.u.V,0);gl.uniform4f(LI.u.T,...B.strich,B.linien?1:0);
 for(const{g,geist,kante}of szene){if(geist===0)continue;gl.uniform4f(LI.u.T,...(kante||[0,0,0,0]));gl.uniform1f(LI.u.A,geist===undefined?1:geist);gl.uniform1f(LI.u.X,0);li(g.l);gl.uniform1f(LI.u.X,1);li(g.s)}
 // Glas zum Schluss, ohne eigene Tiefe
 if(!B.linien){setz(F);gl.uniform1f(F.u.A,Netz3.GLAS);for(const q of szene)if((q.geist===undefined||q.geist===false)&&q.g.g[2]){gl.uniform4f(F.u.T,...(q.ton||[0,0,0,0]));gl.bindVertexArray(q.g.g[0]);gl.drawArrays(gl.TRIANGLES,0,q.g.g[2])}}
 gl.depthMask(true);gl.bindVertexArray(null)}
return{lade,male,gl}};
