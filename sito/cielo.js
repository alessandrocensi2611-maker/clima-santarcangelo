// La foto a strati: il paese ritagliato (foto/terra.webp) davanti a un cielo disegnato secondo il tempo e l'altezza del sole.
// foto/mappe.png dice dove sono finestre e lampioni e quanto e' lontano ogni punto (nebbia); foto/neve.webp e' il paese imbiancato, letto solo quando nevica.
const scena=(()=>{
const V="attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}",F=`
precision highp float;
uniform vec2 R;uniform vec3 M;uniform float T,h,nubi,mm,neve,vis,nebbia,vento,lampo,lampoX,accese,css,manto;uniform vec2 S;
uniform sampler2D terra,mappe,rum,bianca;
float n(vec2 u){return texture2D(rum,u).r;}
float H(float x){return fract(sin(x*127.1)*43758.5453);}
float fb(vec2 u){return n(u)*.62+n(u*2.7+.31)*.26+n(u*6.9+.77)*.12;}
void main(){
 vec2 f=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y),p=(f-M.xy)/M.z;
 float giorno=smoothstep(-.12,.16,h),buio=1.-smoothstep(-.14,.05,h),tram=exp(-pow((h-.015)/.1,2.)),cop=smoothstep(.55,1.,nubi),pio=smoothstep(0.,6.,mm),cupo=max(pio*(1.-neve)*.55,lampoX>=0.?.8:0.);
 // cielo
 float e=clamp((1045.-p.y)/900.,0.,1.);
 vec3 su=mix(vec3(.035,.065,.165),vec3(.17,.41,.66),giorno),giu=mix(vec3(.15,.20,.34),vec3(.70,.84,.90),giorno);
 su=mix(su,vec3(.24,.27,.47),tram*.6);giu=mix(giu,vec3(.98,.60,.33),tram*.85*(1.-cop*.75));
 vec3 c=mix(giu,su,pow(e,.62));
 float ds=distance(p,S);
 c+=giorno*(1.-cop)*(vec3(1.,.82,.5)*.35*exp(-ds/170.)+vec3(1.,.93,.72)*(smoothstep(24.,15.,ds)+.5*exp(-ds/42.)));
 if(buio>.01){float la=11.*css;vec2 q=floor(f/la);float s=H(q.x*1.7+q.y*9.13),gr=H(s*77.);c+=buio*(1.-tram*.6)*step(.955,s)*smoothstep((.75+gr*.75)*css,.2,distance(f,(q+.2+.6*vec2(H(s*31.),H(s*53.)))*la))*(.35+.65*gr)*smoothstep(.03,.3,e)*(.85+.15*sin(T*1.5+s*900.));}
 // nuvole: uno strato visto in prospettiva
 float v=1./(e*2.6+.17);vec2 u=vec2((p.x-960.)/1500.*v,v*.62)*.42+vec2(T*(.0004+vento*.00005),T*.0001);
 float w=fb(u)+(n(u*.37+.5)-.5)*.35,so=mix(.80,-.12,pow(nubi,1.05)),d=nubi<.03?0.:smoothstep(so,so+.20,w),o=fb(u+vec2(.012,-.02));
 vec3 nc=mix(vec3(.70,.74,.79),vec3(.98,.97,.94),clamp(.55+(w-o)*4.+(so-w)*.9,0.,1.));
 nc=mix(nc,mix(vec3(.62,.66,.70)*(.80+w*.42),vec3(.735,.76,.785)*(.90+w*.18),neve),cop)*mix(1.,.55,cupo);
 vec3 nn=vec3(.15,.17,.235)*(.5+w)+vec3(.13,.08,.04)*cop*pow(1.-e,2.);
 nc=mix(nn,nc,giorno);nc=mix(nc,nc*vec3(1.25,.82,.62)+vec3(.12,.03,0.),tram*(1.-cop*.7));
 c=mix(c,nc,d*mix(.92,1.,cop));
 // fulmine: bagliore fra le nuvole e una saetta
 if(lampo>.001){float x=lampoX+(n(vec2(p.y*.0021,lampoX*.01))-.5)*190.+(n(vec2(p.y*.013,lampoX*.03))-.5)*34.,l=abs(p.x-x);c+=lampo*vec3(.60,.64,.80)*(.28+.6*exp(-l/260.));c+=lampo*lampo*vec3(1.,.97,1.)*(smoothstep(2.4,.5,l)+.35*exp(-l/9.))*smoothstep(560.,700.,p.y);}
 float dist=30000.,lontano=0.;vec3 luci=vec3(0.);
 // paese
 float y=(p.y-820.)/402.;
 if(y>0.){
  vec2 q=vec2(p.x/1920.,min(y,.999));vec4 t=texture2D(terra,q),k=texture2D(mappe,vec2(q.x,q.y*.498)),g=texture2D(mappe,vec2(q.x,.501+q.y*.498));
  vec3 a=t.rgb;float L=dot(a,vec3(.3,.59,.11));
  a=mix(vec3(L)*vec3(1.06,1.,.9),a,.80);                                  // tinta appena antica
  a=mix(a,mix(vec3(L),a,.62)*.80+.045,cop);                              // sotto le nuvole: niente ombre nette
  if(manto>0.)a=mix(a,texture2D(bianca,q).rgb,manto*neve*smoothstep(0.,.3,mm));
  a*=mix(1.,.62,cupo);
  vec3 lu=mix(mix(vec3(.19,.235,.38),vec3(.25,.28,.35),neve),vec3(1.),giorno);lu=mix(lu,vec3(1.02,.70,.50)*.82,tram*(1.-cop*.6)*(1.-buio*.6));
  a=a*lu+a*lampo*.55;
  c=mix(c,a,t.a);
  lontano=step(.5,g.g);dist=mix(30000.,g.g>.5?14000.:60.+g.r*g.r*2700.,t.a);
  float ac=k.r*step(k.g,accese)*step(.012,k.r);
  luci=(mix(vec3(1.,.66,.27),vec3(1.,.85,.56),fract(k.g*7.3))*ac*1.05+vec3(1.,.60,.27)*k.b*.9)*max(buio,cupo*.35);
 }
 // foschia, pioggia lontana e nebbia
 float ve=nebbia>.5?1050.+vis:mm>0.?min(vis,mix(9000.,2600.,pio)):vis,on=.8+.45*fb(vec2(p.x/2600.+T*.0012,p.y/700.-T*.0003)),fo=ve>=9500.?0.:1.-exp(-(nebbia>.5?2.5:1.3)*min(dist,nebbia>.5?3200.:16000.)/ve*on);
 if(nebbia<.5)fo*=smoothstep(9500.,5000.,ve)*smoothstep(1.1,.0,e*1.6);
 vec3 fc=mix(vec3(.14,.155,.195)+vec3(.17,.105,.05)*exp(-pow((p.x-480.)/620.,2.)-pow((p.y-1040.)/260.,2.)),mix(vec3(.80,.83,.84),vec3(.60,.64,.67),cupo),giorno);
 fc=mix(fc,vec3(.86,.70,.58),tram*.45*(1.-buio*.7));
 c=mix(c,fc,clamp(fo,0.,1.));
 c+=luci*mix(1.,mix(.62,0.,lontano),clamp(fo,0.,1.));
 // pioggia e neve davanti a tutto
 if(mm>0.){vec2 z=f/css;float lum=mix(.30,.62,giorno);
  if(neve<.5){for(int i=0;i<3;i++){float j=float(i),la=5.+j*4.5,al=46.+j*34.;vec2 r=vec2(z.x+z.y*(.05+vento*.006),z.y);float co=floor(r.x/la),ca=H(co+j*57.),yy=r.y/al-T*(5.2-j*.5)-ca*9.,id=floor(yy);float on2=step(H(co*3.1+id*7.7+j),.10+.42*pio+.10*step(.4,mm));
   c+=on2*lum*(.11+.07*j)*smoothstep(.75,.0,abs(fract(r.x/la)-.5)*la)*smoothstep(0.,.75,fract(yy))*smoothstep(1.,.93,fract(yy));}}
  else for(int i=0;i<6;i++){float j=float(i),la=9.+j*j*3.4+j*5.,ra=.55+j*.42+j*j*.055,so=.35+j*.16;vec2 r=z+vec2(sin(T*(.35+j*.05)+z.y*.009+j*2.)*(3.+j*3.)-T*vento*(.8+j*.55),-T*(13.+j*15.)),id=floor(r/la);
   float a=H(id.x*1.3+id.y*17.7+j*5.);if(a<.34+.36*pio){float b=H(a*733.+j),k=ra*(.65+.6*b);vec2 o=(vec2(H(a*91.),H(a*37.))-.5)*max(0.,1.-2.6*k/la)+.5,v=(fract(r/la)-o)*la;v=vec2(v.x*.94+v.y*.34,v.y*.80-v.x*.28);
    c=mix(c,vec3(mix(.50,.975,giorno))+luci*.2,(.80-j*.075)*(.6+.4*b)*smoothstep(k*(1.+so),k*(1.-so*.9),length(v)));}}}
 gl_FragColor=vec4(c+(H(f.x*.71+f.y*13.3)-.5)*.012,1.);
}`;
let gl=null,U={},cv,dove,ferma=null,vivo=null,t0=0,ult=0,giro=0,visto=true,lento=0,scala=1,prox=0,colpo=-1e4,colpoX=-1,pronta=false,inverno=0,manto=0;
const calma=matchMedia("(prefers-reduced-motion:reduce)"),CH=["h","nubi","mm","neve","vis","nebbia","vento","accese","sx","sy"];
function rumore(){ // rumore morbido che si ripete senza giunte
 const N=256,o=new Float32Array(N*N);let s=11;const c=()=>(s=(s*16807)%2147483647)/2147483647;
 for(let p=8,a=1;p<=128;p*=2,a*=.5){const g=Float32Array.from({length:p*p},c);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const X=x*p/N,Y=y*p/N,i=X|0,j=Y|0,l=q=>q*q*(3-2*q),u=l(X-i),v=l(Y-j),i1=(i+1)%p,j1=(j+1)%p;o[y*N+x]+=a*((g[j*p+i]*(1-u)+g[j*p+i1]*u)*(1-v)+(g[j1*p+i]*(1-u)+g[j1*p+i1]*u)*v)}}
 let a=1/0,b=-1/0;for(const q of o){if(q<a)a=q;if(q>b)b=q}return Uint8Array.from(o,q=>(q-a)/(b-a)*255)}
const carica=u=>new Promise((s,n)=>{const i=new Image;i.onload=()=>s(i);i.onerror=n;i.src=u});
function trama(k,i,dati){const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);if(dati instanceof Uint8Array)gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,256,256,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,dati);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,dati);
 const w=dati instanceof Uint8Array?gl.REPEAT:gl.CLAMP_TO_EDGE;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,w);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,w);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.uniform1i(U[k],i)}
