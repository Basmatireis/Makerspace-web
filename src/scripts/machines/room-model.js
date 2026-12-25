// Ported from the design prototype. Kept as drawn there, only the imports and exports changed.
import { Netz3 } from './mesh.js';
import { Geraete } from './models.js';
// Der Makerspace nach Plan und Fotos. Maße in cm: x von links (0) nach rechts (476), y vom Fenster (0) zum Eingang (939).
// Vom Plan: Raum, Pfeiler, Schaltschrank, Waschbecken, Heizkörper, Glasfront, Tür. Alles andere ist aus den Fotos geschätzt.
export const Raum=(()=>{
const N=Netz3,{INK,VIO,GELB,ORA,HELL,GRAU,rund,modelle}=Geraete;
const B=476,T=939,H=310,FL=42; // Höhe: gut 3 m. FL: Fliese, über den 180er-Tisch am Foto gemessen
const HOLZ='#ecd2ac',HOLZ2='#c99a62',KARTON='#dcb98a',DUNKEL='#4a4568',MATT='#b7b3cf',GLAS='#dfe3f6',GRUEN='#3f8f6b',ROT='#d64545',BLAU='#5b7be0',METALL='#c9c7d8',PAPIER='#fffffe';
const K=(x0,y0,z0,x1,y1,z1,f=HELL,e)=>N.kasten(x0,y0,z0,x1,y1,z1,f,e).mal(0);
const Z=(x,y,r,a,b,f=GRAU)=>N.prisma(N.kreis(x,y,r,20),a,b,f,true).mal(0);
const P=(u,a,b,f)=>N.prisma(u,a,b,f).mal(0);
const ZX=(y,z,r,a,b,f=GRAU,e)=>N.zug(N.kreis(y,z,r,20),'x',a,b,f,true,e).mal(0);
const ZY=(x,z,r,a,b,f=GRAU,e)=>N.zug(N.kreis(x,z,r,20),'y',a,b,f,true,e).mal(0);
const KE=(x,y,r0,r1,a,b,f)=>N.kegel(x,y,r0,r1,a,b,f).mal(0);
const R=(P,w,f=METALL)=>N.schlauch([P],w,f);
const V=(y,x0,z0,x1,z1,f,s=INK,w=1)=>N.flaeche([[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1]],f,s,w); // Fläche nach vorne
const LV=(y,P,w=.8,s=INK)=>N.linie(P.map(p=>[p[0],y,p[1]]),s,w);
const OB=(z,x0,y0,x1,y1,f,s=INK,w=1)=>N.flaeche([[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]],f,s,w);
const an=N.an;
// Wand M: links (x=0), Wand L: rechts (x=B), F: Fenster (y=0), E: Eingang (y=T). Lokal: x entlang der Wand, y in den Raum.
const M=(y,f,h=0)=>an(0,y,h,-90,1,f),W=(y,f,h=0)=>an(B,y,h,90,1,f);
const bez=(a,b,d,e,n=18)=>Array.from({length:n+1},(_,i)=>{const t=i/n,u=1-t;return[0,1,2].map(k=>u*u*u*a[k]+3*u*u*t*b[k]+3*u*t*t*d[k]+t*t*t*e[k])});
const bogen=(a,b,n=20)=>Array.from({length:n+1},(_,i)=>a+(b-a)*i/n);

// ---------- Möbel (Mitte hinten im Ursprung, Vorderseite zeigt nach +y)
function tisch(w,d,h=74,f=HELL,b=GRAU){for(const x of[-w/2,w/2-4])for(const y of[0,d-4])K(x,y,0,x+4,y+4,h-3,b);K(-w/2+4,1,h-9,w/2-4,3,h-3,b);K(-w/2+4,d-3,h-9,w/2-4,d-1,h-3,b);K(-w/2,0,h-3,w/2,d,h,f)}
function stuhl(x,y,g){an(x,y,0,g,1,()=>{for(let i=0;i<5;i++){const a=i*1.2566+.3,c=Math.cos(a)*30,s=Math.sin(a)*30;R([[0,0,9],[c,s,6]],3.5,DUNKEL);Z(c,s,3,0,5,INK)}Z(0,0,3,9,42,DUNKEL);
 P(rund(-23,-22,23,24,8,4),42,49,DUNKEL);R([[0,-20,44],[0,-29,48],[0,-29,66]],4,DUNKEL);N.zug(rund(-20,60,20,108,9,4),'y',-31,-26,DUNKEL).mal(0);for(const s of[-1,1]){R([[s*22,0,46],[s*28,0,48],[s*28,0,64]],3,DUNKEL);K(s*28-3.5,-11,64,s*28+3.5,13,67,DUNKEL)}})}
function hocker(x,y){an(x,y,0,20,1,()=>{for(let i=0;i<5;i++){const a=i*1.2566;R([[0,0,8],[Math.cos(a)*24,Math.sin(a)*24,4]],3,DUNKEL)}Z(0,0,2.5,8,48,DUNKEL);Z(0,0,17,48,52,HOLZ)})}
function karton(x0,y0,z,w,d,h,f=KARTON){K(x0,y0,z,x0+w,y0+d,z+h,f,()=>{OB(z+h,x0+w/2-3,y0,x0+w/2+3,y0+d,HOLZ,null);V(y0+d,x0+w/2-3,z+h*.72,x0+w/2+3,z+h,HOLZ,null)})}
function laden(w,d,h,n,f,k=INK){K(-w/2,0,0,w/2,d,h,k);const s=h/n;for(let i=0;i<n;i++){K(-w/2+2,d,i*s+1.2,w/2-2,d+1.5,(i+1)*s-1.2,f);K(-w/4,d+1.5,(i+1)*s-5,w/4,d+2.6,(i+1)*s-3,GRAU)}}
function wagen(w,d,h,f,k,n,griff=GRAU){for(const x of[-w/2+8,w/2-8])for(const y of[8,d-8])ZX(y,5,5,x-2,x+2,INK);K(-w/2,0,11,w/2,d,h,k);const a=14,s=(h-6-a);let z=a;for(const q of n){const e=z+s*q;K(-w/2+4,d,z,w/2-4,d+1.4,e-1,f);K(-w/2+5,d+1.4,e-4,w/2-5,d+2.8,e-2,griff);z=e}K(-w/2,0,h,w/2,d,h+2,INK)}
function lochwand(w,z0,z1,y=2){K(-w/2,0,z0,w/2,y,z1,METALL,()=>{const n=Math.round(w/10),m=Math.round((z1-z0)/8);for(let i=1;i<n;i++)for(let j=1;j<m;j++){const x=-w/2+i*w/n,z=z0+j*(z1-z0)/m;N.linie([[x-.7,y,z],[x+.7,y,z]],DUNKEL,1.4)}})}
function heizung(w,z0,z1){K(-w/2,4,z0,w/2,14,z1,HELL,()=>{const n=Math.round(w/5);for(let i=1;i<n;i++)LV(14,[[-w/2+i*w/n,z0+3],[-w/2+i*w/n,z1-3]],.6)})}
function pfeiler(){K(-8,0,0,8,7,H,MATT,()=>{for(const x of[-2.5,2.5])LV(7,[[x,0],[x,H]],.7)})}
function aushang(x,z,w,h,f=BLAU,n=2){V(1,x-w/2,z,x+w/2,z+h,f);const s=(h-3)/n;for(let i=0;i<n;i++){V(1.2,x-w/2+3,z+3+i*s,x+w/2-3,z+i*s+s,PAPIER,INK,.6);for(let j=0;j<3;j++)LV(1.4,[[x-w/2+6,z+i*s+s-5-j*4],[x+w/2-(j===2?14:6),z+i*s+s-5-j*4]],.5)}}
function schirm(x,y,z,w,h,g=0){an(x,y,z,g,1,()=>{K(-11,-8,0,11,8,1.6,DUNKEL);K(-2.5,-3,1.6,2.5,0,14,DUNKEL);K(-w/2,0,10,w/2,3,10+h,DUNKEL,()=>V(3.4,-w/2+1.5,11.5,w/2-1.5,8.5+h,VIO,null))})}
function tastatur(x,y,z,g=0){an(x,y,z,g,1,()=>{K(-22,-7,0,22,7,2,DUNKEL,()=>{for(let i=-1;i<2;i++)N.linie([[-20,i*3.6,2],[20,i*3.6,2]],MATT,.7)});P(N.kreis(31,0,4,14),0,2.6,DUNKEL)})}
function flasche(x,y,z,r,h,f){Z(x,y,r,z,z+h*.75,f);KE(x,y,r,r*.4,z+h*.75,z+h*.88,HELL);Z(x,y,r*.45,z+h*.88,z+h,INK)}
function kiste(x0,y0,z,w,d,h,f=GRAU){K(x0,y0,z,x0+w,y0+d,z+h-2,f);K(x0-1,y0-1,z+h-2,x0+w+1,y0+d+1,z+h,f)}
function mitSpulen(x0,x1,y,z,r,farben){farben.forEach((f,i)=>{const x=x0+(x1-x0)*(i+.5)/farben.length;ZX(y,z+r,r*.82,x-1.8,x+1.8,f);for(const s of[-2.4,1.6])ZX(y,z+r,r,x+s,x+s+.8,HELL,e=>N.flaeche(N.kreis(y,z+r,r*.3,12).map(e),INK,null))})}
function werkzeugwand(){ // Hammer, Zangen, Säge, Gehörschutz auf der Lochwand
 const y=3;const griff=(x,z,f)=>R([[x,y,z],[x,y,z-13]],2.6,f);
 for(const[x,f]of[[-64,ORA],[-57,ROT],[-50,ROT],[-43,ROT]]){R([[x-1.5,y,166],[x,y,158]],1.6,METALL);R([[x+1.5,y,166],[x,y,158]],1.6,METALL);R([[x,y,158],[x-2,y,147]],2,f);R([[x,y,158],[x+2,y,147]],2,f)}
 griff(-24,158,HOLZ2);K(-30,2,158,-18,6,162,DUNKEL);R([[-10,y,166],[30,y,166]],2.4,ORA);R([[-10,y,166],[-10,y,158],[30,y,158]],1,METALL);griff(8,150,DUNKEL);R(bogen(0,Math.PI,14).map(a=>[52+9*Math.cos(a),4,150+9*Math.sin(a)]),2.4,GELB);for(const x of[43,61])K(x-3,2,142,x+3,8,152,GELB);griff(74,164,ROT)}

// ---------- Geräte: [Modell, Name, Breite in cm, Bereich, Farbe, x, y, z, Drehung, Ruhezeit]
// Teile, die alle 3D-Drucker gemeinsam haben
const DR={schiene:METALL,bett:'#5d5878',kopf:ORA,duese:'#d9b13b',ams:DUNKEL,haube:'~#2b2547',fenster:'#241f4d',walze:'#eceaf4',griff:'#d3d1de',spule:'#a9a6bb',rahmen:INK,anzeige:'#8fb7e8'};
const GERAETE=[
 ['h2d','Bambu Lab H2D',49,'druck',{[HELL]:DUNKEL,blatt:HELL,...DR,druck:'#8f8bd0',faden0:ROT,faden1:GELB,faden2:BLAU,faden3:HELL,faden4:ORA},158,804,43,0,.8],
 ['x1c','Bambu Lab X1 Carbon',38,'druck',{[HELL]:'#d3d1de',blatt:HELL,...DR,druck:ORA,faden0:'#e0533b',faden1:HELL,faden2:GELB,faden3:VIO},29.5,804,43,0,.7],
 ['x1c','Bambu Lab X1 Carbon',38,'druck',{[HELL]:'#d3d1de',blatt:HELL,...DR,druck:'#6bb39a',faden0:GRUEN,faden1:INK,faden2:HOLZ2,faden3:HOLZ},70,804,43,0,.35],
 ['core','Prusa Core One',43,'druck',{[HELL]:DUNKEL,blatt:ORA,...DR,druck:GELB},36,804,123,0,.7],
 ['einscan','3D-Scanner EinScan-SP',56,'druck',{[HELL]:'#d3d1de',blatt:HELL,rohr:DUNKEL,kopf:DUNKEL,teller:'#5d5878',objekt:GELB,strahl:ORA},77.5,805,123,90,.4],
 ['subli','Epson SC-F100',44,'druck',{},140,794,146,180,.85],
 ['sticken','Stickmaschine PR1055X',58,'sticken',{[HELL]:'#efeef6',arm:'#bdbacd',rahmen:BLAU,knopf:DUNKEL,schirm:DUNKEL,anzeige:HELL,rolle0:ORA,rolle1:GRUEN,rolle2:ROT,rolle3:GELB,rolle4:VIO,rolle5:'#d2437f',rolle6:BLAU,rolle7:ORA,rolle8:GRUEN,rolle9:INK,garn0:VIO,garn1:ORA,garn2:'#d2437f',garn3:GRUEN},120,526,78,0,.85],
 ['minimill','CNC-Fräse MINImill',116,'fraese',{[HELL]:'#eceaf6'},53,414,75,-90,.7],
 ['muse','Lasercutter Muse',88,'laser',{[HELL]:'#a3a5c4',blatt:HELL,deckel:DUNKEL,holz:HOLZ,schiene:METALL,kopf:ORA,strahl:ROT},48,178,75,-90,.6],
 ['uv','eufyMake E1',52,'tisch',{[HELL]:DUNKEL,blatt:HELL,rohr:HELL},229.5,529,74,-90,.75],
 ['folie','Schneideplotter',56,'tisch',{[HELL]:DUNKEL,blatt:HELL},226,466,74,180,.8],
 ['bohrer','Ständerbohrmaschine',30,'werkbank',{[HELL]:GRUEN,blatt:HELL},159,52,86,0,.1],
 ['drehbank','Drehbank',92,'werkbank',{[HELL]:'#f0b9ae',blatt:HELL},401,28,76,0,.9],
 ['oszi','Oszilloskop',31,'elektronik',{[HELL]:'#eceaf4',blatt:HELL,rohr:DUNKEL,anzeige:'#241f4d',spur1:GELB,spur2:'#7fd6d2',taste0:GRAU,taste1:GRAU,taste2:BLAU,taste3:GELB,taste4:GRUEN},458,619,121,90,.6],
];

// ---------- Raumhülle
const wandF='#fbfaff';
function boden(){const f='#f3f1f9';N.flaeche([[0,0,0],[B,0,0],[B,T,0],[0,T,0]],f,INK,1.4);for(let x=FL;x<B;x+=FL)N.linie([[x,0,0],[x,T,0]],'#c3c0d6',.8);for(let y=T-FL;y>0;y-=FL)N.linie([[0,y,0],[B,y,0]],'#c3c0d6',.8);
 const s=(x0,y0,x1,y1)=>OB(0,x0,y0,x1,y1,'#dcd9ea',null);
 s(0,25,16,100);s(126,18,298,96);s(300,36,342,92);s(339,4,464,54);s(460,30,B,93);s(424,122,B,202);s(422,202,B,296);s(426,292,B,456);s(424,452,B,528);s(390,534,B,720);s(284,720,470,816);s(410,818,B,932);s(4,116,104,484);s(0,480,184,558);s(178,383,276,570);s(0,549,50,692);s(4,680,196,840);
 P([[168,128],[362,128],[362,272],[168,272]],0,1.4,DUNKEL)}
function wandM(){K(-34,-35,0,0,T+9,H,wandF);for(const y of[125,462,803])M(y,pfeiler);
 M(65,()=>{heizung(72,18,100);K(-40,0,118,40,27,272,GRAU,()=>{V(27,-37,121,37,269,GRAU);K(-32,27,184,-29,30,204,INK)});K(-14,0,272,14,16,H,GRAU)});

 M(327,()=>{lochwand(188,152,200);an(0,0,16,0,1,werkzeugwand);for(const x of[-78,-55]){K(x-10,0,136,x+10,4,139,INK);for(let i=-3;i<4;i++)R([[x+i*2.8,3,144],[x+i*2.8,3,138]],2,ROT)}});M(252,()=>aushang(0,120,74,24,BLAU,1));
 M(150,()=>R(bez([0,3,130],[-30,6,128],[-28,6,100],[-24,4,80]),1,HELL));
 M(886,()=>{V(1,-20,72,20,158,GLAS,INK,1.4);LV(1.2,[[-14,96],[8,146]],.7);LV(1.2,[[-6,92],[14,136]],.7);for(const x of[-26,26])K(x-1,0,168,x+1,5,174,INK)})}
function wandL(){K(B,-35,0,B+34,T+9,H,wandF);for(const y of[125,462,803])W(y,pfeiler);
 W(61,()=>heizung(61,18,98));
 W(92,()=>{ZX(16,172,14,-5,5,BLAU);K(-4,0,166,4,8,178,INK);R(bogen(0,2*Math.PI,24).map(a=>[15*Math.cos(a),4,138+15*Math.sin(a)]),1.6,BLAU)});
 W(160,()=>{K(-42,0,186,42,30,189,GRAU);karton(-24,3,189,22,22,22);karton(0,3,189,24,24,30);karton(26,3,189,14,22,17);K(-16,0,126,12,8,146,GRUEN,()=>{V(8,-5,134,1,138,HELL,null);V(8,-3.5,132.4,-.5,139.6,HELL,null)});R([[-16,4,152],[-16,12,172],[16,12,172],[16,4,152]],3,VIO)});
 W(494,()=>aushang(0,118,30,46));W(762,()=>{aushang(-18,112,30,82,BLAU,3);aushang(17,106,28,80,BLAU,4)});
 W(872,()=>{V(.8,-55,60,62,150,GLAS,INK,.7);R([[-46,3,158],[-46,14,168],[-10,14,168],[-10,3,158]],3,VIO);N.flaeche([[-42,14.5,166],[-14,14.5,166],[-15,15,122],[-41,15,122]],ROT);
  R(bez([10,6,112],[10,6,220],[10,10,222],[10,30,208]).concat([[10,33,176]]),3,METALL);Z(10,33,3.5,162,177,INK);K(3,2,106,17,9,113,METALL);R([[10,8,110],[10,24,112],[10,26,104]],3,METALL)})}
const glasig=(x0,x1,y,z0,z1)=>{K(x0,y,z0,x1,y+8,z0+6,DUNKEL);K(x0,y,z1-6,x1,y+8,z1,DUNKEL);K(x0,y,z0+6,x0+6,y+8,z1-6,DUNKEL);K(x1-6,y,z0+6,x1,y+8,z1-6,DUNKEL);LV(y+4,[[x0+(x1-x0)*.2,z0+14],[x0+(x1-x0)*.45,z1-14]],.7,MATT);LV(y+4,[[x0+(x1-x0)*.32,z0+14],[x0+(x1-x0)*.57,z1-14]],.7,MATT)};
function wandFe(){K(0,-35,0,B,0,58,wandF);K(0,-35,58,14,0,165,wandF);K(460,-35,58,B,0,165,wandF);K(0,-35,165,B,0,214,wandF);K(0,-35,285,B,0,H,wandF);K(0,-35,214,14,0,285,wandF);K(460,-35,214,B,0,285,wandF);
 OB(58.2,14,-35,460,0,GRAU);glasig(14,147,-32,58,165);glasig(147,300,-32,58,165);glasig(300,460,-32,58,165);glasig(14,460,-32,214,285);
 for(let i=0;i<4;i++)K(20+i*66,-23,214.5,82+i*66,12,254,MATT);K(300,-20,214.5,420,8,222,INK);K(424,-23,214.5,458,8,254,VIO);}
function wandE(){K(0,T,0,106,T+9,H,wandF);K(381,T,0,B,T+9,H,wandF);K(106,T,222,381,T+9,H,wandF);
 const rahm=(x0,x1)=>{K(x0,T,0,x0+4,T+8,222,DUNKEL);K(x1-4,T,0,x1,T+8,222,DUNKEL);K(x0+4,T,216,x1-4,T+8,222,DUNKEL)};rahm(106,181);rahm(181,277);rahm(277,381);
 const sechs=(x,z,r)=>N.flaeche(Array.from({length:6},(_,i)=>[x+r*Math.sin(i*Math.PI/3),T+4,z+r*Math.cos(i*Math.PI/3)]),GLAS,INK,.7);sechs(144,150,30);sechs(144,86,30);
 K(281,T-3,0,377,T-1,214,KARTON);
 an(181,T+8,0,78,1,()=>{K(0,0,2,92,2,214,GLAS);K(82,-3,98,87,5,118,METALL)}); // Tür geht nach außen auf
 an(B,T,0,180,1,()=>{for(const x of[22,54]){V(.8,x,158,x+28,196,GELB);LV(1,[[x+5,186],[x+23,186]],1);LV(1,[[x+5,180],[x+18,180]],1);N.linie(N.kreis(x+14,169,5,12).concat([[x+19,169]]).map(q=>[q[0],1,q[1]]),INK,1)}K(8,0,112,36,12,138,HELL,()=>V(12,15,114,29,118,GRAU))})}

// ---------- Einrichtung
function hochL(){ // Spinde, Tafelschrank
 W(248,()=>{K(-45,0,0,45,50,180,GRAU);for(let i=0;i<3;i++)for(let j=0;j<5;j++){const x=-44+i*30,z=9+j*34;V(50,x+1,z,x+27,z+32.5,VIO);K(x+3,50,z+15,x+6,51.6,z+20,HELL)}
  karton(-42,8,180,32,30,24);karton(-6,8,180,38,32,28);karton(-36,10,204,26,24,16);K(-8,10,208,28,34,220,DUNKEL)});
 W(374,()=>{K(-80,0,0,80,45,212,GRAU);V(45,-78,6,0,100,HOLZ);
  for(const x of[-78,1]){V(45,x,108,x+77,208,HOLZ);V(45.3,x+6,113,x+71,203,INK,INK);const g=x<0?0:1;for(let i=0;i<4;i++)LV(45.6,Array.from({length:9},(_,j)=>[x+14+j*5,190-i*22-g*6+Math.sin(j*2+i)*2.5]),1,HELL)}
  K(-60,8,212,-10,12,250,BLAU);K(-4,8,212,40,11,244,HELL);K(48,8,212,70,28,236,KARTON);for(const[x,f]of[[52,GELB],[58,VIO],[64,GELB]])Z(x,18,3,236,262,f)})}
// Siebdruckspinne: liegt oben auf dem grauen Schrank, Druckteller zeigt zum Eingang und steht über
function siebdruckspinne(){const G='#e0ac2b',X=8,Y=23;
 K(-52,Y-5,0,56,Y+5,7,G);for(const x of[-30,34]){K(x,3,0,x+8,Y-5,7,G);K(x,Y+5,0,x+8,43,7,G)}
 Z(X,Y,7,7,12,G);Z(X,Y,14,12,14,METALL);Z(X,Y,9,14,22,G);
 // Druckteller mit schmalem Hals, darauf ein zweiter, eine Platte und der Strahler
 K(-50,Y-4,7,-20,Y+4,11,INK);const T=(z,d)=>{const U=[[-90,3],[-46,3],[-36,Y-7],[-22,Y-7],[-22,Y+7],[-36,Y+7],[-46,43],[-90,43]].map(([x,y])=>[x+d,y]);P(U,z,z+2,HOLZ);N.flaeche(U.map(([x,y])=>[x,y,z+2.1]),HELL,INK,1)};
 T(11,0);T(13.2,3);K(-82,8,15.4,-52,38,20,HELL);R([[-66,18,20],[-66,18,27]],2.4,INK);R([[-66,30,20],[-66,30,27]],2.4,INK);an(-66,24,24,75,1,()=>{K(-11,-3,0,11,3,17,DUNKEL,()=>V(3.3,-9,2,9,15,GRAU))});
 // Vier Arme mit Klemmkopf, Knäufen und Federn; [Richtung, Neigung, Länge]
 for(const[g,he,len]of[[180,64,40],[90,48,30],[0,14,34],[270,66,34]]){const a=g*Math.PI/180,h=he*Math.PI/180,e=[Math.cos(a),Math.sin(a)],c=Math.cos(h),s=Math.sin(h);
  const p=(v,q=0,o=0)=>{const r=5+v*c-o*s;return[X+e[0]*r-e[1]*q,Y+e[1]*r+e[0]*q,20+v*s+o*c]};
  const Q=(v0,v1,b,o0,o1,f)=>{const A=[[v0,-b],[v1,-b],[v1,b],[v0,b]];for(const o of[o0,o1])N.flaeche(A.map(([v,q])=>p(v,q,o)),f,INK,1);A.forEach((u,i)=>{const w=A[(i+1)%4];N.flaeche([p(...u,o0),p(...w,o0),p(...w,o1),p(...u,o1)],f,INK,1)})};
  Q(0,len,2.6,-1.5,2.5,G);Q(len-9,len-6,9,2.5,5,G);Q(len,len+7,14,-1.5,1.5,G);
  for(const q of[-9,9]){R([p(len+3.5,q,1.5),p(len+3.5,q,5)],1.4,METALL);R([p(len+3.5,q,5),p(len+3.5,q,7)],3.8,INK);R([p(len-7.5,q,3.7),p(len-7.5,q*1.35,3.7)],3,ROT);R([p(2,q*.75,1),p(len*.55,q*.6,1)],2.2,METALL)}}}
function hochM(){M(617.6,()=>{an(0,0,0,0,1,()=>{K(-65,0,0,65,45,212,GRAU,()=>{for(const[a,b]of[[4,102],[108,208]]){V(45,-62,a,0,b,GRAU);V(45,0,a,62,b,GRAU);K(-6,45,(a+b)/2-6,-4,46.4,(a+b)/2+6,INK)}});for(const[x,z,w,h]of[[-60,120,18,30],[-38,120,18,30],[-12,136,22,20],[10,118,18,24]]){V(45.4,x,z,x+w,z+h,PAPIER,INK,.7);for(let i=1;i<4;i++)LV(45.6,[[x+3,z+h-i*5],[x+w-3,z+h-i*5]],.5)}
})})}
function text(P0,h,f){ // schlichte Strichbuchstaben, x läuft nach rechts
 const B={C:[[[1,.8],[.75,1],[.25,1],[0,.75],[0,.25],[.25,0],[.75,0],[1,.2]]],H:[[[0,0],[0,1]],[[1,0],[1,1]],[[0,.5],[1,.5]]],E:[[[1,0],[0,0],[0,1],[1,1]],[[0,.5],[.85,.5]]],K:[[[0,0],[0,1]],[[1,1],[0,.4]],[[.35,.6],[1,0]]],'-':[[[.1,.48],[.9,.48]]],I:[[[.5,0],[.5,1]]],N:[[[0,0],[0,1],[1,0],[1,1]]],R:[[[0,0],[0,1],[.7,1],[1,.8],[1,.65],[.7,.48],[0,.48]],[[.55,.48],[1,0]]],'>':[[[.5,1],[.5,0]],[[0,.45],[.5,0],[1,.45]]]};
 let[x,y,z]=P0;for(const c of f){for(const p of B[c]||[])N.linie(p.map(q=>[x+q[0]*h*.55,y,z+q[1]*h]),HELL,1.5);x+=h*(c===' '?.45:c==='I'?.6:.8)}}
const stapel=(x,y,z,farben)=>farben.forEach((f,i)=>{const a=z+i*7;Z(x,y,10,a,a+.9,HELL);Z(x,y,7.6,a+.9,a+5.6,f);Z(x,y,10,a+5.6,a+6.5,HELL)});
function regal(){ // Druckerregal quer zum Raum, Vorderseite zum Eingang
 for(const x of[9.5,92,183])for(const y of[775,832])K(x-1.5,y,0,x+1.5,y+3,202,METALL);
 K(8,775,8,186,835,11,METALL);K(8,775,40,186,835,43,HOLZ);K(8,775,120,93,835,123,HOLZ);K(93,775,143,186,835,146,METALL);K(93,775,171,186,835,174,METALL);K(8,775,199,186,835,202,METALL);
 // Spulen liegen gestapelt, zwei Ebenen neben dem Prusa
 [[INK,GRAU,GELB],[VIO,HELL,BLAU],[ORA,'#8d89ad',INK],[GELB,BLAU,VIO]].forEach((f,i)=>stapel(107+i*21.5,824,146,f));
 [[ROT,GRUEN,'#d2437f'],[VIO,GRAU,INK],[BLAU,HELL,VIO],[ORA,BLAU,GRAU]].forEach((f,i)=>stapel(107+i*21.5,824,174,f));
 // Zubehör neben dem H2D
 K(101,784,43,115,826,72,DUNKEL);flasche(121,826,43,2,11,HELL);flasche(127,828,43,2,12,INK);
 // Unten: Rollenpackungen, Kartons, graue Kiste
 for(let i=0;i<4;i++)karton(12+i*12.5,800,11,12,30,22,HELL);karton(65,796,11,22,34,20);karton(98,794,11,18,36,24);karton(118,800,11,14,30,20);kiste(136,786,11,44,44,22,METALL);
 karton(12,781,202,44,46,40);karton(60,781,202,30,46,46);karton(98,781,202,82,48,40);
 // Tafel mit Check-in am freien Ende
 K(188,777,40,190,835,206,'#3b2f3d');N.linie([[187,778,10],[187,833,40]],INK,3);N.linie([[187,833,10],[187,778,40]],INK,3);
 an(190,806,0,-90,1,()=>{text([-19.5,.5,152],7,'CHECK-IN');text([-11.5,.5,141],5.4,'HERE >');
  // Tablet auf einem Keil: oben nah an der Tafel, unten steht es vor
  N.zug([[0,101],[0,112.5],[5,112.5],[13,105.5],[9.5,101]],'x',-6.5,6.5,INK).mal(0);
  const c=.743,n=.669,p=(v,d)=>[3+v*c+d*n,115-v*n+d*c];N.zug([p(0,0),p(19,0),p(19,1.2),p(0,1.2)],'x',-14,14,DUNKEL).mal(0);
  const q=(x,v)=>[x,...p(v,1.25)],feld=(a,b,d,e,f,s=null)=>N.flaeche([q(a,b),q(d,b),q(d,e),q(a,e)],f,s,.8);feld(-12.5,1.5,12.5,17.5,PAPIER,INK);feld(-9,8.5,-.5,13,VIO);feld(.5,8.5,9,13,MATT);N.linie([q(-9,5.5),q(5,5.5)],INK,1);
  for(const x of[-26,26])for(const z of[46,50,196,200])N.linie([[x-.5,.4,z],[x+.5,.4,z]],METALL,1.6)})}
function inventar(){
 // Schreibtisch vor dem Regal
an(98,684,0,0,1,()=>{tisch(180,90,74);an(62,72,0,180,1,()=>laden(42,56,60,4,DUNKEL));
  K(56,50,74,76,88,112,DUNKEL,()=>V(88,59,100,73,103,GRAU));K(58,56,112,72,74,120,GRAU);
  // linker Monitor zum Sitzplatz hin gedreht, rechter fast gerade; Lautsprecher vor dem PC
  schirm(45,47,74,46,30,150);schirm(-5,66,74,46,30,176);tastatur(-9,33,74,176);K(74,34,74,84,45,94,INK);
  // Drucker mit dem Rücken zur Wand, Vorderseite entlang vom Tisch
  an(-88,57,74,-90,1,()=>{K(-28,0,0,28,38,24,HELL,()=>{OB(24,-22,5,22,30,GRAU)});K(-26,38,12,26,39.2,22,INK);K(-20,38,2,20,46,6,HELL)});K(-42,72,74,-29,86,78,DUNKEL);Z(-36,64,4,74,84,'#d2437f');
  K(85,6,3,88,84,66,INK)});stuhl(84,648,-14);
 // Stickplatz
 an(91,482,0,0,1,()=>{tisch(180,70,78,GRAU);lochwandHinten();K(-88,2,78,-84,30,170,GRAU);K(84,2,78,88,30,170,GRAU);K(-88,2,112,88,6,140,METALL);K(-88,2,148,88,30,151,GRAU);
  ['#d2437f',GELB,VIO,ORA,GRUEN,BLAU,ROT,HELL,INK,GELB,VIO,'#8fb7e8',ORA,GRUEN,HELL,ROT].forEach((f,i)=>{const x=-79+i*10.5;KE(x,16,4.4,2.6,151,163,f)});kiste(-84,10,0,44,54,36,GRAU);kiste(-38,10,0,40,50,34,HELL);an(58,8,18,0,1,()=>laden(44,58,54,3,GRAU,METALL));
  P(rund(-84,28,-38,66,8,4),78,80,HELL);N.linie(rund(-78,34,-44,60,6,4).concat([[-44,54]]).map(q=>[q[0],q[1],80]),VIO,2.4);for(const[x,f]of[[-28,ORA],[-20,VIO],[-12,GELB]])KE(x,50,4,2.4,78,90,f)});
 // Tisch in der Mitte
 an(226,476,0,90,1,()=>{an(0,-45,0,0,1,()=>tisch(180,90,74))});P([[181,386],[271,386],[271,440],[181,440]],74,74.7,GRUEN);for(let i=1;i<=5;i++)N.linie([[182,386+i*10,74.7],[270,386+i*10,74.7]],HELL,.5);
 // Folienrolle neben dem Plotter, darunter Laden, Karton und Hocker
 ZX(493,81,5.5,200,248,HELL,e=>N.flaeche(N.kreis(493,81,2.5,12).map(e),KARTON,INK,.8));for(const x of[204,240])K(x,487.5,74,x+4,498.5,75.4,HOLZ2);
 an(198,530,0,-90,1,()=>laden(44,56,58,4,DUNKEL));karton(206,440,0,56,54,30);K(211,444,30,257,490,46,DUNKEL);hocker(250,410);
 // Ein Tisch neben dem anderen: links Fräse, dazwischen PC mit zwei Monitoren, rechts Laser
 for(const y of[390,210])M(y,()=>an(0,8,0,0,1,()=>tisch(180,90,75)));
 schirm(68,318,75,56,33,-120);schirm(42,258,75,56,33,-90);tastatur(82,268,75,-90);
 // PC steht auf dem Tisch hinter dem linken Monitor
 K(6,327,75,50,349,115,DUNKEL);M(338,()=>{for(const z of[107,103])K(-7,50,z,7,50.8,z+1.5,GRAU);});
 stuhl(76,247,90);
 // Rollwagen mit weißer Kiste, Laden und Kühler unter dem Lasertisch
 M(404,()=>{K(-32,16,14,32,70,18,GRAU);for(const x of[-24,24])for(const y of[24,62])Z(x,y,4,2,14,INK);K(-29,20,18,29,66,50,HELL)});
 M(172,()=>an(0,14,0,0,1,()=>laden(42,56,60,4,DUNKEL)));M(136,()=>K(-10,16,0,12,60,44,HELL,()=>{V(60,-5,28,5,34,INK);LV(60,[[-5,18],[7,18]],1)}));
 // Klappleiter vor der Heizung
 for(const y of[84,114])R([[36,y,165],[66,y,0]],4,METALL);for(let i=0;i<5;i++)R([[40+i*5.4,84,143-i*30],[40+i*5.4,114,143-i*30]],5,METALL);K(38,86,120,56,112,123,METALL);R([[36,84,166],[36,114,166]],5,ORA);
 // Ventilator
 an(44,50,0,-60,1,()=>{K(-14,-10,0,14,10,2,INK);R([[0,0,2],[0,0,12]],2,INK);for(const y of[-6,6])N.linie(N.kreis(0,32,20,28).concat([[20,32]]).map(q=>[q[0],y,q[1]]),INK,2);for(let i=0;i<14;i++){const a=i*Math.PI/7;N.linie([[4*Math.cos(a),6,32+4*Math.sin(a)],[20*Math.cos(a),6,32+20*Math.sin(a)]],INK,.8)}for(let i=0;i<4;i++){const a=i*Math.PI/2;N.flaeche([[0,0,32],[16*Math.cos(a),2,32+16*Math.sin(a)],[16*Math.cos(a+.8),-2,32+16*Math.sin(a+.8)]],GRAU,INK,.8)}});
 // Sauger
 an(318,64,0,0,1,()=>{for(const x of[-14,14])ZX(-10,6,6,x-2,x+2,INK);Z(0,0,18,5,24,GELB);Z(0,0,17,24,40,METALL);Z(0,0,18,40,54,INK);N.prisma(rund(-14,-15,14,15,6,4),54,62,GELB).mal(0);R(bez([0,17,30],[4,44,20],[24,34,60],[18,10,96]).concat([[14,-2,108],[8,-10,100],[8,-12,60]]),4.5,INK)});
 // Drehbank-Schrank, rechts in der Ecke
 an(401,5,0,0,1,()=>{K(-60,0,4,60,48,76,GRAU);V(48,-58,7,0,73,GRAU);V(48,0,7,58,73,GRAU);K(-6,48,38,-4,49.4,46,INK)});
 Z(455,106,11,0,26,ORA);for(const[a,b]of[[452,102],[459,106],[454,111]])R([[a,b,26],[a+3,b,76]],2,HOLZ);
 // Textildruck: Tisch quer in den Raum, Heizpresse, Tassenpresse
 an(377,722,0,0,1,()=>tisch(180,90,74));
 an(436,770,74,90,1,()=>{K(-24,-20,0,24,24,5,INK);K(-20,-18,5,20,22,8,DUNKEL);K(-5,-28,0,5,-18,30,INK);R([[0,-24,30],[0,2,32]],6,INK);K(-20,-16,20,20,22,25,DUNKEL);R([[0,2,25],[0,2,32]],5,METALL);R([[-13,6,32],[-13,34,44],[13,34,44],[13,6,32]],3,INK)});
 an(384,762,74,15,1,()=>{K(-15,-10,0,15,12,8,HELL,()=>V(12,-6,2,6,6.5,VIO));ZX(2,14,8,-9,9,INK);R([[-6,2,20],[-6,8,32],[6,8,32],[6,2,20]],2.4,INK)});K(326,752,74,344,768,76,ORA);
 KE(340,834,14,18,0,44,INK);
 // Waschbecken nach Plan
 W(872,()=>{K(-54,4,0,-38,56,76,HELL);K(-54,4,76,-37,58,79,BLAU);K(38,4,0,58,56,76,HELL);K(37,4,76,58,58,79,BLAU);K(-38,8,24,38,50,27,HELL);
  P([[-37,0],[37,0],[37,58],[-37,58]],54,62,METALL);const w=(a,b,c,d)=>K(a,b,62,c,d,82,METALL);w(-37,0,37,4);w(-37,54,37,58);w(-37,4,-33,54);w(33,4,37,54);OB(62,-33,4,33,54,MATT);
  Z(-22,30,11,0,24,INK);kiste(-4,14,0,32,30,20,GLAS);flasche(-24,24,27,5,22,HELL);flasche(-12,26,27,3,20,ROT);flasche(44,20,79,3.4,20,HELL);flasche(51,28,79,3,16,BLAU);Z(44,40,4,79,88,HELL)});
}
const lochwandHinten=()=>an(0,1,0,180,1,()=>{K(-84,0,84,84,2,128,METALL,()=>{for(let i=1;i<17;i++)for(let j=1;j<6;j++)N.linie([[-84+i*10-.7,2,84+j*7.3],[-84+i*10+.7,2,84+j*7.3]],DUNKEL,1.4)});K(-30,2,130,30,6,136,HELL,()=>{for(let i=-3;i<4;i++)N.linie(N.kreis(i*7.5,133,2,10).concat([[i*7.5+2,133]]).map(q=>[q[0],6,q[1]]),INK,.7)})});
function lochwandAuf(w,z0,z1){an(0,2,0,0,1,()=>lochwand(w,z0,z1))}
function werkbank(){
 // Werkbank vor dem Fenster
 an(212,20,0,0,1,()=>{const w=168;for(const x of[-w/2+2,w/2-7])for(const y of[2,63])K(x,y,0,x+5,y+5,82,HELL);K(-w/2+2,4,8,w/2-2,66,56,HELL);V(66,-w/2+6,11,-34,53,VIO);V(66,34,11,w/2-6,53,VIO);for(let i=0;i<3;i++){V(66,-31,11+i*14,31,24+i*14,VIO);K(-24,66,20+i*14,24,67.5,22+i*14,GRAU)}for(const x of[-40,40])K(x-1,66,30,x+1,67.6,35,HELL);K(-w/2+2,4,56,w/2-2,66,58,HOLZ);K(-60,14,58,-6,60,61,GRUEN);K(4,14,58,56,60,60,HELL);K(-w/2,0,81,w/2,70,86,HOLZ2)});
 // Kappsäge
 an(206,58,86,0,1,()=>{Z(0,0,17,0,5,METALL);K(-30,-9,1,30,-5,9,METALL);R([[0,-14,5],[0,-22,26]],5,METALL);ZX(-2,24,15,-1,1,METALL);N.zug([[-18,24],[-14,36],[0,41],[12,36],[15,26]],'x',-4,4,GRUEN).mal(0);R([[2,10,36],[2,22,42]],4,INK);ZX(-10,34,6,4,20,GRUEN)});
 // Tellerschleifer und Schraubstock
 an(258,48,86,0,1,()=>{K(-13,-9,0,13,9,3,DUNKEL);ZX(0,13,8,-8,10,BLAU);ZX(0,13,12.6,10,12,METALL);K(-16,-5,3,-8,6,34,DUNKEL);Z(-2,14,12,17,18.5,METALL)});
 an(285,74,86,0,1,()=>{Z(0,0,9,0,5,BLAU);K(-7,-10,5,7,4,16,BLAU);K(-8,6,8,8,11,17,BLAU);R([[0,11,9],[0,22,9]],3,METALL);R([[-9,22,9],[9,22,9]],1.8,METALL)});
}
function elektronik(){
 // Elektronik, nach Fotos: Lochwand, zwei Ablagen, Lötplatz am Tisch
 W(626,()=>{const TK='#86cfcb',MES='#d9b13b';tisch(180,80,75,GRAU);for(const x of[-90,86])K(x,2,75,x+4,30,166,GRAU);lochwandAuf(176,80,112);K(-90,2,118,90,32,121,GRAU);K(-90,2,163,90,34,166,GRAU);ZX(30,154,3,-84,84,HELL);
  // Lochwand: Holzboxen mit Kabelbindern, Zangen, Schraubenzieher, Multimeter, Klebebandrollen
  for(const[x,z0,z1,b]of[[-83,85,108,7],[-73,85,103,7],[-63,87,97,4.5]]){K(x,4.5,z0,x+b,10,z1,HOLZ);K(x-.4,4.3,z1-6,x+b+.4,10.4,z1-4.8,INK)}K(-72,5.5,103,-67,9,106,INK);
  [ROT,ROT,ROT,INK,INK,INK].forEach((f,i)=>{R([[-50+i*4.4,5.5,106],[-50+i*4.4,5.5,95]],2.2,f);R([[-50+i*4.4,5.5,95],[-50+i*4.4,5.5,86]],1,METALL)});
  K(29,4.5,90,39,8.5,107,MES,()=>{V(8.5,30.5,98.5,37.5,105,HELL);N.flaeche(N.kreis(34,94.4,2.6,14).map(q=>[q[0],8.5,q[1]]),INK)});R(bez([32,8,90],[32,12,82],[28,14,84],[27,12,79]),1,ROT);R(bez([36,8,90],[36,12,82],[42,14,84],[43,12,79]),1,INK);
  [[50,105,HELL],[62,106,HOLZ2],[74,105,GRAU],[84,104,HELL],[56,92,BLAU],[68,92,HOLZ2],[80,91,HELL]].forEach(([x,z,f])=>{ZY(x,z,5,4.5,8,f,()=>N.flaeche(N.kreis(x,z,2.6,14).map(q=>[q[0],8,q[1]]),GRAU))});
  K(48,2,76,84,5,81,HELL,()=>{for(let i=0;i<3;i++)N.flaeche(N.kreis(54+i*8,78.5,1.9,12).map(q=>[q[0],5,q[1]]),INK);V(5,77,77.3,81.5,79.7,ROT)});
  // Mittlere Ablage: Kleinteilemagazin, Netzgerät, Oszilloskop (siehe GERAETE), Tischmultimeter, Dosen, Eule, Klebeband
  K(-86,4,121,-56,20,160,INK,()=>{for(let i=0;i<4;i++)for(let j=0;j<6;j++){V(20,-84.5+i*7,122.5+j*6.2,-78.5+i*7,127.5+j*6.2,GRAU,null);V(20.2,-82.4+i*7,124+j*6.2,-80.6+i*7,124.8+j*6.2,HELL,null)}});
  K(-53,6,121,-28,28,135,'#eceaf4',()=>{V(28,-51.5,127.5,-44,133,'#241f4d');V(28,-42.5,127.5,-35,133,'#241f4d');LV(28.2,[[-50,130],[-46,130]],1.2,ROT);LV(28.2,[[-41,130],[-37,130]],1.2,GRUEN);for(let i=0;i<4;i++)N.flaeche(N.kreis(-49.5+i*4.6,124.4,1.5,10).map(q=>[q[0],28,q[1]]),[ROT,INK,ROT,INK][i]);for(const z of[125,130.5])N.flaeche(N.kreis(-31.4,z,1.7,12).map(q=>[q[0],28,q[1]]),GRAU)});
  K(13,8,121,32,26,130,DUNKEL,()=>{V(26,14.5,123,25,128.5,'#241f4d');LV(26.2,[[16,125.7],[23,125.7]],1.6,TK);for(let i=0;i<4;i++)V(26,26.4+(i%2)*2.6,123.4+(i>1?2.8:0),28.2+(i%2)*2.6,125.2+(i>1?2.8:0),HELL,INK,.6)});
  flasche(38,13,121,3.2,22,INK);flasche(44.5,19,121,3.2,18,HELL);flasche(51,13,121,3.4,24,MES);KE(61,17,4.4,3.6,121,127,GELB);KE(61,17,3.8,3,127,132,GELB);for(const v of[-1.7,1.7]){N.flaeche(N.kreis(61+v,129.8,1.2,10).map(q=>[q[0],20.9,q[1]]),HELL,INK,.7);KE(61+v*1.2,17,.9,.1,132,134,GELB)}K(68,14,121,74,20,124,VIO);ZY(81,126.5,5.5,13,17.5,HELL,()=>N.flaeche(N.kreis(81,126.5,3.2,14).map(q=>[q[0],17.5,q[1]]),ROT));
  // Oben: Brett mit Drähten, Lupenlampe, Akkuzellen, Kabelrolle auf blauer Box, Holzbox, schwarzes Gerät
  K(-86,8,166,-56,26,168,HOLZ);R(bez([-84,18,168.6],[-78,24,178],[-70,8,170],[-60,20,168.6]),1.2,ROT);R(bez([-80,12,168.6],[-72,10,176],[-66,26,172],[-58,14,168.6]),1.2,INK);
  Z(-48,18,5,166,168,INK);R([[-48,18,168],[-50,18,184],[-42,22,194]],1.8,INK);N.flaeche(N.kreis(-38,196,6,18).map(q=>[q[0],22,q[1]]),GLAS,INK,2.6);
  for(let i=0;i<11;i++)Z(-30+i*3.1,14,1.4,166,174,[GRUEN,GRUEN,BLAU,ORA][i%4]);kiste(8,8,166,20,18,9,BLAU);Z(18,17,8,175,180,INK);Z(18,17,3.4,180,180.4,DUNKEL);K(33,9,166,44,21,176,HOLZ,()=>{for(const x of[36,41])LV(21,[[x,166],[x,176]],.5)});
  K(56,8,166,86,30,171,INK);K(62,11,171,80,25,176,DUNKEL);R(bez([54,20,167],[50,30,174],[66,32,178],[74,28,173]),1.6,INK);R([[70,18,177],[88,20,190]],1.6,MES);
  // Lötplatz: Lupe mit Klammern, Lötstation, Ablage mit Kolben und Messingwolle, Absaugung
  K(-72,38,75,-60,46,78,INK);R([[-66,42,78],[-66,42,88]],1.6,METALL);R([[-78,44,86],[-66,42,85],[-55,46,88]],1.4,METALL);for(const x of[-79,-54])R([[x,44+(x>-60?2:0),87],[x+(x>-60?3:-3),47,88]],2.2,MES);N.flaeche(N.kreis(-66,95.5,7,20).map(q=>[q[0],43,q[1]]),GLAS,INK,2.6);
  N.zug([[30,75],[52,75],[52,80],[45,97],[30,97]],'x',-48,-29,DUNKEL).mal(0);K(-48.4,30,97,-28.6,46,99,TK);{const q=(x,v)=>[x,52-7*v+.25,80+17*v+.1];N.flaeche([[-46,.42],[-33.5,.42],[-33.5,.88],[-46,.88]].map(p=>q(...p)),'#dfe6d3',INK,1);
   const Z7={2:[[0,2],[1,2],[1,1],[0,1],[0,0],[1,0]],8:[[0,1],[0,2],[1,2],[1,0],[0,0],[0,1],[1,1]],5:[[1,2],[0,2],[0,1],[1,1],[1,0],[0,0]]};[2,8,5].forEach((d,i)=>N.linie(Z7[d].map(([a,b])=>{const u=q(-44.6+i*3.8+a*2.4,.52+b*.13);return[u[0],u[1]+.1,u[2]]}),INK,1));
   for(let i=0;i<3;i++)N.flaeche(N.kreis(0,0,1,10).map(([a,b])=>q(-43.5+i*4.4+a,.24+b*.055)),TK,INK,.6);for(const v of[0,1])N.flaeche([[-32.4,v?.68:.62],[-30.4,v?.68:.62],[-31.4,v?.8:.5]].map(p=>q(...p)),HELL,INK,.6)}V(52.2,-35,76,-31,78.6,ROT);
  K(-22,36,75,-8,60,78,INK);K(-21,37,78,-9,46,88,DUNKEL);for(const x of[-21.6,-8.4])ZX(42,87,4,x-.8,x+.8,TK);Z(-15,53.5,4.6,78,82,MES);
  R([[-15,45,86],[-14.4,50,90]],1.6,METALL);R([[-14.4,50,90],[-13,62,99.5]],3.4,INK);R([[-14,53.6,92.8],[-13.8,55,93.9]],3.8,TK);R(bez([-13,62,99.5],[-11,74,106],[2,76,76],[-14,72,75.8]).concat(bez([-14,72,75.8],[-34,68,75.8],[-46,70,75.8],[-44,52,77.5])),.8,INK);
  K(4,32,75,30,54,83,DUNKEL,()=>{V(54,6,76.5,10,81.5,ROT);for(const z of[78,80])LV(54.2,[[14,z],[27,z]],.9,HELL)});N.zug([[32,83],[50,83],[42,110],[32,110]],'x',4,30,INK).mal(0);{const q=(x,v)=>[x,50-8*v+.3,83+27*v];N.flaeche([[6,.08],[28,.08],[28,.92],[6,.92]].map(p=>q(...p)),'#3a3560',GRAU,.8);for(const x of[13.3,20.6])N.linie([q(x,.08),q(x,.92)].map(p=>[p[0],p[1]+.1,p[2]]),GRAU,.8);for(const v of[.36,.64])N.linie([q(6,v),q(28,v)].map(p=>[p[0],p[1]+.1,p[2]]),GRAU,.8)}
  K(-82,58,75,-72,63,76.4,GELB);
  // Schneidemaschine und Laden
  P([[50,22],[86,22],[86,70],[50,70]],75,78,BLAU);for(let i=1;i<5;i++)N.linie([[52,22+i*9,78],[84,22+i*9,78]],HELL,.6);R([[86,24,80],[86,66,92]],3,GELB);an(64,6,18,0,1,()=>laden(44,60,50,2,GRAU,METALL))});
 stuhl(362,618,-90);
}
function fahrrad(){
 // Montageständer an der Wand, Schlauchtrommel, Regalbrett
 W(48,()=>{K(-26,0,206,18,3,212,HOLZ);for(const x of[-14,10]){R([[x,6,208],[x,6,112]],5,ROT);R([[x-4,8,150],[x-4,8,110]],3,ROT);R([[x+4,8,150],[x+4,8,110]],3,ROT);R([[x-9,8,205],[x+9,8,205]],5,INK)}});
}
// Handwerkzeug: grüner Wagen mit Radio und das offene Fach rechts unten im Tafelschrank
function werkzeugwagen(){
 W(162,()=>{an(0,10,0,0,1,()=>{wagen(74,44,92,DUNKEL,GRUEN,[.26,.18,.14,.12,.1,.1,.1],HELL);N.zug(rund(-2,94,28,118,5,4),'y',12,30,DUNKEL,false,e=>{N.flaeche(rund(4,108,22,114,1,2).map(e),ROT,INK,.8);for(const x of[6,20])N.flaeche(N.kreis(x,101,4,14).map(e),MATT,INK,.8)}).mal(0)})});
}
function werkzeugfach(){W(374,()=>{K(2,45,6,78,45.5,100,DUNKEL);for(const z of[36,66])K(2,45.5,z,78,46.6,z+2,GRAU);for(const[x,z,f]of[[8,8,ROT],[30,8,GRUEN],[52,8,GRUEN],[8,38,GRAU],[40,38,METALL],[10,68,ROT],[44,68,GRAU]])V(46.2,x,z,x+18,z+20,f)})}
// Gelber Wagen mit Koffer: Fahrradwerkzeug
function fahrradwagen(){
 W(490,()=>{an(0,10,0,0,1,()=>{wagen(66,42,80,GELB,INK,[.3,.32,.14,.12,.12],GELB);K(-28,6,82,26,30,98,GRAU);for(const z of[87,92])LV(30,[[-26,z],[24,z]],1);K(-28,6,98,26,30,110,INK);R([[-8,18,110],[-6,18,114],[4,18,114],[6,18,110]],1.8,METALL)})});
}
function siebdruck(){M(617.6,()=>an(0,0,212,0,1,siebdruckspinne))}
return{B,T,H,FL,werkbank,werkzeugwagen,werkzeugfach,elektronik,fahrrad,fahrradwagen,siebdruck,boden,wandM,wandL,wandFe,wandE,hochL,hochM,regal,inventar,GERAETE,
// Blickpunkte: [Titel, Mitte x,y,z, Drehung, Neigung, sichtbare Breite in cm, Text]
STATIONEN:{
 raum:['Ganzer Raum',238,470,155,.62,.66,1080],
 oben:['Von oben',238,470,0,0,1.5707,1010],
 druck:['3D-Druck',104,800,105,.42,.4,290,'Das Regal mit den Druckern steht quer zum Raum, gleich links beim Eingang.'],
 schreibtisch:['Schreibtisch',98,715,95,2.75,.6,290,'Hinter dem Druckerregal, mit zwei Monitoren und dem Papierdrucker.'],
 siebdruck:['Siebdruck',28,628,228,2.05,.42,190,'Die Siebdruckspinne liegt oben auf dem grauen Schrank.'],
 sticken:['Sticken',100,520,110,.5,.5,290,'Der Sticktisch steht mit der Schmalseite an der Wand, zwischen Schrank und Fräse.'],
 fraese:['CNC-Fräse',50,385,105,1.2,.5,290,'Fräse, PC und Laser stehen nebeneinander an der Wand.'],
 laser:['Lasercutter',50,215,100,1.2,.5,290,'Der PC mit den zwei Monitoren steht zwischen Fräse und Laser.'],
 tisch:['UV und Folie',226,480,90,1.05,.6,300,'UV-Drucker und Schneideplotter stehen am Tisch in der Mitte, direkt neben dem Stickplatz.'],
 werkbank:['Werkbank',300,45,110,.3,.45,400,'Bohren, sägen, schleifen und drehen, direkt vor dem Fenster zum Garten.'],
 elektronik:['Elektronik',430,622,118,-1.85,.4,265,'Löten und messen, darüber das Regal mit Kleinteilen.'],
 textil:['Textildruck',385,800,100,-.35,.55,330,'Heizpresse und Tassenpresse, daneben das Waschbecken.'],
}};
})();
