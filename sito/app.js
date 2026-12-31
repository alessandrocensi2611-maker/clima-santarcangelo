{
const $=i=>document.getElementById(i),NS="http://www.w3.org/2000/svg";
const MESI="gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre".split(" "),MB=MESI.map(m=>m.slice(0,3));
const f1=(x,n=1)=>x==null?"–":x.toLocaleString("it-IT",{minimumFractionDigits:n,maximumFractionDigits:n}).replace("-","−");
const seg=(x,n=1)=>(x>0?"+":"")+f1(x,n),cl=(x,a,b)=>Math.min(b,Math.max(a,x)),Z=1.645;
const giornoIt=d=>{const[a,m,g]=d.split("-");return `${+g} ${MESI[m-1]} ${a}`};
const piu=(d,n)=>{const t=new Date(d+"T12:00Z");t.setUTCDate(t.getUTCDate()+n);return t.toISOString().slice(0,10)};
const el=(t,a={},x)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);if(x!=null)e.textContent=x;return e};
const nodo=(t,x,c)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;if(c)e.className=c;return e};
// tabella da righe: ogni cella è testo oppure [testo, nota]
const tabella=(t,testa,righe)=>{t.replaceChildren();const h=nodo("thead"),r=nodo("tr");testa.forEach(x=>r.append(nodo("th",x)));h.append(r);const b=nodo("tbody");
 righe.forEach(q=>{const r=nodo("tr");q.forEach((c,i)=>{const d=nodo("td",Array.isArray(c)?c[0]:c);if(Array.isArray(c))d.append(nodo("small",c[1]));d.dataset.l=testa[i];r.append(d)});b.append(r)});t.append(h,b)};
const tip=(e,t)=>{const p=$("tip");if(!t){p.style.display="none";return}p.textContent=t;p.style.display="block";const w=p.offsetWidth,h=p.offsetHeight;p.style.left=cl(e.clientX+14,8,innerWidth-w-8)+"px";p.style.top=(e.clientY-h-14<8?e.clientY+18:e.clientY-h-14)+"px"};
addEventListener("scroll",()=>tip(),{passive:true});

// sfumature da cilindro per barre e colonne
for(const c of["hot","cold","rain","pom"]){const g=el("linearGradient",{id:"c-"+c});for(const[o,k]of[[0,"#000 28%"],[.22,"#fff 34%"],[.5,"#fff 4%"],[1,"#000 38%"]]){const t=el("stop",{offset:o});t.style.stopColor=`color-mix(in srgb,var(--${c}),${k})`;g.append(t)}$("defs").append(g)}
{const g=el("linearGradient",{id:"vetro"});for(const[o,k]of[[0,"#fff9"],[.16,"#fffc"],[.26,"#fff1"],[.8,"#fff0"],[1,"#7d8f8866"]])g.append(el("stop",{offset:o,"stop-color":k}));$("defs").append(g)}

let G=[],C=null,Q=null,idx=new Map(),sel="",vista="x",ore={};
const FONTI={n:"stimata con le stazioni ARPAE vicine",e:"stimata con ERA5, il tempo di quel giorno e stazioni lontane",s:"stimata con ERA5, le mappe di ARPAE e le stazioni di allora",g:"stimata con ERA5, le mappe di ARPAE e le stazioni vicine",v:"stimata con la stazione di Vergiano e le mappe di ARPAE",m:"stimata con le stazioni di Vergiano e Savignano e le mappe di ARPAE",a:"stimata con le stazioni ARPAE vicine",r:"stimata con le mappe di ARPAE, corrette per il centro"};
const mis=r=>r.o==="c"; // giorno misurato in centro
const VISTE={x:["Massima",-2,38,"°C"],n:["Minima",-8,26,"°C"],m:["Media",-4,32,"°C"],an:["Differenza dalla norma",-9,9,"°C"],p:["Pioggia",0,40,"mm"],sx:["Errore sulla massima",0,2.2,"°C"],sn:["Errore sulla minima",0,2.6,"°C"]};
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
// tinte da vecchia litografia: molte tinte, chiare al centro e scure ai due capi
const TINTE={t:["#35204f","#2f3f80","#2f6f9f","#4fa3a5","#9cc79a","#f0e8a6","#f3c14f","#e88934","#cf4b2a","#9c1f2b","#4f0f22"],p:["#f3ead0","#cfdc9f","#7fbd9a","#2f8f99","#27578c","#41296b"],e:["#f7efd6","#edcf85","#d9954a","#a9552f","#4d2320"]};
const stops=v=>TINTE[v==="p"?"p":v[0]==="s"?"e":"t"].map(rgb);
const colore=(s,t)=>{t=cl(t,0,1)*(s.length-1);const i=Math.min(s.length-2,t|0),u=t-i;return s[i].map((c,k)=>Math.round(c+(s[i+1][k]-c)*u))};
const valore=(r,v)=>v==="an"?r.m-r.norma:r[v];
const doy=d=>{const m=+d.slice(5,7),g=+d.slice(8);return Math.round((Date.UTC(2000,m-1,g)-Date.UTC(2000,0,1))/864e5)};
const Y0=1940;let NY=87;

function mappa(){
 const c=$("mappa"),w=c.clientWidth,rh=w<600?4:5,dpr=Math.min(2,devicePixelRatio||1);c.style.height=NY*rh+"px";c.width=w*dpr;c.height=NY*rh*dpr;
 const o=document.createElement("canvas");o.width=366;o.height=NY;const x=o.getContext("2d"),im=x.createImageData(366,NY),s=stops(vista),[,a,b]=VISTE[vista];
 for(const r of G){const k=4*((r.y-Y0)*366+r.j);let t=(valore(r,vista)-a)/(b-a);if(vista==="p")t=Math.sqrt(Math.max(0,t));const q=colore(s,t);im.data[k]=q[0];im.data[k+1]=q[1];im.data[k+2]=q[2];im.data[k+3]=255;if(r.j===58&&!idx.has(r.y+"-02-29"))for(let c=0;c<4;c++)im.data[k+4+c]=im.data[k+c]}
 x.putImageData(im,0,0);const g=c.getContext("2d");g.imageSmoothingEnabled=false;g.drawImage(o,0,0,c.width,c.height);
 const r=G[idx.get(sel)];if(r){const px=(r.j+.5)*c.width/366,py=(r.y-Y0+.5)*rh*dpr;g.lineWidth=5*dpr;g.strokeStyle="#fff";g.beginPath();g.arc(px,py,8*dpr,0,7);g.stroke();g.lineWidth=2.5*dpr;g.strokeStyle="#2a2622";g.stroke()}
 $("my").replaceChildren(...[1950,1960,1970,1980,1990,2000,2010,2020].map(y=>{const e=nodo("span",y);e.style.top=(y-Y0)*rh-6+"px";return e}));
 const u=VISTE[vista][3],W=b-a;$("l0").replaceChildren(...[0,.25,.5,.75,1].map(t=>{const v=a+W*(vista==="p"?t*t:t);return nodo("span",f1(v,v%1?1:0)+(t===1?" "+u+(vista==="p"?" o più":""):""))}));$("lb").style.background=`linear-gradient(90deg,${s.map(q=>`rgb(${q})`).join()})`;
}
const daMappa=e=>{const c=$("mappa").getBoundingClientRect(),j=cl(Math.floor((e.clientX-c.left)/c.width*366),0,365),y=Y0+cl(Math.floor((e.clientY-c.top)/c.height*NY),0,NY-1);return G[idx.get(new Date(Date.UTC(2000,0,1+j)).toISOString().slice(0,10).replace("2000",y))]};

function svg(id){const s=$(id);s.replaceChildren();return[s,s.clientWidth,+s.getAttribute("height")]}
function assi(s,x0,x1,y,ticks,fmt=t=>f1(t,0)){ticks.forEach(t=>{s.append(el("line",{x1:x0,x2:x1,y1:y(t),y2:y(t),class:"ax"}),el("text",{x:x0-6,y:y(t)+4,"text-anchor":"end"},fmt(t)))})}
const tacche=(a,b,n=5)=>{const g=(b-a)/n,p=10**Math.floor(Math.log10(g)),st=[1,2,5,10].map(k=>k*p).find(k=>k>=g),o=[];for(let t=Math.ceil(a/st)*st;t<=b+1e-9;t+=st)o.push(+t.toFixed(6));return o};
const linea=(p)=>p.map((q,i)=>(i?"L":"M")+q[0].toFixed(1)+" "+q[1].toFixed(1)).join("");
// zone sensibili a tutta altezza per tooltip e tocco
function zone(s,n,x,larg,h,testo,tocca){if(!(larg>0))return;for(let i=0;i<n;i++){const r=el("rect",{x:x(i),y:0,width:larg,height:h,fill:"transparent"});r.onpointermove=e=>tip(e,testo(i));r.onpointerleave=()=>tip();if(tocca){r.style.cursor="pointer";r.onclick=()=>{tip();tocca(i)}}s.append(r)}}

const stag=d=>[0,0,1,1,1,2,2,2,3,3,3,0][+d.slice(5,7)-1];
function sdOra(r,h,t){const k=r.nu<30?0:r.nu<75?1:2,rete=r.f==="n"||r.f==="a",f=C.sd_ora[+rete][stag(r.d)][h][k];if(rete)return f;const w=cl((t-r.n)/Math.max(.5,r.x-r.n),0,1);return Math.hypot(f,w*r.sx,(1-w)*r.sn)}
const caricaOre=y=>caricaFile(y-y%5);
async function caricaFile(y){if(!ore[y])ore[y]=fetch(`ore/${y}.json`).then(r=>{if(!r.ok)throw 0;return r.json()}).then(a=>new Map(a.map(q=>[q[0],q.slice(1).map(v=>v/10)]))).catch(()=>{delete ore[y];return null});return ore[y]}

// norma 1991-2020 per giorno dell'anno, lisciata su 31 giorni
let nm;
function norma(){
 if(!nm){const S=Array(366).fill(0),N=Array(366).fill(0);for(const r of G)if(r.y>=1991&&r.y<=2020){S[r.j]+=r.m;N[r.j]++}
 nm=S.map((_,j)=>{let a=0,b=0;for(let k=-15;k<=15;k++){const i=(j+k+366)%366;a+=S[i];b+=N[i]}return a/b})}
 G.forEach(r=>r.norma=nm[r.j]);
}
// ore: misurate in centro dove ci sono, altrimenti la forma stimata del giorno
async function oreDi(r){
 if(r.ore)return[r.ore,mis(r)];if(r.o){const m=(await caricaFile("centro"))?.get(r.d);if(m)return[m,true]}
 return[(await caricaOre(r.y))?.get(r.d),false];
}

