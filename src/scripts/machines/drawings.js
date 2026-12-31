// Ported from the design prototype. Kept as drawn there, only the imports and exports changed, and that it loads without a browser too.
// Fünf Maschinen als echte 3D-Modelle, schräg von oben auf eine 2D-Fläche projiziert.
// Jedes Teil ist ein Körper mit einem Quader als Grenze; daraus ergibt sich die Zeichenreihenfolge.
export const Maschinen = (() => {
const INK='#171131',VIO='#534ea6',GELB='#ffbf00',ORA='#e87724',HELL='#ffffff',GRAU='#d9d7e6';
const JOB=13,HALT=3,NICK=.62;let SN=Math.sin(NICK),CN=Math.cos(NICK);const neig=w=>{SN=Math.sin(w);CN=Math.cos(w)};
const kl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),weich=v=>{v=kl(v);return v*v*(3-2*v)},mix=(a,b,t)=>a+(b-a)*t;
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),mem={};
// k<0 dunkler (Richtung Tinte), k>0 heller
// Gedimmte Fassung: helle Flächen werden ruhiger, Kanten bleiben dunkel. Umgerechnet wird erst beim Zeichnen, die Modelle kennen nur die hellen Farben.
let NACHT=false;const FL={[HELL]:'#e4e1ec',[GRAU]:'#c3c0d2',[GELB]:'#ecb835',[ORA]:'#d8743a','#d5d2e4':'#b8b4c9','#fdfcff':'#ece9f2'},ST={'#d3d1e1':'#b4b0c5'};
const fl=f=>NACHT&&FL[f]||f,st=s=>NACHT&&ST[s]||s;
const ton=(h,k)=>{h=fl(h);if(NACHT&&k>0)k*=.7;k=Math.round(k*50)/50;const s=h+k;return mem[s]??=(()=>{const a=rgb(h),b=k<0?[23,17,49]:[255,255,255];return'rgb('+a.map((v,i)=>Math.round(mix(v,b[i],Math.abs(k))))+')'})()};
let c,yaw=.785,S=1,X0=0,Y0=0,sy=0,cy=1;
const pr=(x,y,z)=>[X0+(x*cy-y*sy)*S,Y0+((x*sy+y*cy)*SN-z*CN)*S],tiefe=(x,y)=>x*sy+y*cy;
// Linienmodus (L = Farbe): Flächen radieren nur, was hinter ihnen liegt, übrig bleiben die sichtbaren Kanten in einer Farbe
let L=null,DICK=1;
const radier=mal=>{c.globalCompositeOperation='destination-out';c.fillStyle=c.strokeStyle='#000';mal();c.globalCompositeOperation='source-over'};
function flaeche(p,f,s=INK,w=1.2){if(L){c.beginPath();p.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.closePath();if(f)radier(()=>{c.fill();if(s===f){c.lineWidth=1;c.stroke()}});if(s&&s!==f){c.strokeStyle=L;c.lineWidth=DICK*w*Math.max(.8,S);c.stroke()}return}
 c.beginPath();p.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.closePath();if(f){c.fillStyle=fl(f);c.fill()}if(s){c.strokeStyle=st(s);c.lineWidth=w*Math.max(.7,S);c.stroke()}}
function linie(p,s=INK,w=1.2){c.beginPath();p.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.strokeStyle=L||st(s);c.lineWidth=(L?DICK*Math.min(w,1.2):w)*Math.max(L?.8:.7,S);c.stroke()}
const kasten=(x0,y0,z0,x1,y1,z1,f,extra)=>({b:[x0,y0,z0,x1,y1,z1],mal(dz){const a=z0+dz,b=z1+dz;
 flaeche([pr(x0,y1,a),pr(x1,y1,a),pr(x1,y1,b),pr(x0,y1,b)],ton(f,-.1));
 flaeche([pr(x1,y0,a),pr(x1,y1,a),pr(x1,y1,b),pr(x1,y0,b)],ton(f,-.36));
 flaeche([pr(x0,y0,b),pr(x1,y0,b),pr(x1,y1,b),pr(x0,y1,b)],ton(f,.3));extra?.(dz)}});
const kreis=(x,y,r,n=28)=>Array.from({length:n},(_,i)=>[x+r*Math.cos(i*2*Math.PI/n),y+r*Math.sin(i*2*Math.PI/n)]);
// senkrecht gezogener Umriss (gegen den Uhrzeigersinn), rund = ohne Kanten an der Seite
function prisma(u,z0,z1,f,rund){const xs=u.map(p=>p[0]),ys=u.map(p=>p[1]);
 return{b:[Math.min(...xs),Math.min(...ys),z0,Math.max(...xs),Math.max(...ys),z1],mal(dz){const a=z0+dz,b=z1+dz,s=[];
 u.forEach((p,i)=>{const q=u[(i+1)%u.length],nx=q[1]-p[1],ny=p[0]-q[0],l=Math.hypot(nx,ny)||1;if((nx*sy+ny*cy)/l>1e-3)s.push([tiefe((p[0]+q[0])/2,(p[1]+q[1])/2),p,q,(nx*cy-ny*sy)/l])});
 s.sort((m,n)=>m[0]-n[0]).forEach(([,p,q,k])=>{const g=ton(f,-.22-.2*k);flaeche([pr(...p,a),pr(...q,a),pr(...q,b),pr(...p,b)],g,rund?g:INK,rund?.6:1.2)});
 if(rund&&L)s.forEach(([,p,q])=>linie([pr(...p,a),pr(...q,a)]));
 if(rund){const w=u.map(p=>[p[0]*cy-p[1]*sy,p]).sort((m,n)=>m[0]-n[0]);for(const p of[w[0][1],w[w.length-1][1]])linie([pr(...p,a),pr(...p,b)]);if(!L)linie(u.filter(p=>1).map(p=>p).sort((m,n)=>(m[0]*cy-m[1]*sy)-(n[0]*cy-n[1]*sy)).filter(p=>tiefe(p[0]-(xs[0]+xs[u.length>>1])/2,p[1]-(ys[0]+ys[u.length>>1])/2)>=-1e-6).map(p=>pr(...p,a)))}
 flaeche(u.map(p=>pr(...p,b)),ton(f,.3))}}}
const zyl=(x,y,r,z0,z1,f)=>prisma(kreis(x,y,r),z0,z1,f,true);

// Umriss u in der Ebene quer zur Achse ('x': u=[y,z], 'y': u=[x,z]), von a bis b gezogen
function zug(u,ax,a,b,f,rund,extra){const s=u.reduce((n,p,i)=>{const q=u[(i+1)%u.length];return n+p[0]*q[1]-q[0]*p[1]},0);if(s<0)u=[...u].reverse();
 const P=ax==='x'?(p,k,d)=>pr(k,p[0],p[1]+d):(p,k,d)=>pr(p[0],k,p[1]+d),g=ax==='x'?cy:sy,us=u.map(p=>p[0]),vs=u.map(p=>p[1]),A=Math.min(...us),B=Math.max(...us),C=Math.min(...vs),D=Math.max(...vs);
 return{b:ax==='x'?[a,A,C,b,B,D]:[A,a,C,B,b,D],mal(d){const S=[];u.forEach((p,i)=>{const q=u[(i+1)%u.length],l=Math.hypot(q[0]-p[0],q[1]-p[1])||1,n=(q[1]-p[1])/l,z=(p[0]-q[0])/l;if(n*g*CN+z*SN>1e-3)S.push([(p[0]+q[0])*g*CN+(p[1]+q[1])*SN,p,q,z>0?mix(ax==='x'?-.1:-.36,.3,z):-.42])});
  S.sort((m,n)=>m[0]-n[0]).forEach(([,p,q,k])=>{const h=ton(f,k);flaeche([P(p,a,d),P(q,a,d),P(q,b,d),P(p,b,d)],h,rund?h:INK,rund?.6:1.2)});
  if(rund&&L)S.forEach(([,p,q])=>linie([P(p,a,d),P(q,a,d)]));
  if(rund){const w=u.map(p=>{const q=P(p,0,0),o=P([0,0],0,0),r=P([0,0],1,0),dx=r[0]-o[0],dy=r[1]-o[1];return[(q[0]-o[0])*dy-(q[1]-o[1])*dx,p]}).sort((m,n)=>m[0]-n[0]);for(const p of[w[0][1],w[w.length-1][1]])linie([P(p,a,d),P(p,b,d)]);if(!L)linie(w.slice().filter(([k,p])=>{const m=(A+B)/2,z=(C+D)/2;return(p[0]-m)*g*CN+(p[1]-z)*SN>=-1e-6}).map(e=>P(e[1],a,d)))}
  flaeche(u.map(p=>P(p,b,d)),ton(f,ax==='x'?-.36:-.1));extra?.(p=>P(p,b,d))}}}
const rohr=(P,w)=>{const zug=b=>{c.lineWidth=b;for(const p of P){c.beginPath();p.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.stroke()}};c.strokeStyle=L;zug(w*S+2.3*DICK*Math.max(.8,S));radier(()=>zug(w*S))};
const pfad=(p,f,w)=>{if(L)return w>1.5?rohr([p],3):linie(p,f,.8);linie(p,INK,w+1.6);linie(p,f,w)};
const bez=(a,b,d,e,n=36)=>Array.from({length:n+1},(_,i)=>{const t=i/n,u=1-t;return[0,1,2].map(k=>u*u*u*a[k]+3*u*u*t*b[k]+3*u*t*t*d[k]+t*t*t*e[k])});
const huelle=(P,d=1)=>[0,1,2].map(k=>Math.min(...P.map(p=>p[k]))-(k?0:d)).concat([0,1,2].map(k=>Math.max(...P.map(p=>p[k]))+(k?0:d)));

// ---------- 3D-Drucker: Bett sinkt, Kopf fährt die Kontur ab, eine verdrehte Vase wächst
const VN=30,VH=3.7,vase=(i)=>{const t=i/VN,r=27+12*Math.sin(t*5.2+.5),d=t*2.1;return a=>{const q=r*(1+.13*Math.cos(6*a));return[q*Math.cos(a+d),q*Math.sin(a+d)]}};
function drucker(p,t){const f=p*VN,n=Math.min(VN,Math.floor(f)),fertig=p>=1,zd=158,h=n*VH,bett=zd-h-(fertig?weich((t-JOB)/1.2)*8:0);
 const a=(f%1)*2*Math.PI,k=vase(Math.min(n,VN-1))(a),hx=fertig?mix(k[0],-60,weich((t-JOB)/1)):k[0],hy=fertig?mix(k[1],-30,weich((t-JOB)/1)):k[1],R=hy-17,B=95,I=86,T=[];
 T.push(kasten(-B,-B,0,B,B,18,VIO,dz=>{const q=(x,z)=>pr(x,B,z+dz);flaeche([q(30,5),q(72,5),q(72,14),q(30,14)],INK);flaeche([q(33,7),q(33+36*kl(p),7),q(33+36*kl(p),12),q(33,12)],GELB,null)}));
 for(const x of[-B,I])for(const y of[-B,I])T.push(kasten(x,y,18,x+9,y+9,216,VIO));
 for(const y of[-B,I])T.push(kasten(-B,y,216,B,y+9,226,VIO));
 for(const x of[-B,I])T.push(kasten(x,-I,216,x+9,I,226,VIO),kasten(x,-I,180,x+9,I,187,GRAU));
 for(const x of[-46,46])T.push(zyl(x,-76,3.5,18,bett-15,GRAU),zyl(x,-76,7,bett-15,bett-3,INK),zyl(x,-76,3.5,bett-3,216,GRAU));
 T.push(kasten(-60,-69,bett-13,60,-60,bett-6,INK),kasten(-60,-60,bett-6,60,60,bett,GRAU,dz=>{for(let i=-40;i<=40;i+=20){linie([pr(i,-60,bett+dz),pr(i,60,bett+dz)],'#a9a6c4',.7);linie([pr(-60,i,bett+dz),pr(60,i,bett+dz)],'#a9a6c4',.7)}}));
 if(n)T.push({b:[-46,-46,bett,46,46,bett+h],mal(dz){for(let i=0;i<n;i++){if(L&&i%4&&i<n-1)continue;const g=vase(i),u=[];for(let j=0;j<54;j++)u.push(g(j*2*Math.PI/54));const z=bett+dz+i*VH,m=i/VN;if(L){flaeche(u.map(A=>pr(...A,z)),HELL,INK,.9);continue}
  {const q=ton(m>.5?GELB:ORA,m>.5?.1:.02);flaeche(u.map(A=>pr(...A,z)),q,q,.5);flaeche(u.map(A=>pr(...A,z+VH)),q,q,.5)}
  for(let j=0;j<54;j++){const A=u[j],C=u[(j+1)%54],nx=C[1]-A[1],ny=A[0]-C[0],l=Math.hypot(nx,ny);if((nx*sy+ny*cy)/l<-.05)continue;const s=(nx*cy-ny*sy)/l,q=ton(m>.5?GELB:ORA,(m>.5?.06:.12)-.2*s-(i%2?.07:0)-(m<=.5?(.5-m)*.25:0));flaeche([pr(...A,z),pr(...C,z),pr(...C,z+VH),pr(...A,z+VH)],q,q,.5)}
  if(i===n-1){flaeche(u.map(A=>pr(...A,z+VH)),ton(GELB,.3));flaeche(u.map(A=>pr(A[0]*.86,A[1]*.86,z+VH)),ton(ORA,-.15),INK,.8)}}}});
 T.push(kasten(-I,R-9,177,-I+12,R+9,191,INK),kasten(I-12,R-9,177,I,R+9,191,INK),kasten(-I+12,R-4,180,I-12,R+4,187,HELL));
 T.push(kasten(hx-14,R+4,170,hx+14,R+30,200,INK,dz=>{const q=(x,z)=>pr(x,R+30,z+dz);flaeche([q(hx-8,177),q(hx+8,177),q(hx+8,193),q(hx-8,193)],GELB)}),zyl(hx,hy,4,zd+1,170,ORA));
 // Spule steht am hinteren Rahmen, das Filament läuft vorne ab und von oben in den Kopf
 const SY=-91,SZ=262,F=bez([-50,SY+4,SZ+22],[-50,SY+62,SZ+34],[hx,hy,SZ+16],[hx,hy,200]),vorn=F.filter(q=>q[1]>=SY+31),drin=F.slice(0,F.length-vorn.length+1),kern=zug(kreis(SY,SZ,22),'x',-56,-44,ORA,true);
 for(const x of[-66,-39])T.push(kasten(x,-95,226,x+5,-87,SZ+5,INK));
 T.push(zug(kreis(SY,SZ,30),'x',-60,-56,HELL,true),{b:kern.b,mal(d){kern.mal(d);pfad(drin.map(q=>pr(q[0],q[1],q[2]+d)),ORA,1.8)}},zug(kreis(SY,SZ,30),'x',-44,-40,HELL,true,P=>flaeche(kreis(SY,SZ,8).map(P),INK)));
 T.push({b:huelle(vorn),mal(d){pfad(vorn.map(q=>pr(q[0],q[1],q[2]+d)),ORA,1.8)}});
 return{T}}

// ---------- Lasercutter: Zahnrad und Logo werden aus der Platte geschnitten und heben ab
const rad=(()=>{const u=[],n=12;for(let i=0;i<n;i++)for(const[o,r]of[[-.3,33],[-.17,42],[.17,42],[.3,33]]){const a=(i+o)*2*Math.PI/n;u.push([-46+r*Math.cos(a),r*Math.sin(a)])}return u})();
const loch=kreis(-46,0,13),dr1=[[14,34],[50,34],[32,-40]],dr2=[[56,34],[92,34],[74,-40]].map(p=>p);
const ccw=u=>u.reduce((s,p,i)=>{const q=u[(i+1)%u.length];return s+p[0]*q[1]-q[0]*p[1]},0)>0?u:[...u].reverse();
const FORM=[loch,rad,dr1,dr2].map(ccw),SCHNITT=(()=>{const w=[];let L=0,l=null;FORM.forEach((u,f)=>{const v=[...u,u[0]];v.forEach((p,i)=>{if(l){const d=Math.hypot(p[0]-l[0],p[1]-l[1]);const g=i?d:d*.35;w.push({a:l,b:p,s:L,e:L+g,an:!!i,f});L+=g}l=p})});return{w,L}})();
function laser(p,t){const q=kl(p/.9),l=q*SCHNITT.L,T=[],pl=52,akt=SCHNITT.w.find(w=>l<=w.e)||SCHNITT.w[SCHNITT.w.length-1],m=kl((l-akt.s)/((akt.e-akt.s)||1));
 // Parkt hinten rechts: Dort überdeckt der Kopf im Bild keines der Teile, die danach aufsteigen
 const park=weich((p-.9)/.1),hx=mix(mix(akt.a[0],akt.b[0],m),93,park),hy=mix(mix(akt.a[1],akt.b[1],m),-54,park),gy=hy-15,an=akt.an&&q<1,auf=weich((t-JOB)/1.3)*38;
 T.push({b:[-130,-150,62,130,-91,205],mal(dz){const u=(x,k,o=0)=>pr(x,-92-46*k-o,62+138*k+dz);flaeche([u(130,0),u(130,1),u(130,1,8),u(130,0,8)],ton(GELB,-.36));flaeche([u(-130,0),u(130,0),u(130,1),u(-130,1)],ton(GELB,-.08));flaeche([u(-112,.13),u(112,.13),u(112,.87),u(-112,.87)],ton(VIO,.45));flaeche([u(-80,.13),u(-40,.13),u(20,.87),u(-20,.87)],ton(VIO,.62),null);flaeche([u(-28,.13),u(-14,.13),u(46,.87),u(32,.87)],ton(VIO,.62),null);flaeche([u(-112,.13),u(112,.13),u(112,.87),u(-112,.87)],null)}});
 T.push(kasten(-130,-90,8,130,90,46,GELB,dz=>{const f=(x,z)=>pr(x,90,z+dz);flaeche([f(74,18),f(114,18),f(114,36),f(74,36)],INK);flaeche([f(78,22),f(78+32*kl(p),22),f(78+32*kl(p),32),f(78,32)],ORA,null);for(let i=0;i<7;i++)linie([f(-112+i*9,18),f(-112+i*9,36)],INK,1.6)}));
 for(const x of[-122,104])for(const y of[-82,64])T.push(kasten(x,y,0,x+18,y+18,8,INK));
 T.push(kasten(-130,-90,46,130,-79,62,GELB),kasten(-130,-79,46,-117,79,62,GELB),kasten(117,-79,46,130,79,62,GELB),kasten(-130,79,46,130,90,62,GELB));
 T.push(kasten(-108,-62,46,108,56,pl,'#e9b67f',dz=>{const z=pl+dz;
  if(auf>0){FORM.forEach((u,i)=>i&&flaeche(u.map(a=>pr(...a,z)),INK));flaeche(loch.map(a=>pr(...a,z)),ton('#e9b67f',.3))}
  for(const w of SCHNITT.w)if(w.an&&w.s<l)linie([pr(...w.a,z),pr(...(w.e<=l?w.b:[hx,hy]),z)],l-w.e<14&&q<1?ORA:INK,l-w.e<14&&q<1?2.6:1.7)}));
 if(auf>0)FORM.forEach((u,i)=>{if(!i)return;const H='#e9b67f',a=pl+auf,b=a+7;if(i>1){T.push(prisma(u,a,b,H));return}
  // Zahnrad mit echtem Loch: Außenseite, Innenwand, dann die Oberseite mit Aussparung
  const o=prisma(u,a,b,H);T.push({b:o.b,mal(dz){c.save();c.beginPath();for(const p of[[[-999,-999],[2999,-999],[2999,2999],[-999,2999]],loch.map(q=>pr(...q,b+dz))]){p.forEach((q,k)=>k?c.lineTo(...q):c.moveTo(...q));c.closePath()}c.clip('evenodd');o.mal(dz);c.restore();
   c.save();c.beginPath();loch.forEach((q,k)=>{const s=pr(...q,b+dz);k?c.lineTo(...s):c.moveTo(...s)});c.closePath();c.clip();loch.forEach((q,k)=>{const s=loch[(k+1)%loch.length],mx=(q[0]+s[0])/2+46,my=(q[1]+s[1])/2;if(tiefe(mx,my)<0){const g=ton(H,-.3);flaeche([pr(...q,a+dz),pr(...s,a+dz),pr(...s,b+dz),pr(...q,b+dz)],g,g,.6)}});linie(loch.filter(q=>tiefe(q[0]+46,q[1])<=0).sort((m,n)=>(m[0]*cy-m[1]*sy)-(n[0]*cy-n[1]*sy)).map(q=>pr(...q,a+dz)));c.restore();
   flaeche(loch.map(q=>pr(...q,b+dz)),null)}})});
 // Schienen innen an den Seitenwänden, darauf zwei Schlitten, dazwischen die Brücke mit dem Kopf
 for(const s of[-1,1]){const x=s<0?-117:108;T.push(kasten(x,-79,54,x+9,79,60,GRAU),kasten(x-(s>0?3:0),gy-10,60,x+9+(s<0?3:0),gy+10,72,INK))}
 T.push(kasten(-105,gy-5,62,105,gy+5,71,HELL),kasten(hx-12,gy+5,60,hx+12,gy+26,84,INK,dz=>{const f=(x,z)=>pr(x,gy+26,z+dz);flaeche([f(hx-6,66),f(hx+6,66),f(hx+6,78),f(hx-6,78)],ORA)}),zyl(hx,hy,3.5,56,60,GRAU));
 return{T,hoch:205,ueber(){if(!an)return;const a=pr(hx,hy,56),b=pr(hx,hy,pl),r=(9+2.5*Math.sin(t*37))*Math.max(.7,S);c.strokeStyle=ORA;c.lineWidth=2.4*S;c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke();
  c.fillStyle='rgba(255,191,0,.45)';c.beginPath();c.arc(...b,r,0,7);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(...b,r*.34,0,7);c.fill();
  c.strokeStyle=ORA;c.lineWidth=1.6*S;for(let i=0;i<5;i++){const w=i*1.9+Math.floor(t*14)*2.4,d=r*(1.1+.5*((i*7+Math.floor(t*14)*3)%5)/5);c.beginPath();c.moveTo(b[0]+Math.cos(w)*r*.7,b[1]+Math.sin(w)*r*.7);c.lineTo(b[0]+Math.cos(w)*d*1.3,b[1]+Math.sin(w)*d*1.3);c.stroke()}}}}