function misura(){const r=dove.getBoundingClientRect();if(!r.width)return false;const d=Math.min(devicePixelRatio||1,2)*scala,w=Math.round(r.width*d),h=Math.round(r.height*d);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}gl.viewport(0,0,w,h);const s=Math.max(w/1920,h/1222);gl.uniform2f(U.R,w,h);gl.uniform3f(U.M,(w-1920*s)*.12,h-1222*s,s);gl.uniform1f(U.css,d);return true}
function disegna(t){if(!vivo||!misura())return;
 if(ferma.tuono&&!calma.matches){if(t>prox){if(prox){colpo=t;colpoX=200+Math.random()*1500}prox=t+7000+Math.random()*9000}}else prox=0;
 const l=ferma.tuono?Math.exp(-(t-colpo)/170)*(t-colpo<900?1:0):0;for(const k of CH)if(U[k])gl.uniform1f(U[k],vivo[k]);gl.uniform2f(U.S,vivo.sx,vivo.sy);gl.uniform1f(U.T,calma.matches?40:(t-t0)/1000+40);gl.uniform1f(U.manto,manto);gl.uniform1f(U.lampo,l);gl.uniform1f(U.lampoX,ferma.tuono?Math.max(0,colpoX):-1);gl.drawArrays(gl.TRIANGLES,0,3)}