// giorni nuovi, dal database: si aggiungono in coda all'archivio e aggiornano medie dell'anno, record e siccità
let base=null;
function recenti(D){
 if(!G.length)return void(attesaR=D);let nuovi=0;
 const ok=D.filter(q=>/^\d{4}-\d\d-\d\d$/.test(q?.d)&&Number.isFinite(q.n)&&Number.isFinite(q.x)&&Number.isFinite(q.m)).sort((a,b)=>a.d<b.d?-1:1);
 for(const q of ok){
  let r=G[idx.get(q.d)];const num=v=>Number.isFinite(v)?v:null;
  if(r&&q.d<=C.fine){if(q.d>C.fine_era&&num(q.nu)!=null){r.nu=q.nu;r.ve=q.ve;r.certo=true;r.w=tempoDi(r);nuovi++}continue}
  if(!r){r={d:q.d,y:+q.d.slice(0,4),j:doy(q.d)};if(q.d<G.at(-1).d)continue;idx.set(q.d,G.length);G.push(r)}
  const p=num(q.p);Object.assign(r,{n:q.n,x:q.x,m:q.m,sn:num(q.sn)||0,sx:num(q.sx)||0,p,pf:q.pf==="r",pl:p,ph:p,pp:p>=1?100:0,nu:num(q.nu),ve:num(q.ve),f:q.f==="r"||q.f==="a"?q.f:"m",o:q.o==="c"?"c":"",ore:Array.isArray(q.ore)&&q.ore.length===24&&q.ore.every(Number.isFinite)?q.ore:null,certo:true});r.w=tempoDi(r);nuovi++;
 }
 if(!nuovi)return;NY=G.at(-1).y-Y0+1;quote={};norma();base??={A:C.annuale,Q};const N=G.filter(r=>r.d>C.fine);C.annuale=conAnni(base.A,N);if(N.length)Q=conSiccita(base.Q);$("gd").max=G.at(-1).d;if(selUltimo)sel=G.at(-1).d;tutto();
}
let attesaR=null,selUltimo=true;
const tempoDi=r=>r.p>=1?4:r.nu==null?null:r.nu>75?3:r.nu>30?2:r.ve<C.vento_mediano?0:1;
function conAnni(A,N){
 const B=structuredClone(A),agg=(k,i,f)=>B[k][i]=B[k][i]&&B[k][i].map(f),som=(l,f)=>l.reduce((a,r)=>a+f(r),0);
 for(const y of new Set(N.map(r=>r.y))){
  const R=N.filter(r=>r.y===y),n0=G.filter(r=>r.y===y&&r.d<=C.fine).length;let i=B.anno.indexOf(y);const nuovo=i<0;
  if(nuovo){if(R.length<360)continue;i=B.anno.push(y)-1;for(const k in B)if(k!=="anno")B[k][i]=[0,0,0]}
  for(const[k,f]of[["media",r=>r.m],["tmax",r=>r.x],["tmin",r=>r.n]])agg(k,i,q=>(q*n0+som(R,f))/(n0+R.length));
  for(const[k,f]of[["g30",r=>r.x>=30],["g35",r=>r.x>=35],["notti20",r=>r.n>=20],["gelo",r=>r.n<0],["ghiaccio",r=>r.x<0],["pioggia",r=>r.p||0],["gpioggia",r=>r.p>=1]])agg(k,i,q=>q+som(R,f));
  const est=(k,l,v,s)=>{const e=[-1,0,1].map(z=>l.reduce((a,r)=>{const t=r[v]+z*Z*(v==="p"?0:r["s"+v]);return a==null||s*(t-a)>0?t:a},null));B[k][i]=nuovo||!B[k][i]?e:B[k][i].map((q,j)=>s*(e[j]-q)>0?e[j]:q)};
  est("rec_tmax",R,"x",1);est("opp_tmin",R,"n",1);est("rec_pioggia",R,"p",1);
  if(nuovo){const I=G.filter(r=>r.d>=y-1+"-07-01"&&r.d<=y+"-06-30");est("rec_tmin",I,"n",-1);est("opp_tmax",I,"x",-1)}
 }
 return B;
}
// indice SPI per i mesi nuovi: stessa distribuzione gamma 1961-2020 calcolata nella ricostruzione
const lnG=x=>{let a=.99999999999980993;[676.5203681218851,-1259.1392167224028,771.32342877765313,-176.61502916214059,12.507343278686905,-.13857109526572012,9.9843695780195716e-6,1.5056327351493116e-7].forEach((c,i)=>a+=c/(x+i));const t=x+6.5;return .9189385332046727+(x-.5)*Math.log(t)-t+Math.log(a)};
const gammaP=(a,x)=>{if(x<=0)return 0;const e=Math.exp(a*Math.log(x)-x-lnG(a));if(x<a+1){let t=1/a,s=t;for(let n=1;n<500&&t>s*1e-12;n++){t*=x/(a+n);s+=t}return s*e}let b=x+1-a,c=1e300,d=1/b,h=d;for(let i=1;i<500;i++){const q=-i*(i-a);b+=2;d=1/(q*d+b);c=b+q/c;h*=d*c;if(Math.abs(d*c-1)<1e-12)break}return 1-e*h};
const normInv=p=>{let a=-6,b=6;const F=z=>z<0?.5*(1-gammaP(.5,z*z/2)):.5*(1+gammaP(.5,z*z/2));for(let i=0;i<48;i++){const m=(a+b)/2;F(m)<p?a=m:b=m}return(a+b)/2};
const spiDi=(par,mm)=>normInv(cl(par[0]+(1-par[0])*gammaP(par[1],mm/par[2]),.0005,.9995));
function conSiccita(B){
 const q=structuredClone(B),r1=v=>Math.round(v*10)/10,mese=i=>{const[a,m]=mesePiu(q.inizio,i);return `${a}-${String(m+1).padStart(2,"0")}`},prima=q.mm.length;
 for(let i=prima;;i++){const k=mese(i),L=G.filter(r=>r.d.startsWith(k));if(L.length<new Date(Date.UTC(+k.slice(0,4),+k.slice(5),0)).getUTCDate()||L.some(r=>r.p==null))break;q.mm.push(r1(L.reduce((a,r)=>a+r.p,0)))}
 if(q.mm.length>prima)for(const k in q.spi){const S=q.spi[k],n=+k,som=(i)=>q.mm.slice(i-n+1,i+1).reduce((a,b)=>a+b,0),nor=i=>{let a=0;for(let j=0;j<n;j++)a+=q.norma_mesi[mesePiu(q.inizio,i-j)[1]];return a};
  for(let i=prima;i<q.mm.length;i++)S.z.push(Math.round(100*spiDi(S.par[mesePiu(q.inizio,i)[1]],som(i)))/100);
  const o=q.mm.length-S.z.length;for(const[nome,s]of[["secchi",-1],["piovosi",1]]){const E=[];for(let i=0;i<S.z.length;){if(S.z[i]*s<=0){i++;continue}let j=i,a=-1,c=i;while(j<S.z.length&&S.z[j]*s>0){if(a<0&&S.z[j]*s>=1)a=j;if(S.z[j]*s>S.z[c]*s)c=j;j++}
   if(a>=0)E.push({g:S.z.slice(a,j).reduce((t,v)=>t+v*s,0),da:mese(a+o),a:mese(j-1+o),mesi:j-a,picco:r1(S.z[c]),quando:mese(c+o),mm:som(c+o),norma:nor(c+o),in_corso:j===S.z.length});i=j}S[nome]=E.sort((a,b)=>b.g-a.g).slice(0,8)}}
 const T=[];let t=null;for(const r of G){if(r.y<1961)continue;if(r.p!=null&&r.p<1){t??={da:r.d,giorni:0,mm:0};t.a=r.d;t.giorni++;t.mm+=r.p}else if(t){T.push(t);t=null}}if(t)T.push(t);q.asciutti=T.sort((a,b)=>b.giorni-a.giorni).slice(0,8);
 return q;
}
async function giorno(d,scrivi=true){
 const r=G[idx.get(d)];if(!r)return;sel=d;selUltimo=d===G.at(-1).d;$("gd").value=d;mappa();if(scrivi)try{history.replaceState(null,"","#"+d)}catch{}
 $("gt").textContent=giornoIt(d);const tempo=r.w==null?"nuvole e vento non ancora disponibili":`${C.tempo[r.w]}${r.nu==null?"":` (nuvole ${r.nu}%, vento medio ${r.ve} km/h)`}`;
 $("gs").textContent=`Tempo: ${tempo}. In centro la temperatura è ${mis(r)?"misurata":FONTI[r.f]}.${r.d>C.fine_era&&!r.certo?" Nuvole e vento sono provvisori.":""}`;
 $("gq").hidden=true;
 const k=$("gk");k.replaceChildren();const box=(b,s,c)=>{const e=nodo("div",null,"k"),q=nodo("b",b);if(c)q.style.color=`var(--${c})`;e.append(q);s.forEach(t=>e.append(nodo("span",t)));k.append(e)};
 const lim=(v,s)=>mis(r)?"misurata":`tra ${f1(v-Z*s)} e ${f1(v+Z*s)} °C`;
 box(f1(r.x)+" °C",["Massima",lim(r.x,r.sx)],"hot");box(f1(r.n)+" °C",["Minima",lim(r.n,r.sn)],"cold");
 box(f1(r.m)+" °C",["Media delle 24 ore",`${seg(r.m-r.norma)} °C rispetto al 1991-2020`]);
 box(r.p==null?"–":f1(r.p)+" mm",["Pioggia",...(r.p==null?["dato non ancora disponibile"]:r.pf?["dalle mappe di ARPAE, perché al pluviometro mancano alcune ore"]:r.pl===r.ph?["misurata dal pluviometro di Santarcangelo"]:[`tra ${f1(r.pl)} e ${f1(r.ph)} mm (8 volte su 10)`,`probabilità di almeno 1 mm: ${r.pp}%`])],"rain");
 const q=r.sx/Object.values(C.tipico)[r.y>=2001?3:r.y>=1991?2:r.y>=1961?1:0];
 box(r.sx<.05?"Nulla":r.sx<.85?"Bassa":r.sx<1.4?"Media":"Alta",["Incertezza sulla massima",r.sx<.05?"è misurata":q>1.1?"più alta del solito per quegli anni":q<.9?"più bassa del solito per quegli anni":"normale per quegli anni"]);
 mese(r);const[H,vere]=await oreDi(r);if(sel!==d)return;$("os").textContent=vere?"Ora solare. Medie delle misure.":mis(r)?"Ora solare. Minima e massima sono misurate, il resto è stimato.":"Ora solare. La fascia è il margine di errore: 9 volte su 10 il valore vero è lì dentro.";orario(r,H);
}
function orario(r,H){
 const[s,w,h]=svg("so");if(!H){s.append(el("text",{x:0,y:30},"Ore non disponibili per questo giorno."));$("to").replaceChildren();return}
 const sd=H.map((t,i)=>sdOra(r,i,t)),lo=H.map((t,i)=>t-Z*sd[i]),hi=H.map((t,i)=>t+Z*sd[i]),a=Math.floor(Math.min(...lo)-.5),b=Math.ceil(Math.max(...hi)+.5),x0=34,x=i=>x0+(i+.5)*(w-x0)/24,y=v=>12+(b-v)/(b-a)*(h-42);
 assi(s,x0,w,y,tacche(a,b));s.append(el("path",{d:linea([...hi.map((v,i)=>[x(i),y(v)]),...lo.map((v,i)=>[x(i),y(v)]).reverse()])+"Z",fill:"var(--hot)",opacity:.2}),el("path",{d:linea(H.map((v,i)=>[x(i),y(v)])),fill:"none",stroke:"var(--hot)","stroke-width":2.5,"stroke-linejoin":"round"}));
 for(let i=0;i<24;i+=w<420?6:3)s.append(el("text",{x:x(i),y:h-8,"text-anchor":"middle"},i));
 zone(s,24,i=>x0+i*(w-x0)/24,(w-x0)/24,h,i=>`Ore ${i}-${i+1}\n${f1(H[i])} °C\ntra ${f1(lo[i])} e ${f1(hi[i])}`);
 tabella($("to"),["Ora","Media °C","Da","A"],H.map((t,i)=>[`${i}-${i+1}`,f1(t),f1(lo[i]),f1(hi[i])]));
}
function mese(r){
 const p=r.d.slice(0,7),L=G.filter(q=>q.d.startsWith(p)),[s,w,h]=svg("sm"),n=new Date(Date.UTC(r.y,+p.slice(5),0)).getUTCDate();
 const tot=L.reduce((a,q)=>a+q.p,0);$("mt").textContent=`${MESI[p.slice(5)-1]} ${r.y}`.replace(/^./,c=>c.toUpperCase())+`: ${f1(tot,0)} mm di pioggia`;
 const a=Math.floor(Math.min(...L.map(q=>q.n))-1),b=Math.ceil(Math.max(...L.map(q=>q.x))+1),x0=34,l=(w-x0)/n,H1=h-92,y=v=>8+(b-v)/(b-a)*(H1-8),pm=Math.max(20,...L.map(q=>q.p));
 assi(s,x0,w,y,tacche(a,b,4));s.append(el("line",{x1:x0,x2:w,y1:h-24,y2:h-24,class:"ax"}),el("text",{x:x0-6,y:h-66,"text-anchor":"end"},f1(pm,0)));
 L.forEach(q=>{const i=+q.d.slice(8)-1,x=x0+i*l,ww=Math.max(2,Math.min(12,l-3)),xx=x+(l-ww)/2;if(q.d===r.d)s.append(el("rect",{x,y:0,width:l,height:h-24,fill:"var(--ink)",opacity:.12}));
  s.append(el("rect",{x:xx,y:y(q.x),width:ww,height:Math.max(2,y(q.n)-y(q.x)),rx:3,fill:"url(#c-hot)"}));if(q.p>0){const k=q.p/pm*50;s.append(el("rect",{x:xx,y:h-24-k,width:ww,height:k,fill:"url(#c-rain)"}))}});
 for(let i=0;i<n;i+=w<420?6:4)s.append(el("text",{x:x0+(i+.5)*l,y:h-8,"text-anchor":"middle"},i+1));
 const M=new Map(L.map(q=>[+q.d.slice(8)-1,q]));zone(s,n,i=>x0+i*l,l,h,i=>{const q=M.get(i);return q?`${giornoIt(q.d)}\n${f1(q.n)} / ${f1(q.x)} °C\n${q.p==null?"pioggia non ancora disponibile":f1(q.p)+" mm"}`:"Dati non disponibili"},i=>M.get(i)&&giorno(M.get(i).d));
}

const IND={media:["Temperatura media annua","°C",1,"grey"],tmax:["Media delle massime","°C",1,"hot"],tmin:["Media delle minime","°C",1,"cold"],g30:["Giorni con almeno 30 °C","giorni",0,"hot"],g35:["Giorni con almeno 35 °C","giorni",0,"hot"],notti20:["Notti tropicali (minima di almeno 20 °C)","notti",0,"hot"],gelo:["Giorni di gelo (minima sotto 0 °C)","giorni",0,"cold"],ghiaccio:["Giorni di ghiaccio (massima sotto 0 °C)","giorni",0,"cold"],pioggia:["Pioggia dell'anno","mm",0,"rain"],gpioggia:["Giorni con almeno 1 mm di pioggia","giorni",0,"rain"],rec_tmax:["Massima più alta dell'anno","°C",1,"hot"],rec_tmin:["Minima più bassa dell'inverno","°C",1,"cold"],opp_tmax:["Massima più bassa dell'inverno","°C",1,"cold"],opp_tmin:["Minima più alta dell'anno","°C",1,"hot"],rec_pioggia:["Giorno più piovoso dell'anno","mm",0,"rain"]};
function legenda(dove,k){const c=`var(--${IND[k][3]})`,pio=k.includes("pioggia"),v=(t,...q)=>{const e=nodo("span",null,"seg"),s=el("svg",{viewBox:"0 0 26 24","aria-hidden":"true"});s.append(...q);e.append(s,t);return e},pt=(x,p)=>el("circle",{cx:x,cy:12,r:4.5,fill:p?c:"var(--bg)",stroke:c,"stroke-width":1.7});
 $(dove).replaceChildren(...(pio?[v("un anno misurato",pt(13,1)),v("un anno stimato",pt(13))]:[v("un anno",pt(13))]),v("margine di errore: 9 volte su 10 il valore vero è lì dentro",el("path",{d:"M13 2V22",stroke:c,"stroke-width":4,opacity:.35})),v("l'andamento, cioè la media di 11 anni",el("path",{d:"M2 17C9 17 12 7 24 7",fill:"none",stroke:c,"stroke-width":2.5})))}