// ---------- Portalfräse: Zeile für Zeile entsteht ein Wellenrelief
const NX=34,NY=26,FX=68,FY=52,Z0=30,ROH=46,ziel=(x,y)=>{const r=Math.hypot(x+8,y-4);return 9+(17+15*Math.cos(r/6.2))*Math.exp(-r*r/3800)},ZIEL=Array.from({length:NY},(_,j)=>Array.from({length:NX},(_,i)=>ziel(-FX+(i+.5)*2*FX/NX,-FY+(j+.5)*2*FY/NY)));
function fraese(p,t){const f=kl(p)*NY,zeile=Math.min(NY-1,Math.floor(f)),j0=NY-1-zeile,u=p>=1?1:f%1,hin=zeile%2===0,sp=hin?u:1-u,fertig=weich((t-JOB)/1.2),T=[];
 const tx=mix(-FX+sp*2*FX,-76,fertig),ty=mix(FY-(zeile+.5)*2*FY/NY,-62,fertig),zt=p>=1?mix(Z0+ZIEL[0][hin?NX-1:0],Z0+ROH+8,kl(fertig*3)):Z0+ZIEL[j0][kl(Math.floor(sp*NX),0,NX-1)],gy=ty-30;
 const hoehe=(i,j)=>{if(i<0||j<0||i>=NX||j>=NY)return 0;if(j>j0||p>=1)return ZIEL[j][i];if(j<j0)return ROH;const k=sp*NX;return(hin?i<k:i>=k)?ZIEL[j][i]:ROH};
 const tief=p<1&&zt<Z0+ROH;
 for(const x of[-112,90])for(const y of[-108,86])T.push(kasten(x,y,0,x+22,y+22,10,INK));
 T.push(kasten(-122,-116,10,122,116,24,HELL,dz=>{for(let x=-90;x<=90;x+=20)linie([pr(x,-116,24+dz),pr(x,116,24+dz)],'#a9a6c4',1.6)}));
 for(const x of[-121,109])T.push(kasten(x,-116,24,x+12,116,31,INK));
 T.push(kasten(-FX-8,-FY-8,24,FX+8,FY+8,Z0,'#e9b67f'));
 T.push({b:[-FX,-FY,Z0,FX,FY,Z0+ROH],mal(dz){const dx=2*FX/NX,dy=2*FY/NY,z=Z0+dz;
  // als Linienmodell: ungefräster Block, davor jede Zeile als Höhenlinie
  if(L){if(p<1&&j0>0)kasten(-FX,-FY,Z0,FX,-FY+j0*dy,Z0+ROH,HELL).mal(dz);
   for(let j=p>=1?0:j0;j<NY;j++){const y=-FY+(j+1)*dy,o=[];for(let i=0;i<NX;i++){const h=hoehe(i,j);o.push([-FX+i*dx,h],[-FX+(i+1)*dx,h])}
    if(j>j0||p>=1)for(let i=1;i<o.length-1;i+=2){const m=(o[i][1]+o[i+1][1])/2;o[i]=[o[i][0],m];o[i+1]=[o[i][0],m]}
    const P=o.map(([x,h])=>pr(x,y,z+h)),h=o.at(-1)[1];flaeche([...P,pr(FX,y,z),pr(-FX,y,z)],HELL,null);flaeche([pr(FX,y-dy,z),pr(FX,y,z),pr(FX,y,z+h),pr(FX,y-dy,z+h)],HELL,null);linie(P,INK,.6);linie([pr(FX,y-dy,z+h),P.at(-1)],INK,1);linie([pr(FX,y-dy,z),pr(FX,y,z)],INK,1);
    if(j===j0&&p<1){linie([P[0],pr(-FX,y,z)],INK,.6);if(tief)zyl(tx,ty,2.6,zt,Z0+ROH,GRAU).mal(dz)}
    if(j===NY-1)linie([P[0],pr(-FX,y,z),pr(FX,y,z),P.at(-1)],INK,1)}return}
  for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const h=hoehe(i,j),x=-FX+i*dx,y=-FY+j*dy,a=hoehe(i+1,j),b=hoehe(i,j+1),roh=h===ROH,g=roh?ton(VIO,.3):ton(VIO,mix(-.12,.72,kl((h-8)/34)));
   if(b<h){const s=ton(VIO,-.1);flaeche([pr(x,y+dy,z+b),pr(x+dx,y+dy,z+b),pr(x+dx,y+dy,z+h),pr(x,y+dy,z+h)],s,s,.5)}
   if(a<h){const s=ton(VIO,-.4);flaeche([pr(x+dx,y,z+a),pr(x+dx,y+dy,z+a),pr(x+dx,y+dy,z+h),pr(x+dx,y,z+h)],s,s,.5)}
   flaeche([pr(x,y,z+h),pr(x+dx,y,z+h),pr(x+dx,y+dy,z+h),pr(x,y+dy,z+h)],g,g,.5);if(tief&&j===j0&&i===kl(Math.floor(sp*NX),0,NX-1))zyl(tx,ty,2.6,zt,Z0+ROH,GRAU).mal(dz)}}});
 for(const x of[-121,109])T.push(kasten(x-1,gy-24,31,x+13,gy+8,41,HELL),kasten(x,gy-18,41,x+12,gy,156,ORA));
 T.push(kasten(-109,gy-18,112,109,gy,152,ORA,dz=>{for(const z of[121,143])linie([pr(-109,gy,z+dz),pr(109,gy,z+dz)],INK,3)}));
 T.push(kasten(tx-18,gy,zt+40,tx+18,gy+15,zt+104,HELL),zyl(tx,ty,2.6,tief?Z0+ROH:zt,zt+38,GRAU),zyl(tx,ty,7,zt+38,zt+46,GELB),zyl(tx,ty,15,zt+46,zt+102,INK),zyl(tx,ty,10,zt+102,zt+109,GELB));
 return{T,hoch:190,ueber(){if(p>=1||p<=0)return;for(let i=0;i<9;i++){const a=(t*2.3+i/9)%1,w=i*2.4+Math.floor(t*2.3+i/9)*1.7,d=8+a*30,q=pr(tx+Math.cos(w)*d,ty+Math.sin(w)*d,zt+6+60*a*(1-a)-a*8),r=(3.4-2*a)*S;c.save();c.translate(...q);c.rotate(w+a*7);c.fillStyle=i%3?ton(VIO,.35):GELB;c.fillRect(-r,-r/2,2*r,r);c.restore()}}}}

const kegel=(x,y,r0,r1,z0,z1,f)=>({b:[x-r0,y-r0,z0,x+r0,y+r0,z1],mal(d){const A=kreis(x,y,r0,20),B=kreis(x,y,r1,20);
 A.forEach((p,i)=>{const j=(i+1)%20,w=(i+.5)*Math.PI/10,n=Math.cos(w)*sy+Math.sin(w)*cy;if(n<-.12)return;const g=ton(f,-.18-.2*(Math.cos(w)*cy-Math.sin(w)*sy));flaeche([pr(...p,z0+d),pr(...A[j],z0+d),pr(...B[j],z1+d),pr(...B[i],z1+d)],g,g,.6)});
 const k=u=>u.map(p=>[p[0]*cy-p[1]*sy,p]).sort((m,n)=>m[0]-n[0]).map(p=>p[1]),a=k(A),b=k(B);linie([pr(...a[0],z0+d),pr(...b[0],z1+d)]);linie([pr(...a[19],z0+d),pr(...b[19],z1+d)]);linie(a.filter(p=>tiefe(p[0]-x,p[1]-y)>=-.5).map(p=>pr(...p,z0+d)));
 flaeche(B.map(p=>pr(...p,z1+d)),ton(f,.3))}});

// ---------- Stickmaschine: Rahmen fährt unter der Nadel, für jede Farbe rückt der Kopf weiter
const GARN=['#b9b5dc',VIO,ORA,GELB,INK,'#d2437f'],MOTIV=(()=>{const satin=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n,i%2?1:-1)),blatt=(a,r0,r1,b)=>satin(44,(s,v)=>{const r=mix(r0,r1,s),w=v*b*Math.pow(Math.sin(Math.PI*mix(.06,.97,s)),.7);return[r*Math.cos(a)-w*Math.sin(a),r*Math.sin(a)+w*Math.cos(a)]});
 const kranz=(o,...z)=>Array.from({length:6},(_,i)=>blatt((i+o)*Math.PI/3,...z)).flat();
 return[{g:4,p:satin(230,(s,v)=>{const a=s*2*Math.PI,r=35.5+v*1.6;return[r*Math.cos(a),r*Math.sin(a)]})},{g:1,p:kranz(.5,9,32,6.5)},{g:2,p:kranz(0,6,31,6.8)},{g:3,p:satin(46,(s,v)=>{const x=mix(-8.5,8.5,s);return[x,v*Math.sqrt(Math.max(0,75-x*x))]})}]})();
function sticken(p,t){const N=MOTIV.length,q=kl(p/.97)*N,k=Math.min(N-1,Math.floor(q)),u=q-k,naht=kl((u-.09)/.89),ende=weich((t-JOB)/1.2),nx=g=>-35+g*14,T=[],akt=MOTIV[k],l=naht*(akt.p.length-1),i=Math.min(akt.p.length-2,Math.floor(l)),a=akt.p[i],b=akt.p[i+1],neu=[mix(a[0],b[0],l-i),mix(a[1],b[1],l-i)],w=weich(u/.09);
 // beim Farbwechsel von der alten zur neuen Stelle fahren
 const alt=k?MOTIV[k-1].p.at(-1):[0,0],s=[mix(alt[0],neu[0],w),mix(alt[1],neu[1],w)],hx=mix(-s[0],0,ende),hy=mix(62-s[1],112,ende),kopf=-mix(k?nx(MOTIV[k-1].g):0,nx(akt.g),w),naeht=naht>0&&naht<1&&p<1,stich=naeht?Math.abs(Math.sin(t*19))*13:20;
 for(const x of[-66,46])for(const y of[-104,66])T.push(kasten(x,y,0,x+20,y+20,8,INK));
 T.push(kasten(-70,-108,8,70,-40,30,HELL),kasten(-70,-40,8,-42,90,24,HELL),kasten(42,-40,8,70,90,24,HELL));
 T.push(kasten(-46,-104,30,46,-40,196,HELL,dz=>{const f=(y,z)=>pr(46,y,z+dz);for(let j=0;j<5;j++)linie([f(-88,60+j*9),f(-56,60+j*9)],INK,1.8)}));
 T.push(kasten(-12,-40,34,12,76,58,GRAU),kasten(-46,-40,140,46,46,196,HELL,dz=>{const f=(y,z)=>pr(46,y,z+dz);flaeche([f(-22,156),f(26,156),f(26,184),f(-22,184)],INK);flaeche([f(-17,161),f(-17+38*kl(p),161),f(-17+38*kl(p),166),f(-17,166)],GELB,null);MOTIV.forEach((m,j)=>flaeche([f(-17+j*10,171),f(-10+j*10,171),f(-10+j*10,179),f(-17+j*10,179)],m.g===4?HELL:GARN[m.g],null))}));
 T.push(kasten(-46,-40,60,46,-32,76,INK),kasten(hx-9,-32,64,hx+9,hy-50.5,70,GRAU));
 T.push({b:[hx-50,hy-50,63,hx+50,hy+50,73],mal(d){zyl(hx,hy,50,63,73,ORA).mal(d);const z=73+d;flaeche(kreis(hx,hy,45,40).map(o=>pr(...o,z)),'#fdfcff',INK,1);
  MOTIV.forEach((m,j)=>{const n=j<k?m.p.length:j===k?i+1:0;if(n<2)return;if(L){for(const v of[0,1])linie(m.p.slice(0,n).filter((_,i)=>i%2===v).map(o=>pr(hx+o[0],hy+o[1],z)),INK,.8);return}for(const[f,w]of[[ton(GARN[m.g],m.g===4?.05:-.22),1.75],[ton(GARN[m.g],m.g===4?.25:.06),.95]])linie(m.p.slice(0,n).map(o=>pr(hx+o[0],hy+o[1],z)),f,w)})}});
 T.push(kasten(kopf-48,46,126,kopf+48,74,196,VIO,dz=>{const f=(x,z)=>pr(x,74,z+dz);GARN.forEach((g,j)=>{const x=kopf+nx(j);flaeche([f(x-4,136),f(x+4,136),f(x+4,182),f(x-4,182)],INK,null);linie([f(x,137),f(x,181)],j===4?HELL:g,2.2);const y=mix(142,174,j===akt.g&&naeht?.5+.5*Math.sin(t*19):.8);flaeche([f(x-3,y),f(x+3,y),f(x+3,y+6),f(x-3,y+6)],HELL,INK,.8)})}));
 GARN.forEach((g,j)=>{const x=kopf+nx(j),z=j===akt.g?mix(20,stich,w):20;T.push(zyl(x,62,3.2,84+z,126,GRAU),zyl(x,62,1.1,73.5+z,84+z,INK))});
 T.push(kasten(-56,-104,196,56,-4,202,VIO));
 const kon=GARN.map((g,j)=>[-40+j*16,j%2?-44:-80]);
 kon.forEach(([x,y],j)=>T.push(zyl(x,y,14,202,205,HELL),kegel(x,y,12,6,205,234,GARN[j]),zyl(x,y,3,234,239,HELL)));
 for(const x of[-56,50])T.push(kasten(x,-10,202,x+6,-4,264,INK));T.push(kasten(-56,-10,264,56,-4,269,INK));
 GARN.forEach((g,j)=>{const[x,y]=kon[j],kx=kopf+nx(j),A=[[x,y,239],[x,-10,269]],B=[[x,-10,269],[x,-4,269]],D=bez([x,-4,269],[mix(x,kx,.33),18,240],[mix(x,kx,.67),42,214],[kx,62,196],12);for(const P of[A,B,D])T.push({b:huelle(P,.5),mal(d){pfad(P.map(q=>pr(q[0],q[1],q[2]+d)),g,1.2)}})});
 return{T}}

// ---------- 3D-Scanner: Ente am Drehteller, ihr Modell entsteht am Bildschirm
const ENTE=(()=>{const F=[],ell=(m,r,n,k,f,v=p=>p)=>{const P=(i,j)=>{const a=i*2*Math.PI/n,b=-Math.PI/2+j*Math.PI/k;return v([m[0]+r[0]*Math.cos(b)*Math.cos(a),m[1]+r[1]*Math.cos(b)*Math.sin(a),m[2]+r[2]*Math.sin(b)])};
 for(let j=0;j<k;j++)for(let i=0;i<n;i++)F.push({p:j===0?[P(0,0),P(i+1,1),P(i,1)]:j===k-1?[P(i,j),P(i+1,j),P(0,k)]:[P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1)],f})};
 ell([0,0,27],[43,31,27],16,9,GELB,p=>[p[0],p[1],p[2]+(p[0]<-8?Math.pow((-8-p[0])/34,2)*24*(p[2]/54):0)]);ell([23,0,69],[23,21,22],14,9,GELB);ell([47,0,65],[13,11,4.5],10,5,ORA);
 for(const s of[-1,1])ell([39,s*13.5,76],[3.6,3.2,4.2],8,5,INK);
 for(const o of F){const[a,b,d]=o.p,u=b.map((v,i)=>v-a[i]),w=d.map((v,i)=>v-a[i]);const n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],l=Math.hypot(...n)||1;o.n=n.map(v=>v/l);o.m=[0,1,2].map(i=>o.p.reduce((s,p)=>s+p[i],0)/o.p.length);o.w=(Math.atan2(o.m[1],o.m[0])/(2*Math.PI)+1)%1}
 return F})();