function passo(t){giro=0;if(!visto||document.hidden)return;const mosso=ferma.mm>0||ferma.tuono,cambia=CH.some(k=>Math.abs(vivo[k]-ferma[k])>1e-3*Math.max(1,Math.abs(ferma[k])));
 if(t-ult>=(mosso||cambia?30:100)){const dt=Math.min(100,t-ult);if(ult&&t-ult>(mosso||cambia?95:190)){if(++lento>12&&scala>.4){scala*=.7;lento=0}}else lento=Math.max(0,lento-1);ult=t;if(inverno===2&&manto<1)manto=calma.matches?1:Math.min(1,manto+dt/900);for(const k of CH)vivo[k]=calma.matches||!cambia?ferma[k]:vivo[k]+(ferma[k]-vivo[k])*(1-Math.exp(-dt/220));disegna(t)}
 if(!calma.matches)giro=requestAnimationFrame(passo)}
const nevica=()=>{if(inverno||!pronta||!ferma?.neve)return;inverno=1;carica("foto/neve.webp").then(i=>{if(!pronta)return;trama("bianca",3,i);inverno=2;if(calma.matches){manto=1;disegna(performance.now())}via()}).catch(()=>{inverno=0})};
const via=()=>{if(pronta&&ferma&&!giro)giro=requestAnimationFrame(passo)};
return{
 async apri(el,riserva){dove=el;cv=document.createElement("canvas");try{
  gl=cv.getContext("webgl",{alpha:false,antialias:false,powerPreference:"low-power"});if(!gl)throw 0;const P=gl.createProgram();
  for(const[k,s]of[[gl.VERTEX_SHADER,V],[gl.FRAGMENT_SHADER,F]]){const o=gl.createShader(k);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));gl.attachShader(P,o)}
  gl.linkProgram(P);if(!gl.getProgramParameter(P,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(P));gl.useProgram(P);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const a=gl.getAttribLocation(P,"a");gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
  for(const k of["R","M","S","T","css","lampo","lampoX","terra","mappe","rum","bianca","manto",...CH.slice(0,-2)])U[k]=gl.getUniformLocation(P,k);
  const[t,m]=await Promise.all([carica("foto/terra.webp"),carica("foto/mappe.png")]);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);trama("terra",0,t);trama("mappe",1,m);trama("rum",2,rumore());gl.uniform1i(U.bianca,1);
  if(gl.getError())throw Error("trame");el.prepend(cv);el.classList.add("viva");pronta=true;t0=performance.now();nevica();
  cv.addEventListener("webglcontextlost",()=>{pronta=false;cv.remove();el.classList.remove("viva");riserva()});
  new IntersectionObserver(q=>{visto=q.at(-1).isIntersecting;via()}).observe(el);new ResizeObserver(()=>{if(ferma)disegna(performance.now())}).observe(el);document.addEventListener("visibilitychange",via);via();
 }catch(e){if(e)console.warn("scena:",e.message||e);riserva()}},
 metti(q){ferma=q;nevica();if(!vivo)vivo={...q};if(calma.matches){vivo={...q};if(pronta)disegna(performance.now())}via()},
 get pronta(){return pronta},
}})();