function annuale(){
 const k=$("me").value,u=IND[k][1],n=IND[k][2];serie(k,"sa");
 const t=C.tendenza[k];
 const pio=k.includes("pioggia"),g=G.at(-1);legenda("tl",k);
 $("tf2").textContent=[k==="media"&&"La media di ogni anno tiene conto di tutte le ore, di giorno e di notte.",pio?"La pioggia è misurata in paese dal 1990, prima è stimata.":"Le temperature sono stime, non misure.",g.d.endsWith("12-31")?"":C.annuale.anno.includes(g.y)?`Il ${g.y} è calcolato fino al ${+g.d.slice(8)} ${MESI[g.d.slice(5,7)-1]}.`:`Il ${g.y} comparirà a fine anno.`,!pio&&!/^(rec|opp|notti20|gelo|tmin)/.test(k)&&"Due anni vicini si possono confrontare anche quando i margini si sovrappongono: di solito l'errore li sposta dalla stessa parte."].filter(Boolean).join(" ");
 $("tx").textContent=t?(()=>{const m=n?2:Math.abs(t[1])<1?1:0,i=`(tra ${seg(t[0],m)} e ${seg(t[2],m)})`;return t[0]*t[2]>0?`Dal 1980: ${seg(t[1],m)} ${u} ogni dieci anni ${i}.`:`Dal 1980: ${seg(t[1],m)} ${u} ogni dieci anni ${i}. La tendenza però non è certa.`})():"Dipende da un solo giorno all'anno: varia troppo per indicare una tendenza.";
}
// parte dell'anno misurata a Santarcangelo, per la temperatura o la pioggia
let quote={};function quota(a,k){const p=k.includes("pioggia"),c=(p?"p":"t")+a;return quote[c]??=(q=>q.filter(r=>p?r.pl===r.ph&&!r.pf:mis(r)).length/q.length)(G.filter(r=>r.y===a))}
function serie(k,dove){
 const[nome,u,n,col]=IND[k],A=C.annuale,D=A[k].map((q,i)=>q&&[A.anno[i],...q]).filter(Boolean),[s,w,h]=svg(dove);
 let a=Math.min(...D.map(q=>q[1])),b=Math.max(...D.map(q=>q[3]));if(!["media","tmax","tmin","rec_tmin","rec_tmax","opp_tmin","opp_tmax"].includes(k))a=0;const e=(b-a)*.05;b+=e;if(a)a-=e;
 const x0=44,x=v=>x0+8+(v-1940)/(A.anno.at(-1)-1940)*(w-x0-16),y=v=>10+(b-v)/(b-a)*(h-42);assi(s,x0,w,y,tacche(a,b,6),t=>f1(t,t%1?1:0));
 D.forEach(q=>s.append(el("line",{x1:x(q[0]),x2:x(q[0]),y1:y(q[1]),y2:y(q[3]),stroke:`var(--${col})`,"stroke-width":Math.max(2,w/300),opacity:.3})));
 const mm=D.map((q,i)=>{const z=D.slice(Math.max(0,i-5),i+6);return z.length<8?null:[x(q[0]),y(z.reduce((t,r)=>t+r[2],0)/z.length)]}).filter(Boolean);
 s.append(el("path",{d:linea(mm),fill:"none",stroke:`var(--${col})`,"stroke-width":2.5}));D.forEach(q=>s.append(el("circle",{cx:x(q[0]),cy:y(q[2]),r:w<600?2.5:4,...(quota(q[0],k)>=.5?{fill:`var(--${col})`,stroke:"var(--bg)"}:{fill:"var(--bg)",stroke:`var(--${col})`,"stroke-width":w<600?1:1.7})})));
 for(let t=1940;t<=2020;t+=w<500?20:10)s.append(el("text",{x:x(t),y:h-8,"text-anchor":"middle"},t));
 const l=(w-x0)/D.length;zone(s,D.length,i=>x(D[i][0])-l/2,l,h,i=>`${D[i][0]}\n${f1(D[i][2],n)} ${u}\n${f1(D[i][1],n)===f1(D[i][3],n)?"":`tra ${f1(D[i][1],n)} e ${f1(D[i][3],n)}\n`}${quota(D[i][0],k)>.98?"misurato":quota(D[i][0],k)>.01?"misurato per il "+f1(100*quota(D[i][0],k),0)+"% dei giorni":"stimato"}`);
}
function trentenni(){
 const T=C.trentenni,c=(r,k,n,u="")=>[f1(r[k][1],n)+u,f1(r[k][0],n)===f1(r[k][2],n)?"misurata":`tra ${f1(r[k][0],n)} e ${f1(r[k][2],n)}`];
 tabella($("tt"),["Periodo","Media °C","Rispetto al 1961-90","Minime °C","Massime °C","Giorni ≥ 30 °C","Notti tropicali","Giorni di gelo","Pioggia mm"],T.map(r=>[r.periodo,c(r,"media",1),r.periodo==="1961-1990"?["–","riferimento"]:[seg(r.d_media[1])+" °C",`tra ${seg(r.d_media[0])} e ${seg(r.d_media[2])}`],c(r,"tmin",1),c(r,"tmax",1),c(r,"g30",0),c(r,"notti20",0),c(r,"gelo",0),c(r,"pioggia",0)]));
}
function mensile(){
 const a=C.trentenni.find(r=>r.periodo===$("ta").value),b=C.trentenni.find(r=>r.periodo===$("tb").value);
 $("ln").textContent=`Linea piena: ${b.periodo}. Linea tratteggiata: ${a.periodo}. La fascia chiara, quando si vede, è il margine di errore.`;$("lp").replaceChildren(...[[a,.45],[b,1]].map(([r,o])=>{const e=nodo("span",null,"voce"),i=nodo("i");i.style.opacity=o;e.append(i,`${r.periodo}: ${f1(r.pioggia[1],0)} mm l'anno`);return e}));
 {const[s,w,h]=svg("s1"),x0=34,x=i=>x0+(i+.5)*(w-x0)/12,y=v=>10+(34-v)/36*(h-40);assi(s,x0,w,y,[0,10,20,30]);
 for(const[k,c]of[["m_tmax","hot"],["m_tmin","cold"]]){const I=b[k+"_ic"];s.append(el("path",{d:linea([...I.map((q,i)=>[x(i),y(q[1])]),...I.map((q,i)=>[x(i),y(q[0])]).reverse()])+"Z",fill:`var(--${c})`,opacity:.22}),el("path",{d:linea(a[k].map((v,i)=>[x(i),y(v)])),fill:"none",stroke:`var(--${c})`,"stroke-width":2,"stroke-dasharray":"5 4"}),el("path",{d:linea(b[k].map((v,i)=>[x(i),y(v)])),fill:"none",stroke:`var(--${c})`,"stroke-width":2.5}))}
 MB.forEach((m,i)=>s.append(el("text",{x:x(i),y:h-8,"text-anchor":"middle"},w<420?m[0].toUpperCase():m)));
 zone(s,12,i=>x0+i*(w-x0)/12,(w-x0)/12,h,i=>`${MESI[i]}\n${b.periodo}: ${f1(b.m_tmin[i])} / ${f1(b.m_tmax[i])} °C\n${a.periodo}: ${f1(a.m_tmin[i])} / ${f1(a.m_tmax[i])} °C\ndifferenza: ${seg(b.m_tmin[i]-a.m_tmin[i])} / ${seg(b.m_tmax[i]-a.m_tmax[i])}`)}
 {const dice=i=>`${MESI[i]}\n${a.periodo}: ${f1(a.m_pioggia[i],0)} mm in ${f1(a.m_gpioggia[i],0)} giorni\n${b.periodo}: ${f1(b.m_pioggia[i],0)} mm in ${f1(b.m_gpioggia[i],0)} giorni`,stretto=$("s2").clientWidth<480,M=Math.max(...a.m_pioggia,...b.m_pioggia);
 $("s2").setAttribute("height",stretto?12*42:280);const[s,w,h]=svg("s2");
 if(stretto){const x0=44,X=v=>v/M*(w-x0-34); // sul telefono una riga per mese, con i millimetri accanto alle barre
  MB.forEach((m,i)=>{const y=i*42;if(i)s.append(el("line",{x1:0,x2:w,y1:y,y2:y,class:"ax"}));const t=el("text",{x:0,y:y+26},m);t.style.cssText="font-size:16px;font-weight:600;fill:var(--ink)";s.append(t);
   [[a,.45],[b,1]].forEach(([r,o],n)=>{const v=r.m_pioggia[i],q=el("text",{x:x0+X(v)+6,y:y+18+n*16},f1(v,0));if(n)q.style.cssText="font-weight:600;fill:var(--ink)";s.append(el("rect",{x:x0,y:y+7+n*16,width:X(v),height:13,rx:2,fill:"var(--rain)",opacity:o}),q)});
   const z=el("rect",{x:0,y,width:w,height:42,fill:"transparent"});z.onpointermove=e=>tip(e,dice(i));z.onpointerleave=()=>tip();s.append(z)});
 }else{const x0=34,l=(w-x0)/12,y=v=>10+(M*1.08-v)/(M*1.08)*(h-40),bw=Math.min(15,l*.36);assi(s,x0,w,y,tacche(0,M*1.08,4));
  MB.forEach((m,i)=>{const c=x0+(i+.5)*l;s.append(el("rect",{x:c-bw-1,y:y(a.m_pioggia[i]),width:bw,height:y(0)-y(a.m_pioggia[i]),fill:"url(#c-rain)",opacity:.45}),el("rect",{x:c+1,y:y(b.m_pioggia[i]),width:bw,height:y(0)-y(b.m_pioggia[i]),fill:"url(#c-rain)"}),el("text",{x:c,y:h-8,"text-anchor":"middle"},m))});
  zone(s,12,i=>x0+i*l,l,h,dice)}}
}
// record del mese: classifiche dalla serie giornaliera e dai mesi completi
let meseR=new Date().getMonth();
const cg=(v,s,m)=>m?"misurata":`tra ${f1(v-Z*s)} e ${f1(v+Z*s)}`,dg=d=>{const[a,m,g]=d.split("-");return `${+g} ${MB[m-1]} ${a}`};
function perMese(){const M=new Map();for(const r of G){const k=r.d.slice(0,7),q=M.get(k)||{k,y:r.y,mm:+k.slice(5)-1,n:0,m:0,p:0};q.n++;q.m+=r.m;q.p+=r.p;M.set(k,q)}return[...M.values()].map(q=>({...q,m:q.m/q.n,intero:q.n>=new Date(Date.UTC(q.y,q.mm+1,0)).getUTCDate()-(q.k==="1940-01"?1:0)}))}
function mesi(){
 const j=meseR,L=G.filter(r=>+r.d.slice(5,7)-1===j),P=perMese().filter(q=>q.mm===j),I=P.filter(q=>q.intero),pr=(l,f,n=3)=>[...l].sort(f).slice(0,n);
 $("rm").textContent=MESI[j];[...$("rb").children].forEach((b,i)=>b.setAttribute("aria-pressed",i===j));
 const T=(k,s)=>pr(L,(a,b)=>s*(b[k]-a[k])).map(r=>[`${f1(r[k])} °C`,`${dg(r.d)}, ${cg(r[k],r["s"+k],mis(r))}`]),PI=pr(L.filter(r=>r.y>=1961),(a,b)=>b.p-a.p).map(r=>[`${f1(r.p)} mm`,`${dg(r.d)}${r.pl===r.ph?", misurata":`, tra ${f1(r.pl)} e ${f1(r.ph)}`}`]);
 const Q=(k,s,u,n)=>pr(I,(a,b)=>s*(b[k]-a[k])).map(q=>[`${f1(q[k],n)} ${u}`,String(q.y)]);
 tabella($("rt"),[MESI[j].replace(/^./,c=>c.toUpperCase()),"Primo","Secondo","Terzo"],[["Massima più alta",...T("x",1)],["Massima più bassa",...T("x",-1)],["Minima più bassa",...T("n",-1)],["Minima più alta",...T("n",1)],["Giorno più piovoso",...PI],["Mese più caldo",...Q("m",1,"°C",1)],["Mese più freddo",...Q("m",-1,"°C",1)],["Mese più piovoso",...Q("p",1,"mm",0)],["Mese più secco",...Q("p",-1,"mm",0)]]);
 const R=P.at(-1),N=I.filter(q=>q.y>=1991&&q.y<=2020),me=k=>N.reduce((a,q)=>a+q[k],0)/N.length,B=L.filter(r=>r.y===R.y),nn=B.reduce((a,r)=>a+r.norma,0)/B.length,po=[...I].sort((a,b)=>b.m-a.m).findIndex(q=>q.y===R.y)+1;
 $("rf").textContent=R.intero?`${MESI[j].replace(/^./,c=>c.toUpperCase())} ${R.y}: media di ${f1(R.m)} °C, ${seg(R.m-me("m"))} rispetto al 1991-2020, ${po}º più caldo su ${I.length}. Pioggia: ${f1(R.p,0)} mm, di solito ${f1(me("p"),0)}.`:`${MESI[j].replace(/^./,c=>c.toUpperCase())} ${R.y}, fino al ${R.n}: media di ${f1(R.m)} °C, ${seg(R.m-nn)} rispetto agli stessi giorni del 1991-2020. Pioggia: ${f1(R.p,0)} mm; di solito in tutto il mese ne cadono ${f1(me("p"),0)}.`;
 const ex=(l,k,s)=>l.reduce((a,r)=>s*(r[k]-a[k])>0?r:a);
 tabella($("ra"),["Mese","Massima più alta","Minima più bassa","Massima più bassa","Minima più alta","Giorno più piovoso"],MESI.map((m,i)=>{const l=G.filter(r=>+r.d.slice(5,7)-1===i),c=(k,s)=>{const r=ex(l,k,s);return[`${f1(r[k])} °C`,dg(r.d)]},p=ex(l.filter(r=>r.y>=1961),"p",1);return[m.replace(/^./,c=>c.toUpperCase()),c("x",1),c("n",-1),c("x",-1),c("n",1),[`${f1(p.p)} mm`,dg(p.d)]]}));
}