// Flächen gedreht, von hinten nach vorn, nur die sichtbaren; g = Blickrichtung
const netz=(w,g)=>{const C=Math.cos(w),Z=Math.sin(w),d=p=>[p[0]*C-p[1]*Z,p[0]*Z+p[1]*C,p[2]],D=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];return ENTE.map(o=>({o,n:d(o.n),m:d(o.m),d})).filter(q=>D(q.n,g)>0).sort((a,b)=>D(a.m,g)-D(b.m,g))};
function scanner(p,t){const N=8,q=kl(p/.96)*N,k=Math.min(N-1,Math.floor(q)),u=p>=.96?1:q-k,an=p<.96,dr=(k+weich((u-.78)/.22))*2*Math.PI/N-.5,sw=kl(u/.74),strahl=an&&u<.74,ex=22,ey=52,ez=34,T=[],ly=mix(-36,36,k%2?1-sw:sw),fertig=weich((t-JOB*.96)/1);
 T.push(kasten(-132,34,0,-72,70,10,INK),kasten(-72,44,0,-26,60,8,GRAU),zyl(ex,ey,50,0,18,INK),zyl(ex,ey,54,18,28,GRAU),zyl(ex,ey,54,28,ez,HELL));
 T.push({b:[-86,ey-54,ez,ex+54,ey+54,ez+100],mal(d){for(let i=0;i<24;i++){const a=dr+i*Math.PI/12,e=i%6?49:44;linie([pr(ex+e*Math.cos(a),ey+e*Math.sin(a),ez+d),pr(ex+52*Math.cos(a),ey+52*Math.sin(a),ez+d)],INK,1)}
 const vis=netz(dr,[sy*CN,cy*CN,SN]),welt=a=>pr(ex+a[0],ey+a[1],ez+a[2]+d),male=()=>{for(const{o,n,d:D}of vis)flaeche(o.p.map(D).map(welt),ton(o.f,o.f===INK?.05:.12+.24*n[2]-.3*Math.max(0,n[0]*cy-n[1]*sy)-.1*Math.max(0,-n[2])),ton(o.f,-.28),.5)};
  if(!strahl){male();return}
  // senkrechte Lichtebene vom Projektor aus mit dem Modell schneiden
  const Q=[-86-ex,52-ey,101-ez],w=Math.atan2(ly,-Q[0]),nn=[-Math.sin(w),Math.cos(w)],ab=q=>(q[0]-Q[0])*nn[0]+(q[1]-Q[1])*nn[1],S=[];
  for(const o of ENTE){const C=Math.cos(dr),Z=Math.sin(dr),D=a=>[a[0]*C-a[1]*Z,a[0]*Z+a[1]*C,a[2]],n=D(o.n),m=D(o.m);if(n[0]*(Q[0]-m[0])+n[1]*(Q[1]-m[1])+n[2]*(Q[2]-m[2])<=0)continue;const P=o.p.map(D),e=[];P.forEach((a,i)=>{const b=P[(i+1)%P.length],u=ab(a),v=ab(b);if(u*v<0)e.push(a.map((x,k)=>mix(x,b[k],u/(u-v))))});if(e.length>1)S.push({e,v:n[0]*sy*CN+n[1]*cy*CN+n[2]*SN>0,r:Math.hypot(m[0]-Q[0],m[1]-Q[1]),h:(q=>(q[2]-Q[2])/Math.hypot(q[0]-Q[0],q[1]-Q[1]))})}
  // verdeckte Treffer (hinter Kopf oder Schnabel) weglassen
  const T2=S.filter(s=>{const q=s.e[0].map((x,k)=>(x+s.e[1][k])/2),h=s.h(q);return!S.some(o=>{if(o===s||o.r>=s.r-2)return false;const a=o.h(o.e[0]),b=o.h(o.e[1]);return h>Math.min(a,b)&&h<Math.max(a,b)})});
  const licht=s=>flaeche([welt(Q),welt(s.e[0]),welt(s.e[1])],'rgba(255,191,0,.3)',null);
  T2.filter(s=>!s.v).forEach(licht);male();T2.filter(s=>s.v).forEach(licht);for(const[f,b]of[[ORA,3.6],['#fff3c4',1.5]])for(const s of T2)if(s.v)linie(s.e.map(welt),f,b)}});
 T.push(kasten(-108,47,10,-98,57,82,GRAU));
 T.push(kasten(-120,0,82,-86,104,120,VIO,d=>{const f=(y,z)=>pr(-86,y,z+d),r=(y,h,g)=>flaeche(kreis(y,101,h,22).map(o=>f(...o)),g);flaeche([f(6,88),f(98,88),f(98,114),f(6,114)],INK);r(22,9,GRAU);r(22,5,INK);r(82,9,GRAU);r(82,5,INK);r(52,10,strahl?HELL:GELB);r(52,5,strahl?GELB:ton(GELB,-.3))}));
 T.push(kasten(-72,-118,0,28,-70,8,INK),kasten(-30,-100,8,-14,-92,46,GRAU));
 T.push(kasten(-112,-98,46,68,-86,168,HELL,d=>{const f=(x,z)=>pr(x,-86,z+d);flaeche([f(-105,53),f(61,53),f(61,161),f(-105,161)],INK);
  for(let x=-90;x<=50;x+=20)linie([f(x,54),f(x,160)],'#2c2549',.8);for(let z=70;z<=150;z+=20)linie([f(-104,z),f(60,z)],'#2c2549',.8);
  const w=.5+t*.5,g=[0,.93,.37],P=a=>f(-24+a[0]*.98,68+(a[2]*.93-a[1]*.37)*.86);
  for(const{o,n,d:D}of netz(w,g)){if((o.w*N+.5)%N>q&&p<1)continue;const e=o.p.map(D).map(P),h=ton(o.f===INK?HELL:o.f,.1+.2*n[2]-.3*Math.max(0,n[0]));if(fertig>0){c.globalAlpha=fertig;flaeche(e,h,h,.5);c.globalAlpha=1}flaeche(e,fertig>0?null:'#241d45',ton(fertig>.5?INK:'#8f8ad0',.1),.7)}
  flaeche([f(-97,58),f(53,58),f(53,62),f(-97,62)],'#2c2549',null);flaeche([f(-97,58),f(-97+150*kl(q/N),58),f(-97+150*kl(q/N),62),f(-97,62)],GELB,null)}));
 return{T}}

// ---------- Kleine Modelle nur für die Kacheln
const rund=(x0,z0,x1,z1,r,n=5)=>[[x1-r,z1-r,0],[x0+r,z1-r,1],[x0+r,z0+r,2],[x1-r,z0+r,3]].flatMap(([x,z,k])=>Array.from({length:n+1},(_,i)=>{const a=(k+i/n)*Math.PI/2;return[x+r*Math.cos(a),z+r*Math.sin(a)]}));
function messgeraet(){const T=[],B=17;
 T.push(zug(rund(-47,0,47,158,15),'y',-B,B,HELL,true,P=>{flaeche(rund(-39,8,39,150,9).map(P),null,INK,.9);flaeche(rund(-29,108,29,140,4).map(P),HELL);
  linie(Array.from({length:33},(_,i)=>P([-22+i*44/32,124+9*Math.sin(i/32*4*Math.PI)])));
  for(let i=0;i<=10;i++){const a=-.6+i*(Math.PI+1.2)/10;linie([P([27*Math.cos(a),70+27*Math.sin(a)]),P([31*Math.cos(a),70+31*Math.sin(a)])],INK,1)}
  flaeche(kreis(0,70,22).map(P),HELL);const a=2.2,q=(k,l)=>P([k*Math.cos(a)-l*Math.sin(a),70+k*Math.sin(a)+l*Math.cos(a)]);flaeche([q(-21,-5),q(21,-5),q(21,5),q(-21,5)],HELL);
  for(const x of[-24,0,24]){flaeche(kreis(x,25,7,18).map(P),HELL);flaeche(kreis(x,25,3,12).map(P),HELL,INK,.9)}}));
 const kabel=(x,K,E)=>{const P=bez([x,B+2,25],...K,E);T.push({b:[Math.min(...P.map(p=>p[0])),B,0,Math.max(...P.map(p=>p[0])),Math.max(...P.map(p=>p[1])),30],mal(d){rohr([P.map(q=>pr(q[0],q[1],q[2]+d))],3)}})};
 const spitze=(a,b)=>T.push({b:[Math.min(a[0],b[0]),Math.min(a[1],b[1]),0,Math.max(a[0],b[0]),Math.max(a[1],b[1]),6],mal(){const m=k=>pr(mix(a[0],b[0],k),mix(a[1],b[1],k),3);linie([m(.6),m(1)],INK,1.2);rohr([[m(0),m(.66)]],8);rohr([[m(.52),m(.56)]],12)}});
 kabel(24,[[24,70,30],[50,96,2]],[88,62,3]);spitze([88,62],[128,22]);
 kabel(0,[[0,80,34],[-20,130,0]],[-62,92,3]);spitze([-62,92],[-108,62]);
 return{T}}
function fahrrad(p0,t=0,dreht){const RO=dreht?t*1.3:0,KU=dreht?-t*1.3/2.6:0;const p=(x,z,y=0)=>pr(x,y,z),ring=(x,z,r,y=0)=>[...kreis(x,z,r,44),[x+r,z]].map(q=>p(q[0],q[1],y)),HR=[-78,46],VR=[80,46],TL=[-10,42],SA=[-30,106],K1=[48,116],K2=[53,98];
 return{T:[{b:[-126,-8,0,128,8,138],mal(){
  const kurbel=(s)=>{const g=Math.atan2(-12,15)+KU,e=[TL[0]+s*19.2*Math.cos(g),TL[1]+s*19.2*Math.sin(g)];rohr([[p(...TL,s*7),p(...e,s*7)]],3.5);rohr([[p(...e,s*8),p(...e,s*22)]],6)};
  kurbel(-1);
  for(const m of[HR,VR]){for(let i=0;i<14;i++){const a=i*2*Math.PI/14-RO,b=a+(i%2?.5:-.5);linie([p(m[0]+5*Math.cos(b),m[1]+5*Math.sin(b)),p(m[0]+40*Math.cos(a),m[1]+40*Math.sin(a))],INK,.7)}rohr([ring(...m,43)],4.5);flaeche(ring(...m,5),HELL)}
  linie([p(HR[0],HR[1]+7,4),p(TL[0],TL[1]+13,4)],INK,.9);linie([p(HR[0],HR[1]-7,4),p(TL[0],TL[1]-13,4)],INK,.9);
  rohr([[p(...HR),p(...TL),p(...SA),p(...HR)],[p(...SA),p(...K1)],[p(...TL),p(...K2)],[p(46,124),p(...K2),p(62,72),p(...VR)],[p(...SA),p(-34,122)]].map(a=>a),5);
  flaeche(ring(HR[0],HR[1],7,4),HELL);flaeche(ring(...TL,13,4),HELL);flaeche(ring(...TL,8,4),null,INK,.9);
  kurbel(1);
  prisma([[-56,-9],[-46,-10],[-30,-5],[-12,-2.5],[-12,2.5],[-30,5],[-46,10],[-56,9]],122,128,HELL).mal(0);
  rohr([[p(34,124,-28),p(50,126,-22),p(50,126,22),p(34,124,28)]],4.5);rohr([[p(32,124,28),p(44,125.5,25)]],7);rohr([[p(32,124,-28),p(44,125.5,-25)]],7)}}]}}
function bohrschrauber(){const T=[],Z=132,x=(a,b,r,e)=>T.push(zug(kreis(0,Z,r),'x',a,b,HELL,true,e));
 x(-62,-54,19);x(-54,34,25);x(34,48,21);x(48,54,17);x(54,76,15);x(76,86,9,P=>flaeche(kreis(0,Z,4,14).map(P),HELL,INK,.9));
 T.push({b:[86,-4,Z-4,140,4,Z+4],mal(){const q=(k,v)=>{const a=pr(k,0,Z);return[a[0]+v*cy*0,a[1]+v*S]};rohr([[q(87,0),q(134,0)]],6);for(let k=90;k<132;k+=8)linie([q(k,-3),q(k+5,3)],INK,1);linie([q(134,-3),q(140,0),q(134,3)])}});
 // Lüftungsschlitze liegen auf der Rundung vorne
 T.push({b:[-46,25,Z-10,-10,26,Z+10],mal(){for(const w of[.05,.35,.65]){const y=25*Math.cos(w),z=Z+25*Math.sin(w);linie([pr(-46,y,z),pr(-20,y,z)],INK,1)}}});
 const g=zug([[-38,114],[-4,114],[-13,44],[-46,44]],'y',-12,12,HELL);g.b=[-46,-12,44,-4,12,107];T.push(g);
 const a=zug([[-2,112],[10,112],[4,84],[-7,82]],'y',-6,6,HELL);a.b=[-3,-6,82,10,6,107];T.push(a);
 T.push(kasten(-54,-17,36,6,17,44,HELL),zug(rund(-62,4,18,36,5,3),'y',-23,23,HELL,true,P=>flaeche(rund(-44,12,0,28,3,2).map(P),HELL,INK,.9)));
 return{T}}

const quad=(b,mal)=>({b,mal});
// ---------- Unsere echten Geräte für die Detailseiten: Proportionen und typische Merkmale, ohne Logos
const AY=y=>(x,z)=>pr(x,y,z),AX=x=>(y,z)=>pr(x,y,z),AZ=z=>(x,y)=>pr(x,y,z),vier=(a,b,d,e)=>[[a,b],[d,b],[d,e],[a,e]];
const poly=(f,P,w=1,voll=true)=>flaeche(P.map(p=>f(...p)),voll?HELL:null,INK,w),strich=(f,P,w=.8)=>linie(P.map(p=>f(...p)),INK,w);
const mit=(k,extra)=>({b:k.b,mal(d){k.mal(d);extra()}});
// Körper mit durchsichtigen Öffnungen: innen (Teile) ist nur in den Öffnungen zu sehen
const fenster=(k,O,innen,extra)=>({b:k.b,mal(d){k.mal(d);c.save();c.beginPath();for(const u of O){u.forEach((q,i)=>i?c.lineTo(...q):c.moveTo(...q));c.closePath()}c.clip();for(const q of sortiert(innen))q.mal(0);c.restore();for(const u of O)flaeche(u,null,INK,1.1);extra?.()}});
const senkr=(W,Y,r,z0,z1)=>{for(const[x,y]of[[W-r,Y],[W,Y-r]])linie([pr(x,y,z0),pr(x,y,z1)],INK,.5)};
const raum=(x0,y0,x1,y1,z0,z1)=>quad([x0,y0-1,z0,x1,y0,z1],()=>{linie([pr(x0,y0,z1),pr(x0,y0,z0),pr(x1,y0,z0)],INK,.6);linie([pr(x0,y0,z0),pr(x0,y1,z0)],INK,.6);linie([pr(x1,y0,z0),pr(x1,y0,z1)],INK,.6)});
// Druckraum: Bett sinkt, Kopf fährt, Vase wächst
function druckraum(p,t,{W,Y,k,zk,koepfe=1,licht}){const T=[],n=Math.min(VN,Math.floor(p*VN)),h=n*VH*k,bett=zk-9-h-(p>=1?6:0),g=vase(Math.max(0,n-1))(t*2.2),hx=p>=1?-W+34:g[0]*k,hy=p>=1?20:g[1]*k,b=koepfe>1?20:14;
 for(const x of[-W+12,W-12])T.push(zyl(x,-Y+12,2.6,10,zk+14,HELL));
 T.push(kasten(-W+16,-Y+22,bett-7,W-16,Y-14,bett,HELL,()=>{const f=AZ(bett);for(let i=1;i<6;i++){strich(f,[[mix(-W+16,W-16,i/6),-Y+22],[mix(-W+16,W-16,i/6),Y-14]],.4);strich(f,[[-W+16,mix(-Y+22,Y-14,i/6)],[W-16,mix(-Y+22,Y-14,i/6)]],.4)}}));
 if(licht)T.push(quad([-W+20,Y-14,bett-14,W-20,Y-10,bett-8],()=>rohr([[pr(-W+22,Y-12,bett-11),pr(W-22,Y-12,bett-11)]],3)));
 if(n)T.push({b:[-46*k,-46*k,bett,46*k,46*k,bett+h],mal(){for(let i=0;i<n;i++){if(i%3&&i<n-1)continue;const q=vase(i);flaeche(Array.from({length:54},(_,j)=>{const A=q(j*2*Math.PI/54);return pr(A[0]*k,A[1]*k,bett+(i+1)*VH*k)}),HELL,INK,.9)}}});
 T.push(kasten(-W+4,hy-20,zk+12,W-4,hy-12,zk+20,HELL),kasten(hx-b,hy-12,zk+4,hx+b,hy+12,zk+34,HELL,()=>{const f=AY(hy+12);if(koepfe>1){strich(f,[[hx,zk+4],[hx,zk+34]]);for(const o of[-10,10])poly(f,kreis(hx+o,zk+20,5,14),.7)}else poly(f,kreis(hx,zk+20,8,18),.7)}));
 for(const o of koepfe>1?[-10,10]:[0])T.push(kegel(hx+o,hy,1.5,4,zk-5,zk+4,HELL));return T}
// Materialbox mit vier Spulen unter einer durchsichtigen Haube
// AMS: Wanne x0 bis x1, yh hinten, yv vorne, z Boden, h Gesamthöhe. solo = AMS HT mit einer Spule und Anzeige statt Fenster
function spulenbox(x0,x1,yh,yv,z,h,t,solo=false){const T=[],n=solo?1:4,b=z+h*.4,yc=(yh+yv)/2,Q=(yv-yh)/2-2,R=39,zs=z+h-6-R,rand=solo?5:7,w=(x1-x0-2*rand)/n,vf=AY(yv);
 T.push(zug([[yh+3,z],[yv-5,z],[yv,z+6],[yv,b],[yh,b],[yh,z+3]],'x',x0,x1,HELL));
 T.push(quad([x0,yv,z,x1,yv+1,b],()=>{if(solo){poly(vf,rund(x0+6,z+h*.2,x1-6,b-5,2,3),.8);const m=(x0+x1)/2,q=(b-5+z+h*.2)/2,o=(P,x)=>strich(vf,P.map(p=>[x+p[0]*3,q+p[1]*4.5]),.8);o([[-1,1],[-1,0],[1,0]],m-9);o([[1,1],[1,-1]],m-9);o([[1,1],[-1,1],[-1,0],[1,0],[1,-1],[-1,-1]],m);o(kreis(0,.55,.45,8).concat([[.45,.55]]),m+9)}
  else{poly(vf,rund(x0+5,z+8,x1-5,b-4,3,3),.8);for(let i=0;i<4;i++){const m=x0+rand+w*(i+.5);poly(vf,rund(m-7,z+8,m+7,z+h*.27,2,3),.7)}}}));
 // Spulen stecken bis knapp unter die Achse in der Wanne
 const kreisab=r=>{const a=r>zs-b?-Math.asin((zs-b)/r):-Math.PI/2;return Array.from({length:23},(_,i)=>{const e=a+(Math.PI-2*a)*i/22;return[yc+r*Math.cos(e),zs+r*Math.sin(e)]})};
 for(let i=0;i<n;i++){const m=x0+rand+w*(i+.5),q=Math.min(14,w*.43),dreh=i===1||solo?t*.4:i*.5,seite=P=>{linie([...kreis(yc,zs,10,18),[yc+10,zs]].map(P),INK,.7);for(let j=0;j<6;j++){const e=dreh+j*Math.PI/3,c1=Math.cos(e),s1=Math.sin(e),u=[yc+14*c1,zs+14*s1],v=[yc+25*c1,zs+25*s1];if(Math.min(u[1],v[1])>b+1)linie([P(u),P(v)],INK,.7)}};
  T.push(zug(kreisab(R),'x',m-q,m-q+3,HELL,true,seite),zug(kreisab(R-5),'x',m-q+3,m+q-3,HELL,true),zug(kreisab(R),'x',m+q-3,m+q,HELL,true,seite))}
 // Haube: vorne und hinten stark gerundet, oben fast eben, durchsichtig
 T.push(quad([x0,yh,z+h,x1,yv,z+h+1],()=>{const e=Array.from({length:21},(_,i)=>{const a=i*Math.PI/20,c1=Math.cos(a),s1=Math.sin(a);return[yc+Q*Math.sign(c1)*Math.abs(c1)**.72,b+(z+h-b)*s1**.72]}),d=u=>u[0]*cy*SN-u[1]*CN,o=e.reduce((a,b)=>d(b)<d(a)?b:a);for(const x of[x0+1.5,x1-1.5])linie(e.map(u=>pr(x,...u)),INK,1.1);linie([pr(x0+1.5,...o),pr(x1-1.5,...o)],INK,1.1)}));
 T.push(kasten((x0+x1)/2-(solo?5:8),yv-3,b-3,(x0+x1)/2+(solo?5:8),yv+1.5,b+2.5,HELL));return T}
const schirm=(x0,x1,y,z0,z1)=>kasten(x0,y,z0,x1,y+5,z1,HELL,()=>{const f=AY(y+5);poly(f,rund(x0+3,z0+3,x1-3,z1-3,2,3),.8);const m=(x0+x1)/2,z=(z0+z1)/2,r=(z1-z0)*.24;poly(f,kreis(m,z,r,18),.7);poly(f,kreis(m,z,r*.4,10),.6);for(const s of[-1,1])strich(f,[[m+s*r*1.7,z-r],[m+s*r*1.7,z+r]],.7)});

function h2d(p,t){const W=98,Y=98,H=246,r=14,vf=AY(Y),sf=AX(W),T=[];
 T.push(prisma(rund(-W+7,-Y+7,W-7,Y-7,r),0,5,HELL,true),fenster(prisma(rund(-W,-Y,W,Y,r),5,H,HELL,true),[rund(-W+14,14,W-22,H-30,5,3).map(q=>vf(...q)),rund(-Y+34,H-118,Y-24,H-24,10).map(q=>sf(...q))],[raum(-W+8,-Y+8,W-8,Y-2,12,H-14),...druckraum(p,t,{W:W-6,Y:Y-6,k:.72,zk:H-76,koepfe:2,licht:true})],()=>{senkr(W,Y,r,5,H);
  poly(vf,rund(W-28,H*.42,W-22,H*.42+34,2,3),.9);for(const o of[0,15])strich(vf,[[-W+26+o,H-84],[-W+58+o,H-48]],.6);poly(sf,vier(-Y+42,5,Y-34,13),.7);linie(rund(-W+5,-Y+5,W-5,Y-5,r-4).concat([[W-5-r+4,Y-5]]).slice(0,-1).map(q=>pr(...q,H)),INK,.6)}));
 T.push(schirm(-W+12,-W+62,Y,H-27,H-3),...spulenbox(-97,-51,-97,15,H+1,95,t,true),...spulenbox(-49,98,-97,15,H+1,90,t));return{T}}
function x1c(p,t){const W=80,Y=80,H=188,r=16,vf=AY(Y),T=[];
 T.push(prisma(rund(-W+8,-Y+8,W-8,Y-8,r),0,4,HELL,true),fenster(prisma(rund(-W,-Y,W,Y,r),4,H,HELL,true),[rund(-W+r,14,W-r,H-26,4,3).map(q=>vf(...q))],[raum(-W+8,-Y+8,W-8,Y-2,10,H-14),...druckraum(p,t,{W:W-6,Y:Y-6,k:.56,zk:H-66})],()=>{senkr(W,Y,r,4,H);poly(vf,rund(-W+r+4,18,W-r-4,H-30,3,3),.6,false);for(const o of[0,13])strich(vf,[[-W+30+o,H-76],[-W+56+o,H-46]],.6);strich(AX(W),[[-Y+r,12],[Y-r,12]],.6)}));
 T.push(quad([W-r-14,Y,H*.5,W-r+4,Y+4,H*.5+9],()=>poly(AY(Y+4),rund(W-r-16,H*.5,W-r+6,H*.5+9,4),1)));
 T.push(schirm(-W-4,-W+48,Y,H-27,H+7),...spulenbox(-75,75,-78,37,H+3,91,t),kasten(-66,-70,H,66,28,H+3,HELL));return{T}}
function coreone(p,t){const W=84,Y=88,H=224,r=8,vf=AY(Y),sf=AX(W),T=[],sy0=-16,sz=92;
 for(const x of[-W+8,W-22])for(const y of[-Y+8,Y-22])T.push(kasten(x,y,0,x+14,y+14,5,HELL));
 T.push(fenster(prisma(rund(-W,-Y,W,Y,r),5,H,HELL,true),[rund(-W+10,32,W-10,H-14,7).map(q=>vf(...q))],[raum(-W+8,-Y+8,W-8,Y-2,24,H-12),...druckraum(p,t,{W:W-4,Y:Y-4,k:.68,zk:H-70,licht:true})],()=>{
  // Griffleiste über die ganze Höhe, Scharniere links, Haube oben, Seitenwand
  poly(vf,[[W-24,40],[W-11,34],[W-11,H-16],[W-24,H-24]],1.2);for(let z=50;z<H-28;z+=9)strich(vf,[[W-23,z],[W-12,z-2]],.35);for(const z of[52,H-54])poly(vf,vier(-W+10,z,-W+20,z+22),.9);
  strich(sf,[[-Y+r,H-66],[Y-r,H-66]],1);poly(sf,vier(-Y+14,H-58,Y-14,H-12),.7);poly(sf,rund(-Y+14,28,Y-22,H-74,4,3),1);for(let y=-Y+22;y<Y-16;y+=22)poly(sf,kreis(y,H-62,1.3,6),.5);for(const z of[18,150])poly(sf,kreis(Y-13,z,1.6,8),.5);
  for(const o of[0,13])strich(vf,[[-W+32+o,H-76],[-W+58+o,H-42]],.6)}));
 T.push(zug(kreis(sy0,sz,45,36),'x',W,W+3,HELL,true),zug(kreis(sy0,sz,30,24),'x',W+3,W+17,HELL,true),zug(kreis(sy0,sz,45,36),'x',W+17,W+20,HELL,true,P=>{const o=-t*.35;for(let i=0;i<26;i++){const a=o+i*Math.PI/13;for(const[q,g]of[[39,2],[31,1.7]])flaeche(kreis(sy0+q*Math.cos(a+(q>35?0:.12)),sz+q*Math.sin(a+(q>35?0:.12)),g,7).map(P),null,INK,.5)}flaeche(kreis(sy0,sz,14,20).map(P),HELL);flaeche(kreis(sy0,sz,6,12).map(P),HELL,INK,.8)}),kasten(W,sy0-5,sz+48,W+20,sy0+5,sz+53,HELL));
 // schräges Bedienfeld unten in der Mitte
 const u=[[Y,4],[Y+18,4],[Y+22,9],[Y+7,36],[Y,36]],b=(x,v)=>pr(x,mix(Y+22,Y+7,v),mix(9,36,v));
 T.push(mit(zug(u,'x',-44,30,HELL),()=>{poly(b,rund(-30,.12,10,.9,.05).map(([x,v])=>[x,v]),.9);for(let i=0;i<3;i++)for(const v of[.24,.58])poly(b,vier(-25+i*11,v,-17+i*11,v+.2),.6);poly(b,Array.from({length:18},(_,i)=>[20+6*Math.cos(i*Math.PI/9),.5+.2*Math.sin(i*Math.PI/9)]),1);poly(b,Array.from({length:12},(_,i)=>[20+2.6*Math.cos(i*Math.PI/6),.5+.09*Math.sin(i*Math.PI/6)]),.6);for(let v=.2;v<.9;v+=.14)strich(b,[[-41,v],[-34,v]],.6)}));return{T}}

function einscan(p,t){const T=[],ex=52,ey=0,ez=34,N=8,q=kl(p/.96)*N,k=Math.min(N-1,Math.floor(q)),u=p>=.96?1:q-k,an=p<.96,dr=(k+weich((u-.78)/.22))*2*Math.PI/N-.5,sw=kl(u/.74),strahl=an&&u<.74,ly=mix(-40,40,k%2?1-sw:sw);
 T.push(zyl(ex,ey,60,0,5,HELL),mit(zyl(ex,ey,63,5,ez,HELL),()=>{linie(kreis(ex,ey,63,60).filter(q=>tiefe(q[0]-ex,q[1]-ey)>0).sort((m,n)=>(m[0]*cy-m[1]*sy)-(n[0]*cy-n[1]*sy)).map(q=>pr(...q,11)),INK,.6);flaeche(kreis(ex,ey,57,40).map(q=>pr(...q,ez)),null,INK,.8);for(let i=0;i<40;i++){const a=dr+i*Math.PI/20+((i*7)%3)*.03,r=i%2?52:46;flaeche(kreis(ex+r*Math.cos(a),ey+r*Math.sin(a),1.7,7).map(q=>pr(...q,ez)),null,INK,.6)}}));
 // flacher Arm und schräge Stütze mit Langloch
 T.push(zug([[-11,4],[-12,13],[-104,22],[-124,22],[-124,8],[-96,4]],'y',-17,17,HELL));
 const st=(y,v,o=0)=>pr(mix(-100,-136,v)-o,y,mix(22,120,v));T.push(quad([-150,-17,22,-100,17,120],()=>{flaeche([st(17,0),st(17,1),st(17,1,12),st(17,0,14)],HELL);flaeche([st(-17,0),st(17,0),st(17,1),st(-17,1)],HELL);flaeche([[-6,.2],[6,.2],[8,.26],[8,.76],[6,.82],[-6,.82],[-8,.76],[-8,.26]].map(a=>st(...a)),HELL);linie([st(-6,.22),st(-6,.8)],INK,.6)}));
 const K=bez([-150,10,126],[-168,30,100],[-150,34,60],[-112,17,30],20);T.push({b:[-170,17,28,-110,36,119],mal(){rohr([K.map(q=>pr(...q))],2.5)}});
 T.push(kasten(-148,-22,120,-112,22,126,HELL),zug(rund(-60,126,60,166,12),'x',-158,-114,HELL,true,P=>{flaeche(rund(-54,131,54,161,9).map(P),HELL);for(const y of[-38,0,38]){flaeche(kreis(y,146,10,20).map(P),HELL);flaeche(kreis(y,146,y?5:6.5,16).map(P),HELL,INK,.8);if(!y&&strahl)flaeche(kreis(y,146,3,12).map(P),null,ORA,2)}}),kasten(-150,-30,166,-124,30,171,HELL));
 T.push({b:[ex-50,ey-50,ez,ex+50,ey+50,ez+100],mal(){const vis=netz(dr,[sy*CN,cy*CN,SN]),welt=a=>pr(ex+a[0],ey+a[1],ez+a[2]);for(const{o,d:D}of vis)flaeche(o.p.map(D).map(welt),HELL,INK,.6);if(!strahl)return;
  const Q=[-114-ex,0,146-ez],w=Math.atan2(ly,-Q[0]),nn=[-Math.sin(w),Math.cos(w)],ab=q=>(q[0]-Q[0])*nn[0]+(q[1]-Q[1])*nn[1];let mi=null,ma=null;
  for(const{o,d:D,n}of vis){const m=D(o.m);if(n[0]*(Q[0]-m[0])+n[1]*(Q[1]-m[1])+n[2]*(Q[2]-m[2])<=0)continue;const P=o.p.map(D),e=[];P.forEach((a,i)=>{const b=P[(i+1)%P.length],u=ab(a),v=ab(b);if(u*v<0)e.push(a.map((x,k)=>mix(x,b[k],u/(u-v))))});if(e.length>1){linie(e.map(welt),INK,3);c.lineWidth*=2.4;c.stroke();for(const s of e){if(!mi||s[2]<mi[2])mi=s;if(!ma||s[2]>ma[2])ma=s}}}
  if(mi)for(const s of[mi,ma])linie([welt(Q),welt(s)],INK,.6)}});return{T}}

function muse(p,t){const W=126,Y=80,H=66,r=22,xl=62,T=[],pl=22,q=kl(p/.9),l=q*SCHNITT.L,akt=SCHNITT.w.find(w=>l<=w.e)||SCHNITT.w.at(-1),m=kl((l-akt.s)/((akt.e-akt.s)||1)),park=weich((p-.9)/.1),g=.78,ox=-32,hx=mix(ox+mix(akt.a[0],akt.b[0],m)*g,-97,park),hy=mix(mix(akt.a[1],akt.b[1],m)*g+4,-46,park),auf=weich((t-JOB)/.8)*(t>JOB?1:0),w=auf*.8,of=AZ(H),I=[];
 I.push(raum(-W+10,-Y+10,xl-6,Y-8,pl-2,H),kasten(-W+18,-46,pl-2,xl-14,52,pl,HELL,()=>{const f=AZ(pl),a=([x,y])=>f(ox+x*g,y*g+4);for(const w of SCHNITT.w)if(w.an&&w.s<l)linie([a(w.a),w.e<=l?a(w.b):f(hx,hy)],INK,1.1)}));
 for(const x of[-W+11,xl-11])I.push(kasten(x,-Y+12,40,x+5,Y-10,46,HELL));
 I.push(kasten(-W+16,hy-14,40,xl-11,hy-6,48,HELL),kasten(hx-11,hy-6,38,hx+11,hy+12,58,HELL,()=>poly(AY(hy+12),kreis(hx,48,5,14),.7)),kegel(hx,hy,1.4,4,30,38,HELL));
 if(q<1&&akt.an)I.push(quad([hx-3,hy-3,pl,hx+3,hy+3,30],()=>{linie([pr(hx,hy,30),pr(hx,hy,pl)],INK,1.2);for(let i=0;i<6;i++){const a=i*1.05+Math.floor(t*14)*1.7,b=pr(hx,hy,pl),d=(5+(i*7+Math.floor(t*14)*3)%5)*S;linie([[b[0]+Math.cos(a)*3*S,b[1]+Math.sin(a)*2*S],[b[0]+Math.cos(a)*d,b[1]+Math.sin(a)*d*.7]],INK,1)}}));
 const loch=rund(-W+10,-Y+10,xl-6,Y-9,6).map(q=>of(...q));
 T.push(prisma(rund(-W+10,-Y+10,W-10,Y-10,r),0,5,HELL,true),fenster(prisma(rund(-W,-Y,W,Y,r),5,H,HELL,true),[loch],I,()=>{senkr(W,Y,r,5,H);{const R=rund(-W,-Y,W,Y,r),n=R.length;R.forEach((a,i)=>{const b=R[(i+1)%n];if((b[1]-a[1])*sy+(a[0]-b[0])*cy>1e-6)linie([pr(...a,H-5),pr(...b,H-5)],INK,.7)})}
  // Bedienfeld rechts oben
  poly(of,rund(76,-30,116,30,4,3),1);poly(of,kreis(96,0,11,20),.7);for(const[x,y]of[[96,-20],[96,20],[82,0],[110,0]])poly(of,kreis(x,y,3.4,10),.6);poly(of,kreis(96,46,7,18),1);poly(of,kreis(96,46,3.5,12),.6);strich(of,[[xl+4,-Y],[xl+4,Y]],.9);for(let i=0;i<4;i++)strich(of,[[80+i*9,-52],[80+i*9,-66]],.8)}));
 // Glasdeckel: beim Schneiden zu, danach offen
 const D=(x,v)=>pr(x,-Y+4+v*Math.cos(w),H+v*Math.sin(w)),V=2*Y-6,rand=[[xl,0],[xl,V-3],[xl-3,V],[-W+20,V],[-W+9,V-5],[-W+3,V-16],[-W+3,16],[-W+20,0]];
 T.push(quad([-W,-Y,H,xl+3,Y,H+2],()=>{poly(D,rand,1.2,false);if(!auf||auf>.98){for(const o of[0,16])strich(D,[[-92+o,V*.62],[-52+o,V*.9]],.6)}}),quad([-W,-Y+4,H+2,xl,-Y+20,H+112],()=>{}));
 for(const x of[-84,16])T.push(kasten(x,-Y-3,H,x+20,-Y+5,H+4,HELL));return{T}}

// Schneideplotter: Das Messer fährt nur quer, die Rollen schieben die Folie vor und zurück. Zusammen ergibt das die Form.
// SCHNEID: Züge auf der Folie [x, Abstand von der Vorderkante], dazwischen fährt das Messer angehoben weiter
const SCHNEID=(()=>{const ring=(x,u,r,n=26)=>Array.from({length:n+1},(_,i)=>{const a=i*2*Math.PI/n-Math.PI/2;return[x+r*Math.cos(a),u+r*Math.sin(a)]}),zu=P=>[...P,P[0]],
 stern=zu(Array.from({length:10},(_,i)=>{const a=i*Math.PI/5+Math.PI/2,r=i%2?8.5:19;return[-52+r*Math.cos(a),31+r*Math.sin(a)]})),
 herz=Array.from({length:31},(_,i)=>{const a=Math.PI-i*Math.PI/15;return[-10+17*Math.sin(a)**3,32+(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))*1.08]}),
 blitz=zu([[-46,96],[-66,71],[-54,71],[-60,54],[-38,79],[-50,79]]),
 rad=zu(Array.from({length:32},(_,i)=>{const a=(i+.5)*Math.PI/16,r=i%4<2?19:14;return[14+r*Math.cos(a),75+r*Math.sin(a)]})),
 Z=[],zuege=[stern,herz,ring(31,31,17),ring(31,31,8,18),rad,ring(14,75,6,16),blitz];let L=0,alt=zuege[0][0];
 const dazu=(a,b,an)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1])*(an?1:.45);if(l>.01){Z.push({a,b,an,s:L,e:L+l});L+=l}};
 for(const P of zuege){dazu(alt,P[0],false);for(let i=1;i<P.length;i++)dazu(P[i-1],P[i],true);alt=P.at(-1)}return{Z,L}})();
// Weg der Folie: über den Tisch des Plotters, in einem Bogen nach unten und dann flach weiter
const FOLIE=(()=>{const P=[[-34,36.8],[28,30.8]];for(let i=1;i<=14;i++){const u=i/14,v=1-u,b=(a,b,c,d)=>v*v*v*a+3*v*v*u*b+3*v*u*u*c+u*u*u*d;P.push([b(28,48,56,80),b(30.8,28.5,-3,-3)])}P.push([400,-3]);let l=0;return P.map((p,i)=>{if(i)l+=Math.hypot(p[0]-P[i-1][0],p[1]-P[i-1][1]);return[...p,l]})})(),FK=FOLIE[1][2],MESSER=FK*54/62;
function schneideplotter(p,t){const T=[],kap=[[-40,0],[36,0],[46,14],[42,26],[2,76],[-28,80],[-40,70]],x0=-106,x1=78,sl=(x,v)=>pr(x,mix(42,2,v),mix(26,76,v)),l=kl(p/.94)*SCHNEID.L,akt=SCHNEID.Z.find(z=>l<=z.e)||SCHNEID.Z.at(-1),m=kl((l-akt.s)/(akt.e-akt.s)),ende=weich((p-.94)/.06),hx=mix(mix(akt.a[0],akt.b[0],m),40,ende),hoch=p>=.94||!akt.an?3:0,
  // vorn = Weg der Vorderkante. Der Punkt der Folie, der gerade geschnitten wird, liegt damit immer genau unter dem Messer
  vorn=MESSER+mix(mix(akt.a[1],akt.b[1],m),132,ende),
  ort=w=>{const i=Math.max(1,FOLIE.findIndex(q=>q[2]>=w)),A=FOLIE[i-1],B=FOLIE[i],k=(w-A[2])/(B[2]-A[2]);return[mix(A[0],B[0],k),mix(A[1],B[1],k)]},
  // Stück der Folie zwischen den Wegen von und bis, mit allen schon geschnittenen Linien darauf
  folie=(von,bis)=>{if(bis<=von)return;const W=[von,...FOLIE.map(q=>q[2]).filter(w=>w>von&&w<bis),bis],P=(x,w,h=0)=>{const[y,z]=ort(w);return pr(x,y,z+h)};
   for(let i=1;i<W.length;i++)flaeche([P(-82,W[i-1]),P(56,W[i-1]),P(56,W[i]),P(-82,W[i])],HELL,HELL);
   linie(W.map(w=>P(-82,w)));linie(W.map(w=>P(56,w)));if(bis===vorn)linie([P(-82,bis),P(56,bis)]);
   let Q=[];const los=()=>{if(Q.length>1)linie(Q,INK,1.1);Q=[]};
   for(const z of SCHNEID.Z){if(!z.an||z.s>=l){los();continue}const k=z===akt?m:1,n=Math.max(1,Math.ceil((z.e-z.s)/5));for(let i=0;i<n;i++){const f=j=>{const u=k*j/n;return[mix(z.a[0],z.b[0],u),vorn-mix(z.a[1],z.b[1],u)]};let A=f(i),B=f(i+1);
     if(Math.max(A[1],B[1])<=von||Math.min(A[1],B[1])>=bis){los();continue}const s=(A,B,g)=>[mix(A[0],B[0],(g-A[1])/(B[1]-A[1])),g],k0=q=>q[1]<von?s(A,B,von):q[1]>bis?s(A,B,bis):q,a=k0(A),b=k0(B);
     if(a!==A)los();if(!Q.length)Q.push(P(...a,.8));Q.push(P(...b,.8));if(b!==B)los()}}los()};
 for(const x of[-124,96])for(const y of[-34,22])T.push(kasten(x,y,-6,x+20,y+12,0,HELL));
 T.push(zug(kap,'x',-128,x0,HELL),mit(zug(kap,'x',x1,128,HELL),()=>{poly(sl,vier(x1+6,.04,122,.96),.8);poly(sl,vier(x1+11,.72,117,.9),1);strich(sl,[[x1+15,.81],[x1+31,.81]],.8);for(let j=0;j<3;j++)for(let i=0;i<3;i++)poly(sl,Array.from({length:14},(_,a)=>[x1+15+i*10+3.6*Math.cos(a*Math.PI/7),.18+j*.19+.062*Math.sin(a*Math.PI/7)]),.9)}));
 T.push(mit(zug([[-34,6],[34,6],[40,20],[28,30],[-34,36]],'x',x0,x1,HELL),()=>{const s=(x,v)=>pr(x,mix(28,-34,v),mix(30,36,v));for(const v of[.14,.3,.72,.86])strich(s,[[x0,v],[x1,v]],.6);for(let x=x0+6;x<x1;x+=6)strich(s,[[x,.02],[x,(x-x0-6)%30?.07:.12]],.5);folie(0,Math.min(FK,vorn))}));
 T.push(kasten(x0,-22,50,x1,-14,58,HELL,()=>strich(AY(-14),[[x0,54],[x1,54]],.6)),zug([[-34,64],[-6,64],[-2,74],[-28,79],[-34,76]],'x',x0,x1,HELL));
 for(const x of[-78,-10,52])T.push(kasten(x-6,-14,40,x+6,-2,54,HELL),zug(kreis(-6,38,4,12),'x',x-5,x+5,HELL,true));
 T.push(kasten(hx-13,-1,40,hx+13,16,66,HELL,()=>{const f=AY(16);poly(f,vier(hx-8,46,hx+8,60),.7)}),zyl(hx,20,4,38+hoch,58+hoch,HELL),kegel(hx,20,.8,3,32+hoch,38+hoch,HELL));
 // Vorne fällt die Folie über die Kante auf den Tisch
 T.push(quad([-84,46.5,-6,58,150,31],()=>folie(FK,vorn)));return{T}}