// siccità e settimane
const mesePiu=(s,n)=>{const[a,m]=s.split("-").map(Number),t=a*12+m-1+n;return[Math.floor(t/12),t%12]},meseIt=s=>{const[a,m]=s.split("-");return `${MB[m-1]} ${a}`};
const gradoS=z=>z<=-2?"siccità estrema":z<=-1.5?"siccità severa":z<=-1?"siccità moderata":z<1?"pioggia nella norma":z<1.5?"periodo piovoso":z<2?"periodo molto piovoso":"periodo eccezionalmente piovoso";
function barre(id,inizio,z,lim,testo){
 const[s,w,h]=svg(id),x0=34,l=(w-x0)/(A0(z.length,inizio)),y=v=>8+(lim-v)/(2*lim)*(h-34),off=mesePiu(inizio,0),o=(off[0]-1940)*12+off[1];assi(s,x0,w,y,lim>2?[-3,-2,-1,0,1,2,3].filter(t=>Math.abs(t)<=lim):[-2,0,2],t=>seg(t,0));
 const d=(f)=>z.map((v,i)=>f(v)?`M${(x0+(o+i+.5)*l).toFixed(1)} ${y(0)}V${y(cl(v,-lim,lim)).toFixed(1)}`:"").join("");
 s.append(el("path",{d:d(v=>v<0),stroke:"var(--hot)","stroke-width":Math.max(1,l*.95),fill:"none"}),el("path",{d:d(v=>v>0),stroke:"var(--rain)","stroke-width":Math.max(1,l*.95),fill:"none"}));
 for(let t=1940;t<=2020;t+=w<500?20:10)s.append(el("text",{x:Math.max(x0+14,x0+(t-1940)*12*l),y:h-6,"text-anchor":"middle"},t));
 const r=el("rect",{x:x0,y:0,width:w-x0,height:h,fill:"transparent"});r.onpointermove=e=>{const i=Math.floor((e.clientX-s.getBoundingClientRect().left-x0)/l)-o;tip(e,i>=0&&i<z.length?testo(i):null)};r.onpointerleave=()=>tip();s.append(r);
}
const A0=(n,inizio)=>{const[a,m]=mesePiu(inizio,0);return(a-1940)*12+m+n};
const setIt=k=>{const g=n=>{const t=new Date(Date.UTC(2023,0,n));return[t.getUTCDate(),t.getUTCMonth()]},[a,m]=g(k*7+1),[b,n]=g(k===51?365:k*7+7);return m===n?`${a}-${b} ${MESI[m]}`:`${a} ${MESI[m]} - ${b} ${MESI[n]}`};
function acqua(){
 if(!Q)return;const k=$("sk").value,S=Q.spi[k],n=S.z.length,ul=mesePiu(S.inizio,n-1),z=S.z[n-1],im=Q.mm.length,mmF=i=>{const t=i+im-n;return Q.mm.slice(t-k+1,t+1).reduce((a,b)=>a+b,0)};
 const nor=i=>{let a=0;for(let j=0;j<k;j++)a+=Q.norma_mesi[mesePiu(S.inizio,i-j)[1]];return a};
 $("sx").textContent=`Negli ultimi ${k} mesi, fino a ${MESI[ul[1]]} ${ul[0]}, sono caduti ${f1(mmF(n-1),0)} mm di pioggia; di solito sono ${f1(nor(n-1),0)}. ${gradoS(z).replace(/^./,c=>c.toUpperCase())} (indice ${f1(z)}).`;
 barre("s3",S.inizio,S.z,3.3,i=>{const[a,m]=mesePiu(S.inizio,i);return `${k} mesi fino a ${MB[m]} ${a}\nindice ${f1(S.z[i])}: ${gradoS(S.z[i])}\n${f1(mmF(i),0)} mm, normale ${f1(nor(i),0)}`});
 const ep=(id,L)=>tabella($(id),["Periodo","Indice",`Pioggia in ${k} mesi`],L.map(r=>[[`${meseIt(r.da)} - ${r.in_corso?"in corso":meseIt(r.a)}`,`${r.mesi} mesi${r.da<"1961"?", meno sicuro":""}`],[f1(r.picco),meseIt(r.quando)],[`${f1(r.mm,0)} mm`,`normale ${f1(r.norma,0)}`]]));ep("sd",S.secchi);ep("sw",S.piovosi);
 tabella($("sg"),["Periodo","Giorni","Pioggia totale"],Q.asciutti.map(r=>[`${dg(r.da)} - ${dg(r.a)}`,String(r.giorni),`${f1(r.mm)} mm`]));
 settimane();
}
function settimane(){
 const W=Q.settimane[$("wk").value],[s,w,h]=svg("s5"),x0=34,l=(w-x0)/52,M=Math.max(...W.alto)*1.05,y=v=>10+(M-v)/M*(h-40),a=W.mm.indexOf(Math.min(...W.mm)),b=W.mm.indexOf(Math.max(...W.mm));assi(s,x0,w,y,tacche(0,M,4));
 W.mm.forEach((v,i)=>{const x=x0+i*l,c=i===a?"url(#c-hot)":"url(#c-rain)";s.append(el("rect",{x:x+l*.12,y:y(v),width:l*.76,height:y(0)-y(v),fill:c,opacity:i===a||i===b?1:.45}),el("line",{x1:x+l/2,x2:x+l/2,y1:y(W.alto[i]),y2:y(W.basso[i]),stroke:"var(--ink)",opacity:.45}))});
 MB.forEach((m,i)=>s.append(el("text",{x:x0+(i+.5)*(w-x0)/12,y:h-8,"text-anchor":"middle"},w<420?m[0].toUpperCase():m)));
 zone(s,52,i=>x0+i*l,l,h,i=>`${setIt(i)}\n${f1(W.mm[i])} mm, tra ${f1(W.basso[i])} e ${f1(W.alto[i])}\ngiorni con almeno 1 mm: ${W.bagnati[i]}%`);
 const v=k=>`${f1(W.mm[k])} mm in media e pioggia in ${W.bagnati[k]} giorni su 100`;
 $("wx").textContent=`La settimana meno piovosa è ${setIt(a)}: ${v(a)}. La più piovosa è ${setIt(b)}: ${v(b)}. Altre settimane hanno valori simili, quindi il primato è incerto. L'andamento generale invece è chiaro: piove poco da fine giugno a metà agosto, molto da metà settembre a inizio dicembre.`;
}

// adesso: ultima lettura salvata, poi quella condivisa se è più recente
let ora=null,esplora=null,passato=null,luogo="centro",scelto=false;const LETTE={},LUOGHI={centro:"Centro",periferia:"Periferia"};
const tinta=t=>`rgb(${colore(stops("x"),(t+2)/40)})`;
function adesso(q){if(!LUOGHI[q?.luogo]||!Number.isFinite(q.t)||!Number.isFinite(q.temp)||LETTE[q.luogo]?.t>q.t)return;q.serie=Array.isArray(q.serie)?q.serie.filter(p=>Array.isArray(p)&&p.every(Number.isFinite)):[];LETTE[q.luogo]=viva(q);if(!scelto&&LETTE.centro)luogo="centro";ora=LETTE[luogo]||q;luogo=ora.luogo;if(pagina==="oggi")mostraOra()}
// le letture arrivano in ritardo: q.avanti ha [temperatura, margine] di ogni quarto d'ora dopo l'ultima, qui si passa a quella di adesso
function viva(q){q=q.lette||q;const A=q.avanti;if(!Array.isArray(A)||!A.length||!A.every(p=>Array.isArray(p)&&p.length>1&&p.every(Number.isFinite)))return q;
 const n=cl((Date.now()-q.t)/9e5,0,A.length),i=Math.min(Math.floor(n),A.length-1),P=[[q.temp,q.err],...A],v=j=>P[i][j]+(P[i+1][j]-P[i][j])*(n-i),temp=Math.round(v(0)*10)/10,fine=q.t+n*9e5,V=A.slice(0,i).map((p,k)=>[q.t+(k+1)*9e5,p[0]]);if(n>i)V.push([fine,temp]);
 const oggi=V.filter(p=>dataIt(p[0])===dataIt(fine)).map(p=>p[1]),E=dataIt(fine)===dataIt(q.t)?[q.min,q.max,...oggi]:oggi,es=t=>Math.exp(17.62*t/(243.12+t));
 return{...q,lette:q,temp,err:v(1),min:Math.min(...E),max:Math.max(...E),umid:Number.isFinite(q.umid)?Math.round(Math.min(100,q.umid*es(q.temp)/es(temp))):q.umid,serie:[...q.serie,...V].filter(p=>p[0]>fine-864e5)}}
const oraIt=t=>new Date(t).toLocaleTimeString("it-IT",{hour:"2-digit",minute:"2-digit",timeZone:"Europe/Rome"}),dataIt=t=>new Date(t).toLocaleDateString("it-IT",{day:"numeric",month:"long",timeZone:"Europe/Rome"});
const quandoL=t=>{const d=(Date.now()-t)/6e4;return d<90?`alle ${oraIt(t)}`:dataIt(t)===dataIt(Date.now())?`alle ${oraIt(t)}, ${Math.round(d/60)} ore fa`:`${dataIt(t)} alle ${oraIt(t)}`};
// altezza del sole (seno): decide la luce della foto
const altezzaSole=ms=>{const g=ms/864e5-10957.5,r=Math.PI/180,a=(357.528+.9856003*g)*r,l=(280.46+.9856474*g)*r+(1.915*Math.sin(a)+.02*Math.sin(2*a))*r,d=Math.asin(Math.sin(23.439*r)*Math.sin(l)),A=Math.atan2(Math.cos(23.439*r)*Math.sin(l),Math.cos(l)),H=((18.697374558+24.06570982441908*g)*15+12.4467)*r-A;return Math.sin(44.0634*r)*Math.sin(d)+Math.cos(44.0634*r)*Math.cos(d)*Math.cos(H)};

const azimutSole=ms=>{const h=Math.asin(altezzaSole(ms)),r=Math.PI/180,d=Math.asin(cl(Math.sin(23.439*r)*Math.sin((280.46+.9856474*(ms/864e5-10957.5)+1.915*Math.sin((357.528+.9856003*(ms/864e5-10957.5))*r))*r),-1,1)),a=Math.acos(cl((Math.sin(d)-Math.sin(h)*Math.sin(44.0634*r))/(Math.cos(h)*Math.cos(44.0634*r)),-1,1));return altezzaSole(ms+6e4)>altezzaSole(ms)?a:2*Math.PI-a};