// Halbebene: behält den Teil des Vielecks, in dem g(Punkt) >= 0 ist
const schnitt=(P,g)=>P.flatMap((a,i)=>{const b=P[(i+1)%P.length],u=g(a),v=g(b),o=u>=0?[a]:[];if(u*v<0)o.push([mix(a[0],b[0],u/(u-v)),mix(a[1],b[1],u/(u-v))]);return o});
// Motiv des UV-Druckers: Berge vor einer Sonne [Vieleck, Farbe], von hinten nach vorne, auf der Platte von x -52 bis 28 und v -34 (hinten) bis 40
const BILD=[[rund(-47,-29,23,35,4,3),'#b9b4e4'],[Array.from({length:28},(_,i)=>[2+15*Math.cos(i*Math.PI/14),-9+15*Math.sin(i*Math.PI/14)]),GELB],[[[-47,14],[-26,-18],[-15,-2],[-8,-8],[14,22],[14,24],[-47,24]],VIO],[[[-47,24],[-30,10],[-12,22],[6,4],[23,20],[23,24],[-47,24]],ORA],[[[-47,24],[23,24],[23,31],[21,34],[19,35],[-43,35],[-45,34],[-47,31]],'#2b9c8f'],
 [Array.from({length:10},(_,i)=>{const a=i*Math.PI/5-Math.PI/2,r=i%2?3.6:8;return[51+r*Math.cos(a),-18+r*Math.sin(a)]}),ORA],[Array.from({length:20},(_,i)=>[51+7*Math.cos(i*Math.PI/10),14+7*Math.sin(i*Math.PI/10)]),GELB]];
// Das Gedruckte bleibt auch in den einfarbigen Linienzeichnungen bunt
const druck=(P,f)=>{if(!L)return flaeche(P,f,f,.6);c.beginPath();P.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.closePath();c.fillStyle=c.strokeStyle=fl(f);c.lineWidth=.6;c.fill();c.stroke()};
// UV-Drucker: Der Druckkopf (y = DK) fährt Bahn für Bahn hin und her, die Platte rückt nach vorne, das Motiv bleibt darauf stehen
function e1(p,t){const T=[],W=98,Y=50,H=126,N=22,DK=34,vf=AY(Y),sf=AX(W),um=rund(-W,6,W,H,26,8),q=kl(p/.86)*N,n=Math.min(N-1,Math.floor(q)),u=p>=.86?1:q-n,fertig=weich((p-.86)/.12),
  // Bahn n druckt den Streifen von bv+BH bis bv. Der liegt dabei unter dem Druckkopf
  BH=66/N,bv=36-(n+1)*BH,zeile=Math.min(1,u/.82),rueck=weich((u-.82)/.18)*(n<N-1?1:0),by=mix(DK-bv-BH/2+rueck*BH,88,fertig),hin=n%2===0,kx=mix(mix(-52,64,hin?zeile:1-zeile),-50,fertig),oeff=rund(-W+12,18,W-12,66,8).map(q=>vf(...q)),
  bett=(I,vorn)=>I.push(quad([-74,vorn?Y+1:by-42,22,74,by+48,34],()=>{const ab=vorn?Y:by-42,b=by+48;if(b<=ab)return;const a=Math.max(ab,by-42),f=AZ(30),halb=P=>vorn?schnitt(P,o=>by+o[1]-Y):P,mm=(P,h=32)=>P.map(o=>pr(o[0],by+o[1],h)),
    // Umriss nur dort, wo wirklich eine Kante ist, nicht an der Druckbahn und nicht dort, wo die Platte aus dem Gehäuse kommt
    kanten=(P,gr,h,w)=>{const un=Math.max(gr,vorn?Y-by:-99);for(let j=0;j<P.length;j++){let A=P[j],B=P[(j+1)%P.length];if(A[1]<un&&B[1]<un)continue;if(A[1]<un)A=[mix(A[0],B[0],(un-A[1])/(B[1]-A[1])),un];else if(B[1]<un)B=[mix(B[0],A[0],(un-B[1])/(A[1]-B[1])),un];linie(mm([A,B],h),INK,w)}},
    voll=(P,w)=>{const o=halb(P);if(o.length>2)flaeche(mm(o),HELL,HELL);kanten(P,-99,32.1,w)};
   flaeche([pr(74,a,22),pr(74,b,22),pr(74,b,30),pr(74,a,30)],HELL);flaeche([pr(-74,b,22),pr(74,b,22),pr(74,b,30),pr(-74,b,30)],HELL);flaeche([pr(-74,a,30),pr(74,a,30),pr(74,b,30),pr(-74,b,30)],HELL,HELL);linie([pr(-74,a,30),pr(-74,b,30),pr(74,b,30),pr(74,a,30)]);
   for(let x=-60;x<=60;x+=20)strich(f,[[x,a],[x,b]],.35);voll(rund(-52,-34,28,40,6,3),1.1);for(const v of[-20,12])voll(rund(38,v-8,64,v+12,5,3),1);
   // schon gedruckt: alles vor der Bahn und in der Bahn der Teil, über den der Kopf gefahren ist
   const teile=p>=.86?[P=>P]:[P=>schnitt(P,o=>o[1]-bv-BH),P=>schnitt(schnitt(schnitt(P,o=>bv+BH-o[1]),o=>o[1]-bv),o=>hin?kx-o[0]:o[0]-kx)];
   BILD.forEach(([P,fa],i)=>{for(const g of teile){const o=halb(g(P));if(o.length>2)druck(mm(o,32.3+i*.12),fa)}
    kanten(P,p>=.86?-99:bv+BH,32.5+i*.12,.8)})}));
 const I=[raum(-W+12,-Y+8,W-12,Y,14,70),kasten(-W+8,DK-20,62,W-8,DK-12,70,HELL),kasten(kx-15,DK-12,40,kx+15,DK+10,80,HELL,()=>{const f=AY(DK+10);for(let i=-1;i<2;i++)strich(f,[[kx+i*10,48],[kx+i*10,60]],.7)})];bett(I,false);
 for(const x of[-W+24,W-44])T.push(kasten(x,-Y+8,0,x+20,Y-8,7,HELL));
 T.push(fenster(zug(um,'y',-Y,Y,HELL,true),[oeff],I,()=>{poly(vf,rund(-W+7,13,W-7,H-7,20,7),.8,false);poly(vf,rund(-18,90,18,96,3,4),1);
  // Griffmulde an der Seite, Lamellen auf der Haube
  poly(sf,rund(-22,62,22,76,7,5),1.1);poly(sf,rund(-18,65,20,74,4,4),.6);const f=AZ(H);for(const y of[-Y+10,Y-34])strich(f,[[-W+42,y],[W-42,y]],.9);for(let i=0;i<=6;i++)strich(f,[[mix(-W+42,W-42,i/6),-Y+10],[mix(-W+42,W-42,i/6),Y-34]],.7);linie([pr(W-26,-Y,H),pr(W-26,Y,H)],INK,.5);linie([pr(W,-Y,H-26),pr(W,Y,H-26)],INK,.5)}));
 bett(T,true);T.at(-1).b=[-74,Y+1,20,74,Y+86,34];return{T}}

function scf100(p,t){const T=[],xr=54,f=AY(56),g=AY(68),H=74,l=mix(0,78,kl(p/.9)),PZ=v=>18-v*.06;
 T.push(prisma(rund(-104,-66,xr,56,12),3,62,HELL,true),quad([-104,56,3,xr,57,62],()=>{
  poly(f,rund(-80,33,xr-4,60,4,3),1);poly(f,rund(-24,37,16,57,2,3),1);for(let i=0;i<3;i++)poly(f,vier(-20+i*12,42,-11+i*12,50),.6);strich(f,[[-20,54],[12,54]],.6);poly(f,kreis(-56,47,4.5,14),.9);for(const z of[41,53])poly(f,kreis(-33,z,3,12),.7);
  for(let j=0;j<3;j++)for(let i=0;i<3;i++)poly(f,kreis(23+i*8.4,39.5+j*7.6,2.7,10),.7);poly(f,vier(-80,9,xr-4,31),1.1);strich(f,[[-80,27],[xr-4,27]],.6)}));
 T.push(mit(prisma(rund(-106,-66,xr,58,14),62,H,HELL,true),()=>{linie(rund(-98,-60,xr-2,50,10).map(q=>pr(...q,H)).concat([pr(xr-12,50,H)]),INK,.5);strich(AZ(H),[[-60,-56],[20,-56]],.8)}));
 // Tintentanks rechts vorne
 T.push(prisma(rund(xr,-66,104,68,8),3,46,HELL,true),quad([xr,68,3,104,69,46],()=>{for(let i=0;i<4;i++){const x=xr+4+(i?16+(i-1)*9.5:0),b=i?7.5:13;poly(g,rund(x,7,x+b,34,1.5,2),1);const z=[25,19,28,22][i];strich(g,[[x,z],[x+b,z]],1);for(const q of[12,16])strich(g,[[x,q],[x+2.5,q]],.5)}strich(g,[[xr+4,40],[xr+30,40]],.9)}),mit(prisma(rund(xr,-66,104,70,8),46,H+2,HELL,true),()=>{const a=AY(70);for(let i=0;i<4;i++)poly(a,vier(xr+9+i*9,50,xr+15+i*9,54),.7);strich(AZ(H+2),[[xr+6,-8],[98,-8]],.8)}));
 T.push(quad([-86,57,4,xr-2,146,13],()=>{const q=(x,y)=>pr(x,y,11-(y-57)*.05);flaeche([pr(-86,57,3),pr(-86,140,3),pr(xr-2,140,3),pr(xr-2,57,3)],HELL,null);const a=140;flaeche([pr(-86,a,2),pr(xr-2,a,2),q(xr-2,a),q(-86,a)],HELL);flaeche([pr(xr-2,57,4),pr(xr-2,a,2),q(xr-2,a),q(xr-2,57)],HELL);flaeche([q(-86,57),q(xr-2,57),q(xr-2,a),q(-86,a)],HELL)}));
 T.push(quad([-76,57,13.1,xr-10,146,24],()=>{const q=(x,v)=>pr(x,57+v,PZ(v)-v*.02);if(l<1)return;flaeche([q(-70,0),q(xr-16,0),q(xr-16,l),q(-70,l)],HELL,INK,1.1);c.save();c.beginPath();[q(-70,0),q(xr-16,0),q(xr-16,l),q(-70,l)].forEach((a,i)=>i?c.lineTo(...a):c.moveTo(...a));c.clip();const o=l-78,m=(x,v)=>q(x,v+o),B=[];poly(m,kreis(-28,40,24,30),1);for(let i=0;i<20;i++){const a=i*Math.PI/10,r=i%2?16:28;B.push([12+r*Math.cos(a),44+r*Math.sin(a)*.8])}poly(m,B,1);poly(m,[[-52,66],[-20,24],[-2,48],[10,36],[28,66]],1);c.restore()}));return{T}}

function pr1055x(p,t){const N=MOTIV.length,q=kl(p/.97)*N,k=Math.min(N-1,Math.floor(q)),u=q-k,naht=kl((u-.09)/.89),ende=weich((t-JOB)/1.2),nd=[2,4,6,8],nx=g=>-36+g*8,akt=MOTIV[k],l=naht*(akt.p.length-1),i=Math.min(akt.p.length-2,Math.floor(l)),a=akt.p[i],b=akt.p[i+1],neu=[mix(a[0],b[0],l-i),mix(a[1],b[1],l-i)],w=weich(u/.09),alt=k?MOTIV[k-1].p.at(-1):[0,0],s=[mix(alt[0],neu[0],w),mix(alt[1],neu[1],w)],hx=mix(-s[0]*.9,0,ende),hy=mix(58-s[1]*.9,96,ende),kopf=-mix(k?nx(nd[k-1]):0,nx(nd[k]),w)*.7,naeht=naht>0&&naht<1&&p<1,T=[],mo=(f,m,j,g,r)=>{const n=j<k?m.p.length:j===k?i+1:0;if(n<2)return;for(const v of[0,1])linie(m.p.slice(0,n).filter((_,i)=>i%2===v).map(o=>f(o[0]*g,o[1]*g)),INK,r)};
 // Fuß: zwei Ausleger, hinten verbunden
 T.push(kasten(-84,-96,0,84,-44,34,HELL));for(const v of[-1,1]){const x0=v<0?-88:52,x1=v<0?-52:88;T.push(zug([[-44,0],[96,0],[100,6],[92,16],[20,34],[-44,34]],'x',x0,x1,HELL),kasten(v<0?-78:62,-30,34,v<0?-62:78,18,38,HELL))}
 T.push(kasten(-36,-92,34,36,-40,170,HELL),zug([[-40,40],[80,40],[86,46],[80,56],[-40,60]],'x',-11,11,HELL));
 // Rahmenantrieb: Querträger mit Armen, darin der Stickrahmen
 T.push(kasten(-100,-36,62,100,-24,70,HELL),kasten(hx-60,-24,63,hx-52,hy+6,68,HELL),kasten(hx+52,-24,63,hx+60,hy+6,68,HELL));
 T.push({b:[hx-52,hy-46,62,hx+52,hy+46,71],mal(){for(const v of[-1,1])flaeche([[v*53,-7],[v*40,-7],[v*40,7],[v*53,7]].map(o=>pr(hx+o[0],hy+o[1],68)),HELL);zyl(hx,hy,46,62,71,HELL).mal(0);flaeche(kreis(hx,hy,41,40).map(o=>pr(...o,71)),HELL,INK,1);MOTIV.forEach((m,j)=>mo((x,y)=>pr(hx+x,hy+y,71),m,j,.9,.75))}});
 // Kopf mit zehn Nadeln, rückt beim Farbwechsel zur Seite
 const vf=AY(74),X=kopf;T.push(mit(zug([[-38,96],[66,96],[74,104],[74,180],[-38,180]],'x',X-48,X+48,HELL),()=>{poly(vf,vier(X-44,106,X+44,118),1);for(let j=0;j<10;j++){const x=X+nx(j);poly(vf,rund(x-2.2,122,x+2.2,176,2,2),.8);const y=naeht&&j===nd[k]?mix(130,164,.5+.5*Math.sin(t*19)):158;poly(vf,vier(x-3,y,x+3,y+5),.8)}}));
 for(let j=0;j<10;j++){const x=X+nx(j),z=j===nd[k]&&naeht?Math.abs(Math.sin(t*19))*13:18;T.push(zyl(x,62,2,80+z,96,HELL),quad([x-1,61,71,x+1,63,Math.min(96,80+z)],()=>linie([pr(x,62,72+z),pr(x,62,Math.min(96,80+z))],INK,1.1)))}
 // Fadenspannung: schräge Fläche mit zehn Drehknöpfen in zwei Reihen
 const sp=[[-38,180],[78,180],[78,186],[10,206],[-38,206]];T.push(zug(sp,'x',X-54,X+54,HELL));const kn=Array.from({length:10},(_,j)=>{const y=j%2?56:28,z=mix(186,206,(78-y)/68);return[X-45+j*10,y,z]});kn.forEach(([x,y,z])=>T.push({b:[x-7,y-7,z>199?206.1:206.1,x+7,y+7,z+14],mal(){zyl(x,y,6.5,z-1,z+7,HELL).mal(0);zyl(x,y,3.6,z+7,z+13,HELL).mal(0)}}));
 // Garnrollen links und rechts auf zwei Ablagen, darüber der Fadenbaum
 const kon=[];for(const v of[-1,1]){T.push(kasten(v<0?-112:40,-96,184,v<0?-40:112,-42,189,HELL));for(let j=0;j<5;j++)kon.push([v*(54+(j%3)*22+(j>2?11:0)),j>2?-56:-82])}T.push(kasten(-40,-92,170,40,-42,189,HELL));
 kon.forEach(([x,y])=>T.push(kegel(x,y,9.5,5,189,214,HELL),zyl(x,y,2.4,214,219,HELL)));
 const zb=274;for(const v of[-1,1])T.push({b:[v*20-3,-72,189,v*20+3,-66,zb-3],mal(){rohr([[pr(v*20,-69,189),pr(v*20,-69,zb-2)]],5)}});
 T.push({b:[-104,-84,zb-3,104,8,zb+3],mal(){rohr([[pr(-62,4,zb),pr(-100,-80,zb),pr(100,-80,zb),pr(62,4,zb),pr(-62,4,zb)],[pr(-88,-52,zb),pr(88,-52,zb)]],5);for(let j=0;j<10;j++){const x=-52+j*11.5;flaeche(kreis(x,4,2,8).map(o=>pr(...o,zb+3)),HELL,INK,.7)}}});
 kon.forEach(([x,y],j)=>{const n=j<5?4-j:j,xo=-52+n*11.5,A=[[x,y,219],[x*.86,y+4,zb]],B=bez([xo,4,zb],[xo,22,250],[kn[n][0],kn[n][1]-14,232],[kn[n][0],kn[n][1],kn[n][2]+13],10);for(const P of[A,B])T.push({b:huelle(P,.5),mal(){linie(P.map(o=>pr(...o)),INK,.55)}})});
 // Bildschirm am Arm rechts, zeigt das Stickmotiv
 T.push(kasten(36,-66,140,116,-56,150,HELL));const sx=116,sf=AY(-34);T.push(kasten(sx-34,-56,132,sx-10,-42,158,HELL),kasten(sx-46,-42,96,sx+26,-34,204,HELL,()=>{poly(sf,vier(sx-41,114,sx+21,199),1);for(let j=0;j<3;j++)poly(sf,rund(sx-26+j*12,102,sx-18+j*12,109,1.5,2),.8);poly(sf,kreis(sx-10,164,29,30),.7);MOTIV.forEach((m,j)=>mo((x,z)=>sf(sx-10+x,164-z),m,j,.68,.5));for(let j=0;j<4;j++)poly(sf,vier(sx-37+j*14.5,119,sx-26+j*14.5,127),j===k?1.6:.6)}));return{T}}