// termometro: si trascina la colonna (o frecce della tastiera) per chiedere quanto è rara una temperatura
const TA=-15,TB=45,yT=t=>330-(cl(t,TA,TB)-TA)/(TB-TA)*296;let ter=null;
function termometro(){
 const s=el("svg",{viewBox:"0 0 128 404",role:"slider",tabindex:0,"aria-label":"Termometro: trascina per esplorare una temperatura","aria-valuemin":TA,"aria-valuemax":TB}),D=el("defs"),gr=(id,v,L)=>{const g=el(v==="r"?"radialGradient":"linearGradient",{id,...(v==="v"?{x2:0,y2:1}:v==="r"?{cx:.36,cy:.32,r:.75}:{})});L.forEach(([o,c,a=1])=>g.append(el("stop",{offset:o,"stop-color":c,"stop-opacity":a})));D.append(g)};
 gr("smalto","v",[[0,"#fffdf4"],[.5,"#f6ecd2"],[1,"#e2d0a6"]]);gr("ottone","h",[[0,"#6e4b17"],[.25,"#f7dd93"],[.5,"#c7963c"],[.8,"#8a6020"],[1,"#523608"]]);gr("ottv","v",[[0,"#f9e3a4"],[.5,"#b98534"],[1,"#5e3f10"]]);
 gr("tubo","h",[[0,"#5f6f6a",.75],[.16,"#fff",.95],[.34,"#e8efe8",.35],[.7,"#cfdad2",.25],[.9,"#fff",.6],[1,"#55635e",.8]]);gr("luceT","h",[[0,"#000",.42],[.2,"#fff",.55],[.36,"#fff",.1],[.7,"#000",.08],[1,"#000",.5]]);gr("luceB","r",[[0,"#fff",.95],[.18,"#fff",.4],[.45,"#fff",0],[.75,"#000",.18],[1,"#000",.6]]);
 const f=el("filter",{id:"omb",x:"-40%",y:"-20%",width:"180%",height:"150%"});f.append(el("feDropShadow",{dx:3,dy:4,stdDeviation:2.6,"flood-color":"#3a2208","flood-opacity":.55}));D.append(f);
 s.append(D,el("rect",{x:1.5,y:1.5,width:125,height:401,rx:15,fill:"url(#ottv)",stroke:"#4a300a","stroke-width":1.5}),el("rect",{x:7,y:7,width:114,height:390,rx:10,fill:"url(#smalto)",stroke:"#7a5a24","stroke-width":1}),el("rect",{x:11.5,y:11.5,width:105,height:381,rx:7,fill:"none",stroke:"#b83a22","stroke-width":1.4}));
 for(const[x,y]of[[64,20],[64,385]])s.append(el("circle",{cx:x,cy:y,r:4.6,fill:"url(#ottone)",stroke:"#4a300a","stroke-width":.7}),el("path",{d:`M${x-3} ${y-1.6}l6 3.2`,stroke:"#4a300a","stroke-width":1.2}));
 for(let t=TA;t<=TB;t++){const g=t%10===0,m=t%5===0;for(const v of[-1,1])if(v>0||m)s.append(el("line",{x1:64+v*15,x2:64+v*(g?27:m?23:19),y1:yT(t),y2:yT(t),stroke:"#2a2622","stroke-width":g?1.8:m?1.3:.7}));if(g)for(const v of[-1,1]){const e=el("text",{x:64+v*31,y:yT(t)+4.6,"text-anchor":v<0?"end":"start"},f1(t,0));e.style.cssText=`font-size:13px;font-weight:600;fill:${t<0?"#1f5a86":"#2a2622"}`;s.append(e)}}
 const mn=el("path",{fill:"#1f5a86"}),mx=el("path",{fill:"#b83a22"}),vetro=el("g",{filter:"url(#omb)"}),liq=el("g"),sopra=el("g",{"pointer-events":"none"}),pom=el("g",{filter:"url(#omb)"});
 vetro.append(el("path",{d:"M55 34a9 9 0 0 1 18 0V333a20 20 0 1 1-18 0z",fill:"#f4f1e2",stroke:"#6d7a74","stroke-width":1}));
 const col=el("rect",{x:59.5,width:9,rx:3}),colL=el("rect",{x:59.5,width:9,rx:3,fill:"url(#luceT)"}),bul=el("circle",{cx:64,cy:350.5,r:16.5}),men=el("ellipse",{cx:64,rx:4.5,ry:1.7});liq.append(col,colL,bul,el("circle",{cx:64,cy:350.5,r:16.5,fill:"url(#luceB)"}),men);
 sopra.append(el("path",{d:"M55 34a9 9 0 0 1 18 0V333a20 20 0 1 1-18 0z",fill:"url(#tubo)",opacity:.55}),el("path",{d:"M58.6 38V326",stroke:"#fff","stroke-width":1.8,"stroke-linecap":"round",opacity:.85}));
 for(const y of[52,318])s.append(el("rect",{x:44,y:y-4,width:40,height:8,rx:2,fill:"url(#ottone)",stroke:"#4a300a","stroke-width":.7,filter:"url(#omb)"}));
 pom.append(el("rect",{x:46,y:-6,width:36,height:12,rx:6,fill:"url(#ottone)",stroke:"#4a300a","stroke-width":.8}),el("path",{d:"M58-2.4h12M58 0h12M58 2.4h12",stroke:"#4a300a","stroke-width":.8,opacity:.7}));
 s.append(vetro,liq,sopra,mn,mx,pom);$("ter").replaceChildren(s);
 let vivo=null,anima=0;const muovi=t=>{const y=yT(t),c=tinta(t);for(const r of[col,colL]){r.setAttribute("y",y);r.setAttribute("height",346-y)}men.setAttribute("cy",y+.6);col.setAttribute("fill",c);bul.setAttribute("fill",c);men.setAttribute("fill",`color-mix(in srgb,${c},#fff 45%)`);pom.setAttribute("transform",`translate(0 ${y})`)};
 const metti=(t,subito)=>{cancelAnimationFrame(anima);if(vivo==null||subito||matchMedia("(prefers-reduced-motion:reduce)").matches){vivo=t;return muovi(t)}const a=vivo,t0=performance.now(),k=q=>{const u=cl((q-t0)/650,0,1);vivo=a+(t-a)*(1-(1-u)**3);muovi(vivo);if(u<1)anima=requestAnimationFrame(k)};anima=requestAnimationFrame(k)};
 const da=e=>{const b=s.getBoundingClientRect(),y=(e.clientY-b.top)/b.height*404;return Math.round(cl(TA+(330-y)/296*(TB-TA),TA,TB))};let giu=false;
 s.onpointerdown=e=>{giu=true;s.setPointerCapture(e.pointerId);chiedi(da(e))};s.onpointermove=e=>{if(giu)chiedi(da(e))};s.onpointerup=s.onpointercancel=()=>giu=false;
 s.onkeydown=e=>{const k={ArrowUp:1,ArrowRight:1,ArrowDown:-1,ArrowLeft:-1,PageUp:5,PageDown:-5}[e.key];if(k){e.preventDefault();chiedi(cl(Math.round(esplora??ora?.temp??15)+k,TA,TB))}else if(e.key==="Escape")torna()};
 const chiedi=t=>{if(t===esplora)return;esplora=t;passato=null;mostraOra()};
 return{metti,segni(a,b){for(const[p,t,v]of[[mn,a,-1],[mx,b,-1]])p.setAttribute("d",Number.isFinite(t)?`M53 ${yT(t)}l${v*9}-5v10z`:"")},dice(t,x){s.setAttribute("aria-valuenow",Math.round(t));s.setAttribute("aria-valuetext",x)}};
}
function torna(){esplora=passato=null;mostraOra()}
$("torna").onclick=torna;
let vicini=null,vicMd="";
// il tempo a quell'ora: quello di adesso dal bollettino, oppure la mezz'ora piu' vicina delle ultime 24 ore
function tempoA(ms){const q=LETTE.centro,c=q?.cielo,num=v=>Number.isFinite(v)?v:0;if(!q)return null;
 if(c&&Math.abs(ms-c.t)<2.5*36e5&&ms>=c.t-15*6e4)return{nubi:cl(num(c.nubi),0,1),mm:num(c.mm),neve:c.neve?1:0,vis:c.vis||1e4,nebbia:c.nebbia?1:0,tuono:!!c.tuono,da:typeof c.da==="string"?c.da:"",ora:c.ora};
 const v=(Array.isArray(q.cieli)?q.cieli:[]).filter(Array.isArray).reduce((a,r)=>!a||Math.abs(r[0]-ms)<Math.abs(a[0]-ms)?r:a,null);if(!v||Math.abs(v[0]-ms)>30*6e4)return null;return{nubi:cl(num(v[1]),0,1),mm:num(v[2]),neve:v[3]?1:0,vis:v[4]||1e4,nebbia:v[5]?1:0,tuono:!!v[6]}}
const dettoTempo=c=>!c?"":c.tuono?"Temporale":c.mm>0?(c.neve?"Neve":"Pioggia")+(c.mm>=4?" forte":c.mm<1?" debole":""):c.nebbia?c.vis<200?"Nebbia fitta":"Nebbia":c.vis<5000?"Foschia":c.nubi>=.85?"Coperto":c.nubi>=.6?"Nuvoloso":c.nubi>=.3?"Poco nuvoloso":"Sereno";
// quante finestre sono accese a ogni ora della giornata
const ACCESE=[.34,.18,.1,.07,.07,.12,.34,.55,.55,.5,.5,.5,.5,.5,.5,.5,.6,.72,.82,.88,.88,.84,.72,.52,.34];
function luce(ms){const h=altezzaSole(ms),c=tempoA(ms)||{nubi:.2,mm:0,neve:0,vis:1e4,nebbia:0,tuono:false},r=Math.PI/180,o=oraIt(ms).split(":"),k=+o[0]+o[1]/60,i=Math.floor(k),az=azimutSole(ms)/r;
 $("fn").style.opacity=cl((.03-h)/.13,0,1);$("fl").style.opacity=cl(1-Math.abs(h-.06)/.16,0,1);
 document.querySelector(".man").classList.toggle("nev",c.neve>0&&c.mm>0&&h>.05);scena.metti({...c,h,vento:LETTE.centro?.vento||4,accese:ACCESE[i]+(ACCESE[i+1]-ACCESE[i])*(k-i),sx:cl(960+(az-175)*16,-900,2900),sy:1035-Math.asin(h)/r*16})}
function periodo(){ // giorni 1991-2020 entro una settimana da oggi
 const md=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Rome"}).format(new Date(ora?.t||Date.now())).slice(5);if(vicMd!==md&&G.length){const j=doy("2000-"+md);vicini=G.filter(r=>Math.min((r.j-j+366)%366,(j-r.j+366)%366)<=7);vicMd=md}return[md,vicini||[]]}
function racconto(t){
 const[,V]=periodo();if(!V.length)return["Prova una temperatura","Caricamento dell'archivio…"];
 const N=V.filter(r=>r.y>=1991&&r.y<=2020),med=N.reduce((a,r)=>a+r.m,0)/N.length,caldo=t>=med,ok=caldo?r=>r.x>=t:r=>r.n<=t,q=N.filter(ok).length/N.length*100,ul=[...V].reverse().find(ok),T=C.trentenni.at(-1),
 conta=(a,b)=>G.filter(r=>r.y>=a&&r.y<=b&&ok(r)).length,[a0,a1]=T.periodo.split("-").map(Number),A=conta(1961,1990),B=conta(a0,a1),gg=n=>n===0?"nessun giorno":n===1?"1 giorno":`${n} giorni`;
 const qui=!ul?"In questo periodo dell'anno non è mai capitato, almeno dal 1940.":`In questo periodo dell'anno capita ${q===0?"molto di rado":q<1?"in meno di 1 giorno su 100":`in ${f1(q,0)} ${Math.round(q)===1?"giorno":"giorni"} su 100`}. L'ultima volta: ${giornoIt(ul.d)}.`;
 const anno=A>=30&&B>=30?`In un anno capita circa ${f1(B/30,0)} ${Math.round(B/30)===1?"volta":"volte"}.`:A+B>0?`È raro in tutto l'anno: ${gg(B)} nel ${T.periodo}.`:G.some(ok)?"È capitato pochissime volte dal 1940.":"Dal 1940 non è mai capitato in nessun mese.";
 return[caldo?`Da ${f1(t,0)}° in su`:`Da ${f1(t,0)}° in giù`,qui+"\n"+anno];
}
const NOTA=q=>`È una stima, non una misura. Partiamo dalla temperatura misurata a Vergiano e la correggiamo con le altre stazioni ARPAE dei dintorni, anche in collina, tenendo conto di ora, stagione, vento, umidità e sole.\nLe letture arrivano con un ritardo di 10-60 minuti: da lì ad adesso il valore è calcolato dall'andamento.\nPer regolarlo abbiamo usato ${q.luogo==="centro"?"quasi due anni di misure fatte in centro":"le misure di una stazione amatoriale a est del paese, da aprile a dicembre 2026"}.\n9 volte su 10 l'errore è entro ${f1(q.err)}°, ma in certe notti può superare i 2°. Anche minima e massima sono stimate.\nLa temperatura percepita tiene conto di umidità e vento, all'ombra. La direzione del vento è quella misurata a Rimini e Mulazzano: in paese la collina può deviarla.`;
// i 16 settori della rosa dei venti, con il nome che si usa in Romagna; con meno di 4 km/h la direzione cambia di continuo
const VENTI=["N-Tramontana","NNE-Bora","NE-Bora","ENE-Bora","E-Levante","ESE-Levante","SE-Scirocco","SSE-Scirocco","S-Ostro","SSW-Garbino","SW-Garbino","WSW-Garbino","W-Ponente","WNW-Ponente","NW-Maestrale","NNW-Maestrale"];
function daDove(q){const v=q.vento,k=Number.isFinite(v)&&f1(v,v%1?1:0)+" km/h";return!k?"":v<4?`Vento debole, direzione variabile - ${k}`:Number.isFinite(q.dir)?`Vento da ${VENTI[Math.round(q.dir/22.5)%16]} - ${k}`:`Vento ${k}`}
// di quanto t e' sopra o sotto la media di questi giorni a quest'ora (C.norme: coefficienti di pagina.norme_orarie, ora solare); il bottoncino cambia periodo
const PERIODI=["1991-2020","1961-1990"];let rif=PERIODI[0];try{if(localStorage.getItem("media")===PERIODI[1])rif=PERIODI[1]}catch{}
function mediaOra(ms){const N=C?.norme?.[rif];if(!N)return null;const d=new Date(ms+36e5),h=d.getUTCHours()+d.getUTCMinutes()/60-.5,g=2*Math.PI*((Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())-Date.UTC(d.getUTCFullYear(),0,1))/864e5+.5)/365.25,i=Math.floor(h),v=c=>c.reduce((a,x,j)=>a+x*(j?(j%2?Math.cos:Math.sin)(Math.ceil(j/2)*g):1),0),a=v(N[(i+24)%24]);return a+(h-i)*(v(N[(i+1)%24])-a)}
function scartoOra(t,ms){const m=luogo==="centro"&&esplora==null?mediaOra(ms):null;$("scm").hidden=m==null;if(m==null)return;const d=Math.round((t-m)*10)/10||0;
 $("scv").textContent=seg(d)+"°";$("scv").style.color=`var(--${d>0?"hot":d<0?"cold":"grey"})`;$("scp").textContent=rif+" ⇄";$("scm").title=`A quest'ora, in questi giorni, la media ${rif} è ${f1(m)}°`;$("scp").setAttribute("aria-label",`Media ${rif}. Passa alla media ${PERIODI[+(rif===PERIODI[0])]}`)}
$("scp").onclick=()=>{rif=PERIODI[+(rif===PERIODI[0])];try{localStorage.setItem("media",rif)}catch{}mostraOra()};
function mostraOra(){
 if(!ora)return;ter??=termometro();if(passato==null){for(const k in LETTE)LETTE[k]=viva(LETTE[k]);ora=LETTE[luogo]||ora}const q=ora,n=(v,u)=>Number.isFinite(v)?f1(v,v%1?1:0)+u:"–",a=percepita(q),p=passato!=null?q.serie[passato]:null,t=esplora??p?.[1]??q.temp,R=esplora!=null?racconto(esplora):null;
 $("lu").hidden=!LETTE.periferia||!LETTE.centro;$("lu").replaceChildren(...Object.keys(LUOGHI).filter(k=>LETTE[k]).map(k=>{const b=nodo("button",LUOGHI[k]);b.append(nodo("b",f1(LETTE[k].temp)+"°"));b.setAttribute("aria-pressed",k===luogo);b.onclick=()=>{scelto=true;luogo=k;ora=LETTE[k];torna();$("lu").querySelector("[aria-pressed=true]").focus()};return b}));
 $("quando").textContent=R?R[0]:p?`${dataIt(p[0])===dataIt(Date.now())?"Oggi":"Ieri"} alle ${oraIt(p[0])}`:q.stima||luogo==="centro"?`Ora in ${luogo}`:"In periferia";$("gradi").textContent=f1(t,esplora!=null?0:1)+"°";$("gradi").style.color=`color-mix(in srgb,${tinta(t)},#2a2622 42%)`;
 scartoOra(t,p?p[0]:Date.now());
 const vivo=esplora==null&&!p;$("perc").textContent=vivo&&a!=null?`Percepita circa ${f1(Math.round(a)||0,0)}°`:"";$("perc").hidden=!vivo||a==null;$("dett").hidden=!vivo;$("ast").hidden=!vivo||!q.stima;$("nota").textContent=q.stima?NOTA(q):"";const tz=tempoA(p?p[0]:Date.now());$("temp").textContent=dettoTempo(tz);$("temp").hidden=esplora!=null||!tz;$("racc").hidden=esplora==null;$("torna").hidden=vivo;
 $("dett").textContent=`${q.stima?"Ultime letture":"Misurata"} ${quandoL(q.t)}\nMinima ${n(q.min,"°")}, massima ${n(q.max,"°")}\nUmidità ${n(q.umid,"%")}\n${daDove(q)}${luogo==="centro"||q.stima?"":"\nQuesta lettura non si aggiorna da sola"}`.trimEnd();
 if(esplora!=null)$("racc").textContent=R[1];
 ter.metti(t,esplora!=null||p);ter.segni(q.min,q.max);ter.dice(t,`${f1(t)} gradi`);luce(p?p[0]:Date.now());curva();
 if(!G.length)return;const[md,V]=periodo(),L=G.filter(r=>r.d.endsWith(md)),N=V.filter(r=>r.y>=1991&&r.y<=2020),m=k=>N.reduce((a,r)=>a+r[k],0)/N.length,X=L.reduce((a,r)=>r.x>a.x?r:a),I=L.reduce((a,r)=>r.n<a.n?r:a);
 $("data").hidden=false;$("not").textContent=`Il ${+md.slice(3)} ${MESI[md.slice(0,2)-1]}: medie e record`;
 const v=(b,t,i)=>{const e=nodo("div");e.append(nodo("b",b),nodo("span",t),nodo("i",i));return e};
 $("nop").replaceChildren(v(f1(m("n"))+"°","minima media","in questi giorni"),v(f1(m("x"))+"°","massima media","in questi giorni"),v(f1(I.n)+"°","la più bassa in questa data",`nel ${I.y}`),v(f1(X.x)+"°","la più alta in questa data",`nel ${X.y}`));
}
// ultime 24 ore: scorrendo la curva cambiano termometro e luce della foto
function curva(){
 const D=ora.serie;$("cur").parentNode.hidden=D.length<6&&!(PE&&luogo==="periferia");if(D.length<6)return giorniPe();const[s,w,h]=svg("cur"),a=Math.min(...D.map(p=>p[1])),b=Math.max(...D.map(p=>p[1])),e=Math.max(1,(b-a)*.1),t0=D[0][0],t1=D.at(-1)[0],x=t=>6+(t-t0)/(t1-t0)*(w-12),y=v=>8+(b+e-v)/(b-a+2*e)*(h-32);
 const g=el("linearGradient",{id:"cg",x2:0,y2:1});for(let i=0;i<=4;i++)g.append(el("stop",{offset:i/4,"stop-color":tinta(b+(a-b)*i/4)}));s.append(g);
 for(let i=0,q=0;i<D.length;i++){const p=D[i][0],hh=+oraIt(p).slice(0,2),mm=+oraIt(p).slice(3);if(hh%6===0&&mm<10&&x(p)-q>40){q=x(p);s.append(el("line",{x1:x(p),x2:x(p),y1:6,y2:h-20,class:"ax"}),el("text",{x:cl(x(p),14,w-14),y:h-4,"text-anchor":"middle"},hh))}}
 const P=D.map(p=>[x(p[0]),y(p[1])]);s.append(el("path",{d:linea(P)+`L${x(t1)} ${h-20}L${x(t0)} ${h-20}Z`,fill:"url(#cg)",opacity:.28}),el("path",{d:linea(P),transform:"translate(0 2.5)",fill:"none",stroke:"#3a2208",opacity:.28,"stroke-width":4}),el("path",{d:linea(P),fill:"none",stroke:"url(#cg)","stroke-width":3.5,"stroke-linejoin":"round"}));
 const i=passato??D.length-1;s.append(el("line",{x1:P[i][0],x2:P[i][0],y1:4,y2:h-20,stroke:"var(--ink)","stroke-width":1.5}),el("circle",{cx:P[i][0],cy:P[i][1],r:7,fill:"url(#ottone)",stroke:"#4a300a"}));
 $("cud").textContent=passato!=null?`${oraIt(D[i][0])}: ${f1(D[i][1])}°`:"Le ultime 24 ore. Trascina sulla curva per rivederle.";
 const va=e=>{const X=e.clientX-s.getBoundingClientRect().left;let k=0;P.forEach((p,j)=>{if(Math.abs(p[0]-X)<Math.abs(P[k][0]-X))k=j});esplora=null;passato=k===D.length-1?null:k;mostraOra()};
 s.onpointerdown=e=>{s.setPointerCapture(e.pointerId);s.dataset.g=1;va(e)};s.onpointermove=e=>{if(s.dataset.g)va(e)};s.onpointerup=s.onpointercancel=()=>delete s.dataset.g;
}
function giorniPe(){}
// previsioni: un riquadro ogni 3 ore per le prossime 24
let PREV=null;
const PAROLE={sole:"Sereno",poco:"Poco nuvoloso",nubi:"Nuvoloso",nebbia:"Nebbia",coperto:"Coperto",tuono:"Temporali",neve:"Neve",misto:"Pioggia e neve",pioggia:"Pioggia"};
// Quadretti (strumenti/dipinti.py): dipinti antichi con dentro Santarcangelo; foto/quadro-<tempo>-<giorno|notte>.webp e, toccandoli, -grande.webp
const DA={sole:"Dai «Mietitori» di Pieter Bruegel il Vecchio (1565), con il cielo di Canaletto",sole2:"Dai «Mietitori» di Pieter Bruegel il Vecchio (1565), con il cielo di Canaletto",sole0:"Da «Due uomini che contemplano la luna» di Caspar David Friedrich",poco:"Dai «Campi di grano» di Jacob van Ruisdael",poco2:"Dai «Giovani mandriani con le mucche» di Aelbert Cuyp",nubi:"Dalle nuvole di Jacob van Ruisdael e dalla mandria di Salomon van Ruysdael",coperto4:"Dal «Campo arato con villaggio» di Georges Michel",coperto2:"Dai «Campi» di Jacob van Ruisdael",coperto3:"Dal cielo di Jan van Goyen e dalle «Sarchiatrici» di Jules Breton (1868)",nebbia:"Dalla luce di Claude Lorrain e da un prato di Jean-François Millet",pioggia:"Dall'«Ansa del fiume» di Thomas Cole (1836)",tuono:"Dal «Temporale in arrivo» di William Keith",neve:"Dai «Pattinatori a Sloten» di Jan Beerstraten",misto:"Dal «Tiro dell'anguilla» di Salomon van Ruysdael, con il cielo di Jan Beerstraten",sole20:"Dal campo arato di Georges Michel, con il cielo di Canaletto",sole3:"Dalla «Raccolta della legna» di Anton Mauve",sole4:"Dal «Prato bordato di alberi» di Théodore Rousseau, con il cielo di Canaletto",poco3:"Dal campo arato di Georges Michel, con il cielo di Jacob van Ruisdael",nubi2:"Dalle nuvole di Jacob van Ruisdael e dall'albero e il prato di Jean-François Millet",pioggia2:"Dal «Cambio di pascolo» di Anton Mauve, con il cielo di Jan van Goyen",tuono2:"Dal cielo di William Keith e dal campo arato di Georges Michel"};
// il calendario dei quadri; g = mese*100+giorno. Grano maturo e mietitori solo a inizio estate, foglie da aprile a novembre, poi campi arati e alberi spogli
function scene(k,di,g){const foglie=g>=410&&g<=1110,grano=g>=605&&g<=715;return{sole:!di?foglie?["sole","sole2"]:["sole"]:grano?["sole","sole2"]:foglie?["sole4"]:["sole3"],poco:grano?["poco","poco2"]:foglie?["poco2"]:["poco3"],nubi:[foglie?"nubi":"nubi2"],
 coperto:di&&g>=321&&g<=630?["coperto3",foglie?"coperto2":"coperto4"]:[foglie?"coperto2":"coperto4"],pioggia:[foglie?"pioggia":"pioggia2"],tuono:[di&&g>=501&&g<=930?"tuono":"tuono2"]}[k]||[k]}
// j: quante volte quel tempo e' gia' comparso, per alternare i quadri; t = il momento della previsione
function simbolo(k,di,j,t){const Q=scene(k,di,+new Date(t).toLocaleDateString("en-CA",{timeZone:"Europe/Rome"}).slice(5).replace("-","")),w=Q[j%Q.length],s=nodo("button"),q=nodo("img"),f=`foto/quadro-${w}-${di?"giorno":"notte"}`;s.className="qd";s.type="button";s.setAttribute("aria-label",`${PAROLE[k]}, ${di?"di giorno":"di notte"}: guarda il quadro in grande`);q.src=f+".webp";q.alt="";q.width=300;q.height=357;s.append(q);s.onclick=()=>quadro(k,di,f,w);return s}
function quadro(k,di,f,w){const n=`${PAROLE[k]}, ${di?"di giorno":"di notte"}`,z=$("quz");$("qut").textContent=n;$("qud").textContent=`${!di&&DA[w+0]||DA[w]}. Al posto del paesaggio c'è Santarcangelo.`;$("qui").alt=`Dipinto con Santarcangelo: ${n.toLowerCase()}`;z.classList.remove("vic");$("quk").setAttribute("aria-label","Avvicinati al quadro");z.style.backgroundImage=`url(${f}.webp)`;$("qui").src=f+"-grande.webp";$("qua").showModal()}
$("qux").onclick=()=>$("qua").close();$("qua").onclick=e=>{if(e.target===$("qua"))$("qua").close()};
// un tocco avvicina al punto toccato, un altro allontana
$("quk").onclick=e=>{const z=$("quz"),r=z.getBoundingClientRect(),x=e.detail?(e.clientX-r.left)/r.width:.5,y=e.detail?(e.clientY-r.top)/r.height:.5,v=z.classList.toggle("vic");$("quk").setAttribute("aria-label",v?"Allontanati dal quadro":"Avvicinati al quadro");if(v){z.scrollLeft=x*z.scrollWidth-r.width/2;z.scrollTop=y*z.scrollHeight-r.height/2}else z.scrollLeft=z.scrollTop=0};
// Simboli semplici, in alternativa ai dipinti: il bottoncino #pvs li scambia e la scelta resta nel browser
let SEGNI=false;try{SEGNI=localStorage.getItem("icone")==="simboli"}catch{}
for(const[id,...c]of[["gso","#fff6cf","#f0b93f","#c67d1c"],["glu","#fffbe8","#efd996","#c49a4a"],["gnu","#fffef8","#f1e6cc","#c8b48a"],["ggr","#f0ede2","#bdc0b8","#848c8b"]]){const g=el(id==="gso"?"radialGradient":"linearGradient",id==="gso"?{id,cx:.38,cy:.34,r:.75}:{id,x1:.2,y1:0,x2:.45,y2:1});c.forEach((x,i)=>g.append(el("stop",{offset:i/2,"stop-color":x})));$("defs").append(g)}
function segno(k,di){const s=el("svg",{viewBox:"0 0 64 56",class:"sgn","aria-hidden":"true"}),B={stroke:"#5b4526","stroke-width":1.1,"stroke-linejoin":"round","stroke-linecap":"round"},nu=(x,y,z,c)=>{const g=el("g",{transform:`translate(${x} ${y}) scale(${z})`});g.append(el("path",{...B,"stroke-width":1.1/z,d:"M12 34a9 9 0 0 1 2-17.8A14 14 0 0 1 41 13a11 11 0 0 1 9 21z",fill:`url(#${c})`}),el("path",{d:"M18 19.5a9.5 9.5 0 0 1 8-8.5M41 17.5a7 7 0 0 1 6 4",fill:"none",stroke:"#fffdf2","stroke-width":1.5/z,"stroke-linecap":"round",opacity:.85}));return g};
 const astro=(x,y,r)=>{if(!di){s.append(el("path",{...B,d:`M${x+r*.35} ${y-r}a${r} ${r} 0 1 0 ${r*.75} ${r*1.35}a${r*.85} ${r*.85} 0 0 1 ${-r*.75} ${-r*1.35}z`,fill:"url(#glu)"}));return}for(let i=0;i<16;i++){const l=r+(i%2?r*.55:r*.95),w=i%2?1.3:2.1;s.append(el("path",{...B,"stroke-width":.7,d:`M${-w} ${-r-1.5}L0 ${-l-1.5}L${w} ${-r-1.5}z`,transform:`translate(${x} ${y}) rotate(${i*22.5})`,fill:"#e0a02f"}))}s.append(el("circle",{...B,cx:x,cy:y,r,fill:"url(#gso)"}))};
 if(k==="sole")astro(32,28,di?13:17);else if(k==="poco"){astro(40,19,di?9:12);s.append(nu(4,17,.88,"gnu"))}else if(k==="nubi"){astro(46,15,di?7:9);s.append(nu(16,5,.75,"ggr"),nu(2,14,1,"gnu"))}
 else if(k==="nebbia"){for(let i=0;i<5;i++)s.append(el("path",{d:`M${10+(i%2)*6} ${12+i*8}q8 -5 16 0t16 0t${8-(i%2)*4} 0`,fill:"none",stroke:i%2?"#a3aca9":"#6f7f82","stroke-width":3.2,"stroke-linecap":"round"}))}
 else{const c=k==="coperto";s.append(nu(16,c?6:0,.72,"ggr"),nu(4,c?10:4,1,c?"gnu":"ggr"));const g=x=>el("path",{d:`M${x} 41.5q-4.2 5.6 -1.6 8.2a2.9 2.9 0 0 0 4.3 -2.3q0-2.4-2.7-5.9z`,fill:"#3f8d95",stroke:"#1c5358","stroke-width":.8}),f=x=>{const q=el("g",{transform:`translate(${x} 47.5)`,stroke:"#2f6d99","stroke-width":1.5,"stroke-linecap":"round"});for(const a of[0,60,120])q.append(el("path",{d:"M-4.2 0H4.2",transform:`rotate(${a})`}));return q};
  if(k==="pioggia")s.append(g(20),g(33),g(46));if(k==="neve")s.append(f(18),f(32),f(46));if(k==="misto")s.append(g(20),f(32),g(46));if(k==="tuono")s.append(g(17),el("path",{...B,d:"M35 33l-9 12h6.5l-3.5 10 12-14.5h-7l5.5-7.5z",fill:"url(#gso)"}),g(50))}
 return s}