function karussell(p,t){const T=[],N=(0,[0,0,72]),z=(t%8)/8,ab=weich((z-.1)/.16)-weich((z-.62)/.18),w=mix(1.12,.02,ab),zug_=weich((z-.3)/.26),druck=z>.6?1:0;
 // goldenes Gestell: Längs- und Querträger, Säule, Druckteller
 T.push(kasten(-9,-70,0,9,70,16,HELL),kasten(-58,-44,0,-9,-28,16,HELL),kasten(9,-44,0,58,-28,16,HELL),kasten(-9,46,16,9,64,34,HELL),zyl(0,-36,15,16,50,HELL),zyl(0,-36,22,50,58,HELL),zyl(0,-36,10,58,74,HELL));for(const x of[-22,22])T.push(quad([x-9,-22,30,x+9,-20,48],()=>{const f=AY(-20);poly(f,kreis(x,39,9,20),1);poly(f,kreis(x,39,4,12),.7)}));
 const tel=[[-26,48],[26,48],[34,58],[56,66],[60,74],[60,170],[52,178],[-52,178],[-60,170],[-60,74],[-56,66],[-34,58]].map(([x,y])=>[x,y-32]);
 T.push(mit(prisma(ccw(tel),34,40,HELL),()=>{const f=AZ(40);poly(f,[[-20,34],[-34,38],[-54,58],[-42,70],[-34,64],[-34,140],[34,140],[34,64],[42,70],[54,58],[34,38],[20,34],[10,42],[-10,42]],.9);if(druck||zug_>0&&ab>.9){const h=mix(62,118,druck?1:zug_);c.save();c.beginPath();[f(-40,60),f(40,60),f(40,h),f(-40,h)].forEach((q,i)=>i?c.lineTo(...q):c.moveTo(...q));c.clip();motiv(f,0,90);c.restore()}}));
 function motiv(f,x,y){poly(f,Array.from({length:24},(_,i)=>{const a=i*Math.PI/12,r=i%2?17:24;return[x+r*Math.cos(a),y+r*Math.sin(a)]}),1);poly(f,kreis(x,y,9,18),.9)}
 // Arme: drei stehen hoch, der vordere trägt das Sieb
 const arm=(ri,he,sieb)=>{const e=[Math.sin(ri),Math.cos(ri)],Q=[Math.cos(ri),-Math.sin(ri)],P=(v,q=0,o=0)=>pr(e[0]*(v*Math.cos(he)-o*Math.sin(he))+Q[0]*q,-36+e[1]*(v*Math.cos(he)-o*Math.sin(he))+Q[1]*q,66+v*Math.sin(he)+o*Math.cos(he));
  rohr([[P(12,-5),P(sieb?40:62,-5)],[P(12,5),P(sieb?40:62,5)]],4);const v=sieb?42:62;rohr([[P(v,-30),P(v,30)]],9);for(const q of[-24,0,24]){linie([P(v,q,4),P(v,q,15)],INK,1.2);const a=P(v,q,17);flaeche(Array.from({length:12},(_,i)=>[a[0]+4.6*S*Math.cos(i*Math.PI/6),a[1]+3.8*S*Math.sin(i*Math.PI/6)]),HELL,INK,1)}return P};
 T.push(quad([-70,-130,60,70,-52,130],()=>arm(Math.PI,.42)),quad([-110,-90,74.5,-16,10,130],()=>arm(-Math.PI/2-.0,.42)),quad([16,-90,74.5,110,10,130],()=>arm(Math.PI/2,.42)));
 T.push(quad([-70,-20,76,70,150,214],()=>{const P=arm(0,w,true),q=(x,v,o=0)=>P(46+v,x,o),unten=Math.sin(w)*cy*CN-Math.cos(w)*SN>0,a=unten?6:0,b=6-a,R=vier(-60,0,60,140),f=o=>(x,v)=>q(x,v,o);
  poly(f(a),R);R.forEach((r,i)=>{const s=R[(i+1)%4];flaeche([q(...r,a),q(...s,a),q(...s,b),q(...r,b)],HELL)});poly(f(b),R,1.2);poly(f(b),vier(-50,10,50,130),1);for(let i=1;i<14;i++)strich(f(b),[[-50+i*100/14,10],[-50+i*100/14,130]],.3);for(let i=1;i<17;i++)strich(f(b),[[-50,10+i*120/17],[50,10+i*120/17]],.3);motiv(f(b),0,79);for(const[r,s]of[[0,10],[1,10]])0;
  // Rakel zieht die Farbe durch das Sieb
  if(!unten&&ab>.6){const v=mix(24,112,zug_),K=(x,o)=>q(x,v+o*.25,6+o);flaeche([K(-38,0),K(38,0),K(38,16),K(-38,16)],HELL);rohr([[K(-40,20),K(40,20)]],9)}}));return{T}}