$("pvs").onclick=()=>{SEGNI=!SEGNI;try{localStorage.setItem("icone",SEGNI?"simboli":"dipinti")}catch{}previsioni()};
function previsioni(q){if(q){if(!Array.isArray(q.ore)||PREV?.t>=q.t)return;PREV=q}
 const n=Date.now(),oggi=dataIt(n);let u=n;while(dataIt(u)===oggi)u+=36e5;const doma=dataIt(u),giorno=o=>dataIt(o.t-1);
 const L=(PREV?.ore||[]).filter(o=>o&&[o.t,o.temp].every(Number.isFinite)&&PAROLE[o.tipo]&&o.t>n&&(giorno(o)===oggi||giorno(o)===doma));$("prev").hidden=L.length<4;if(L.length<4)return;
 const D=(PREV.giorni||[]).find(q=>dataIt(Date.parse(q.d+"T12:00Z"))===doma);$("dom").hidden=!D;
 if(D){const v=(t,x)=>{const e=nodo("span",t);e.append(nodo("b",x));return e};$("dom").replaceChildren(nodo("strong","Domani, "+new Date(D.d+"T12:00Z").toLocaleDateString("it-IT",{weekday:"long",day:"numeric",month:"long",timeZone:"Europe/Rome"})),v("Minima",f1(D.min,0)+"°"),v("Massima",f1(D.max,0)+"°"),v("Pioggia",f1(D.prob,0)+"%"))}
 const x=$("pv").scrollLeft,V={};
 $("pv").replaceChildren(...L.map(o=>{const d=nodo("li"),k=o.tipo,mm=Number.isFinite(o.mm)?o.mm:0,nv=k==="neve"||k==="misto"&&o.neve>.5,t=nodo("h3",`${+oraIt(o.t).slice(0,2)||24}:00`);t.append(nodo("small",giorno(o)===oggi?"oggi":"domani"));const y=k+!!o.di;V[y]=(V[y]??-1)+1;const s=SEGNI?segno(k,o.di):simbolo(k,o.di,V[y],o.t-1);
  d.append(t,s,nodo("b",f1(o.temp,0)+"°"),nodo("span",PAROLE[k]),nodo("span",mm>=.3?`${nv?"neve, ":""}${f1(mm,mm<10?1:0)} mm${nv?" d'acqua":""}`:o.prob>=15?"forse qualche goccia":"niente pioggia"),nodo("span",`probabilità ${f1(o.prob||0,0)}%`),nodo("span",`vento ${f1(o.vento||0,0)} km/h`));return d}));
 $("pv").scrollLeft=x;frecce();
 {const b=$("pvs"),i=SEGNI?nodo("i"):segno("sole",true);b.replaceChildren(i,nodo("span",SEGNI?"Dipinti":"Simboli"));b.setAttribute("aria-label",SEGNI?"Dipinti: torna ai quadretti":"Simboli: mostra icone semplici al posto dei quadretti")}
 $("pvn").textContent=`Ultimo aggiornamento ${quandoL(PREV.t)}. Modelli: ${PREV.modelli||"Open-Meteo"}.`;
 $("pvt").textContent=`Le previsioni si aggiornano ogni 12 ore. Sono la media di cinque modelli, corretta per il centro del paese: ICON-2I (Italia), ICON-EU (Germania), AROME (Francia), IFS e AIFS (centro europeo, il secondo con intelligenza artificiale). Dati di Open-Meteo.\nLa temperatura è quella dell'ora indicata; cielo e pioggia riguardano le tre ore prima.\nPer domani, minima e massima valgono per tutta la giornata; la percentuale è la probabilità che cadano almeno 0,5 mm di pioggia.\nIn un anno di prove, le temperature previste il giorno prima hanno sbagliato in media di ${f1(PREV.err||.9)}°.${SEGNI?"":"\nTocca un quadretto per vederlo in grande: sono montaggi di dipinti antichi del Metropolitan Museum di New York, scelti secondo la stagione."}`}