function werkbank(p,t){const T=[],Y=26,f=AY(Y);
 // Oszilloskop
 for(const x of[-92,14])T.push(kasten(x,-14,0,x+22,14,6,HELL));T.push({b:[-70,-6,102,20,2,122],mal(){rohr([[pr(-66,-2,100),pr(-58,-2,117),pr(8,-2,117),pr(16,-2,100)]],6)}});
 T.push(zug(rund(-104,6,54,102,7),'y',-Y,Y,HELL,true,()=>{poly(f,rund(-98,24,-14,96,3,3),1.1);poly(f,vier(-93,29,-19,91),.8);for(let i=1;i<10;i++)strich(f,[[-93+i*7.4,29],[-93+i*7.4,91]],.3);for(let i=1;i<6;i++)strich(f,[[-93,29+i*10.33],[-19,29+i*10.33]],.3);
  strich(f,Array.from({length:75},(_,i)=>[-93+i,70+13*Math.sin(i*.21-t*2.4)]),1.4);strich(f,Array.from({length:75},(_,i)=>{const s=Math.sin(i*.16-t*1.8)>0;return[-93+i,s?49:35]}),1.1);
  for(let j=0;j<5;j++)poly(f,rund(-11,31+j*12.5,-3,37+j*12.5,1,2),.7);const kn=(x,z,r,g)=>{poly(f,kreis(x,z,r,20),1);strich(f,[[x,z],[x+r*.8*Math.cos(g),z+r*.8*Math.sin(g)]],1)};kn(12,84,8,t*.4);for(let i=0;i<4;i++)poly(f,rund(25+i*6.5,80,29.5+i*6.5,87,1,2),.7);for(let i=0;i<4;i++){kn(8+i*12.5,62,4.4,1+i);kn(8+i*12.5,44,3.4,2.4-i)}for(let i=0;i<4;i++){const x=-2+i*14;poly(f,kreis(x+4,17,5,16),1);poly(f,kreis(x+4,17,2,10),.7)}for(let i=0;i<5;i++)poly(f,vier(-92+i*15,13,-82+i*15,19),.7);}));
 // Lötstation mit Kolben im Ständer
 T.push(zug([[-20,0],[24,0],[24,30],[8,52],[-20,52]],'x',72,122,HELL));const g=(x,v)=>pr(x,mix(24,8,v),mix(30,52,v));T.push(quad([74,24,0,120,25,52],()=>{const v=AY(24);poly(v,kreis(97,15,8,18),1);poly(v,kreis(97,15,4,12),.7);poly(g,vier(79,.14,115,.86),1);const z=Math.round(mix(180,350,kl(p*1.6)));const d=(x,s)=>{const B={0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abcdfg'}[s],G={a:[[0,1],[1,1]],b:[[1,1],[1,.5]],c:[[1,.5],[1,0]],d:[[0,0],[1,0]],e:[[0,0],[0,.5]],f:[[0,.5],[0,1]],g:[[0,.5],[1,.5]]};for(const e of B)strich(g,G[e].map(([a,b])=>[x+a*6,.28+b*.44]),1.3)};String(z).split('').forEach((s,i)=>d(84+i*10,s))}));
 T.push(kasten(66,56,0,126,112,5,HELL),kegel(82,90,11,7,5,16,HELL),{b:[92,64,5,122,104,70],mal(){const A=[112,88,9],B=[100,78,64],m=v=>pr(...[0,1,2].map(i=>mix(A[i],B[i],v)));const r=v=>{const[a,b]=m(v);return Array.from({length:16},(_,i)=>[a+8*S*Math.cos(i*Math.PI/8),b+5*S*Math.sin(i*Math.PI/8)])};linie([m(0),m(.45)],INK,2);for(let i=0;i<7;i++)flaeche(r(.08+i*.07),null,INK,.9);rohr([[m(.5),m(1)]],10);rohr([[m(.52),m(.58)]],14)}});
 const K=bez([100,78,64],[98,74,88],[121,64,46],[97,25,15],30);T.push({b:[93,25,15,112,78,90],mal(){rohr([K.map(q=>pr(...q))],3)}});
 const M=bez([16,Y+2,17],[16,70,20],[-20,84,1],[-44,66,3],24);T.push({b:[-46,Y,0,18,86,20],mal(){rohr([M.map(q=>pr(...q))],3);const a=pr(-44,66,3),b=pr(-74,52,3),e=pr(-88,46,3);linie([b,e],INK,1.3);rohr([[a,b]],8)}});return{T}}

function montagerad(p,t){const F=fahrrad(p,t,true).T[0],rohrt=(P,w)=>rohr([P.map(q=>pr(...q))],w);return{T:[{b:[-122,-34,-56,124,34,132],mal(){
 // Montageständer hinter dem Rad
 rohrt([[-30,-24,-46],[-78,-62,-56]],6);rohrt([[-30,-24,-46],[36,-58,-56]],6);rohrt([[-30,-24,-46],[-30,40,-56]],6);rohrt([[-30,-24,-50],[-30,-24,60]],9);rohrt([[-30,-24,56],[-30,-24,114]],6);rohrt([[-30,-34,112],[-31,-6,112]],7);F.mal(0);rohrt([[-37,1,112],[-27,1,112]],10)}}]}}

function staenderbohrer(p,t){const T=[],r=(t*.32)%1,tief=weich(r/.35)-weich((r-.6)/.25),d=tief*20,an=t*14,vf=AY(34),z0=128;
 T.push(mit(prisma(rund(-46,-60,46,54,8),0,10,HELL,true),()=>{for(const x of[-22,22])poly(AZ(10),rund(x-3,-4,x+3,42,3,3),.8)}),zyl(0,-42,20,10,18,HELL),zyl(0,-42,10,18,z0+4,HELL));
 // Tisch mit Schraubstock und Werkstück
 T.push(kasten(-16,-58,54,16,-26,68,HELL),kasten(-42,-24,58,42,44,65,HELL),kasten(-9,-26,56,9,-24,65,HELL),kasten(-30,-14,65,30,34,70,HELL),kasten(-30,-14,70,-20,34,82,HELL),kasten(20,-14,70,30,34,82,HELL),kasten(-20,-6,70,20,26,86,HELL,()=>{const f=AZ(86);strich(AY(26),[[-20,77],[-4,78],[8,75],[20,77]],.5);if(t>2||tief>.6)poly(f,kreis(0,10,3.4,12),.8)}),zug(kreis(10,76,4,12),'x',30,52,HELL,true),quad([52,-6,62,54,26,92],()=>rohr([[pr(53,10,64),pr(53,10,88)]],3)));
 // Kopf mit Motor und Riemenabdeckung
 T.push(kasten(-26,-92,z0+14,26,-58,z0+52,HELL,()=>{const f=AX(26);for(let i=0;i<5;i++)strich(f,[[-86+i*5.5,z0+20],[-86+i*5.5,z0+46]],.7)}),mit(prisma(rund(-30,-58,30,34,9),z0,z0+52,HELL,true),()=>{poly(vf,rund(-20,z0+8,20,z0+44,3,3),.8);for(const x of[-9,9])poly(vf,kreis(x,z0+18,4,12),.8);poly(vf,vier(-12,z0+28,12,z0+38),.7)}),mit(prisma(rund(-34,-90,34,38,16),z0+52,z0+68,HELL,true),()=>poly(AZ(z0+68),kreis(0,8,5,14),.7)));
 T.push(zyl(0,10,9,z0-14-d,z0,HELL),zyl(0,10,6,z0-19-d,z0-14-d,HELL),mit(kegel(0,10,6,9.5,z0-31-d,z0-19-d,HELL),()=>{for(let i=0;i<3;i++){const a=an+i*2.09;if(Math.cos(a)*sy+Math.sin(a)*cy>0)linie([pr(9*Math.cos(a),10+9*Math.sin(a),z0-20-d),pr(6*Math.cos(a),10+6*Math.sin(a),z0-30-d)],INK,.8)}}));
 {const a=z0-31-d,b=Math.max(86,a-26);T.push(quad([-2,8,b,2,12,a],()=>{rohr([[pr(0,10,b+1),pr(0,10,a)]],4);for(let z=0;z<4;z++){const q=b+((z*6.5+t*30)%26);if(q<a-3)linie([pr(-2.4,10,q),pr(2.4,10,q+4)],INK,.8)}}))}
 // Drehkreuz rechts
 const hz=z0+20;T.push(zug(kreis(4,hz,9,18),'x',30,42,HELL,true),quad([42,-44,hz-46,48,52,hz+46],()=>{for(let i=0;i<3;i++){const a=.5+i*2.094-tief*1.9,e=[4+42*Math.cos(a),hz+42*Math.sin(a)];rohr([[pr(44,4,hz),pr(44,...e)]],3.4);const m=pr(44,...e);flaeche(Array.from({length:16},(_,j)=>[m[0]+6*S*Math.cos(j*Math.PI/8),m[1]+6*S*Math.sin(j*Math.PI/8)]),HELL)}flaeche(kreis(4,hz,6,14).map(q=>pr(46,...q)),HELL)}));return{T}}

// Kleine Tischdrehmaschine nach dem Gerät im Makerspace: Digitalanzeige, Futterschutz, Handräder, klare Haube rechts.
// Das Futter dreht das Werkstück, der Meißel nimmt in fünf Zügen Material ab, übrig bleibt eine Spielfigur
const DX0=-36,DX1=46,DN=82,DROH=21,DZUG=5,figur=s=>s<.1?20:s<.17?16.5:s<.68?mix(7,14.5,Math.pow(1-(s-.17)/.51,1.8)):s<.74?12.5:Math.max(4,12*Math.sqrt(Math.max(0,1-((s-.87)/.135)**2)));
const handrad=(f,x,z,r,w,g=2)=>{poly(f,kreis(x,z,r,26),1);poly(f,kreis(x,z,r*.72,24),.8);for(let i=0;i<3;i++){const a=w+i*2.094;strich(f,[[x+r*.25*Math.cos(a),z+r*.25*Math.sin(a)],[x+r*.72*Math.cos(a),z+r*.72*Math.sin(a)]],1)}poly(f,kreis(x,z,r*.25,12),.8);poly(f,kreis(x+r*.86*Math.cos(w),z+r*.86*Math.sin(w),g,10),.8)};
function drehbank(p,t){const T=[],ZA=106,q=kl(p/.96)*DZUG,k=Math.min(DZUG-1,Math.floor(q)),u=p>=.96?1:q-k,ende=weich((t-JOB)/1.2),schnitt=kl(u/.84),frei=weich((u-.84)/.05)-weich((u-.97)/.03)*(k<DZUG-1?1:0),zurueck=weich((u-.87)/.1);
 const an=t<JOB?t*9:JOB*9+4*ende,tief=j=>mix(DROH,4,j/DZUG),radius=(x,j)=>Math.max(Math.min(DROH,figur((x-DX0)/(DX1-DX0))),tief(j));
 const x=mix(DX1,DX0+3,schnitt),wx=k===DZUG-1&&u>=.84?mix(x,DX1,ende):mix(x,DX1,zurueck),tr=radius(x,k+1)+frei*9+(p>=.96?ende*10:0),r=y=>y>x?radius(y,k+1):radius(y,k);
 // Wanne, Bett mit Leitspindel, Rückwand
 T.push(kasten(-150,-50,34,160,68,43,HELL),kasten(-66,-22,48,146,22,62,HELL,()=>{for(const y of[-13,13])strich(AZ(62),[[-60,y],[146,y]],.8)}),kasten(-66,-46,43,150,-42,148,HELL));
 T.push(kasten(116,-26,43,146,26,48,HELL),zug(kreis(27,52,3.2,14),'x',-66,132,HELL,true),kasten(132,22.5,43,144,34,60,HELL));
 // Spindelkasten: Räderkasten links, schräges Bedienfeld mit Anzeige und Drehknopf
 T.push(zug([[-36,43],[36,43],[37,96],[24,148],[-36,148]],'x',-142,-116,HELL,false));
 T.push(zug([[-34,43],[34,43],[34,94],[21,146],[-34,146]],'x',-116,-66,HELL,false));
 T.push(quad([-141,34.1,43,-67,39,146],()=>{const s=(x,v)=>pr(x,mix(34,21,v),mix(94,146,v)),g=(x,v)=>pr(x,mix(37,24,v),mix(96,148,v)),v4=(f,a,b,d,e)=>[f(a,b),f(d,b),f(d,e),f(a,e)];
  flaeche(v4(s,-108,.6,-76,.88),HELL,INK,.9);linie([s(-103,.74),s(-103+10+5*Math.sin(t*2),.74)],INK,1);flaeche(kreis(-92,.28,1,20).map(([a,b])=>s(-92+(a+92)*7,.28+(b-.28)*.135)),HELL,INK,1);linie([s(-92,.28),s(-87,.36)],INK,1);
  for(let i=0;i<5;i++)linie([g(-136,.15+i*.17),g(-122,.15+i*.17)],INK,.6);const f=AY(34);poly(f,vier(-108,52,-76,82),.8);for(let i=0;i<3;i++)strich(f,[[-103,59+i*8],[-81,59+i*8]],.6)}));
 // Digitalanzeige auf dem Spindelkasten
 T.push(zyl(-100,-20,2.4,146,162,HELL),kasten(-118,-26,162,-82,-16,200,HELL,()=>{const f=AY(-16);poly(f,vier(-114,184,-86,196),.8);strich(f,[[-110,190],[-98+4*Math.sin(t*5),190]],1);for(let i=0;i<4;i++)poly(f,kreis(-111+i*7.4,173,2.2,10),.7)}),zyl(-84,4,5,146,150,HELL),zyl(-84,4,6.5,150,155,HELL));
 // Futter, dahinter der Schutz mit Fenster
 T.push(zug(kreis(0,ZA,30,36),'x',-66,-54,HELL,true),zug([[-34,104],[37,104],[37,122],[22,148],[-34,148]],'x',-66,-54,HELL,false),quad([-66,37.1,104,-54,38,148],()=>{const s=(x,v)=>pr(x,mix(37,22,v),mix(122,148,v));flaeche([s(-64,.15),s(-56,.15),s(-56,.85),s(-64,.85)],HELL,INK,.8)}));
 T.push(zug(kreis(0,ZA,30,36),'x',-53.9,-38,HELL,true,P=>{for(let i=0;i<3;i++){const a=an+i*2.0944,C=Math.cos(a),Z=Math.sin(a),e=(l,b)=>P([l*C-b*Z,ZA+l*Z+b*C]);flaeche([e(14,-5),e(28,-5),e(28,5),e(14,5)],HELL,INK,1);linie([e(19,-5),e(19,5)],INK,.7);const m=a+1.047,o=[17*Math.cos(m),ZA+17*Math.sin(m)];flaeche(kreis(o[0],o[1],2.4,10).map(q=>P(q)),HELL,INK,.7)}}));
 // Werkstück aus schmalen Scheiben, vom Futter nach vorne gezeichnet
 T.push(quad([-37.9,-DROH,ZA-DROH,DX1,DROH,ZA+DROH],()=>{const n=28,h=(DX1-DX0)/DN,ring=(a,b)=>kreis(0,ZA,b,n).map(q=>pr(a,...q)),A=pr(0,0,0),B=pr(1,0,0),dx=B[0]-A[0],dy=B[1]-A[1];let i0=0,i1=0,m0=1e9,m1=-1e9;ring(0,20).forEach((q,i)=>{const w=q[0]*dy-q[1]*dx;if(w<m0){m0=w;i0=i}if(w>m1){m1=w;i1=i}});
  let a=-38,ra=r(DX0),K=ring(a,ra);for(let i=0;i<DN;i++){const b=DX0+(i+1)*h,rb=r(b-h/2),N=ring(b,rb);if(Math.abs(rb-ra)>.9){const V=ring(a,rb);flaeche(rb<ra?K:V,HELL,INK,.8);K=V}
   flaeche([K[i0],N[i0],N[i1],K[i1]],HELL,null);flaeche(N,HELL,null);linie([K[i0],N[i0]]);linie([K[i1],N[i1]]);if(i===DN-1)flaeche(N,HELL,INK,1);a=b;ra=rb;K=N}
  // Meißelspitze liegt am Werkstück an, davon ringelt sich ein Span weg
  flaeche([[wx-3,tr],[wx+4,tr+6],[wx+4,DROH+9],[wx-4,DROH+9],[wx-4,tr+3]].map(q=>pr(q[0],q[1],ZA+1)),HELL,INK,1);
  if(p<.96&&u<.84)linie(Array.from({length:40},(_,i)=>{const s=i/39,w=s*21-t*16,l=5+3*Math.sin(t*2.3);return pr(wx+3+s*l*2.4+3.4*s*Math.cos(w),tr+2,ZA+3+s*l*1.7+3.4*s*Math.sin(w))}),INK,.7)}));
 // Bettschlitten, Schlosskasten mit zwei Handrädern, Querschlitten, Oberschlitten mit Kurbel, Stahlhalter
 const ty=DROH+tr*.35;T.push(kasten(wx-20,-24,62,wx+24,44,70,HELL),kasten(wx-20,30.5,45,wx+24,44,61.9,HELL),kasten(wx-14,-18,70,wx+16,48+tr*.35,77,HELL),kasten(wx-12,ty-1,77,wx+30,ty+20,85,HELL),zug(kreis(ty+9,83,7.5,20),'x',wx+33,wx+36,HELL,true),zug(kreis(ty+9,83,2,10),'x',wx+30,wx+33,HELL,true));
 T.push(quad([wx-26,56,40,wx+4,59,66],()=>handrad(AY(58),wx-11,53,12,-wx*.09,2.6)),quad([wx-3,60,64,wx+15,63,82],()=>handrad(AY(62),wx+6,73,8,tr*.6,2)));
 T.push(kasten(wx-10,ty,85,wx+10,ty+19,ZA+7,HELL,()=>{const g=AY(ty+19);for(const z of[ZA-8,ZA])strich(g,[[wx-10,z],[wx+10,z]],.7)}),zyl(wx,ty+10,4,ZA+7,ZA+13,HELL),quad([wx-2,ty+8,ZA+13,wx+20,ty+12,ZA+20],()=>rohr([[pr(wx,ty+10,ZA+13),pr(wx+16,ty+10,ZA+18)]],3)));
 // Reitstock mit Spitze, Klemmhebel und Handrad
 T.push(kasten(86,-20,62,128,20,72,HELL),kasten(92,-13,72,122,13,90,HELL),kasten(80,-14,90,128,14,122,HELL),zug(kreis(0,ZA,8,20),'x',62,80,HELL,true),quad([DX1,-7,ZA-7,62,7,ZA+7],()=>{const R=kreis(0,ZA,7,20).map(q=>pr(62,...q)),s=pr(DX1,0,ZA),o=pr(62,0,ZA),X=[o[0]-s[0],o[1]-s[1]];flaeche(R,HELL,INK,1);let a,b,m=1e9,n=-1e9;for(const q of R){const w=(q[0]-s[0])*X[1]-(q[1]-s[1])*X[0];if(w<m){m=w;a=q}if(w>n){n=w;b=q}}flaeche([a,s,b],HELL,null);linie([a,s,b],INK,1)}),quad([96,-2,122,118,2,138],()=>rohr([[pr(98,0,122),pr(98,0,127),pr(114,0,136)]],3)));
 T.push(zug(kreis(0,ZA,5,14),'x',128,133,HELL,true),quad([133,-18,ZA-18,138,18,ZA+18],()=>handrad(AX(136),0,ZA,17,.6,2.6)));
 // klare Haube: nur Kanten, nichts wird verdeckt
 T.push(quad([64,67,43,158,68,162],()=>{const f=AY(67);linie([...vier(64,43,158,162),[64,43]].map(q=>f(...q)),INK,1.1);linie([...vier(74,54,148,150),[74,54]].map(q=>f(...q)),INK,.6)}),quad([158,-42,43,159,67,162],()=>{const f=AX(158);linie([...vier(-42,43,67,162),[-42,43]].map(q=>f(...q)),INK,1.1)}),quad([64,-42,162,158,67,163],()=>{const f=AZ(162);linie([...vier(64,-42,158,67),[64,-42]].map(q=>f(...q)),INK,1.1)}));
 return{T}}

// MINImill nach dem Gerät im Makerspace: Portal fährt längs über den Tisch, Schlauch zur Spindel, Gehäuse aus Aluprofilen mit zwei klaren Türen
function minimill(p,t){const T=[],NS=30,WX=54,WY=27,ZT=44,R0=27,q=kl(p/.97)*NS,k=Math.min(NS-1,Math.floor(q)),u=p>=.97?1:q-k,ende=weich((t-JOB)/1.2),dx=2*WX/NS,x=-WX+(k+.5)*dx,sp=k%2?1-u:u;
 const hoch=(a,b)=>ziel(a*1.15,b*1.7)*.62,tx=mix(x,WX-6,ende),ty=mix(mix(-WY,WY,sp),0,ende),zt=mix(ZT+hoch(x,mix(-WY,WY,sp)),ZT+R0+9,ende),gx=tx+27,B=[112,82,176],cut=p>=.97?WX:-WX+(k+u)*dx;
 // Bodenplatte und Profile des Gehäuses
 T.push(kasten(-B[0],-B[1],0,B[0],B[1],8,HELL));
 for(const a of[-B[0],B[0]-9])for(const b of[-B[1],B[1]-9])T.push(kasten(a,b,8,a+9,b+9,B[2],HELL,()=>strich(AY(b+9),[[a+4.5,10],[a+4.5,B[2]-2]],.6)));
 for(const b of[-B[1],B[1]-9])T.push(kasten(-B[0],b,B[2],B[0],b+9,B[2]+8,HELL));for(const a of[-B[0],B[0]-9])T.push(kasten(a,-B[1]+9,B[2],a+9,B[1]-9,B[2]+8,HELL));
 // Tisch
 for(const a of[-88,78])for(const b of[-42,34])T.push(kasten(a,b,8,a+8,b+8,28,HELL));
 T.push(kasten(-92,-46,28,90,46,36,HELL,()=>{for(let i=0;i<9;i++)poly(AY(46),kreis(-80+i*20,32,1.3,8),.6)}),kasten(-84,-40,36,84,40,ZT,HELL));
 // Werkstück: links gefräst (Höhenlinien), rechts noch roh
 T.push(quad([-WX,-WY,ZT,WX,WY,ZT+R0],()=>{const N=22,n=Math.max(1,Math.round((cut+WX)/3)),dy=2*WY/N;
  if(cut>-WX+.5)for(let j=0;j<N;j++){const y=-WY+(j+1)*dy,P=Array.from({length:n+1},(_,i)=>{const a=mix(-WX,cut,i/n);return pr(a,y,ZT+hoch(a,y))}),a=pr(-WX,y,ZT),b=pr(cut,y,ZT);flaeche([...P,b,a],HELL,null);
   if(cut>=WX)flaeche([pr(WX,y-dy,ZT),b,P.at(-1),pr(WX,y-dy,ZT+hoch(WX,y-dy))],HELL,null);
   linie(P,INK,.6);if(cut>=WX){linie([pr(WX,y-dy,ZT+hoch(WX,y-dy)),P.at(-1)],INK,1);linie([pr(WX,y-dy,ZT),b],INK,1)}if(j===N-1)linie([P[0],a,b,P.at(-1)],INK,1)}
  if(cut<WX-.5)kasten(cut,-WY,ZT,WX,WY,ZT+R0,HELL).mal(0);if(p<.97)zyl(tx,ty,2,zt,ZT+R0+1,HELL).mal(0)}));
 // Portal: zwei Seitenplatten, Querträger, Schlitten, Spindel
 const pl=[[gx-13,24],[gx+15,24],[gx+15,104],[gx+4,112],[gx-3,104]];
 T.push(zug(pl,'y',-56,-50,HELL,false),zug(pl,'y',50,56,HELL,false,P=>{flaeche(rund(gx-1,84,gx+11,96,2,3).map(q=>P(q)),HELL,INK,.9);for(const[a,b]of[[2,74],[10,74],[4,50],[10,50],[-6,34],[9,34]])flaeche(kreis(gx+a,b,1.6,9).map(q=>P(q)),HELL,INK,.6)}));
 T.push(kasten(gx,-50,82,gx+12,50,106,HELL,()=>{for(const z of[90,98])strich(AX(gx+12),[[-50,z],[50,z]],.7)}),kasten(gx-9,ty-13,zt+18,gx-.1,ty+13,zt+84,HELL),kasten(gx-15,ty-9,zt+20,gx-9,ty+9,zt+48,HELL));
 T.push(zyl(tx,ty,2,Math.max(zt,p<.97?ZT+R0+1:zt),zt+14,HELL),zyl(tx,ty,5,zt+14,zt+20,HELL),mit(zyl(tx,ty,10,zt+20,zt+56,HELL),()=>{for(const z of[28,48])linie(Array.from({length:15},(_,i)=>{const a=-yaw+.1+i*Math.PI/14;return pr(tx+10*Math.cos(a),ty+10*Math.sin(a),zt+z)}),INK,.8)}));
 // Absaugschlauch im Bogen über das Portal
 const H=bez([tx,ty,zt+56],[tx-4,ty,zt+110],[gx+34,ty-8,170],[gx+24,-20,96],30).map(q=>[q[0],q[1],Math.min(q[2],166)]);T.push(quad([gx+12.1,-24,92,gx+34,ty,168],()=>rohr([H.map(q=>pr(...q))],8)));
 // Türen: nur Kanten, zwei Griffe, rechts oben Not-Aus
 T.push(quad([-B[0]+9,B[1],8,B[0]-9,B[1]+8,B[2]],()=>{const f=AY(B[1]);for(const[a,b]of[[-B[0]+10,-.8],[.8,B[0]-10]])linie([...vier(a,10,b,B[2]-2),[a,10]].map(q=>f(...q)),INK,.8);for(const a of[-7,7]){const o=[pr(a,B[1],18),pr(a,B[1]+7,18),pr(a,B[1]+7,48),pr(a,B[1],48)];rohr([o],2.4)}poly(f,kreis(B[0]-24,B[2]-20,9,22),1);poly(AY(B[1]+6),kreis(B[0]-24,B[2]-20,6,20),1)}));
 return{T}}

// ---------- Scenes of the page for joining (not from the prototype). They run for JOB+HALT seconds and end as they begin.
// 0 to 1 between the seconds a and b, and back again between d and e
const spanne=(t,a,b,d=1e3,e=1e3+1)=>weich((t-a)/(b-a))-weich((t-d)/(e-d));
// A part that fades: mal is drawn with the strength g
const blende=(b,g,mal)=>quad(b,()=>{if(g<.02)return;const a=c.globalAlpha;c.globalAlpha=a*Math.min(1,g);mal();c.globalAlpha=a});
// A person like a playing piece; h lifts it off the floor
const person=(x,y,{g=1,h=0}={})=>blende([x-24,y-24,0,x+24,y+24,108],g,()=>{const PROFIL=[[24,0],[23,30],[21.5,48],[18.5,58],[13,65],[6,68]],[a,b]=pr(x,y,h),ort=(r,z)=>[a+r*S,b-z*CN*S],boden=Array.from({length:17},(_,i)=>{const w=i/16*Math.PI;return[a+24*S*Math.cos(w),b+24*S*SN*Math.sin(w)]});
 flaeche([...boden,...PROFIL.slice(1).map(([r,z])=>ort(-r,z)),...[...PROFIL].reverse().slice(0,-1).map(([r,z])=>ort(r,z))],HELL);
 const k=ort(0,90);flaeche(kreis(k[0],k[1],18*S,36),HELL)});
// Whoever speaks hops twice
const hopser=(t,a)=>t>a&&t<a+.9?7*Math.abs(Math.sin((t-a)/.45*Math.PI)):0;
// Filled in the colour of the lines
const satt=(P,k=1)=>{const a=c.globalAlpha;c.globalAlpha=a*k;c.beginPath();P.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.closePath();c.fillStyle=L||INK;c.fill();c.globalAlpha=a};
// A solid round badge with the tick cut out. u runs from 0 to 1, it pops up a little too large first
function hakerl(f,x,y,r,u){if(u<.02)return;const g=u+.35*Math.sin(u*Math.PI)*u,o=f(x,y),e=f(x+r*g,y),v=f(x,y+r*g),q=(a,b)=>[o[0]+(e[0]-o[0])*a+(v[0]-o[0])*b,o[1]+(e[1]-o[1])*a+(v[1]-o[1])*b];
 satt(kreis(0,0,1,30).map(p=>q(...p)));radier(()=>{c.beginPath();[[-.48,.02],[-.12,-.36],[.5,.38]].forEach((p,i)=>i?c.lineTo(...q(...p)):c.moveTo(...q(...p)));c.lineWidth=Math.hypot(v[0]-o[0],v[1]-o[1])*.24;c.stroke()})}
// Lettering that lies in the plane of f, h high, its middle at x
function schrift(f,text,x,y,h){const o=f(x,y),X=f(x+1,y),Y=f(x,y+1);c.save();c.transform(X[0]-o[0],X[1]-o[1],o[0]-Y[0],o[1]-Y[1],o[0],o[1]);c.font="900 "+h/.7+"px 'Sofia Sans Extra Condensed',sans-serif";c.textAlign='center';c.fillStyle=L||INK;c.fillText(text,0,0);c.restore()}
// A speech bubble over the point [x,y,z], always facing the viewer; inhalt draws around its middle in the same scale
function blase(x,y,z,g,inhalt){return blende([x-12,y-12,z,x+12,y+12,z+56],g,()=>{const[a,b]=pr(x,y,z),k=S*mix(.7,1,g),q=(u,v)=>[a+u*k,b-v*k],o=rund(-32,12,32,52,11,6);
 const i=o.findIndex(([u,v],n)=>v===12&&o[(n+1)%o.length][1]===12);flaeche([...o.slice(0,i+1),[-9,12],[-3,0],[5,12],...o.slice(i+1)].map(e=>q(...e)),HELL);inhalt((u,v)=>q(u,32+v))})}
const punkte=f=>{for(const u of[-14,0,14])flaeche(kreis(u,0,3.4,14).map(e=>f(...e)),HELL)};
const zahnrad=w=>f=>{const n=8;flaeche(Array.from({length:n*4},(_,i)=>{const a=w+(i-.5)*Math.PI/(n*2),r=i%4<2?15:10.5;return f(r*Math.cos(a),r*Math.sin(a))}),HELL);flaeche(kreis(0,0,4.6,18).map(e=>f(...e)),HELL)};
const frage=f=>{linie([...Array.from({length:14},(_,i)=>{const a=Math.PI*(.95-i/13*1.35);return[8*Math.cos(a),6+7*Math.sin(a)]}),[0,-3],[0,-6]].map(e=>f(...e)),INK,1.2);flaeche(kreis(0,-12,1.6,10).map(e=>f(...e)),HELL)};
const becher=(x,y,z)=>[zyl(x,y,6,z,z+13,HELL)];

// Step 1: the team around a table, one after the other has something to say
function sitzung(p,t){const H=62,T=[],wort=(a,b)=>spanne(t,a,a+.35,b-.35,b);
 T.push(zyl(0,0,34,0,4,HELL),zyl(0,0,7,4,H-6,HELL),prisma(rund(-92,-44,92,44,30,8),H-6,H,HELL,true));
 T.push(person(-46,-78),person(46,-78,{h:hopser(t,5.4)}),person(-126,0,{h:hopser(t,.3)}),person(126,0,{h:hopser(t,10.6)}),person(-20,82));
 // Laptop, notes and cups
 T.push(kasten(-66,-24,H,-30,-2,H+2,HELL),quad([-66,-2,H,-30,4,H+26],()=>{const f=(u,v)=>pr(u,-1+v*.18,H+1+v);flaeche(vier(-66,0,-30,25).map(e=>f(...e)),HELL);flaeche(vier(-63,3,-33,22).map(e=>f(...e)),HELL,INK,.8)}));
 T.push(quad([18,-16,H,48,18,H+.5],()=>{const f=AZ(H+.3);poly(f,vier(18,-16,42,18),1);for(let i=0;i<4;i++)strich(f,[[22,-9+i*7],[i===3?31:38,-9+i*7]])}),...becher(66,14,H),...becher(2,-28,H),...becher(-72,20,H));
 T.push(blase(-126,0,114,wort(.4,4.6),punkte),blase(46,-78,114,wort(5.6,10.2),zahnrad(t*.8)),blase(126,0,114,wort(10.8,15.6),f=>hakerl(f,0,0,15,spanne(t,11.2,11.65))));
 return{T}}

// Step 2: the lab rules get ticked off, then the student ID opens the glass door of the makerspace
// Frosted honeycombs on a pane from 0 to w, M are their middles
function waben(f,w,h,M){c.save();c.beginPath();for(const[i,p]of vier(0,0,w,h).entries())i?c.lineTo(...f(...p)):c.moveTo(...f(...p));c.clip();
 for(const[x,z]of M){const P=Array.from({length:6},(_,i)=>f(x+16.5*Math.cos((i+.5)*Math.PI/3),z+16.5*Math.sin((i+.5)*Math.PI/3)));flaeche(P,HELL,null);satt(P,.16);flaeche(P,null,INK,.8)}c.restore()}
function einschulung(p,t){const T=[],HOCH=150,OBEN=174,D=6,A=-166,E=114,X=[-78,-34,28,72];
 const auf=spanne(t,5.2,6.6,11.4,12.8),karte=spanne(t,3.8,4.6,7,7.6),ok=spanne(t,4.8,5.2,7,7.3),quer=spanne(t,7.6,8.9),hinein=spanne(t,8.8,10.6);
 // Wall in three parts, so that somebody can walk through it; drawn without the seams
 const wand=(x0,x1,z0,kanten,extra)=>T.push(quad([x0,-D,z0,x1,D,OBEN],()=>{const f=AY(D);flaeche(vier(x0,z0,x1,OBEN).map(q=>f(...q)),HELL,null);flaeche([[x0,-D],[x1,-D],[x1,D],[x0,D]].map(q=>pr(...q,OBEN)),HELL,null);
  linie([pr(x0,D,OBEN),pr(x1,D,OBEN)]);linie([pr(x0,-D,OBEN),pr(x1,-D,OBEN)]);kanten(f);extra?.(f)}));
 wand(A,X[0],0,f=>{flaeche([[-D,0],[D,0],[D,HOCH],[-D,HOCH]].map(q=>pr(X[0],...q)),HELL);linie([pr(A,-D,OBEN),pr(A,D,OBEN),pr(A,D,0),pr(X[0],D,0)])},f=>{
  poly(f,rund(-157,44,-93,146,5),1.2);poly(f,rund(-137,141,-113,152,3),1);
  for(let i=0;i<3;i++){const z=122-i*28;poly(f,kreis(-141,z,10,26),1);strich(f,[[-124,z+4],[-100,z+4]],1.2);strich(f,[[-124,z-5],[-108,z-5]],1.2);hakerl(f,-141,z,11.5,spanne(t,.5+i*1.1,.95+i*1.1,14.8+i*.15,15.2+i*.15))}});
 wand(X[0],X[3],HOCH,f=>linie([f(X[0],HOCH),f(X[3],HOCH)]));
 wand(X[3],E,0,f=>{flaeche([[-D,0],[D,0],[D,OBEN],[-D,OBEN]].map(q=>pr(E,...q)),HELL);linie([f(X[3],HOCH),f(X[3],0),f(E,0)])});
 // Glass at the sides, and the posts between
 for(const[a,M]of[[X[0],[[8,28],[39,28],[23.5,56],[-7.5,56]]],[X[2],[[2,28],[33,28],[17.5,56],[48.5,56]]]])T.push(quad([a+1.5,-.5,0,a+42.5,.5,HOCH],()=>{const f=(u,z)=>pr(a+u,0,z);waben(f,44,HOCH,M);linie([f(0,1),f(44,1)],INK,.8)}));
 for(const x of[X[1],X[2]])T.push(kasten(x-1.5,-1.5,0,x+1.5,1.5,HOCH,HELL));
 // The door swings out towards the viewer, so its lettering is seen from behind while it is open
 const w=auf*1.92,B=X[2]-X[1]-3,r=(u,v=0)=>[X[1]+1.5+u*Math.cos(w)-v*Math.sin(w),2+u*Math.sin(w)+v*Math.cos(w)],K=[r(0),r(B),r(0,2),r(B,2)],f=(u,z)=>pr(...r(u,2),z);
 T.push(quad([Math.min(...K.map(q=>q[0])),1.6,1,Math.max(...K.map(q=>q[0])),Math.max(...K.map(q=>q[1])),HOCH-1],()=>{waben(f,B,HOCH-2,[[-2,28],[29,28],[60,28],[13.5,56],[44.5,56],[-2,84],[-2,112],[13.5,140]]);
  linie([...vier(0,2,B,HOCH-2),[0,2]].map(q=>f(...q)));linie([f(B,2),pr(...r(B),2),pr(...r(B),HOCH-2),f(B,HOCH-2)],INK,.9);
  schrift(f,'HTU',36,115,11);schrift(f,'MAKER',36,100,11);schrift(f,'SPACE',36,85,11);
  for(const v of[7,-5])linie([pr(...r(B-6,2),68),pr(...r(B-6,v),68),pr(...r(B-20,v),68)],INK,1.2)}));
 T.push(kasten(82,D,84,106,D+4,120,HELL,()=>{const g=AY(D+4);poly(g,kreis(94,107,8,24),1);hakerl(g,94,107,9.5,ok);for(const q of[90,94])strich(g,[[87,q],[101,q]])}));
 // Whoever holds the card walks in with it
 const da=spanne(t,13.4,14.4)+1-spanne(t,10.3,11),lauf=t>7.6&&t<10.6||t>13.4&&t<14.4,neu=t>12,x=neu?mix(156,142,spanne(t,13.4,14.4)):mix(142,-3,quer),y=neu?54:mix(54,-78,hinein),h=lauf?4*Math.abs(Math.sin(t*7)):0;
 T.push(person(x,y,{g:da,h}));const cx=mix(x-4,94,karte),cy0=mix(y+25,D+6,karte),cz=mix(42+h,70,karte);
 T.push(blende([cx-21,cy0,cz-14,cx+21,cy0+1,cz+14],da,()=>{const g=AY(cy0+1);poly(g,rund(cx-21,cz-14,cx+21,cz+14,3),1.2);satt(vier(cx-16,cz-8,cx-4,cz+8).map(q=>g(...q)));for(const q of[6,0,-6])strich(g,[[cx+1,cz+q],[cx+(q<0?10:16),cz+q]],1.1)}));
 return{T}}

// Step 3: an Open Day. Someone of the team looks after the printer, a visitor comes with a question
function schicht(p,t){const T=[],H=62,da=spanne(t,.3,1.5,14.4,15.6),x=mix(142,116,da);
 for(const a of[-70,62])for(const b of[-26,18])T.push(kasten(a,b,0,a+8,b+8,H-6,HELL));
 T.push(kasten(-78,-34,H-6,78,34,H,HELL),person(44,-66,{h:hopser(t,5.8)}));
 // The real printer, smaller. It is built only here, because its window already holds places on the canvas
 const k=.42,G=[-36,0,H],HOCH=224;
 T.push(quad([-74,-30,H,0,30,H+HOCH*k],()=>{const a=[S,X0,Y0,DICK],m=pr(...G);S*=k;[X0,Y0]=m;DICK*=.85;for(const q of sortiert(coreone(p,t).T))q.mal(0);[S,X0,Y0,DICK]=a}));
 T.push(person(x,6,{g:da,h:hopser(t,1.7)+hopser(t,10.7)}),blase(116,6,114,spanne(t,1.8,2.2,5,5.4),frage),blase(44,-66,114,spanne(t,6,6.4,10,10.4),zahnrad(t*.8)),blase(116,6,114,spanne(t,10.8,11.2,13.8,14.2),f=>hakerl(f,0,0,15,spanne(t,11.2,11.65))));
 // Sandwich board
 const f=(u,v)=>pr(u-164,88-v*.2,v);T.push(quad([-138,52,0,-66,88,96],()=>{const h=(u,v)=>pr(u-164,52+v*.16,v);flaeche(vier(26,0,98,92).map(e=>h(...e)),HELL);flaeche(rund(26,0,98,96,4).map(e=>f(...e)),HELL);flaeche(rund(32,14,92,90,3).map(e=>f(...e)),HELL,INK,.9);
  schrift(f,'OPEN',62,57,20);linie([[42,36],[80,36]].map(e=>f(...e)),INK,1.2);linie([[71,44],[80,36],[71,28]].map(e=>f(...e)),INK,1.2)}));
 return{T}}

// Not on a page: for the picture of shared links to the events (src/lib/share)
// An event: a stall with a striped awning, where printed mugs go over the counter
function stand(p,t){const T=[],H=58,B=104,V=44,R=-62,O=204,U=164,q=(x,k,d=0)=>pr(x,mix(R-6,V+26,k),mix(O,U,k)+d);
 for(const x of[-B,B-6])T.push(kasten(x,R,0,x+6,R+6,O-4,HELL),kasten(x,V-6,0,x+6,V,U+14,HELL));
 T.push(kasten(-B+8,V-34,0,B-8,V-2,H-5,HELL,dz=>{const f=(x,z)=>pr(x,V-2,z+dz);poly(f,rund(-88,9,14,46,4),1);for(let i=0;i<2;i++)poly(f,rund(24+i*34,9,52+i*34,46,3),.8);schrift(f,'MAKERSPACE',-37,22,13.5)}),kasten(-B-2,V-38,H-5,B+2,V+4,H,HELL));
 // Behind the counter
 T.push(person(-46,-26,{h:hopser(t,2)}),person(38,-26));
 // On it: mugs with a print, a pile of them and a tin for the money
 const tasse=(x,y,z=H)=>T.push(mit(zyl(x,y,8.5,z,z+18,HELL),()=>{poly((u,v)=>pr(u,y+8,v),kreis(x+2,z+8,3.6,14),.8)}),quad([x+8.5,y-1,z,x+16,y+1,z+18],()=>{const f=(u,v)=>pr(u,y,v);linie([[x+8,z+14],[x+14,z+14],[x+15.5,z+9],[x+13,z+4.5],[x+8,z+4]].map(e=>f(...e)),INK,1.2)}));
 tasse(-84,V-14);tasse(-60,V-14);tasse(-72,V-14,H+18);tasse(4,V-14);
 T.push(kasten(52,V-30,H,88,V-8,H+16,HELL,dz=>{const f=(x,z)=>pr(x,V-8,z+dz);schrift(f,'€',70,H+3,10)}));
 // The awning: stripes, a scalloped edge in front
 const n=8,w=(2*B+20)/n,A=-B-10;T.push(quad([A,R-6,U-14,A+n*w,V+27,O+3],()=>{
  for(let i=0;i<n;i++){const a=A+i*w,b=a+w,P=[q(a,0),q(b,0),q(b,1),q(a,1)];flaeche(P,HELL);if(i%2)satt(P,.9);
   const bogen=[q(a,1),q(b,1),...Array.from({length:11},(_,j)=>{const v=j/10*Math.PI;return q((a+b)/2+w/2*Math.cos(v),1,-8-8*Math.sin(v))})];flaeche(bogen,HELL);if(i%2)satt(bogen,.9)}
  flaeche([q(A+n*w,0),q(A+n*w,1),q(A+n*w,1,-8)],HELL)}));
 // Guests
 T.push(person(150,40,{h:hopser(t,5)}),person(-150,54),blase(-150,54,114,1,f=>{const h=Array.from({length:36},(_,i)=>{const a=i*Math.PI/18;return f(.92*16*Math.sin(a)**3,.92*(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a)))});satt(h)}));
 return{T}}

// [Modell(p,t), Drehung, Standbild-Zeit]; bei großen Modellen läuft t weiter
const KACHEL={fraese:[fraese,-.1,.8],drucker:[drucker,0,.8],laser:[laser,0,.55],sticken:[sticken,0,.8],scanner:[scanner,0,.8],messgeraet:[messgeraet,.1],fahrrad:[fahrrad,-.33],bohrer:[bohrschrauber,-.2],h2d:[h2d,-.38,.8,.4],x1c:[x1c,-.38,.7,.4],core:[coreone,-.33,.7,.36],einscan:[einscan,.12,.4],muse:[muse,-.36,.85],folie:[schneideplotter,-.36,.8],uv:[e1,-.3,.75],subli:[scf100,-.42,.85],pr1055x:[pr1055x,-.42,.85,.46],sieb:[karussell,-.36,0,.52],werkbank:[werkbank,-.42,.6,.5],montage:[montagerad,-.33],bohrmaschine:[staenderbohrer,-.3,.1,.5],drehbank:[drehbank,-.42,.9,.48],minimill:[minimill,-.44,.7,.36],sitzung:[sitzung,-.4,.62,.5],einschulung:[einschulung,-.5,.52,.42],schicht:[schicht,-.42,.62,.46],stand:[stand,-.32,0,.42]};
function kachel(cv,dreh=0,t=null){const w=cv.clientWidth,h=cv.clientHeight,d=Math.min(3,globalThis.devicePixelRatio||1),k=cv._nun||cv.dataset.m;if(!w||!h||!KACHEL[k])return;const[f,y0,p0=0,nk=NICK]=KACHEL[k],modell=v=>f(kl(v/JOB),v),ruhe=p0*JOB;
 cv.width=Math.round(w*d);cv.height=Math.round(h*d);c=cv.getContext('2d');c.setTransform(d,0,0,d,0,0);c.lineJoin=c.lineCap='round';{const f=cv.dataset.farbe||VIO,n={[INK]:'--ink',[VIO]:'--vtext'}[f];L=n&&getComputedStyle(cv).getPropertyValue(n).trim()||f}DICK=cv.hasAttribute('data-gross')?1.35:1;neig(nk);
 try{const dreher=v=>{yaw=.785+v;sy=Math.sin(yaw);cy=Math.cos(yaw)};
  // Größe und Mitte aus der Ruhelage, damit beim Arbeiten nichts springt; beim Drehen rückt das Bild nach, damit nichts abgeschnitten wird
  const s=k+w+'x'+h,mass=v=>{dreher(v);S=1;X0=Y0=0;let a=[1e9,1e9,-1e9,-1e9];for(const q of cv._e){const p=pr(...q);a=[Math.min(a[0],p[0]),Math.min(a[1],p[1]),Math.max(a[2],p[0]),Math.max(a[3],p[1])]}return[Math.min((w-8)/(a[2]-a[0]),(h-8)/(a[3]-a[1])),(a[0]+a[2])/2,(a[1]+a[3])/2]};
  if(cv._k!==s){dreher(y0);cv._k=s;cv._e=modell(ruhe).T.flatMap(({b})=>[0,3].flatMap(i=>[1,4].flatMap(j=>[2,5].map(l=>[b[i],b[j],b[l]]))));cv._m=mass(y0)}
  const v=Math.max(y0+dreh,Math.min(y0,-.6)),m=dreh?mass(v):cv._m;dreher(v);S=Math.min(m[0],cv._m[0]);X0=w/2-m[1]*S;Y0=h/2-m[2]*S;for(const q of sortiert(modell(t??ruhe).T))q.mal(0)}finally{L=null;DICK=1;neig(NICK)}}
// Mit data-reihe="a,b,c" wechselt das Bild alle REIHE Sekunden zum nächsten Modell (nicht beim Ziehen, nicht bei reduzierter Bewegung)
const REIHE=5,BLENDE=.3;
// Kein Modell dreht sich von selbst. Große (data-gross) arbeiten und lassen sich ziehen. Mit data-dreht folgt das Modell der Maus, solange sie auf seiner Karte ist.
function kacheln(wurzel){for(const el of wurzel.querySelectorAll('canvas[data-m]')){if(el._los){el._los();continue}
 const gross=el.hasAttribute('data-gross');let ist=0,soll=0,roh=0,t=null,letzt=0,zieh=null,nr=0,rt=0,war='';
 const lauf=z=>{roh=0;if(!el.isConnected)return;const dt=Math.min(.05,(z-letzt)/1000||0);letzt=z;ist+=(soll-ist)*.13;if(Math.abs(soll-ist)<.003)ist=soll;const lebt=gross&&!ruhig.matches&&el.dataset.still!=='ja';
  const reihe=(el.dataset.reihe||'').split(',').filter(Boolean);
  if(reihe.length&&lebt&&el._sicht!==false&&zieh===null&&!ist){rt+=dt;if(rt>REIHE){rt=0;nr++}}
  el._nun=reihe.length?reihe[nr%reihe.length]:'';const nun=el._nun||el.dataset.m;if(nun!==war){war=nun;t=null;rt=0}
  el.style.opacity=reihe.length&&lebt?kl(Math.min(nr?rt:1,REIHE-rt)/BLENDE,0,1):'';
  if(lebt&&el._sicht!==false){t=t===null?Math.max(0,(KACHEL[nun]?.[2]||0)*JOB-(reihe.length?3.5:0)):t+dt;if(t>JOB+HALT)t=0}
  kachel(el,ist,t);if((lebt&&el._sicht!==false)||ist!==soll)roh=requestAnimationFrame(lauf)},los=()=>{roh||=requestAnimationFrame(lauf)};el._los=los;
 if(gross){new IntersectionObserver(e=>{el._sicht=e[0].isIntersecting;if(el._sicht)los()}).observe(el);el.style.touchAction='pan-y';el.onpointerdown=e=>{zieh=e.clientX;el.setPointerCapture(e.pointerId)};el.onpointermove=e=>{if(zieh!==null){soll=kl(soll+(zieh-e.clientX)/220,-.6,.6);zieh=e.clientX;los()}};el.onpointerup=el.onpointercancel=()=>{zieh=null;soll=0;los()}}
 if(el.hasAttribute('data-dreht')){const karte=el.closest('a')||el;karte.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||ruhig.matches)return;const r=karte.getBoundingClientRect();soll=kl(.5-(e.clientX-r.left)/r.width,-.5,.5);los()});karte.addEventListener('pointerleave',()=>{soll=0;los()})}
 new ResizeObserver(los).observe(el);document.fonts.ready.then(los)}}

const M=[drucker,sticken,laser,scanner,fraese];
// Umrisse der Quader im Bild: getrennt, wenn sie quer zu einer der drei Achsen auseinanderliegen
function schatten(q){const[a,b,d,e,f,g]=q.b,P=[];for(const x of[a,e])for(const y of[b,f])for(const z of[d,g])P.push([x*cy-y*sy,(x*sy+y*cy)*SN-z*CN]);q.s=[[sy*SN,-cy],[cy*SN,sy],[1,0]].map(([u,v])=>{const w=P.map(p=>p[0]*u+p[1]*v);return[Math.min(...w),Math.max(...w)]})}
const getrennt=(A,B)=>A.s.some((a,i)=>a[1]<=B.s[i][0]+.01||B.s[i][1]<=a[0]+.01);
function vorne(A,B){if(getrennt(A,B))return 0; // 1: A liegt vor B, -1: dahinter, 0: egal
 const a=A.b,b=B.b,e=.01;let v=0,h=0;for(let i=0;i<3;i++){if(a[i]>=b[i+3]-e)v=1;if(b[i]>=a[i+3]-e)h=1}
 return v&&h?0:v?1:h?-1:2}
function sortiert(T){T.forEach(schatten);const n=T.length,nach=T.map(()=>[]);for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){let v=vorne(T[i],T[j]);if(v===2)v=-1;if(v===1)nach[i].push(j);else if(v===-1)nach[j].push(i)}
 const r=[],s=new Uint8Array(n),geh=i=>{if(s[i])return;s[i]=1;nach[i].forEach(geh);r.push(T[i])};for(let i=0;i<n;i++)geh(i);return r}
function zeichne(cv,m,t,dreh,ein){const w=cv.clientWidth,h=cv.clientHeight,d=Math.min(2,devicePixelRatio||1);if(!w||!h)return;
 if(cv.width!==Math.round(w*d)||cv.height!==Math.round(h*d)){cv.width=Math.round(w*d);cv.height=Math.round(h*d)}
 c=cv.getContext('2d');c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);c.lineJoin=c.lineCap='round';
 yaw=.785+dreh;sy=Math.sin(yaw);cy=Math.cos(yaw);S=Math.min(w/395,(h-50)/415);X0=w/2;Y0=h/2+(M[m]===scanner?76:94)*S;
 for(let i=-180;i<=180;i+=36){linie([pr(i,-180,0),pr(i,180,0)],'#d3d1e1',.8);linie([pr(-180,i,0),pr(180,i,0)],'#d3d1e1',.8)}
 const o=M[m](kl(t/JOB),t);const T=sortiert(o.T);
 const f=o.T.filter(q=>q.b[2]<=8).reduce((a,q)=>[Math.min(a[0],q.b[0]),Math.min(a[1],q.b[1]),Math.max(a[2],q.b[3]),Math.max(a[3],q.b[4])],[99,99,-99,-99]);
 flaeche([pr(f[0]-6,f[1]-6,0),pr(f[2]+20,f[1]-6,0),pr(f[2]+20,f[3]+8,0),pr(f[0]-6,f[3]+8,0)],'#d5d2e4',null);
 for(const q of T){const k=ein>=1?1:1-Math.pow(1-kl(ein*1.7-(q.b[2]/260)*.7),3);if(k<=0)continue;c.globalAlpha=kl(k*2);q.mal((1-k)*90)}
 c.globalAlpha=1;if(ein>=1)o.ueber?.()}

// Ablauf: eine Maschine arbeitet, zeigt kurz das Ergebnis, dann kommt die nächste
let cv=null,m=0,t=0,ein=0,pause=false,zieh=null,dreh=0,letzt=0,weg=0,roh=0;const ruhig=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')??{matches:true};
function takt(z){roh=0;if(!cv?.isConnected){cv=null;return}const dt=Math.min(.05,(z-letzt)/1000||0);letzt=z;const still=pause||ruhig.matches;
 if(!still){ein=Math.min(1,ein+dt/1.1);if(ein>=1)t+=dt;if(t>JOB+HALT){m=(m+1)%M.length;t=0;ein=0}}
 if(zieh===null)dreh*=Math.pow(.25,dt);
 zeichne(cv,m,ruhig.matches&&!pause?JOB*.72:t,dreh,ruhig.matches?1:ein);
 if(!still||zieh!==null||Math.abs(dreh)>.004)los()}
function los(){if(!roh)roh=requestAnimationFrame(takt)}
function halt(p){pause=p;cv?.classList.toggle('steht',p)}
return{kacheln,probe:kachel,nacht(an){NACHT=an;if(cv)los();document.querySelectorAll('canvas[data-m]').forEach(e=>e._los?.())},
 an(el){if(el!==cv){cv=el;ein=0;t=0;halt(pause);
  el.onpointerdown=e=>{zieh=e.clientX;weg=0;el.setPointerCapture(e.pointerId);los()};el.onpointermove=e=>{if(zieh!==null){weg+=Math.abs(e.clientX-zieh);dreh=kl(dreh+(zieh-e.clientX)/220,-.6,.6);zieh=e.clientX}};el.onpointerup=()=>{if(weg<5)halt(!pause);zieh=null;los()};el.onpointercancel=()=>{zieh=null;los()};el.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();halt(!pause);los()}};
  new ResizeObserver(los).observe(el)}los()},
 waehle(i){m=i;t=0;ein=0;los()},get m(){return m},
 bild(el,i,z,d=0){zeichne(el,i,z,d,1)}};
})();