const frecce=()=>{const p=$("pv"),m=p.scrollWidth-p.clientWidth;$("pvi").disabled=p.scrollLeft<4;$("pva").disabled=p.scrollLeft>m-4};
$("pv").onscroll=frecce;addEventListener("resize",frecce);for(const[b,v]of[["pvi",-1],["pva",1]])$(b).onclick=()=>$("pv").scrollBy({left:v*$("pv").clientWidth*.8,behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"});
addEventListener("keydown",e=>{if(e.key==="Escape"&&document.activeElement?.classList.contains("as"))document.activeElement.blur()});
setInterval(()=>{if(pagina!=="oggi"||document.hidden)return;previsioni();if(ora&&esplora==null&&passato==null&&!$("ter").matches(":active"))mostraOra()},3e5);

// contatti: ognuno scrive nel proprio documento, che leggono solo lui e chi gestisce la pagina
let DB=null,CHIAVE="";
$("cm").oninput=()=>$("cn").textContent=`${$("cm").value.length} caratteri su 300`;
$("cf").onsubmit=async e=>{e.preventDefault();const m=$("ce").value.trim(),t=$("cm").value.trim(),dice=(x,k)=>{$("cs").textContent=x;$("cs").dataset.k=k};if(!$("ce").validity.valid||!m){$("ce").focus();return dice("Controlla l'indirizzo email: serve per risponderti.","no")}if(!t){$("cm").focus();return dice("Scrivi il messaggio prima di inviare.","no")}
 $("ci").disabled=true;dice("Invio in corso…","");if(CHIAVE){try{const r=await fetch("https://api.web3forms.com/submit",{method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json"},body:JSON.stringify({access_key:CHIAVE,subject:"Messaggio dal sito del clima di Santarcangelo",email:m.slice(0,120),message:t.slice(0,300),botcheck:$("cb").checked})});if(!r.ok||!(await r.json()).success)throw 0;$("cf").reset();$("cm").oninput();dice("Messaggio inviato. Grazie.","si")}catch{dice("Il messaggio non è partito. Riprova più tardi: il testo è ancora nel riquadro.","no")}$("ci").disabled=false;return}try{const io=await(await window.claude?.use("user"))?.id();if(!DB||!io)throw 0;const d=DB.collection("messaggi").doc(io),s=await d.get(),v=s.exists&&Array.isArray(s.data().lista)?s.data().lista:[];await d.set({lista:[...v,{t:Date.now(),email:m.slice(0,120),testo:t.slice(0,300)}].slice(-40)});$("cf").reset();$("cm").oninput();dice("Messaggio inviato. Grazie.","si")}catch{dice("Il messaggio non è partito: per ora può scrivere solo chi ha il permesso di collaborare alla pagina. Il testo è ancora nel riquadro.","no")}$("ci").disabled=false};
function posta(L){L=L.filter(q=>Number.isFinite(q?.t)&&typeof q.testo==="string").sort((a,b)=>b.t-a.t);$("pos").hidden=!L.length;$("pol").replaceChildren(...L.slice(0,50).map(q=>{const d=nodo("li");d.append(nodo("b",String(q.email||"")),nodo("small",`${dataIt(q.t)} alle ${oraIt(q.t)}`),nodo("span",q.testo));return d}))}

scena.apri(document.querySelector(".foto"),()=>{$("fr").src="foto/santarcangelo.jpg"});luce(Date.now());
(async()=>{
 try{const db=await window.claude?.use("db");DB=db;db?.collection("adesso").onSnapshot(s=>s.docs.forEach(d=>d.id==="previsioni"?previsioni(d.data()):adesso(d.data())),()=>{});db?.collection("messaggi").limit(200).onSnapshot(s=>posta(s.docs.flatMap(d=>Array.isArray(d.data().lista)?d.data().lista:[])),()=>{});db?.collection("giorni").limit(1000).onSnapshot(s=>recenti(s.docs.map(d=>d.data())),()=>{})}catch{}
 if(document.documentElement.dataset.sito!=="pubblico")return;
 // sito pubblico: niente database, i dati freschi sono file riscritti ogni 10 minuti
 const prendi=async f=>{try{const r=await fetch(`${f}?${Math.floor(Date.now()/3e5)}`);return r.ok?await r.json():null}catch{return null}};
 let visti="";const giro=async()=>{if(document.hidden)return;const[c,p,g]=await Promise.all(["adesso","previsioni","giorni"].map(k=>prendi(`dati/${k}.json`)));if(Array.isArray(c))c.forEach(adesso);if(p)previsioni(p);const n=JSON.stringify(g);if(Array.isArray(g)&&n!==visti){visti=n;recenti(g)}};
 giro();setInterval(giro,3e5);document.addEventListener("visibilitychange",giro);
 CHIAVE=(await prendi("contatti.json"))?.chiave||"";document.querySelector('nav a[href="#contatti"]').hidden=!CHIAVE;if(!CHIAVE){$("cf").hidden=true;$("cs2").hidden=false}})();
setInterval(()=>{if(pagina==="oggi"&&esplora==null&&passato==null)mostraOra()},6e4);
const PE=null;
function confronto(){}
function estremi(){
 for(const[id,v,d]of[["rx","tmax","ritorno"],["rn","tmin","ritorno"],["ox","tmax","ritorno_opposti"],["on","tmin","ritorno_opposti"]]){const R=C[d][v],q=(c,n)=>{const r=R.find(t=>t.clima===c&&t.anni_ritorno===n);return[f1(r.livello)+" °C",`tra ${f1(r.basso)} e ${f1(r.alto)}`]};tabella($(id),["Una volta ogni","Clima 1961-1990","Clima degli ultimi 10 anni"],[2,10,50,100].map(n=>[n+" anni",q("1961-1990",n),q("ultimi 10 anni",n)]))}
 const F=(id,k,s,u,lo,hi)=>{tabella($(id),["Giorno","Stima",k==="p"?"8 volte su 10":"9 volte su 10"],[...G].sort((a,b)=>s*(b[k]-a[k])).slice(0,8).map(r=>[giornoIt(r.d),f1(r[k])+" "+u,(k==="p"?hi(r)-lo(r)<.15:mis(r))?"misurata":`tra ${f1(lo(r))} e ${f1(hi(r))}`]))};
 F("px","x",1,"°C",r=>r.x-Z*r.sx,r=>r.x+Z*r.sx);F("pn","n",-1,"°C",r=>r.n-Z*r.sn,r=>r.n+Z*r.sn);F("qx","x",-1,"°C",r=>r.x-Z*r.sx,r=>r.x+Z*r.sx);F("qn","n",1,"°C",r=>r.n-Z*r.sn,r=>r.n+Z*r.sn);F("pp","p",1,"mm",r=>r.pl,r=>r.ph);
}
function freddo(){
 const F=C.freddo,N={rimini:"Rimini città",cesena:"Cesena",cesenatico:"Cesenatico",forli:"Forlì città",novafeltria:"Novafeltria",rimini_ap:"Aeroporto di Rimini",cervia_ap:"Aeroporto di Cervia",forli_ap:"Aeroporto di Forlì"},R=F.giorni.map(d=>G[idx.get(d)]);
 tabella($("tf"),["Minime, °C",...F.giorni.map(d=>+d.slice(8)+" gen")],[["Stima, centro",...R.map(r=>[f1(r.n),`tra ${f1(r.n-Z*r.sn)} e ${f1(r.n+Z*r.sn)}`])],...Object.keys(N).map(k=>[N[k],...F.stazioni[k].map(v=>f1(v))])]);
 const r=R[F.giorni.indexOf("1985-01-12")];$("gx").textContent=`All'aeroporto di Rimini si arrivò a −17 °C, a quello di Forlì a −19. Nelle altre stazioni vicine, in quelle notti, le minime furono fra −9 e −16. In centro, nella notte del 12 gennaio, stimiamo ${f1(r.n)} °C. Gli aeroporti sono in aperta pianura, dove con neve e cielo sereno l'aria gelida ristagna. Nelle campagne intorno a Santarcangelo può aver fatto quasi altrettanto freddo, ma non ci sono misure pubbliche.`}
// record: un gruppo alla volta, scelto con le icone
let gruppo="mesi";
function quali(k){gruppo=k;document.querySelectorAll('main[data-v="record"] [data-r]').forEach(e=>e.tagName==="BUTTON"?e.setAttribute("aria-pressed",e.dataset.r===k):e.hidden=e.dataset.r!==k);tip();({mesi,anno(){estremi();freddo()},opposti(){estremi();serie("opp_tmax","sb");serie("opp_tmin","sc");legenda("ol","opp_tmax")}})[k]()}
$("ri").onclick=e=>{const b=e.target.closest("button");if(b&&pronta())quali(b.dataset.r)};
// pagine: una alla volta, scelte dal # dell'indirizzo; una data apre l'archivio
const PAGINE={oggi:()=>{if(C)casa()},archivio:()=>{mappa();giorno(sel,false)},climi:()=>{trentenni();mensile();confronto()},tendenze:annuale,record:()=>quali(gruppo),pioggia:acqua,contatti:()=>{}};let pagina="oggi";
const pronta=()=>G.length>0;
function tutto(){if(pronta())$("fi").textContent=giornoIt(G.at(-1).d);if(pagina==="oggi"||pronta())PAGINE[pagina]()}
function vai(su=true){
 const h=location.hash.slice(1),d=/^\d{4}-\d\d-\d\d$/.test(h);pagina=d?"archivio":PAGINE[h]?h:"oggi";if(d&&idx.has(h))sel=h;
 document.querySelectorAll("main").forEach(m=>m.hidden=m.dataset.v!==pagina);document.querySelectorAll("nav a").forEach(a=>a.hash==="#"+pagina?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current"));
 {const a=document.querySelector("nav a[aria-current]"),b=a.parentNode;b.scrollLeft=a.offsetLeft-(b.clientWidth-a.offsetWidth)/2}
 tip();tutto();if(d)$("giorno").scrollIntoView();else if(su)scrollTo(0,0);
}

// prima pagina
// temperatura apparente di Steadman, versione all'ombra: vento in m/s, umidità in %
const percepita=q=>[q.temp,q.umid,q.vento].every(Number.isFinite)?q.temp+.33*q.umid/100*6.105*Math.exp(17.27*q.temp/(237.7+q.temp))-.7*q.vento/3.6-4:null;
function casa(){
 const A=C.annuale,T=C.trentenni,u=T.at(-1),v=T.find(r=>r.periodo==="1961-1990"),k=u.koppen;
 $("hd").textContent=f1(u.d_media[1])+" °C";$("hs").textContent=`È la differenza fra la media ${u.periodo} e quella 1961-1990. Con il margine di errore, sta fra ${f1(u.d_media[0])} e ${f1(u.d_media[2])} °C. Ogni striscia è un anno: blu se è stato più freddo del 1961-1990, gialla o rossa se è stato più caldo.`;
 const c=$("stri"),w=c.clientWidth,h=c.clientHeight,d=Math.min(2,devicePixelRatio||1),n=A.media.length;c.width=w*d;c.height=h*d;const g=c.getContext("2d"),s=stops("an");
 A.media.forEach((q,i)=>{const z=q[1]-v.media[1];g.fillStyle=`rgb(${colore(s,.45+z/(z>0?5.2:4))})`;g.fillRect(Math.floor(i*c.width/n),0,Math.ceil(c.width/n)+1,c.height);const x=i*c.width/n,p=c.width/n,o=g.createLinearGradient(x,0,x+p,0);o.addColorStop(0,"#0005");o.addColorStop(.3,"#fff4");o.addColorStop(.6,"#fff0");o.addColorStop(1,"#0004");g.fillStyle=o;g.fillRect(x,0,p,c.height)});
 c.onpointermove=e=>{const i=cl(Math.floor((e.clientX-c.getBoundingClientRect().left)/w*n),0,n-1);tip(e,`${A.anno[i]}\n${f1(A.media[i][1])} °C, ${seg(A.media[i][1]-v.media[1])} dal 1961-1990`)};c.onpointerleave=()=>tip();
 $("sty").replaceChildren(...[0,20,40,60,n-1].map(i=>nodo("span",A.anno[i])));
 const p=(t,k,m,x,er="erano")=>{const e=nodo("div"),i=nodo("div",`in passato ${er} ${f1(v[k][1],m)}${x}`),a=nodo("button","*"),z=nodo("p","Rispetto al periodo 1961-1990");i.className="qn";a.className="as";a.type="button";a.setAttribute("aria-label","Quale passato");z.className="nt";z.id="z"+k;z.setAttribute("role","tooltip");a.setAttribute("aria-describedby",z.id);i.append(a,z);e.append(nodo("b",`${f1(u[k][1],m)}${x}`),nodo("span",t),i);return e};
 $("pd").replaceChildren(p("temperatura media","media",1," °C","era"),p("notti tropicali l'anno (almeno 20 °C)","notti20",0,""),p("giorni l'anno da 30 °C in su","g30",0,""),p("giorni di gelo l'anno","gelo",0,""),p("pioggia l'anno","pioggia",0," mm"));
 $("tipo").textContent=`Il clima è temperato, con estati calde e piogge tutto l'anno, più abbondanti in autunno. La temperatura media è di ${f1(k.freddo)} °C a gennaio e di ${f1(k.caldo)} °C a luglio. Il mare è a poco meno di 8 chilometri in linea d'aria.`;
 const pari=v.koppen.sigla===k.sigla;$("ks").textContent=k.sigla;$("kt").textContent=pari?"La sigla è la stessa del 1961-1990, ma per poco":`La sigla è cambiata: nel 1961-1990 era ${v.koppen.sigla}`;
 $("kp").textContent=pari?`Nella classificazione di Köppen, Cfa indica un clima temperato con estati calde e piogge in ogni stagione. Santarcangelo però si avvicina al clima mediterraneo (Csa), che ha estati secche. A luglio cadevano in media ${v.koppen.secco} mm di pioggia, ora ${k.secco}: sotto i ${Math.min(40,k.terzo)} la sigla cambierebbe.`:"";
 $("kr").textContent=v.koppen.trewartha==="Do"&&k.trewartha==="C"?`Nella classificazione di Trewartha, invece, il clima è già cambiato: da temperato oceanico a subtropicale umido. Il passaggio avviene quando almeno 8 mesi hanno una media di 10 °C o più: erano ${v.koppen.mesi10}, ora sono ${k.mesi10}.`:"";
 {const[s,w,h]=svg("kg"),x0=30,M=84,l=(w-x0)/T.length,y=v=>12+(M-v)/M*(h-62);assi(s,x0,w,y,[0,20,40,60]);
 T.forEach((r,i)=>{const q=r.koppen,x=x0+i*l+l*.16,L=l*.68,e=L*.16,z=q.secco,y0=y(0),c=z<40?"pom":"rain",gr=(a,o={})=>s.append(el("ellipse",{cx:x+L/2,rx:L/2,ry:e,...a,...o}));
  // pluviometro di vetro: cilindro, acqua e menisco
  gr({cy:y0,fill:`url(#c-${c})`});s.append(el("rect",{x,y:y(z),width:L,height:y0-y(z),fill:`url(#c-${c})`}));gr({cy:y(z),fill:`color-mix(in srgb,var(--${c}),#fff 38%)`});
  s.append(el("path",{d:`M${x} ${y(M-3)}V${y0}A${L/2} ${e} 0 0 0 ${x+L} ${y0}V${y(M-3)}`,fill:"url(#vetro)",stroke:"#7d8f88","stroke-width":1.2}));gr({cy:y(M-3),fill:"#ffffff55",stroke:"#7d8f88","stroke-width":1.4});
  const t=el("text",{x:x+L/2,y:y0-9,"text-anchor":"middle"},f1(z,0));t.style.cssText="font-weight:700;font-size:16px;fill:#fbf3dd";s.append(t,el("line",{x1:x-l*.1,x2:x+L+l*.1,y1:y(q.terzo),y2:y(q.terzo),stroke:"var(--ink)","stroke-width":3}));
  const[a,b]=r.periodo.split("-");s.append(el("text",{x:x+L/2,y:h-20,"text-anchor":"middle"},a),el("text",{x:x+L/2,y:h-4,"text-anchor":"middle"},w<420?"’"+b.slice(2):b))});
 s.append(el("line",{x1:x0,x2:w,y1:y(40),y2:y(40),stroke:"var(--pom)","stroke-width":2.5,"stroke-dasharray":"7 4"}));
 zone(s,T.length,i=>x0+i*l,l,h,i=>`${T[i].periodo}\nluglio: ${T[i].koppen.secco} mm\nprima soglia: 40 mm\nseconda soglia: ${T[i].koppen.terzo} mm`)}
 $("fi").textContent=giornoIt(G.length?G.at(-1).d:C.fine);mostraOra();
}

async function testo(u,avanti){const r=await fetch(u);if(!r.ok)throw Error(u);if(!r.body)return r.text();const l=r.body.getReader(),p=[];let n=0;for(;;){const{done,value}=await l.read();if(done)break;p.push(value);n+=value.length;avanti(n)}return new Blob(p).text()}
addEventListener("hashchange",()=>vai());vai(false);
(async()=>{
 try{
  const[c,q,g]=await Promise.all([fetch("clima.json").then(r=>r.json()).then(c=>{C=c;tutto();return c}),fetch("siccita.json").then(r=>r.json()),testo("giorni.csv",n=>$("car").textContent=`Caricamento dei dati: ${f1(n/1e6)} MB`)]);C=c;Q=q;
  const R=g.trim().split("\n"),H=R[0].trim().split(",");G=R.slice(1).map(l=>{const q=l.trim().split(","),o={};H.forEach((k,i)=>o[k]=k==="d"||k==="f"||k==="o"?q[i]||"":+q[i]);o.y=+o.d.slice(0,4);o.j=doy(o.d);return o});G.forEach((r,i)=>idx.set(r.d,i));NY=G.at(-1).y-Y0+1;
 }catch(e){$("car").textContent="Non riesco a caricare i dati. Ricarica la pagina per riprovare.";return}
 $("car").remove();$("mm").replaceChildren(...MB.map(m=>nodo("span",innerWidth<500?m[0].toUpperCase():m)));
 const ul=C.trentenni.at(-1);norma();
 for(const k in VISTE){const b=nodo("button",VISTE[k][0]);b.setAttribute("aria-pressed",k===vista);b.onclick=()=>{vista=k;[...$("mv").children].forEach(q=>q.setAttribute("aria-pressed",q===b));mappa()};$("mv").append(b)}
 const m=$("mappa");m.onpointermove=e=>{const r=daMappa(e);tip(e,r&&`${giornoIt(r.d)}\n${f1(r.n)} / ${f1(r.x)} °C\n${r.p==null?"pioggia non ancora disponibile":f1(r.p)+" mm"}`)};m.onpointerleave=()=>tip();m.onclick=e=>{const r=daMappa(e);tip();if(r){giorno(r.d);$("giorno").scrollIntoView({behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"})}};
 $("gd").max=G.at(-1).d;$("gd").onchange=e=>giorno(e.target.value);$("gp").onclick=()=>giorno(piu(sel,-1));$("gn").onclick=()=>giorno(piu(sel,1));const sposta=n=>()=>{let d=(+sel.slice(0,4)+n)+sel.slice(4);if(!idx.has(d))d=d.replace("-02-29","-02-28");giorno(d)};$("ay").onclick=sposta(-1);$("an").onclick=sposta(1);
 $("cp").onclick=async()=>{const r=G[idx.get(sel)],[H,vere]=await oreDi(r),o=(H||[]).map(v=>+v.toFixed(1)),t=`data;minima;massima;media;pioggia_mm;errore_minima;errore_massima\n${r.d};${r.n};${r.x};${r.m.toFixed(1)};${r.p??""};${r.sn};${r.sx}\n\nora_solare;media;errore\n`+o.map((v,i)=>`${i};${v};${vere?0:sdOra(r,i,v).toFixed(2)}`).join("\n");try{await navigator.clipboard.writeText(t);$("cp").textContent="Copiato"}catch{$("cp").textContent="Copia non riuscita"}setTimeout(()=>$("cp").textContent="Copia i dati del giorno",1800)};
 for(const i of["ta","tb"])C.trentenni.forEach(r=>$(i).append(new Option(r.periodo,r.periodo)));$("ta").value="1961-1990";$("tb").value=ul.periodo;$("ta").onchange=$("tb").onchange=mensile;
 for(const k in IND)$("me").append(new Option(IND[k][0],k));$("me").onchange=annuale;
 MB.forEach((m,i)=>{const b=nodo("button",m);b.onclick=()=>{meseR=i;mesi()};$("rb").append(b)});
 $("sk").onchange=acqua;for(const k of Object.keys(Q.settimane).sort())$("wk").append(new Option(k,k));$("wk").onchange=settimane;
 sel=G.at(-1).d;if(attesaR)recenti(attesaR);vai(false);
 let lw=innerWidth;const ro=new ResizeObserver(()=>{const n=document.body.clientWidth;if(n>=280&&n!==lw){lw=n;tutto()}});ro.observe(document.body);
})();
}
