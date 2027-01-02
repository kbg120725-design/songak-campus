// 단위: 미터. x=동쪽, y=위, z=운동장 쪽. 치수는 사진 한 장에서 추정한 값입니다.
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
const $=s=>document.querySelector(s);
const G=2.6;                 // 본관 마당 높이(농구장 바닥 = 0)
let seed=7;const R=(a=0,b=1)=>{seed=(seed*16807)%2147483647;return a+(b-a)*seed/2147483647};
let VH=innerHeight,VT=0;const phone=Math.min(innerWidth,innerHeight)<700;
const ren=new T.WebGLRenderer({antialias:true});
// 화질: 멈춰 있을 때는 항상 촘촘하게(fine), 움직일 때는 기기가 버티는 만큼(quick) 그린다
const fine=()=>phone?Math.min(devicePixelRatio,2.5):Math.min(2,Math.max(devicePixelRatio,Math.sqrt(8.3e6/(innerWidth*innerHeight))));
let quick=phone?1.75:Math.max(1.25,Math.min(devicePixelRatio,1.5)),slow=0,frames=0,rested=false;
const ratio=r=>{if(Math.abs(ren.getPixelRatio()-r)>.01)ren.setPixelRatio(r)};ratio(Math.min(quick,fine()));
ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;
ren.toneMapping=T.NeutralToneMapping;ren.toneMappingExposure=1;
document.body.prepend(ren.domElement);
const RD=await(await fetch('rooms.json')).json(),BN2=RD.buildings;RD.news=[];RD.cap=[];
// 관리자용에서 저장한 배치를 받아 덮어쓴다. 못 받으면 지난번에 받은 것, 그것도 없으면 rooms.json 그대로
const API=document.querySelector('meta[name=school-api]').content.trim(),text=(v,n)=>String(v??'').slice(0,n);
const applyRooms=d=>{if(!d||typeof d.rooms!='object')return;for(const r of RD.rooms)if(r.id in d.rooms){const v=d.rooms[r.id];r.hidden=v===null;r.name=text(v,20)}RD.news=(Array.isArray(d.news)?d.news:[]).slice(0,10).map(n=>({h:text(n.h,40),d:text(n.d,120)}));RD.cap=(Array.isArray(d.cap)?d.cap:[]).map(n=>({h:text(n?.h,40),d:text(n?.d,120)}))};
// 사람이 몰려 구글이 못 받아 주면 시간을 흩어 두 번 더 물어본다. 그동안 화면은 기다리지 않고 연다
let lateRooms=null;if(API){try{applyRooms(JSON.parse(localStorage.schoolRooms))}catch{}
 const getRooms=n=>fetch(API).then(r=>r.json()).then(d=>{if(!d?.rooms)throw 0;try{localStorage.schoolRooms=JSON.stringify(d)}catch{}return d}).catch(()=>n?new Promise(r=>setTimeout(r,(3-n)*(4000+Math.random()*12000))).then(()=>getRooms(n-1)):null);
 lateRooms=getRooms(2)}
const V=(x,y,z)=>new T.Vector3(x,y,z);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(75.9,1,.2,1100);
scene.fog=new T.Fog(0xcfe4f7,110,460);

/* ---------- 하늘 ---------- */
const SKY={top:{value:new T.Vector3(.30,.56,.90)},hor:{value:new T.Vector3(.80,.90,.98)},cl:{value:new T.Vector3(.985,.99,1)},glow:{value:new T.Vector3()},sd:{value:new T.Vector3(0,1,0)},star:{value:0},gray:{value:.72}};
const skyMat=lin=>new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{lin:{value:lin},...SKY},
vertexShader:`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
fragmentShader:`varying vec3 d;uniform float lin,star,gray;uniform vec3 top,hor,cl,glow,sd;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
void main(){vec3 v=normalize(d);float y=max(v.y,0.);
vec3 c=mix(hor,top,smoothstep(0.,.75,y));float g=max(dot(normalize(vec3(v.x,v.y*1.6,v.z)),sd),0.);c+=glow*(.55*pow(g,3.)+.6*pow(g,40.));
if(star>0.&&y>.05){vec3 q3=floor(v*170.);float s=fract(sin(dot(q3,vec3(12.98,78.23,37.71)))*43758.5);c+=star*step(.9985,s)*smoothstep(.05,.4,y);}
vec2 p=v.xz/(y+.22);p=vec2(p.x*.7+p.y*.35,p.y*1.5-p.x*.4);
float q=smoothstep(.44,.84,fb(p*1.5+fb(p*2.6)*.9));
c=mix(c,cl+glow*.5*pow(g,2.),q*.8*smoothstep(-.02,.2,v.y));
if(v.y<0.&&lin>.5)c=mix(c,vec3(.42,.42,.38)*(hor.g/.9),smoothstep(0.,-.12,v.y));
if(lin>.5)c=mix(c,vec3(dot(c,vec3(.33)))*vec3(1.02,1.,.97),gray);
gl_FragColor=vec4(lin>.5?pow(c,vec3(2.2)):c,1.);}`});
const dome=l=>new T.Mesh(new T.SphereGeometry(500,48,32),skyMat(l));
const envS=new T.Scene();envS.add(dome(1));
const envMake=()=>new T.PMREMGenerator(ren).fromScene(envS,0,1,900).texture;scene.environment=envMake();
scene.environmentIntensity=1.6;
const sky=dome(0);scene.add(sky);
const sun=new T.DirectionalLight(0xfff4e2,2.35);
sun.position.set(-38,46,62);sun.target.position.set(0,4,-10);sun.castShadow=true;
sun.shadow.mapSize.setScalar(phone?2048:4096);Object.assign(sun.shadow.camera,{left:-62,right:62,top:55,bottom:-55,near:5,far:300});
sun.shadow.bias=-.0004;sun.shadow.normalBias=.05;sun.shadow.radius=3;
scene.add(sun,sun.target);

/* ---------- 텍스처와 재질 ---------- */
const canvas=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d',{willReadFrequently:true}),w,h);return c};   // 일반 메모리에 그린다: 그래픽 메모리가 모자라면 그림이 지워져 까맣게 나온다
const tex=(c,srgb=1)=>{const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=phone?8:16;if(srgb)t.colorSpace=T.SRGBColorSpace;return t};
const noise=(g,w,h,n,a,s=2)=>{for(let i=0;i<n;i++){g.fillStyle=R()<.5?`rgba(0,0,0,${R(0,a)})`:`rgba(255,255,255,${R(0,a)})`;g.fillRect(R(0,w),R(0,h),R(1,s),R(1,s))}};
// 상자를 늘려도 무늬 크기가 실제 치수를 유지하도록 월드 좌표로 텍스처를 입힌다
// 겨울 눈: 위를 보는 면을 희게 덮는다. 재질마다 쌓이는 정도(SNOWK)가 다르다
const SNOW={value:0},SNOWK=new WeakMap,snowFx=(s,m)=>{s.uniforms.uSnow=SNOW;s.uniforms.uSnowK={value:SNOWK.get(m)??0};s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
uniform float uSnow,uSnowK;float sh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float sn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sh(i),sh(i+vec2(1,0)),f.x),mix(sh(i+vec2(0,1)),sh(i+vec2(1,1)),f.x),f.y);}`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 if(uSnow>0.){float up=inverseTransformDirection(normal,viewMatrix).y;vec3 wp=(vec4(-vViewPosition,0.)*viewMatrix).xyz+cameraPosition;float n=sn(wp.xz*.32)*.6+sn(wp.xz*1.3)*.28+sn(wp.xz*5.)*.12;float cv=uSnowK>=1.?.9+.1*n:smoothstep(.97-uSnowK,1.19-uSnowK,n+.12);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.92,.91,.89)*(.94+.1*n),uSnow*cv*smoothstep(.45,.8,up));}`)};
T.MeshStandardMaterial.prototype.onBeforeCompile=function(s){snowFx(s,this)};
const world=(m,w,h)=>{for(const t of[m.map,m.bumpMap])if(t)t.repeat.set(1/w,1/h);
 m.onBeforeCompile=function(s){snowFx(s,this);s.vertexShader=s.vertexShader.replace('#include <fog_vertex>',`#include <fog_vertex>
 {vec4 wp=vec4(transformed,1.);vec3 wn=objectNormal;
 #ifdef USE_INSTANCING
 wp=instanceMatrix*wp;wn=mat3(instanceMatrix)*wn;
 #endif
 wp=modelMatrix*wp;wn=abs(normalize(mat3(modelMatrix)*wn));
 vec2 u=wn.y>.7?wp.xz:(wn.x>wn.z?wp.zy:wp.xy);
 #ifdef USE_MAP
 vMapUv=(mapTransform*vec3(u,1.)).xy;
 #endif
 #ifdef USE_BUMPMAP
 vBumpMapUv=(bumpMapTransform*vec3(u,1.)).xy;
 #endif
 }`)};return m};
const std=(color,roughness=.8,metalness=0,o={})=>new T.MeshStandardMaterial({color,roughness,metalness,...o});
function panel(base,line,nx,ny,w,h,spread=5){
 const c=new T.Color(base),px=1024,py=1024,b=canvas(px,py,g=>{g.fillStyle='#fff';g.fillRect(0,0,px,py)});
 const col=canvas(px,py,g=>{const bg=b.getContext('2d');for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
  const d=R(-spread,spread),[r,gg,bb]=[c.r,c.g,c.b].map(v=>Math.round((v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055)*255+d));
  g.fillStyle=`rgb(${r},${gg},${bb})`;g.fillRect(i*px/nx,j*py/ny,px/nx+1,py/ny+1)}
  noise(g,px,py,9000,.022,3);g.strokeStyle=line;bg.strokeStyle='#222';g.lineWidth=3;bg.lineWidth=5;
  for(const k of[g,bg]){k.beginPath();for(let i=0;i<=nx;i++){k.moveTo(i*px/nx,0);k.lineTo(i*px/nx,py)}for(let j=0;j<=ny;j++){k.moveTo(0,j*py/ny);k.lineTo(px,j*py/ny)}k.stroke()}});
 return world(std(0xffffff,.62,0,{map:tex(col),bumpMap:tex(b,0),bumpScale:1.2}),w,h)}
const M={};
M.cream=panel('#f3e2b2','rgba(120,96,52,.75)',4,4,5.6,3.6);
M.brown=panel('#6b4033','rgba(190,165,150,.5)',4,2,5.6,2.1,4);
M.orange=panel('#ff8f1f','rgba(140,70,10,.6)',4,4,5.6,3.6,3);
M.white=panel('#f0ece2','rgba(120,115,105,.7)',4,4,5.6,3.6,4);
M.tan=panel('#a8784c','rgba(70,50,35,.7)',4,4,5.6,3.6,4);
function brick(hue,sat,lit,mortar,w,h,nx=12,ny=28,o={}){const W=1024,H=1024;const bump=canvas(W,H,g=>{g.fillStyle='#444';g.fillRect(0,0,W,H)}),bg=bump.getContext('2d');
 const c=canvas(W,H,g=>{g.fillStyle=mortar;g.fillRect(0,0,W,H);const bw=W/nx,bh=H/ny;for(let j=0;j<ny;j++)for(let i=-1;i<nx;i++){const x=(i+(j%2)/2)*bw,s=(i+nx)%nx;
  const v=((s*37+j*61+s*j*13)%41)/41,l=lit+v*13,dark=v>.86?-13:0;g.fillStyle=`hsl(${hue+v*8},${sat-v*8}%,${l+dark-2}%)`;g.fillRect(x+2,j*bh+2,bw-4,bh-4);bg.fillStyle='#fff';bg.fillRect(x+2,j*bh+2,bw-4,bh-4)}noise(g,W,H,9000,.05,3)});
 return world(std(0xffffff,.85,0,{map:tex(c),bumpMap:tex(bump,0),bumpScale:1.5,...o}),w,h)}
M.brick=brick(23,48,59,'#d3c4b2',2.9,2.1);M.brickR=brick(19,44,50,'#b49c8a',2.9,2.1);M.pave=brick(19,42,58,'#97816f',2.6,2.8,12,28,{roughness:.62});

const conc=(base,a,w=4,h=4)=>{const c=canvas(1024,1024,g=>{g.fillStyle=base;g.fillRect(0,0,1024,1024);for(let i=0;i<260;i++){const x=R(0,1024),y=R(0,1024),r=R(20,130),q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,R()<.6?`rgba(30,22,12,${a})`:`rgba(255,245,225,${a})`);q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;for(const X of[-1024,0,1024])for(const Y of[-1024,0,1024]){g.setTransform(1,0,0,1,X,Y);g.fillRect(x-r,y-r,2*r,2*r)}g.setTransform(1,0,0,1,0,0)}noise(g,1024,1024,26000,.09,3)});return world(std(0xffffff,.93,0,{map:tex(c)}),w,h)};
M.stand=conc('#b09a7c',.07);M.stair=conc('#978671',.1);M.ground=conc('#a79a8b',.08,6,6);M.asphalt=conc('#6c6e70',.08,7,7);M.pale=conc('#fbedc6',.03);M.pink=conc('#eeb299',.04);M.granite=conc('#8b867d',.12,2,2);
M.wood=std('#6e4030',.65);M.steel=std('#c9cdd1',.24,.95);M.alu=std('#e6e8e8',.4,.25);M.pipe=std('#d6cfbe',.4,.45);M.dark=std('#2b2a2a',.6);M.black=std('#141414',.8);M.hedge=std('#2c4a22',1);
M.glass=std(0xffffff,.09,.72,{envMapIntensity:1.25});M.curtain=std(0xffffff,.5,.12);
// 저녁에는 교실 크기 칸마다 불이 켜지거나 꺼진다
const LIT={value:0};for(const m of[M.glass,M.curtain])m.onBeforeCompile=s=>{s.uniforms.lit=LIT;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 gw;').replace('#include <fog_vertex>',`#include <fog_vertex>
 {vec4 w4=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 w4=instanceMatrix*w4;
 #endif
 gw=(modelMatrix*w4).xyz;}`);s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 gw;uniform float lit;').replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 {vec3 c=floor(gw/vec3(8.,3.6,30.)+vec3(.3,.2,.4));float o=step(.3,fract(sin(dot(c,vec3(12.9,78.2,37.7)))*43758.5));totalEmissiveRadiance+=lit*(.06+o)*vec3(1.,.70,.34)*(.35+dot(diffuseColor.rgb,vec3(.33)));}`)};
M.blue=std('#3f8fd0',.45,.2);M.yellow=std('#f2b51c',.55);M.salmon=std('#cf8877',.7);M.trim=std('#e8e6de',.65);M.red=std('#b23a2a',.55);M.cone=std('#ef4a26',.6);M.bark=conc('#54463a',.2,1.2,1.2);M.rock=conc('#2d2c2d',.1,3,3);M.rubber=std('#1b1b1c',.9);
M.salmonW=conc('#e6a184',.05);M.gray=conc('#c6c8cb',.05);M.rail=std('#c4c8cb',.3,.85);M.capB=std('#2f78c8',.5);M.cap=std('#6b3a33',.6);M.metal=panel('#aeb4ba','rgba(70,75,80,.55)',10,1,4,4,3);
M.gwhite=panel('#f2f1ec','rgba(120,120,120,.55)',3,6,5.4,4.2,3);M.gyel=panel('#f0b23c','rgba(130,95,30,.6)',3,6,5.4,4.2,3);M.stone=brick(32,14,33,'#2b2723',3.4,2.6,4,6);M.block=conc('#b7b3a8',.08,5,5);M.green=std('#4fae7f',.12,.25,{transparent:true,opacity:.72});M.lawn=conc('#92b85c',.09,5,5);M.dry=conc('#b08f52',.14,4,4);M.white=M.gwhite;M.blueroof=std('#1f63d6',.45,.2);M.gable=panel('#d8b45a','rgba(110,85,35,.6)',1,8,6,4,3);M.road=conc('#7a7872',.035,8,8);M.line=std('#f2f0e6',.8);M.mesh=std('#f1f4f5',.5,.1);M.roof=conc('#8fa394',.08,8,8);
M.tree=std('#4f7a3a',1);
M.greenLamp=std('#2de39a',.3,0,{emissive:'#19d88a',emissiveIntensity:2});M.pinebark=conc('#8a5a3f',.18,1,1);M.wallp=panel('#b9b19c','rgba(70,64,50,.8)',4,4,5,4.4,9);M.lamp=std('#ffffff',.3,0,{emissive:'#fff6de',emissiveIntensity:1.6});

/* ---------- 같은 모양은 한 번에 그리는 묶음 ---------- */
const batches=new Map(),O=new T.Object3D();
let F=new T.Matrix4();const at=(x,y,z,ry,fn)=>{const o=F;F=new T.Matrix4().makeRotationY(ry).setPosition(x,y,z).premultiply(o);fn();F=o};
/* ---------- 위성사진 실측 맞춤 ---------- */
// 건물 코드는 처음 추정한 좌표를 그대로 쓰고, 마지막에 이 표로 실제 위치에 옮긴다 (왼쪽=코드 좌표, 오른쪽=위성사진 좌표 m)
let REG='m';
const pw=(P,x)=>{let i=0;while(i<P.length-2&&x>P[i+1][0])i++;const[a,p]=P[i],[c,q]=P[i+1];return p+(q-p)*(x-a)/(c-a)};
const WZ=[[-150,-156],[-98,-102],[-78,-82.4],[-73.5,-79.4],[-71.6,-77.3],[-68.3,-74.4],[-63.5,-69.2],[-53,-58.6],[-47.6,-54],[-42.6,-49.3],[-35.2,-39.6],[-32.1,-32.4],[-27.5,-27.4],[-16.5,-16.4],[-12,-11.5],[-5.5,-.9],[-4.2,.5],[0,5],[2.6,6.2],[70,84]];
const WYL=[[-62,-56],[-52.6,-46.5],[-44.6,-44.2],[-42.6,-43.3],[-31.9,-32]],WE=[[40.4,41.2],[48,47]],
FRONT=[[-52.6,-46],[-44.6,-43.4],[-42.6,-42.6],[-31.5,-31.5],[-4,-7],[3,1.6],[31.6,31.8],[34.6,34.6],[39.2,41.4],[41,43.6],[48,49.8]],
BACK=[[-52.6,-46],[-44.6,-43.8],[-42.6,-43],[-31.5,-31.5],[-8.8,-14.5],[-.4,-7.4],[2.4,-3.6],[5.9,1.7],[31.6,31.8],[34.6,34.6],[41,42.8],[48,48.3]],
UPR=[[-62,-56],[-52,-46.5],[-36,-36],[-9,-2.2],[-8,-1.6],[18.35,21.3],[31.5,30.6],[38,37.2],[41,40.2],[48,45.2],[66,64]],
STAND=[[-44.6,-42],[-36.6,-36.6],[-30,-30.5],[-4.95,-7.5],[-3.35,-5.9],[0,-2.5],[3.35,.9],[4.95,2.5],[23.4,29.7],[28.4,33],[36.6,43.3],[39.2,43.6],[41,45.9],[48,50.8]],
WX=[[-150,UPR],[-73.5,UPR],[-68.3,[...WYL,[-9,-3],[18.4,20.6],[30.2,30],[32.5,32.6],[41,41],[48,46.2]]],[-53,[...WYL,[-3.4,-10],[1,-5.5],[5.4,-1.5],[31.6,33],...WE]],[-47.6,[...WYL,[-3.4,-10],[1,-5.6],[17.5,12],[31.6,32],...WE]],
[-43.5,[...WYL,[-27.5,-28.3],[-.6,-7.4],[1,-5.7],[2.6,-4],[30.5,20.3],[33,22.2],[37.3,30.6],[40.6,41.3],[48,47.2]]],[-34.5,[...WYL,[-27.5,-28.3],[-.6,-7.4],[1,-5.7],[2.6,-4],[30.5,20.3],[33,22.2],[37.3,30.6],[40.6,41.9],[48,48]]],[-32,BACK],[-27,BACK],[-25,FRONT],[-11.5,FRONT],[-5.6,STAND],[.6,STAND],[4,[[-44.6,-42],[36.6,43.2],[39.2,43.9],[41,46.4],[46.2,51],[48,53]]],[100,[[-44.6,-42],[36.6,43.2],[39.2,43.9],[41,46.4],[46.2,51],[48,53]]]],
B2X=[[-31.6,-37.5],[-24.3,-32.3],[-7,-16.5],[-3.3,-9.5],[5.3,-1.5],[6.6,1],[22.5,21],[30,29.8],[31.6,34.4]];
// 정문 앞: 사진 묶음 계산 좌표 → 위성사진 좌표. 전체 기울기(1차식)와 가까운 점의 차이를 섞는다
const GP=[[-13,82.5,-16,101.5],[-13,96.9,-16.2,113],[-4.8,78.9,-14.2,97.6],[11.6,78.9,5,96.5],[3.4,81.7,-4.6,100],[-8,77.2,-15.5,96.4],[17,77.2,14,95],[24,78.1,23,94.6],[31.2,81,31.5,94.2],[-7,74.3,-14,92.6],[17,74.3,15,91.6],[-13,78.2,-19.5,96.3],[-20.2,86,-27,101],[-5,97.7,-11,115],[-13.8,100.2,-17.6,116],[-16.4,101,-21,117.6],[-23.9,102.2,-31.6,121],[.9,97,-5.5,110.6],[5.4,96.3,0,109.8],[28.2,88.4,26.3,103.4],[31.9,88.1,31.4,100.9],[35.1,87.9,36.5,99.4],[40,87.2,41.8,97.6],[24.6,93.6,24.6,112],[18.4,92.1,19.5,107.3],[12,93.6,13,108.4],[6.2,90.2,8.6,107.4],[4.7,87.6,6.6,104.4],[2.9,86,4,102.5],[-3,85,-5,102.7],[-7.6,86.4,-11.8,103.6],[-9.1,90.4,-13.8,106],[-9.3,99,-14,114.6],[16,91.2,16.5,105.8],[20.8,89.9,20.2,104.9],[23.4,89.8,23.6,104.6],[27.2,91.4,27.6,107],[18.5,88.1,15.2,103.4],[30,84.7,24.6,102],[10.6,95.3,10.8,110.4],[17.4,93.7,18.6,109.6],[10,99,10,115.2],[20.5,95.9,21.3,112],[27,94.7,28,110],[34,93.5,35,107.9],[-6,104.9,-12,121.8],[-18,107.4,-25,128],[-40,116,-46,141],[60,89,62,100],[41,69.6,46.4,84],[46.2,69.6,51,84],[38.1,80.1,42.8,91.4],[40.1,78.6,45,89.3],[41.6,77.2,46.1,86.9],[45,81,50,90.6],[42.3,83.9,46,94.2],[36.2,86.3,36.4,97.8],[27,86.8,26.4,101.4],[33.4,82.4,33.6,94.4]];
const GF=(()=>{const n=GP.length,solve=(A,B)=>{const m=A.length;for(let i=0;i<m;i++){let p=i;for(let r=i+1;r<m;r++)if(Math.abs(A[r][i])>Math.abs(A[p][i]))p=r;[A[i],A[p]]=[A[p],A[i]];[B[i],B[p]]=[B[p],B[i]];for(let r=i+1;r<m;r++){const f=A[r][i]/A[i][i];for(let c=i;c<m;c++)A[r][c]-=f*A[i][c];for(let k=0;k<2;k++)B[r][k]-=f*B[i][k]}}const X=B.map(()=>[0,0]);for(let i=m-1;i>=0;i--)for(let k=0;k<2;k++){let s=B[i][k];for(let c=i+1;c<m;c++)s-=A[i][c]*X[c][k];X[i][k]=s/A[i][i]}return X};
 const b3=(x,z)=>[1,x/50,(z-90)/20],A=[0,1,2].map(i=>[0,1,2].map(j=>GP.reduce((s,p)=>s+b3(p[0],p[1])[i]*b3(p[0],p[1])[j],0))),B=[0,1,2].map(i=>[0,1].map(k=>GP.reduce((s,p)=>s+b3(p[0],p[1])[i]*p[2+k],0))),L=solve(A,B),lin2=(x,z)=>[0,1].map(k=>b3(x,z).reduce((s,v,i)=>s+v*L[i][k],0));
 const ker=(x,z,p)=>Math.exp(-((x-p[0])**2+(z-p[1])**2)/(2*64)),K=GP.map((p,i)=>GP.map((q,j)=>ker(p[0],p[1],q)+(i==j?.08:0))),D=GP.map(p=>{const l=lin2(p[0],p[1]);return[p[2]-l[0],p[3]-l[1]]}),C2=solve(K,D);
 return(x,z)=>{const o=lin2(x,z);GP.forEach((p,i)=>{const w=ker(x,z,p);o[0]+=w*C2[i][0];o[1]+=w*C2[i][1]});return o}})();
const wx=(x,z)=>{let i=0;while(i<WX.length-2&&z>WX[i+1][0])i++;const[a,P]=WX[i],[c,Q]=WX[i+1],t=Math.min(1,Math.max(0,(z-a)/(c-a)));return pw(P,x)*(1-t)+pw(Q,x)*t};
const MAPS={m:(x,z)=>[wx(x,z),pw(WZ,z)],b2:(x,z)=>[pw(B2X,x),pw(WZ,z)],gym:(x,z)=>{const u=(x-50)/30,v=(-17-z)/45;return[50.5+39.6*u+5.5*v,-31.4+8.9*u-25.4*v]},gate:GF},unZ=z=>pw(WZ.map(([a,c])=>[c,a]),z);
function place(o,reg){const f=MAPS[reg];if(!f)return;const M=new T.Matrix4,J=new T.Matrix4,c=new T.Vector3;
 // 작은 것은 옮기기만, 긴 것은 양 끝에 맞춰 늘인다. 체육관은 통째로 비스듬해 작은 것도 함께 돌린다
 const fit=(m,geo)=>{geo.boundingBox||geo.computeBoundingBox();const s=geo.boundingBox.getSize(new T.Vector3).multiplyScalar(.5),e=m.elements;geo.boundingBox.getCenter(c).applyMatrix4(m);const hx=Math.abs(e[0])*s.x+Math.abs(e[4])*s.y+Math.abs(e[8])*s.z,hz=Math.abs(e[2])*s.x+Math.abs(e[6])*s.y+Math.abs(e[10])*s.z,x=c.x,z=c.z;
  if(hx+hz<(reg=='gate'?1.7:reg=='gym'?0:.5)){const[X,Z]=f(x,z);e[12]+=X-x;e[14]+=Z-z;return m}
  const ex=Math.max(hx,.01),ez=Math.max(hz,.01),a=f(x-ex,z),b1=f(x+ex,z),n=f(x,z-ez),s1=f(x,z+ez),g=reg=='m'||reg=='b2',X=g?(a[0]+b1[0])/2:(a[0]+b1[0]+n[0]+s1[0])/4,Z=g?(n[1]+s1[1])/2:(a[1]+b1[1]+n[1]+s1[1])/4;
  J.set((b1[0]-a[0])/2/ex,0,g?0:(s1[0]-n[0])/2/ez,X,0,1,0,0,g?0:(b1[1]-a[1])/2/ex,0,(s1[1]-n[1])/2/ez,Z,0,0,0,1);return m.premultiply(M.makeTranslation(-x,0,-z)).premultiply(J)};
 if(o.isInstancedMesh){for(let i=0;i<o.count;i++){o.getMatrixAt(i,M2);o.setMatrixAt(i,fit(M2,o.geometry))}o.instanceMatrix.needsUpdate=true}
 else if(o.isSprite){const[x,z]=f(o.position.x,o.position.z);o.position.x=x;o.position.z=z}
 else if(o.isMesh){o.updateMatrix();const g=o.geometry.clone().applyMatrix4(o.matrix),p=g.attributes.position;for(let i=0;i<p.count;i++){const[x,z]=f(p.getX(i),p.getZ(i));p.setX(i,x);p.setZ(i,z)}g.computeBoundingBox();
  // 바닥이 접히며 뒤집힌 삼각형은 어둡게 보이므로 위를 보게 돌린다
  if(!g.index&&g.boundingBox.max.y-g.boundingBox.min.y<.05){const a=p.array,n=g.attributes.normal;for(let i=0;i<a.length;i+=9)if((a[i+5]-a[i+2])*(a[i+6]-a[i])-(a[i+3]-a[i])*(a[i+8]-a[i+2])<0)for(let k=0;k<3;k++){const t=a[i+3+k];a[i+3+k]=a[i+6+k];a[i+6+k]=t}for(let i=0;i<n.count;i++)n.setXYZ(i,0,1,0)}
  g.computeBoundingSphere();g.boundingBox=null;o.geometry=g;o.position.set(0,0,0);o.rotation.set(0,0,0);o.scale.set(1,1,1)}}
const M2=new T.Matrix4;
// TAG가 붙은 부분은 층별 보기에서 정해진 높이까지만 그린다
let TAG='';const cutAt=Object.fromEntries(['main','b2','b3','gym','hs','tree','br'].map(k=>[k,new T.Plane(V(0,-1,0),1e4)])),clones=new Map();ren.localClippingEnabled=true;
const cut=m=>{if(!TAG)return m;const k=TAG+m.uuid;if(!clones.has(k)){const c=m.clone();c.onBeforeCompile=m.onBeforeCompile;c.clippingPlanes=[cutAt[TAG]];c.userData.src=m;clones.set(k,c)}return clones.get(k)};
const NOSHADOW=new Set;const put=(geo,mat,color)=>{const src=mat;mat=cut(mat);if(src===M.glass||src===M.curtain||src===M.lamp)NOSHADOW.add(mat);O.updateMatrix();const k=geo.uuid+mat.uuid+REG;if(!batches.has(k))batches.set(k,{reg:REG,geo,mat,m:[],c:[]});const b=batches.get(k);b.m.push(F.clone().multiply(O.matrix));b.c.push(color);O.rotation.set(0,0,0)};
const BOX=new T.BoxGeometry(1,1,1),CYL=new T.CylinderGeometry(1,1,1,12),CYL5=new T.CylinderGeometry(1,1,1,5,1,true),UP=new T.Vector3(0,1,0);
const b=(mat,x0,x1,y0,y1,z0,z1,color)=>{O.position.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);O.scale.set(Math.abs(x1-x0),Math.abs(y1-y0),Math.abs(z1-z0));put(BOX,mat,color)};
const rod=(mat,r,p,q)=>{const d=q.clone().sub(p);O.position.copy(p).addScaledVector(d,.5);O.scale.set(r,d.length(),r);O.quaternion.setFromUnitVectors(UP,d.normalize());put(r<.031?CYL5:CYL,mat);O.quaternion.identity()};
const mesh=(geo,mat,x=0,y=0,z=0)=>{const m=new T.Mesh(geo,cut(mat));m.position.set(x,y,z);m.applyMatrix4(F);m.castShadow=m.receiveShadow=true;m.userData.reg=REG;scene.add(m);return m};
const poly=(pts,depth,mat,x,y,z,alongX)=>{const g=new T.ExtrudeGeometry(new T.Shape(pts.map(p=>new T.Vector2(...p))),{depth,bevelEnabled:false});if(alongX)g.rotateY(-Math.PI/2);return mesh(g,mat,x,y,z)};
// 화면 앞쪽(+z)을 보는 창문. 유리는 벽보다 18cm 안쪽에 들어간다
const tint=['#7db4d8','#93c4e2','#619fc9','#a6cfe4'].map(c=>new T.Color(c)),cloth=['#8f9294','#a5a39b','#7c8286','#b9b3a5'].map(c=>new T.Color(c));
function win(x0,x1,y0,y1,z,n=4,screens=true){const gz=z-.2,w=(x1-x0)/n,ty=y1-(y1-y0)*.3;
 b(M.black,x0,x1,y0,y1,gz-.08,gz-.05);
 for(let i=0;i<n;i++){const a=x0+i*w,s=screens&&(i+(R()<.5?1:0))%2;b(M.glass,a,a+w,ty,y1,gz-.02,gz,tint[R(0,4)|0]);b(s?M.curtain:M.glass,a,a+w,y0,ty,gz-.02,gz,s?cloth[R(0,4)|0]:tint[R(0,4)|0])}
 for(let i=0;i<=n;i++){const a=x0+i*w,t=i%n?.028:.05;b(M.alu,a-t,a+t,y0,y1,gz,gz+.07)}
 for(const[y,t]of[[y0+.04,.045],[ty,.035],[y1-.04,.045]])b(M.alu,x0,x1,y-t,y+t,gz,gz+.08);
 b(M.alu,x0-.06,x1+.06,y0-.07,y0,gz,z+.07)}
// 벽 한 면: 창문 자리를 비우고 실제 두께로 쌓는다
function wall(mat,x0,x1,y0,y1,z,rows,n,screens){let y=y0;for(const[a,c,ops]of rows){b(mat,x0,x1,y,a,z-.4,z);let x=x0;for(const[p,q]of ops){b(mat,x,p,a,c,z-.4,z);win(p,q,a,c,z,n,screens);x=q}b(mat,x,x1,a,c,z-.4,z);y=c}b(mat,x0,x1,y,y1,z-.4,z)}

/* ---------- 땅 높이(단위 m). 사진에서 추정 ---------- */
const C=G+2.2,B2=C+1.5,H=C+2.77,GY=C+2.3;        // 중정, 제2관 1층, 뒤편 윗마당, 체육관 터
const Z=-16.5,MB=-27.5,BZ=-53,BN=-63.5;       // 본관 앞·뒤, 제2관 앞·뒤
const PI=Math.PI,fl=i=>G+.6+3.6*i;
const pipe=(x,y0,y1,m=M.pipe)=>{rod(m,.07,V(x,y0,.14),V(x,y1,.14));b(m,x-.17,x+.17,y1-.05,y1+.35,.02,.32);for(let y=y0+1;y<y1;y+=2.4)b(m,x-.11,x+.11,y,y+.07,0,.23)};
// 난간: 세로살 울타리
const fence=(x0,x1,y,z,h=1,gap=.16,m=M.rail)=>{rod(m,.03,V(x0,y+h,z),V(x1,y+h,z));rod(m,.02,V(x0,y+.12,z),V(x1,y+.12,z));for(let x=x0;x<=x1;x+=gap)rod(m,.011,V(x,y+.1,z),V(x,y+h,z));for(let x=x0;x<=x1;x+=2)rod(m,.03,V(x,y,z),V(x,y+h,z))};
const slopeRail=(p,q,h=.95)=>{const u=V(0,h,0);rod(M.steel,.032,p.clone().add(u),q.clone().add(u));const n=Math.ceil(p.distanceTo(q)/1.1);for(let i=0;i<=n;i++){const a=p.clone().lerp(q,i/n);rod(M.steel,.022,a,a.clone().add(u))}};

/* ---------- 본관 ---------- */
TAG='main';
// 옥상: 벽돌색 테두리 안에 초록 방수 바닥. 세 건물이 모두 같다
M.roofg=conc('#3f6f5d',.06,8,8);const roofG=(x0,x1,y,z0,z1,e=.4)=>{b(M.cap,x0,x1,y-.1,y+.1,z0,z1);b(M.roofg,x0+e,x1-e,y,y+.17,z0+e,z1-e)};
const bays=[[-29.8,-26.5],[-25.7,-22.4],[-20.9,-17.6],[-16.8,-13.5],[-12,-8.7],[-8.1,-4.8],[-3.3,-1.35],[.1,2],[3.5,6.8],[7.3,10.4],[12,15.2],[15.7,18.8],[20.3,23.4],[24,27.1]];
const ent=bays.filter(([a,c])=>c<-4||a>3);
at(0,0,Z,0,()=>{
wall(M.cream,-31.95,28.3,G,G+14.1,0,[0,1,2,3].map(i=>[fl(i)+.95,fl(i)+2.45,i?bays:ent]),4);
wall(M.cream,28.3,31.6,G,G+14.1,0,[0,1,2,3].map(i=>[fl(i)+(i?.35:1.3),fl(i)+(i?2.9:2.2),[[28.8,30.9]]]),2,false);
b(M.brown,-32.05,31.75,G+14.1,G+16.2,-11.1,.12);b(M.trim,-32.1,31.8,G+16.2,G+16.28,-11.15,.17);
// 2층 위로 길게 내민 처마와 주황 테두리
b(M.cream,-31.95,28.3,G+6.62,G+6.95,0,.75);
for(const[a,c]of[[-22.6,-11.7],[10.7,20]]){b(M.orange,a,c,G+6.95,G+7.7,0,.14);b(M.orange,a,c,G+6.6,G+6.97,0,.8);for(const x of[a,c-1.3])b(M.orange,x,x+1.3,G,G+6.62,0,.3);b(M.orange,a+1.3,c-1.3,G,G+1.45,0,.12)}
for(const x of[-30.7,-21.7,-12.75,-4.3,2.75,11.2,19.55,27.75])pipe(x,G+(Math.abs(x)<5?7:0),G+14.4)});
b(M.cream,-31.95,31.6,G,G+14.1,-24.6,Z-.4);b(M.cream,-31.95,31.6,G+12,G+14.1,MB+.4,-24.6);   // 서쪽 끝은 제3관 벽(-31.9)에 맞닿는다. 아래층 복도는 제3관과 이어져 끝벽이 없다
roofG(-32.1,31.8,G+16.3,Z-11.15,Z+.17);roofG(31.8,34.75,G+15.25,MB+.35,Z-2.45,.25);
b(M.cream,31.6,34.6,G,G+13.4,MB+.5,Z-2.6);b(M.brown,31.6,34.7,G+13.4,G+15.2,MB+.4,Z-2.5);
for(const x of[-9,3.7,11,18.8]){rod(M.steel,.03,V(x,G+16.2,Z-.4),V(x,G+16.6,Z-.4));O.position.set(x,G+16.75,Z-.3);O.scale.set(.2,.2,.2);put(new T.SphereGeometry(1,16,12),M.steel)}
// 본관 뒷면: 왼쪽·오른쪽 벽과 앞으로 나온 계단탑
const back=[[-31.2,-28.2],...bays.map(([a,c])=>[-c,-a]).reverse()],TW=[-5.9,8.8],TZ=MB-4.6;   // 뒤에서 보면 좌우가 바뀐다
at(0,0,MB,PI,()=>{
 for(const[x0,x1]of[[-31.6,TW[0]],[TW[1],31.95]])wall(M.cream,x0,x1,G,G+14.1,0,[0,1,2,3].map(i=>[fl(i)+.75,fl(i)+2.65,back.filter(([a,c])=>a>x0&&c<x1)]),4);
 for(const[a,c]of[[-20,-10.7],[11.7,22.6]]){b(M.orange,a,c,G+6.85,G+7.85,0,.16);b(M.orange,a+1.2,c-1.2,G,G+1.28,0,.06);for(const x of[a,c-1.2])b(M.orange,x,x+1.2,G,G+6.85,0,.16)}
 for(const x of[-27.6,-19.3,-10.2,12.7,21.6,30.6])pipe(x,G,G+14.3,M.steel)});
at(0,0,MB+.5,PI,()=>pipe(-32.9,G,G+13.5,M.steel));   // 동쪽 모서리 물받이(사진)
at(0,0,TZ,PI,()=>{const t=G+19.2;
 // 계단실의 긴 창 두 줄, 화장실 쪽 작은 창 두 줄
 const col=(x0,x1,ops,n)=>wall(M.cream,x0,x1,C-2.2,t-2,0,ops,n,n>1&&ops.length>3);
 col(TW[0],-2.4,[[C+4.6,t-2,[[-4.7,-3.2]]]],2);col(-2.4,1,[[C+.1,C+2.5,[[-2,-.05]]],[C+4.6,t-2,[[-1.5,0]]]],2);
 const small=[0,1,2,3,3.95].map(i=>[fl(i)+.6,fl(i)+(i>3?2:2.5)]);
 col(1,5,small.map(([y,e])=>[y,e,[[2.3,3.7]]]),2);col(5,TW[1],small.map(([y,e])=>[y,e,[[6.4,7.45]]]),2);
 for(const x of[-4.7,-1.5])for(let y=C+5.6;y<t-2.2;y+=1.05)b(M.alu,x,x+1.5,y,y+.06,-.2,-.1);
 b(M.brown,TW[0]-.1,TW[1]+.1,t-2,t,-4.7,.12);b(M.trim,TW[0]-.15,TW[1]+.15,t,t+.08,-4.75,.17);roofG(TW[0]-.15,TW[1]+.15,t+.1,-4.75,.17);pipe(8.5,G,t-1.6,M.steel)});
b(M.cream,-TW[1],-TW[0],G,G+17.2,MB,TZ+.4);b(M.brown,-TW[1]-.1,-TW[0]+.1,G+16.2,G+19.2,MB-.1,MB+.5);b(M.cream,-TW[1],-TW[0],G+14,G+17.3,MB,MB+.45);
// 현판
const label=(w,h,cw,ch,draw,o={})=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:tex(canvas(cw,ch,draw)),transparent:true,roughness:.6,polygonOffset:true,polygonOffsetFactor:-2,...o}));if(TAG)m.material.clippingPlanes=[cutAt[TAG]];m.userData.reg=REG;scene.add(m);return m};
await Promise.race([Promise.all([document.fonts.load('700 100px "IBM Plex Sans KR"','송악중학교행복한학생심충남육')]),new Promise(r=>setTimeout(r,4000))]).catch(()=>{});
const FN='"IBM Plex Sans KR","Noto Sans KR","Noto Sans CJK KR",sans-serif';
for(const[dz,c]of[[.15,'#8b8580'],[.19,'#c9c7c4'],[.23,'#ffffff']])label(5.9,1.2,1180,240,(g)=>{g.font=`700 200px ${FN}`;g.fillStyle=c;g.textBaseline='middle';g.textAlign='center';g.fillText('송악중학교',590,128,1120)}).position.set(24,G+15.15,Z+dz);
const emblem=new T.Mesh(new T.CircleGeometry(.66,48),new T.MeshStandardMaterial({roughness:.5}));emblem.material.clippingPlanes=[cutAt.main];emblem.position.set(20.45,G+15.15,Z+.24);scene.add(emblem);
new T.TextureLoader().load('emblem.png',t=>{t.colorSpace=T.SRGBColorSpace;emblem.material.map=t;emblem.material.needsUpdate=true;draw()});
// 벽시계: 지금 시각을 보여 준다
const clock=canvas(256,112,()=>{}),clockT=tex(clock);
const tick=()=>{const g=clock.getContext('2d'),d=new Date;g.fillStyle='#120606';g.fillRect(0,0,256,112);g.fillStyle='#ff3b2a';g.font='700 92px "Courier New",monospace';g.textAlign='center';g.textBaseline='middle';g.fillText(d.getHours()+':'+String(d.getMinutes()).padStart(2,'0'),128,60);clockT.needsUpdate=true;draw()};
b(M.black,-1.35,.25,G+10.9,G+11.65,Z,Z+.2);
{const m=mesh(new T.PlaneGeometry(1.5,.66),new T.MeshBasicMaterial({map:clockT,toneMapped:false}),-.55,G+11.275,Z+.21);m.castShadow=false}
const FLAG=V();let LED;
// 현관: 파란 차양, 검은 돌기둥, 네 단 돌계단
b(M.cream,-6.4,6.8,G,G+.02,Z,Z+.1);
{const bl=panel('#79add6','rgba(215,225,232,.75)',2,1,3.1,1.45,3),z1=Z+5.7,y0=G+3.75,y1=G+5.2;
b(bl,-6.2,6.6,y0,y1,Z,z1);b(M.gray,-6,6.4,y0-.03,y0+.01,Z,z1-.15);
b(M.rubber,-2.6,3,G+.6,G+.615,z1-1.9,z1-.7);for(const x of[-2.2,-.9,.4,1.7])b(M.cap,x,x+.9,G+.615,G+.62,z1-1.7,z1-.9);
for(const[x0,x1]of[[-3.3,-1.5],[1.9,3.7]])b(bl,x0,x1,G+.6,y0,Z,Z+.55);
b(M.dark,-1.5,1.9,G+.6,y0,Z,Z+.05);for(let i=0;i<3;i++){const x=-1.42+i*1.12;b(M.glass,x,x+1.02,G+.65,G+2.75,Z+.2,Z+.24,new T.Color('#33505a'));b(M.glass,x,x+1.02,G+2.85,y0-.1,Z+.2,Z+.24,new T.Color('#33505a'))}
for(let i=0;i<=3;i++)b(M.steel,-1.5+i*1.12,-1.42+i*1.12,G+.6,y0,Z+.17,Z+.3);b(M.steel,-1.5,1.9,G+2.75,G+2.85,Z+.17,Z+.3);
for(const x of[-1.6,.2,2])b(M.lamp,x-.4,x+.4,y0-.06,y0-.03,Z+3,Z+3.18);
for(const[i,x]of[-1.9,-.6,.7].entries())rod(M.steel,.06,V(x,y1,z1-1.8),V(x,y1+(i==1?10.6:8.6),z1-1.8));FLAG.set(-.54,y1+10.5,z1-1.8);O.position.set(-.6,y1+10.65,z1-1.8);O.scale.setScalar(.12);put(new T.SphereGeometry(1,14,10),M.steel)}

/* ---------- 제3관 ---------- */
TAG='b3';
const X0=-42.6,X1=-31.9,BT=G+11.9,NZ=-44;
const f3=i=>G+.5+3.45*i;
at(0,0,-14.4,0,()=>{const w=[[-40.6,-37.6],[-36.1,-33.1]];
 wall(M.brick,X0,X1,G,BT,0,[0,1,2].map(i=>[f3(i)+1,f3(i)+2.6,i?w:[]]),4);
 for(const y of[7.1,10.7])b(M.trim,X0-.05,X1+.06,G+y,G+y+.16,-.4,.09);b(M.trim,X0,-37.2,G+3.55,G+3.75,0,.09);
 for(const x of[-42.2,-37.1,-32.3])b(x<-42?M.trim:M.salmon,x-.16,x+.16,G+3.55,G+10.7,0,.1);b(M.salmon,-37.1,X1,G+3.55,G+3.75,0,.1);b(M.salmon,-37.1,X1,G+7.1,G+7.27,0,.1);
 b(M.pale,-36.8,-32.2,G+2.85,G+3.5,0,1.7);b(M.dark,-35.8,-32.7,G+.35,G+2.85,0,.04);for(let i=0;i<3;i++){b(M.glass,-35.7+i,-34.8+i,G+.4,G+2.7,.05,.08,new T.Color('#35505a'));b(M.steel,-35.8+i,-35.7+i,G+.35,G+2.85,.04,.12)}
 for(let i=0;i<3;i++)b(M.granite,-36.4,-32.2,G,G+.36-i*.12,0,.9+i*.32);for(let i=0;i<4;i++)b(M.black,-41.6+i*.5,-41.45+i*.5,G+3.1,G+3.22,0,.12);
 pipe(-41.7,G,BT-.6);for(let i=0;i<4;i++){b(M.gray,-40+i*1.4,-38.8+i*1.4,BT,BT+1.2,-5,-3.9);b(M.dark,-39.9+i*1.4,-38.9+i*1.4,BT+.15,BT+1.1,-3.9,-3.87)}});
{const y=f3(2)-.35;bank([[X0,BT,NZ],[X0,BT,-14.8],[X1,BT,-14.8],[X1,BT,-16.9]],[[X0,G,NZ],[X0,G,-14.8],[X1,G,-14.8],[X1,G,-16.9]],M.brick);bank([[X1,BT,-27.3],[X1,BT,NZ]],[[X1,G,-27.3],[X1,G,NZ]],M.brick);bank([[X0,y,NZ],[X1,y,NZ]],[[X0,G,NZ],[X1,G,NZ]],M.brick);b(M.roof,X0,X1,BT-.1,BT,NZ,-14.8)}b(M.trim,X0-.06,X1+.06,BT,BT+.12,NZ,-14.3);roofG(X0-.06,X1+.06,BT+.14,NZ+.41,-14.3);b(M.roofg,X0+.34,X1-.34,BT+.13,BT+.31,NZ-.45,NZ+.9);
// 동쪽(중정) 면
at(X1,0,0,PI/2,()=>{const w=[29,33.2,37.4].map(x=>[x,x+3]);
 wall(M.brick,27.6,41.4,C-.5,BT,.4,[1,2].map(i=>[f3(i)+1,f3(i)+2.7,w]),4);b(M.trim,27.6,41.4,f3(1)+2.7,f3(1)+2.88,.4,.52);b(M.trim,27.6,41.4,f3(2)+2.7,f3(2)+2.88,.4,.52);b(M.trim,27.6,41.4,C+.5,C+.68,.4,.5);b(M.salmon,40.6,40.95,C,f3(2)+2.8,.4,.6);
 // 파란 지붕의 벽돌 계단탑
 b(M.brick,41.4,43.6,C-.5,BT+1.4,0,3);b(M.capB,41.3,43.7,BT+1.4,BT+1.62,-.1,3.1);
 // 유리 전실과 계단
 b(M.gray,43.6,45.5,C-.2,C+1.4,-1.6,2.2);b(M.glass,43.65,45.45,C+1.4,C+3.9,-1.55,2.15,new T.Color('#2f5a50'));b(M.steel,43.65,45.45,C+3.45,C+3.55,2.13,2.2);for(const x of[43.65,44.55,45.45])for(const z of[-1.55,2.15])b(M.steel,x-.04,x+.04,C+1.4,C+3.9,z-.04,z+.04);b(std('#b98d5c',.6),43.5,45.7,C+3.9,C+4.25,-1.7,2.7);
 for(let i=0;i<8;i++)b(M.stair,43.85,45.3,C-.1,C+1.4-i*.175,2.2+i*.31,2.52+i*.31);
 for(const x of[43.6,45.26])poly([[2.2,0],[2.2,2.35],[4.9,1],[4.9,0]],.24,M.gwhite,x+.24,C-.05,0,true)});
// 필로티 위로 제2관과 이어지는 교실
TAG='br';
{const y=f3(2)-.35,W=[[-34.6,BZ],[X0,BZ],[X0,NZ]],P=(A,h)=>A.map(([x,z])=>[x,h,z]);
 bank(P(W,BT),P(W,y),M.brick);bank(P([[X1-.4,NZ],[X1-.4,BZ]],BT),P([[X1-.4,NZ],[X1-.4,BZ]],y),M.brick);roofG(X0-.06,X1-.34,BT+.14,BZ,NZ);
 at(X1,0,0,PI/2,()=>{wall(M.brick,44,53.2,y,BT,0,[[f3(2)+1,f3(2)+2.7,[[45,47.9],[49.2,52.2]]]],4);b(M.trim,44,53.2,y-.25,y,-.4,.1);b(M.trim,44,53.2,f3(2)+2.75,f3(2)+2.95,0,.14)});
 at(0,0,BZ,PI,()=>{b(M.trim,-X1,-X0+.1,y-.25,y,-.2,.12);b(M.trim,-X1,-X0+.1,f3(2)+2.75,f3(2)+2.95,0,.1);for(const[a,top]of[[37,BT],[41.7,y]]){b(M.trim,a,a+.85,C,top,-.5,.4);for(let k=0;k<5;k++)b(k%2?M.black:M.yellow,a-.02,a+.12,C+.15+k*.26,C+.41+k*.26,.3,.42)}b(M.dark,36.9,42.6,C+.02,C+.04,.5,.85)});
 const dish=canvas(256,256,g=>{g.fillStyle='#e9e8e2';g.fillRect(0,0,256,256);for(const[a,c,l]of[[96,'#cfcdc4',14],[88,'#f8f7f2',5]]){g.strokeStyle=c;g.lineWidth=l;g.beginPath();g.arc(128,128,a,0,7);g.stroke()}g.strokeStyle='#bdbab0';g.lineWidth=2;g.strokeRect(0,0,256,256)});
 b(world(std(0xffffff,.8,0,{map:tex(dish)}),1.1,1.1),X0,X1-.05,y-.3,y-.02,BZ,NZ);
 for(let i=0;i<3;i++){const x=-41+i*2.2;b(M.wood,x,x+2,C+.42,C+.48,NZ-.75,NZ-.25);b(M.wood,x,x+2,C+.6,C+.95,NZ-.25,NZ-.18);b(M.black,x+.1,x+.2,C,C+.42,NZ-.7,NZ-.25);b(M.black,x+1.8,x+1.9,C,C+.42,NZ-.7,NZ-.25)}}
TAG='b3';
// 서쪽 벽(사진): 왼쪽은 큰 창이 줄지은 교실, 가운데 파란 지붕 계단탑, 오른쪽은 작은 창과 반지하 창
REG='raw';{const y3=f3(2)-.35,cl=[[-49.6,-46.6],[-45.4,-42.4],[-41.2,-38.2],[-36.9,-33.9]],dk=new T.Color('#6f8fa6');b(M.brick,-43.2,-42.4,G,BT,-14.5,-14.06);
at(-43.2,0,0,-PI/2,()=>{const S1=[[-24.6,-22.8],[-18,-15.4]];
 wall(M.brick,-27.6,-14.06,G,BT,0,[[G+2.35,G+3.4,[[-26.8,-24],[-22.8,-19.8],[-18.6,-15.6]]],[f3(1)+1,f3(1)+2.5,S1],[f3(2)+1,f3(2)+2.5,S1]],2);
 wall(M.brick,-50.5,-32.2,G,y3,.45,[[f3(1)+.95,f3(1)+2.75,cl]],4);wall(M.brick,-58.6,-32.2,y3,BT,.45,[[f3(2)+.95,f3(2)+2.75,[[-57.8,-55],[-54.1,-51.3],...cl]]],4);
 for(const[y,h,x]of[[3.55,.32,-50.5],[7.02,.24,-58.6],[10.72,.24,-58.6]]){b(M.trim,x,-32.3,G+y,G+y+h,.45,.6);b(M.trim,-27.5,-14,G+y,G+y+h,0,.15)}
 for(const x of[-37.55,-41.8,-54.55,-58.4])b(M.trim,x-.17,x+.17,x<-51?y3:G+3.6,G+10.8,.45,.66);b(M.salmon,-50.6,-50.15,G+1.4,G+10.8,.45,.68);
 // 계단탑
 b(M.brick,-32.3,-27.5,G,BT+1.7,-8.4,1);b(M.capB,-32.7,-27.1,BT+1.7,BT+1.95,-8.7,1.4);
 for(const x of[-31.7,-28.5])b(M.salmon,x,x+.42,G+3.3,BT+.1,1,1.2);b(M.salmon,-31.7,-28.08,BT-.3,BT+.1,1,1.2);for(const y of[3.3,6.9])for(const x of[-31.7,-28.95])b(M.salmon,x,x+.87,G+y,G+y+.36,1,1.2);
 b(M.glass,-30.65,-29.15,G+1.2,BT-.75,1,1.05,dk);for(const x of[-30.7,-29.15])b(M.steel,x,x+.07,G+1.2,BT-.75,1,1.12);for(let k=0;k<9;k++)b(M.steel,-30.65,-29.15,G+1.2+k*1.18,G+1.27+k*1.18,1,1.12);
 for(const[x,z]of[[-46,.6],[-33,.6],[-27.2,.15]])at(x,0,z,0,()=>pipe(0,G+1,BT-.6));for(const[x,y]of[[-25.8,6.3],[-20.6,6.5],[-21.4,9.9],[-26,10.1],[-20.9,3.1],[-20.4,3.1]])b(M.steel,x-.11,x+.11,G+y-.11,G+y+.11,0,.13)})}REG='m';

/* ---------- 제2관 ---------- */
TAG='b2';REG='b2';
const g2=i=>B2+3.5*i,T2=g2(3)+1.6,w2=[...Array(14)].map((_,i)=>[-30.6+i*4.45,-27.4+i*4.45]);
at(0,0,BZ,0,()=>{
 wall(M.brick,-24.2,31.6,C,g2(2)+.2,0,[0,1].map(i=>[g2(i)+.95,g2(i)+2.75,w2.filter(([a,c])=>a>-24&&(i||c<-3.4||a>4.9))]),4);
 wall(M.brickR,-31.5,31.6,g2(2)+.2,T2,0,[[g2(2)+.95,g2(2)+2.75,w2]],4);
 b(M.trim,-31.5,31.6,g2(2)+.75,g2(2)+.88,0,.12);b(M.cap,-31.5,31.6,g2(2)+2.85,g2(2)+3.02,0,.65);b(M.cap,-31.6,31.7,T2,T2+.2,-10.6,.1);
 for(const i of[1,2])b(i==1?M.salmonW:M.trim,-31.5,31.6,g2(i)-.35,g2(i)-.05,0,.62);
 w2.forEach(([a,c],i)=>{const x=c+.62;if(i<13&&x>-23&&(x<-3.6||x>5.4))b(i%4==2?M.gray:M.salmonW,x-.24,x+.24,C-.2,g2(2)-.05,0,.68)});
 for(let i=1;i<7;i++)pipe(-26.7+i*8.9,g2(2),T2-1.1);
 b(M.cap,31.05,31.7,C,g2(2)+3.02,0,.66);
 // 서쪽 끝(필로티 옆) 출입문과 화강석 계단
 {const y=B2;b(M.granite,-28.6,-24.2,C-.1,y,0,.6);for(let i=0;i<9;i++)b(M.granite,-28.2,-24.6,C-.1,y-(i+1)*.15,.6+i*.25,.87+i*.25);for(const x of[-28.15,-24.1])poly([[0,0],[0,2.45],[.6,2.45],[2.95,.95],[2.95,0]],.45,M.gray,x,C-.05,0,true);
  b(M.salmonW,-24.5,-23.6,C-.2,g2(2)-.05,0,1.1);b(M.salmonW,-29,-23.6,y+2.9,y+3.35,0,1.1);b(M.dark,-28.3,-24.5,y,y+2.85,0,.05);for(const[a,e]of[[-28.2,-27.1],[-27,-26.1],[-26,-25.1]]){b(M.glass,a,e,y+.06,y+2.1,.06,.1,new T.Color('#2f5a50'));b(M.glass,a,e,y+2.2,y+2.8,.06,.1,new T.Color('#2f5a50'));b(M.steel,e,e+.09,y,y+2.85,.06,.16)}b(M.steel,-28.3,-25,y+2.1,y+2.2,.06,.16)}
 // 현관: 살구색 벽, 네모 구멍, 종
 const pz=3.4,m=M.salmonW,a=-3.3,c=5.3,y=B2;
 b(m,a,c,y+3,y+3.75,0,pz);b(M.pale,a+.4,c-.4,y+2.95,y+3,.1,pz-.4);
 b(m,c-.42,c,y,y+3,pz-.5,pz);b(m,a,a+.42,y,y+.95,0,pz);b(m,a,a+.42,y+2.25,y+3,0,pz);b(m,a,a+.42,y+.95,y+2.25,0,.9);b(m,a,a+.42,y+.95,y+2.25,2.4,pz);
 mesh(new T.LatheGeometry([[.02,.3],[.1,.28],[.13,.1],[.2,0]].map(p=>new T.Vector2(...p)),16),std('#3a2b20',.5,.6),a+.2,y+1.65,1.5);rod(M.black,.015,V(a+.2,y+1.95,1.5),V(a+.2,y+2.25,1.5));
 b(M.granite,a,c,C-.1,y,0,pz);b(M.dark,a+.45,c-.45,y,y+2.95,0,.06);for(let i=0;i<6;i++){const x=a+.5+i*1.28;b(M.glass,x,x+1.18,y+.05,y+2.3,.1,.14,new T.Color('#2f4a4e'));b(M.steel,x+1.18,x+1.28,y,y+2.95,.08,.18)}b(M.steel,a+.45,c-.45,y+2.3,y+2.4,.08,.18);
 b(M.rubber,-1.2,3.2,y,y+.02,1,2.8);
 for(let i=0;i<9;i++)b(M.granite,-2.6,4.6,C-.1,y-(i+1)*.15,pz+i*.3,pz+.32+i*.3);
 for(const x of[-2.6,5])poly([[-.1,0],[-.1,2.5],[.4,2.5],[2.8,1],[2.8,0]],.4,M.granite,x,C-.05,pz,true);
 // 경사로
 // 경사로: 현관 옆으로 바로 이어져 오르고, 중간 참에서 꺾여 되돌아 내려온다
 {const h=(y-C)/2,X=5.3,L=5.4,E=X+L+1.5;poly([[0,0],[0,2*h],[L,h],[L+1.5,h],[L+1.5,0]],1.6,M.pale,X,C,.7);poly([[.5,0],[.5,.04],[L,h],[L+1.5,h],[L+1.5,0]],1.6,M.pale,X,C,2.5);poly([[.5,0],[.5,.38],[L,h+.34],[L+1.5,h+.34],[L+1.5,0]],.2,M.pale,X,C,4.1);b(M.pale,X+L,E,C,C+h,2.2,2.6);
  slopeRail(V(X+.15,y,2.25),V(X+L,C+h,2.25));slopeRail(V(X+.6,C+.38,4.2),V(X+L,C+h+.34,4.2),.7);slopeRail(V(X+L,C+h+.34,4.2),V(E-.1,C+h+.34,4.2),.7);slopeRail(V(E-.08,C+h,.8),V(E-.08,C+h,4.1))}});
{const a=-31.5,e=31.6,s=BZ-.4,n=BN+.4,P=(A,h)=>A.map(([x,z])=>[x,h,z]),full=[[a,s],[e,s],[e,n],[a,n],[a,s]],open=[[-24.4,s],[e,s],[e,n],[a,n],[a,s],[-28.1,s]];bank(P(full,g2(1)-.05),P(full,C),M.brick);bank(P(open,g2(2)-.1),P(open,g2(1)-.05),M.brick)}b(M.brickR,-31.5,31.6,g2(2)-.1,T2,BN+.4,BZ-.4);b(M.roofg,-31.2,31.3,T2+.1,T2+.23,BN+.3,BZ-.3);
const bands=(x0,x1,z0)=>{for(const y of[C+.9,g2(1)-.35,g2(1)+.7,g2(1)+2.85,g2(2)+.7,g2(2)+2.85])b(M.trim,x0,x1,y,y+.2,z0-.1,z0+.1)};
at(-31.5,0,0,-PI/2,()=>bands(BN,BZ,.02));at(31.6,0,0,PI/2,()=>{bands(-BZ,-BN,.02);for(const i of[0,1,2])win(60.7,62.2,g2(i)+.95,g2(i)+2.75,.24,2);pipe(62.75,C,T2-1,M.steel)});   // 옆면: 층마다 두 짝 창 하나와 물받이(사진)
at(0,0,BN,PI,()=>{const rows=i=>[g2(i)+.95,g2(i)+2.65,w2.map(([a,c])=>[a-.08,c-.4])];
 wall(M.brick,-31.6,31.5,C,g2(2)+.2,0,[rows(0),rows(1)],4);wall(M.brickR,-31.6,31.5,g2(2)+.2,T2,0,[rows(2)],4);bands(-31.6,31.5,0);b(M.cap,-31.7,31.6,T2,T2+.2,-.3,.15);for(let i=0;i<7;i++)pipe(-26.9+i*8.9,C,T2-1);
 const tall=(a,c,y0,y1,z)=>{b(M.glass,a,c,y0,y1,z,z+.05,new T.Color('#8fb4c8'));for(const x of[a,(a+c)/2,c])b(M.alu,x-.03,x+.03,y0,y1,z,z+.1);for(let y=y0;y<=y1+.01;y+=(y1-y0)/Math.round((y1-y0)/.8))b(M.alu,a,c,y-.03,y+.03,z,z+.1)};
 // 뒤로 튀어나온 계단탑 셋
 for(const[x0,x1,d,h,glass]of[[24.3,31.5,5.6,3.4,1],[-6.6,7,4.6,.9,0],[-30,-22.5,4.8,1.6,1]]){const top=T2+h,gx=(x0+x1)/2;
  if(glass){wall(M.brick,x0,x1,C,g2(2)+.2,d,[[C+1.6,g2(2)-.9,[[gx-1,gx+1]]]],1,false);for(let y=C+1.8;y<g2(2)-1;y+=1.45)b(M.alu,gx-1,gx+1,y,y+.1,d-.2,d-.08);wall(M.brickR,x0,x1,g2(2)+.2,top,d,[[g2(2)+1.8,g2(2)+3.6,[[gx-1,gx+1]]]],1,false)}
  else{b(M.brick,x0,x1,C,g2(2)+.2,0,d);b(M.brickR,x0,x1,g2(2)+.2,top,0,d);for(let i=0;i<3;i++)for(const x of[gx+1.9,gx+4.4])win(x,x+1.5,g2(i)+1.4,g2(i)+2.4,d+.22,2);tall(-5.9,-4.3,C+1.4,C+5.6,d);tall(-1.8,-.1,C+1.4,C+5.6,d);tall(-1.8,-.1,C+7,C+9.2,d);at(x0,0,0,-PI/2,()=>{tall(d-1.9,d-.4,C+1,C+5.6,0);tall(d-1.9,d-.4,C+7.6,C+12.6,0);pipe(d-3.2,C+.6,g2(2)+2)});for(let k=0;k<8;k++)b(k%2?M.black:M.yellow,x0-.04,x0+.16,C+.7+k*.18,C+.88+k*.18,d-.12,d+.05)}
  b(M.brick,x0,x1,C,g2(2)+.2,0,d-.4);b(M.brickR,x0,x1,g2(2)+.2,top,0,d-.4);b(M.cap,x0-.15,x1+.15,top,top+.25,-.3,d+.15);b(M.roofg,x0+.2,x1-.2,top+.2,top+.27,-.3,d-.2);
  for(const y of[C+3.6,g2(2)-.6,g2(2)+1.5,g2(2)+3.7])if(y<top){b(M.trim,x0-.08,x0+(glass?2.5:x1-x0),y,y+.22,.1,d+.08);if(glass)b(M.trim,x1-2.5,x1+.08,y,y+.22,.1,d+.08)}
  if(glass)for(const x of[x0-.02,x1-.12])b(M.yellow,x,x+.14,C+1.2,C+2.6,d-.02,d+.03)}});

REG='m';
/* ---------- 아치 연결복도 ---------- */
TAG='tree';
function arch(x,z0,z1,w,yEdge,rise,posts,truss,y0=C){const n=16,L=z1-z0,g=new T.PlaneGeometry(1,L,n,1),p=g.attributes.position,Y=t=>yEdge+rise*Math.sin(PI*t);
 for(let i=0;i<p.count;i++){const t=p.getX(i)+.5;p.setXYZ(i,(t-.5)*w,Y(t),-p.getY(i))}g.computeVertexNormals();
 const st=tex(canvas(64,512,c=>{c.fillStyle='#f1f2f1';c.fillRect(0,0,64,256);c.fillStyle='#b6b8b7';c.fillRect(0,256,64,256)}));st.repeat.set(1,L/2.6);
 mesh(g,std(0xffffff,.35,.05,{map:st,side:T.DoubleSide}),x,0,(z0+z1)/2);
 for(let z=z0;z<=z1+.01;z+=.85){let a=null;for(let k=0;k<=10;k++){const q=V(x+(k/10-.5)*w,Y(k/10)-.05,z);if(a)rod(M.pipe,.025,a,q);a=q}}
 for(const t of[.25,.5,.75])rod(M.pipe,.022,V(x+(t-.5)*w,Y(t)-.06,z0),V(x+(t-.5)*w,Y(t)-.06,z1));
 for(const s of[-1,1]){const X=x+s*w*.47;rod(M.steel,.05,V(X,yEdge,z0),V(X,yEdge,z1));if(truss){rod(M.steel,.05,V(X,yEdge-.38,z0),V(X,yEdge-.38,z1));for(let z=z0;z<z1-.3;z+=.4){rod(M.steel,.018,V(X,yEdge-.38,z),V(X,yEdge,z+.4));rod(M.steel,.018,V(X,yEdge,z),V(X,yEdge-.38,z+.4))}}
  for(const z of posts){rod(M.steel,.075,V(X,y0,z),V(X,yEdge,z));if(y0==C)rod(M.black,.095,V(X,y0+.12,z),V(X,y0+1.7,z));rod(M.trim,.15,V(X,y0,z),V(X,y0+.08,z))}}}
arch(1,-50.4,-41.6,5.2,C+5.2,.85,[-42.4],1);arch(1,-41.9,TZ+.3,2.9,C+2.6,.55,[-41.6,-39.4,-37.2,-35,-33.5],0);

/* ---------- 경비실, 체육관 ---------- */
TAG='';
REG='raw';at(3,0,4.4,0,()=>{at(0,0,-20,0,()=>{wall(M.brick,34.6,40,G,G+4.1,0,[[G+1.2,G+2.65,[[37,39.75]]]],3);b(M.brick,34.6,40,G,G+4.1,-7.5,-.4);b(M.cap,34.5,40.1,G+4.1,G+4.3,-7.6,.1);b(M.trim,36.7,40.4,G+2.68,G+2.86,-2.7,.4);b(M.trim,36.8,40.2,G+1.02,G+1.18,-2.5,.2);b(M.trim,34.58,40.04,G,G+.38,-7.5,.04)});
at(40,0,0,PI/2,()=>{win(20.25,22.3,G+1.2,G+2.65,.2,3);b(M.trim,20,20.25,G+1.18,G+2.68,-.3,.06);for(const x of[24.6])b(std('#7a4326',.7),x,x+1,G+.1,G+2.2,0,.06);win(24.75,25.45,G+1.2,G+2.05,.24,1,false)});
{const g=[];for(let k=0;k<=6;k++){const t=k/6;g.push([40+t*1.5,G+2.75-t*t*.55])}for(let k=0;k<6;k++)bank([[g[k][0],g[k][1],-27.2],[g[k][0],g[k][1],-23.6]],[[g[k+1][0],g[k+1][1],-27.2],[g[k+1][0],g[k+1][1],-23.6]],k%2?M.gwhite:M.gray)}});REG='gym';
const GX=50,GZ=-17;TAG='gym';
// 체육관 창: 벽 안쪽으로 깊이 물러나 있고, 위는 큰 유리, 아래 1/3은 여닫는 작은 창
const winD=(p,q,a,c,z,n)=>{const w=(q-p)/n,m=a+(c-a)*.34;b(M.black,p,q,a,c,z-.06,z-.03);for(let i=0;i<n;i++){const x=p+i*w;b(M.glass,x,x+w,m,c,z-.02,z,tint[(i*3+Math.abs(p*7|0))%4]);for(const k of[0,1])b(k==i%2?M.curtain:M.glass,x+k*w/2,x+(k+1)*w/2,a,m,z-.02,z,k==i%2?cloth[i%4]:tint[(i+k)%4]);b(M.alu,x+w/2-.025,x+w/2+.025,a,m,z,z+.06)}
  for(let i=0;i<=n;i++)b(M.alu,p+i*w-.045,p+i*w+.045,a,c,z,z+.08);for(const y of[a+.04,m,c-.04])b(M.alu,p,q,y-.04,y+.04,z,z+.09)};
const wallD=(mat,x0,x1,y0,y1,d,rows,n)=>{let y=y0;for(const[a,c,ops]of rows){b(mat,x0,x1,y,a,-d-.35,0);let x=x0;for(const[p,q]of ops){if(p>x)b(mat,x,p,a,c,-d-.35,0);winD(p,q,a,c,-d,n);x=q}if(x1>x)b(mat,x,x1,a,c,-d-.35,0);y=c}b(mat,x0,x1,y,y1,-d-.35,0)};
{const t=GY+11.4,ft=i=>GY+.6+3.6*i;
at(0,0,GZ,0,()=>{const bay=[[56.1,61.2],[62.3,67.4],[68.5,73.6],[74.7,79]];
 // 왼쪽 계단실: 아래층은 넓은 창, 위 두 창은 작고 서로 엇갈려 있다
 wallD(M.gwhite,GX,53.4,GY,t,.6,[[ft(0)+.6,ft(0)+2.4,[[51.5,53.4]]],[ft(2)+.1,ft(2)+1.7,[[51.3,52.7]]]],2);wallD(M.gwhite,53.4,55.7,GY,t,.6,[[ft(0)+.6,ft(0)+2.4,[[53.4,54.9]]],[ft(1)+1.9,ft(1)+3.3,[[53.7,54.8]]]],2);
 wallD(M.gwhite,55.7,80,GY,t,.6,[0,1,2].map(i=>[ft(i)+.55,ft(i)+(i==2?2.5:2.75),bay]),2);for(const[x,y]of[[52.1,ft(2)+2.4],[53.3,ft(2)+2.2],[58.7,ft(1)-.45],[60.9,ft(1)-.45]]){O.position.set(x,y,.06);O.rotation.set(0,0,0);O.scale.setScalar(.12);put(new T.SphereGeometry(1,12,8),M.steel)}pipe(50.75,GY,t-.2);pipe(67.95,GY,t-.4);pipe(79.6,GY,t-.4);
 b(conc('#b3a392',.05,4,4),GX+4.2,80.3,t+.1,t+1.6,-1,1.45);b(conc('#b3a392',.05,4,4),GX+4.5,80.1,t-.25,t+.1,-1,1.15);pipe(55.75,GY,t-.4)});
b(M.gwhite,GX+.95,80,GY,t,-50,GZ-.95);b(M.gwhite,GX,80,t,t+.4,-50,GZ);b(M.gwhite,GX+7,80,GY,GY+8.2,-62,-50);
{const s=new T.Shape;s.moveTo(56,0);s.lineTo(56,1.4);s.quadraticCurveTo(66,6.6,79,1.4);s.lineTo(79,0);s.closePath();mesh(new T.ExtrudeGeometry(s,{depth:31.4,bevelEnabled:false,curveSegments:24}),M.metal,0,t+.4,-49.4);
 const e=new T.Shape;e.moveTo(55.4,1.3);e.quadraticCurveTo(66,7,79.6,1.3);e.lineTo(79.6,1.8);e.quadraticCurveTo(66,7.6,55.4,1.8);e.closePath();mesh(new T.ExtrudeGeometry(e,{depth:.9,bevelEnabled:false,curveSegments:24}),std('#b99f80',.6),0,t+.4,-17.9)}
// 도로 쪽(서쪽) 면: 흰색·노란색 판, 회색 계단탑
at(GX,0,0,-PI/2,()=>{for(let i=0,x=-42.5;i<3;i++,x+=8.5){wallD(M.gyel,x,x+5,GY,t,.35,[0,1,2].map(k=>[ft(k)+.75,ft(k)+2.55,[[x,x+5]]]),2);b(M.gwhite,x+5,x+8.5,GY,t,-.75,.05)}pipe(-35.6,GY+4.6,t-.8);
 // 회색 계단탑과 긴 유리창
 wall(M.metal,-50,-42.5,GY,t+1.8,1,[[GY+.8,t-.4,[[-48.2,-44.2]]]],2,false);for(let y=GY+2.2;y<t-.8;y+=1.35)b(M.alu,-48.2,-44.2,y,y+.09,.8,.93);b(M.metal,-50,-42.5,GY,t+1.8,-6,.6);b(M.trim,-50.05,-42.45,GY,GY+.3,.6,1.06);
 for(let x=-49.6;x<-42.6;x+=.7)if(x<-48.5||x>-44)b(M.gray,x,x+.1,GY+.3,t+1.8,1,1.07);
 // 화강석 현관: 왼쪽 기둥이 비스듬하다
 b(M.gray,-43.4,-32.9,GY+3,GY+4.5,0,2.1);poly([[-42.6,0],[-44.6,5],[-39.6,5],[-39.6,0]],.8,M.gray,0,GY,1.4);b(M.gray,-34.4,-32.8,GY,GY+5,1.4,2.2);
 for(let i=0;i<3;i++)b(M.granite,-39.6,-34.4,GY,GY+.45-i*.15,0,1.2+i*.3);b(M.dark,-39.4,-33.8,GY+.45,GY+3,0,.1);for(let i=0;i<4;i++)b(M.glass,-39.2+i*1.36,-38+i*1.36,GY+.5,GY+2.8,.1,.14,new T.Color('#3d5a66'));
 // 기둥 위에 뜬 낮은 별관
 wall(M.gwhite,-62,-50,GY+3,GY+8.2,0,[[GY+4.5,GY+6.3,[[-58.2,-51.6]]]],4,false);b(M.gwhite,-62,-50,GY+3,GY+8.2,-7,-.4);b(M.pale,-62,-50,GY,GY+3,-7.1,-6.9);rod(M.gray,.42,V(-60.8,GY,-1),V(-60.8,GY+3,-1));rod(M.gray,.07,V(-61.6,GY+.2,-.5),V(-61.6,GY+3,-.5))});
// 북쪽 면: 창과 은색 배기관
at(0,0,-62,PI,()=>{wall(M.gwhite,-80,-50,GY+3,GY+8.2,.1,[[GY+4.6,GY+6.2,[[-77,-74],[-71,-68],[-65,-62],[-56.6,-53]]]],3,false);for(const x of[-60,-61.2,-66.6]){rod(M.alu,.36,V(x,GY+1,.6),V(x,GY+9,.6));rod(M.alu,.36,V(x,GY+9,.6),V(x,GY+9,-1))}})}

/* ---------- 뒤편 윗마당: 고교 급식실, 창고 ---------- */
TAG='hs';REG='m';
at(-8,0,0,-PI/2,()=>{wall(M.brickR,-98,-78,H,H+4,0,[[H+1.4,H+2.7,[[-90,-86],[-84,-82.4]]]],4);b(M.trim,-85.5,-79.5,H+2.95,H+3.9,0,1.1);b(M.trim,-95.5,-91.5,H+2.95,H+3.9,0,1.1);b(M.gray,-94.4,-93,H,H+2.3,0,.05);for(const z of[-97,-80.3])b(M.brickR,z,z+1.3,H+4,H+7.25,-1,.04);
 poly([[-97,0],[-97,3.2],[-88,5.2],[-79,3.2],[-79,0]],26,M.gable,0,H+4,-26);poly([[-97.5,3.1],[-88,5.2],[-78.5,3.1],[-78.5,3.35],[-88,5.5],[-97.5,3.35]],26.6,std('#8b939b',.5,.3),0,H+4,-26.3)});
b(M.brickR,-7.6,18,H,H+4.2,-98,-78);
TAG='';
REG='raw';at(-2.5,0,4.65,0,()=>{
/* ---------- 조회대 ---------- */
b(M.pale,-3.1,3.1,0,G-.18,-4.6,0);b(M.pale,-3.3,3.3,G-.2,G,-4.6,0);
for(const s of[-1,1]){const x=(a,c)=>s<0?[-c,-a]:[a,c];
 b(M.pink,...x(2.15,3.3),G-.2,G+.02,0,1.15);b(M.pale,...x(2.5,3.2),G-.42,G-.2,0,.8);
 const top=G,low=.92,n=8,run=1.5/n,rise=(top-low)/n,pt=[[2.2,top+.02]];
 for(let i=0;i<n;i++){const X=2.15-i*run;pt.push([X,top+.02-i*rise],[X,top+.02-(i+1)*rise])}
 pt.push([.65,low],[.65,low-.42],[2.2,top-.42]);
 poly(pt.map(([X,y])=>[s*X,y]),1.1,M.pink,0,0,.02);
 for(let i=0;i<n;i++)b(M.stair,...x(2.15-(i+1)*run,2.15-i*run),top-(i+1)*rise+.02,top-(i+1)*rise+.05,.04,1.08);
 // 난간
 const P=[V(s*3.2,G+1,.05),V(s*3.2,G+1,1.1),V(s*2.15,G+1,1.1),V(s*.68,low+1,1.1),V(s*.68,low+.75,1.2),V(s*.68,.95,1.9),V(s*.68,0,1.95)];
 for(let i=1;i<P.length;i++)rod(M.steel,.036,P[i-1],P[i]);
 for(const q of P.slice(0,4)){rod(M.steel,.036,q,V(q.x,q.y-1,q.z));O.position.copy(q);O.scale.setScalar(.06);put(new T.SphereGeometry(1,12,8),M.steel)}
 for(let i=1;i<11;i++){const t=i/11;rod(M.steel,.014,V(s*(2.15-1.47*t),G+.98-t*(G-low),1.1),V(s*(2.15-1.47*t),G-t*(G-low)+.05,1.1))}
 for(let i=1;i<7;i++)rod(M.steel,.014,V(s*(2.15+i*.15),G+.98,1.1),V(s*(2.15+i*.15),G,1.1));
 rod(M.steel,.04,V(s*1.75,G,.1),V(s*1.75,G+2.4,.1));
 for(const z of[-.25,-3.9])b(M.pale,...x(2.55,3),G,G+2.5,z-.22,z+.22);
 rod(M.steel,.05,V(s*3.28,.1,.12),V(s*3.28,G+2.7,.12));
 // 창살 창문
}
for(const x of[-2,0,2]){b(M.black,x-.62,x+.62,1.2,1.82,0,.02);b(M.dark,x-.68,x+.68,1.14,1.2,0,.08);b(M.dark,x-.68,x+.68,1.82,1.88,0,.08);for(let i=0;i<=11;i++)rod(M.pipe,.013,V(x-.6+i*.109,1.2,.07),V(x-.6+i*.109,1.82,.07))}
for(let i=0;i<20;i++)rod(M.steel,.014,V(-1.7+i*.179,G,.05),V(-1.7+i*.179,G+.92,.05));rod(M.steel,.032,V(-1.75,G+.93,.05),V(1.75,G+.93,.05));
b(M.stair,-.65,.65,0,.92,0,1.15);for(let i=0;i<4;i++)b(M.stair,-.62,.62,0,.92-(i+1)*.184,1.15+i*.22,1.37+i*.22);
// 지붕(아래쪽이 꺾인 보)과 전광판
poly([[-3.15,2.9],[-3.15,2],[-2.5,2],[-1.7,2.32],[1.7,2.32],[2.5,2],[3.15,2],[3.15,2.9]],.4,M.pale,0,G,-.2);b(M.pale,-3.15,3.15,G+2.45,G+2.9,-4.3,-.2);b(M.trim,-3.25,3.25,G+2.88,G+2.96,-4.4,.24);
b(M.black,-2.65,2.65,G+2.3,G+3.02,.2,.42);
{const t=LED=label(5.2,.64,1300,160,g=>g.fillRect(0,0,1300,160));
 t.material=new T.MeshBasicMaterial({map:t.material.map,toneMapped:false,color:new T.Color(1.6,1.6,1.6)});t.position.set(0,G+2.66,.43);t.applyMatrix4(F)}
{const horn=new T.LatheGeometry([[.03,0],[.05,.12],[.1,.24],[.24,.36],[.25,.37]].map(p=>new T.Vector2(...p)),20);horn.rotateX(Math.PI/2);const hm=std('#a7b0b0',.5,.35,{side:T.DoubleSide}),lm=std('#7fa7a3',.35,.4,{side:T.DoubleSide});
for(const[x,y,m,r]of[[-2.35,3.35,hm,-.25],[-.25,3.35,hm,-.1],[2.4,3.35,hm,.3],[.15,3.2,lm,0],[-2.95,3.1,lm,-.2],[2.9,3.1,lm,.2]]){const h=mesh(horn,m,x,G+y,-.05);h.rotation.y=r;rod(M.dark,.03,V(x,G+2.9,-.1),V(x,G+y,-.05))}}
// 조회대 옆 물건: 분리수거함, 소화기, 고깔
b(M.steel,-2.95,-1.35,.06,1,.25,.85);for(let i=0;i<4;i++){b(M.dark,-2.91+i*.4,-2.59+i*.4,.78,.92,.85,.86);b(M.alu,-2.95+i*.4,-2.93+i*.4,.06,.78,.85,.865)}
for(const x of[1.55,1.72]){rod(M.red,.075,V(x,0,.4),V(x,.42,.4));rod(M.black,.03,V(x,.42,.4),V(x,.52,.4))}
b(M.yellow,-1.25,-.85,0,.32,.3,.7);

});REG='m';
TAG='';
/* ---------- 스탠드와 차양: 조회대 양쪽 + 넓은 계단 + 동쪽 작은 스탠드 ---------- */
const N=7,sd=.6,sh=G/N,archZ=t=>[4.42+Math.sin(PI*(t*.93+.02))*1.05+t*.25,-.7-3.4*t];
function stand(x0,x1,edgeL,edgeR){
 for(let i=0;i<N;i++){b(M.stand,x0,x1,0,(i+1)*sh,-(i+1)*sd,-i*sd);b(M.wood,x0,x1,(i+1)*sh,(i+1)*sh+.045,-i*sd-.34,-i*sd+.03)}
 const w=(x,m)=>poly([[.45,0],[.45,.55],[-4.25,G+.62],[-4.6,G+.62],[-4.6,0]],.3,m,x,0,0,true);if(edgeL)w(x0,edgeL);if(edgeR)w(x1+.3,edgeR)}
function canopy(x0,x1,s){const L=x1-x0,g=new T.PlaneGeometry(L,1,1,20),p=g.attributes.position;
 for(let i=0;i<p.count;i++){const[y,z]=archZ(.5-p.getY(i));p.setXYZ(i,p.getX(i),y,z)}g.computeVertexNormals();
 const st=tex(canvas(512,256,(c,w,h)=>{c.fillStyle='#f3f5f6';c.fillRect(0,0,256,h);c.fillStyle='#969ba1';c.fillRect(256,0,256,h);c.fillStyle='rgba(60,64,70,.55)';for(const q of[0,254,508])c.fillRect(q,0,5,h)}));st.repeat.set(L/2.6,1);
 mesh(g,std(0xffffff,.32,.1,{map:st,side:T.DoubleSide,envMapIntensity:1.1}),(x0+x1)/2);
 for(const t of[0,1]){const[y,z]=archZ(t);rod(M.steel,.05,V(x0,y,z),V(x1,y,z))}
 for(let X=x0;X<=x1+.01;X+=1.3){let a=null;for(let k=0;k<=8;k++){const[y,z]=archZ(k/8),q=V(X,y-.05,z);if(a)rod(M.dark,.022,a,q);a=q}}
 const n=Math.round((L-2.4)/3.1);for(let i=0;i<=n;i++){const X=x0+1.2+(L-2.4)*i/n,[yf]=archZ(.12),[yb]=archZ(.86);
  rod(M.steel,.062,V(X,sh*2,-1.1),V(X,yf,-1.1));O.position.set(X,sh*2+.05,-1.1);O.scale.set(.15,.1,.15);put(CYL,M.steel);rod(M.steel,.055,V(X+.7*s,G,-4.5),V(X+.7*s,yb,-3.7));
  rod(M.steel,.1,V(X,yb-.3,-3.2),V(X,7.35,-3.35));rod(M.steel,.025,V(X,7.35,-3.35),V(X,7.75,-3.35));rod(M.steel,.034,V(X,7,-3.3),V(X+1.6*s,5.35,-2.2))}}
const steps=(x0,x1)=>{for(let i=0;i<14;i++)b(M.stair,x0,x1,0,(i+1)*G/14,-(i+1)*.32,-i*.32)};
stand(-30,-4.95,M.wood,M.pink);stand(4.95,23.2,M.pink,M.wood);stand(28.6,36.6,M.block,0);canopy(-31,-3.95,-1);canopy(3.95,24,1);canopy(27.6,36,1);
steps(-35.6,-30.3);steps(23.5,28.3);poly([[.6,0],[.6,.5],[-4.18,G+.1],[-4.18,0]],.5,M.block,-35.6,0,0,true);
for(const s of[-1,1]){const x=(a,c)=>s<0?[-c,-a]:[a,c];for(let i=0;i<13;i++)b(M.stair,...x(3.35,4.65),0,(i+1)*G/13,-(i+1)*.32,-i*.32);
 rod(M.steel,.03,V(s*4.5,1.25,.2),V(s*4.5,G+1,-4.1));rod(M.steel,.03,V(s*4.5,1.25,.2),V(s*4.5,.3,.2));rod(M.steel,.03,V(s*4.5,G+1,-4.1),V(s*4.5,G,-4.1))}
M.chk=world(std(0xffffff,.88,0,{map:tex(canvas(512,512,g=>{for(let j=0;j<16;j++)for(let i=0;i<16;i++){const v=(R()<.3?205:R()<.5?128:162)+R(-9,9);g.fillStyle=`rgb(${v},${v-2},${v-6})`;g.fillRect(i*32,j*32,31,31)}noise(g,512,512,9000,.08,3)}))}),4.8,4.8);
M.tree2=M.tree.clone();M.tree3=M.tree.clone();M.pole=std('#e2562c',.5);M.lime=std('#9fd23a',.5);M.pink2=std('#ee9db4',.8);M.bluep=std('#2f7fce',.8);M.greenp=std('#3f9478',.85);M.redp=std('#96524e',.95);M.soil=conc('#a9764a',.1,4,4);M.gbrick=brick(12,52,38,'#a89a8c',1.6,1.5,8,20);M.gran=conc('#c2c2bd',.05,2,2);
TAG='';
/* ---------- 바닥 ---------- */
// 물결 모양 보도블록: 회색과 붉은색 줄
{const c=canvas(1024,1024,g=>{const n=24,u=1024/n;for(let j=0;j<n;j++)for(let i=0;i<n;i++){const red=(Math.floor(j/4)%2)&&R()<.9||R()<.05,v=R(-9,9);g.fillStyle=red?`rgb(${186+v},${128+v},${112+v})`:`rgb(${186+v},${179+v},${160+v})`;g.fillRect(i*u,j*u,u+1,u+1)}
 noise(g,1024,1024,14000,.08,3);g.strokeStyle='rgba(78,66,54,.75)';g.lineWidth=3;for(let k=0;k<=n;k++){for(const f of[0,1]){g.beginPath();for(let q=0;q<=n*10;q++){const a=q*u/10,o=k*u+Math.sin(q*PI/5)*u*.13;f?g.lineTo(o,a):g.lineTo(a,o)}g.stroke()}}});
 M.zig=world(std(0xffffff,.9,0,{map:tex(c)}),5.4,5.4);M.zig.map.repeat.set(1/5.4,1/5.4)}
// 높낮이가 바뀌는 길: 윗면과 양옆 옹벽
function ramp(P0,x0,x1,mat,side){const pts=[P0[0]];for(let i=1;i<P0.length;i++){const[a,p]=P0[i-1],[c2,q]=P0[i],n=Math.ceil(Math.abs(c2-a)/4);for(let k=1;k<=n;k++)pts.push([a+(c2-a)*k/n,p+(q-p)*k/n])}const pos=[],sp=[];const q=(a,...v)=>a.push(...v);
 for(let i=0;i<pts.length-1;i++){const[z,y]=pts[i],[Z2,Y2]=pts[i+1];q(pos,x0,y,z,x1,y,z,x1,Y2,Z2,x0,y,z,x1,Y2,Z2,x0,Y2,Z2);for(const x of[x0,x1])q(sp,x,-.2,z,x,y,z,x,Y2,Z2,x,-.2,z,x,Y2,Z2,x,-.2,Z2)}
 for(const[p,m]of[[pos,mat],[sp,side]]){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(p.length/3*2),2));g.computeVertexNormals();const k=m.clone();k.onBeforeCompile=m.onBeforeCompile;k.side=T.DoubleSide;mesh(g,k).userData.src=m}}
const lerpY=(pts,z)=>{for(let i=0;i<pts.length-1;i++){const[a,p]=pts[i],[c,q]=pts[i+1];if(z<=a&&z>=c)return p+(q-p)*(a-z)/(a-c)}return pts.at(-1)[1]};
b(M.block,-44.6,41,-.2,G-.02,-29.2,-4.2);b(M.zig,-31.9,41,G-.03,G+.012,-16.5,-4.2);b(M.ground,-44.6,-31.9,G-.03,G+.014,-14.4,-4.2);b(M.ground,31,41,G-.03,G+.01,-29.2,-16.5);b(M.road,-36.6,-35.6,-.2,G-.005,-4.2,-4);
b(M.block,-31.9,41,-.2,C-.03,-72,-34.5);b(M.block,33,41,-.2,C-.03,-34.5,-32.4);b(M.block,33,36.4,-.2,C-.03,-32.4,-29.2);b(M.block,-52,-42.6,-.2,C-.03,-75,-38);b(M.block,-42.6,-31.9,-.2,C-.03,-75,NZ);b(M.block,-42.6,-31.9,-.2,G-.02,NZ,-29.2);b(M.block,-32,-9,-.2,H-.03,-106.4,-75);b(M.block,-52.4,-32,-.2,H-.03,-106.4,-85.5);ramp([[-53,C+.012],[-55,C+.012],[-66,C+1.12],[-71,C+1.14]],-52,-36,M.road,M.block);b(M.road,-36.5,0,C-.1,C+1.12,-75,-58);bank([[0,C+1.12,-75],[14,C+.6,-75],[32.4,C+.6,-75]],[[0,C+1.12,-58],[14,C+.6,-58],[32.4,C+.6,-58]],M.road);b(M.block,-36.5,-32,C-.1,C+1,-86,-75);
b(M.road,-52,32.5,C-.04,C+.01,-75,BZ);b(M.road,-32,-9,H-.04,H+.01,-106.4,-75);b(M.road,-52.4,-32,H-.04,H+.01,-106.4,-85.5);b(M.road,-52,-31.9,C-.04,C+.012,BZ,NZ);
b(M.dry,33,36.4,C-.04,C+.02,-32.4,-29.2);b(M.pave,-31.9,41,C-.04,C+.015,-50.2,-34.5);b(M.pave,33,41,C-.04,C+.015,-34.5,-32.4);b(M.pave,-31.9,-23.7,C-.04,C+.015,BZ,-50.2);b(M.pave,-42.6,-31.9,C-.03,C+.02,-51,-45.5);for(const[a,e,z]of[[-31.2,-2.7,-49.9],[16.65,33,-48.9]]){b(M.dry,a,e,C-.1,C+.8,BZ,z);const X=[...Array(9)].map((_,i)=>a+(e-a)*i/8);bank(X.map(x=>[x,C+1.02,BZ+.02]),X.map((x,i)=>[x,C+.81+(i%2)*.05,z]),M.dry);const st=std('#b79a5c',.9);for(let i=0;i<(phone?30:(e-a)*5);i++){const x=R(a+.2,e-.2),t=R(.05,1),q=BZ+(z-BZ)*t,y=C+1.02-.2*t;for(let n=0;n<3;n++)rod(st,.01,V(x,y,q),V(x+R(-.16,.16),y+R(.12,.34),q+R(-.16,.16)))}}
b(M.lawn,-27.5,-.6,C,C+.14,-42.6,-35.2);b(M.lawn,2.6,30.5,C,C+.14,-42.6,-35.2);for(const[a,c]of[[-27.5,-.6],[2.6,30.5]])for(const z of[-42.7,-35.2])b(M.granite,a-.1,c+.1,C,C+.17,z,z+.12);
b(M.dark,-31,31,C+.012,C+.022,-43.1,-42.75);
const eastR=[[70,0],[30,.9],[-2,G-.02],[-14,G+.015],[-32,C],[-46,C+1.4],[-73.5,H+2.9],[-92,H+3.1],[-112,H+3.4],[-150,H+3.5]],westR=[[61.5,.15],[34,.5],[10,1.7],[-4.2,G+.01]];
ramp([[70,.14],[30,1.02],[-2,G+.06],[-4.6,G+.1]],39.2,41,M.chk,M.block);
// 두 꺾은선 사이를 잇는 면(옹벽, 비탈)
function bank(A,B,mat){const p=[],u=[];let l=0;for(let i=0;i<A.length-1;i++){const n=l+Math.hypot(A[i+1][0]-A[i][0],A[i+1][2]-A[i][2]);p.push(...B[i],...B[i+1],...A[i+1],...B[i],...A[i+1],...A[i]);u.push(l,0,n,0,n,1,l,0,n,1,l,1);l=n}
 // 바닥으로 쓰는 면은 점 순서와 상관없이 늘 위를 보게 한다
 let up=0;for(let i=0;i<p.length;i+=9)up+=(p[i+5]-p[i+2])*(p[i+6]-p[i])-(p[i+3]-p[i])*(p[i+8]-p[i+2]);if(up<0&&mat!==M.blueroof)for(let i=0,j=0;i<p.length;i+=9,j+=6){for(let k=0;k<3;k++)[p[i+3+k],p[i+6+k]]=[p[i+6+k],p[i+3+k]];for(let k=0;k<2;k++)[u[j+2+k],u[j+4+k]]=[u[j+4+k],u[j+2+k]]}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.computeVertexNormals();const k=mat.clone();k.onBeforeCompile=mat.onBeforeCompile;k.side=T.DoubleSide;const o=mesh(g,k);o.userData.src=mat;return o}
// 물결 난간(검은 기둥 + 휘어진 은색 관)
function wave(x,z0,z1,Y){for(let z=z0;z>z1;z-=2.1){const y=Y(z),n=Y(z-2.1);b(M.black,x-.08,x+.08,y,y+1.05,z-.08,z+.08);b(M.yellow,x-.09,x+.09,y+.92,y+1.02,z-.09,z+.09);if(z-2.1<z1)break;for(const h of[.3,.58,.82]){let a=null;for(let k=0;k<=6;k++){const t=k/6,q=V(x,y+(n-y)*t+h+Math.sin(PI*t)*.2-.06,z-2.1*t);if(a)rod(M.steel,.026,a,q);a=q}}}}
wave(39.3,70,-3.9,z=>lerpY(eastR,z)+.1);

// 흰 철망 울타리
function net(p,q,Y,h=1.5){const d=p.distanceTo(q),n=Math.round(d/2.2);for(let i=0;i<=n;i++){const a=p.clone().lerp(q,i/n);a.y=Y(a.z);b(M.mesh,a.x-.04,a.x+.04,a.y,a.y+h+.1,a.z-.04,a.z+.04);if(i<n){const e=p.clone().lerp(q,(i+1)/n);e.y=Y(e.z);for(let k=0;k<=8;k++)rod(M.mesh,.008,V(a.x,a.y+.1+k*h/8.2,a.z),V(e.x,e.y+.1+k*h/8.2,e.z));for(let k=1;k<14;k++){const m=a.clone().lerp(e,k/14);rod(M.mesh,.006,V(m.x,m.y+.1,m.z),V(m.x,m.y+h,m.z))}}}}
// (서쪽 울타리는 실제 좌표로 part4에서 만든다)


REG='gate';
/* ---------- 운동장 남쪽: 울타리, 승하차 구역, 정문 ---------- */
TAG='';
// 곡선 길·차선: 점을 잇는 띠
function ribbon(pts,w,mat,skirt){const c=new T.CatmullRomCurve3(pts.map(p=>V(...p)),false,'centripetal'),n=Math.ceil(c.getLength()/.9),p=[],s=[],L=[],Rr=[];
 for(let i=0;i<=n;i++){const q=c.getPointAt(i/n),t=c.getTangentAt(i/n),l=Math.hypot(t.x,t.z),nx=-t.z/l*w/2,nz=t.x/l*w/2;L.push([q.x-nx,q.y,q.z-nz]);Rr.push([q.x+nx,q.y,q.z+nz])}
 const lo=a=>[a[0],a[1]-2.6,a[2]];
 for(let i=0;i<n;i++){p.push(...L[i],...Rr[i],...Rr[i+1],...L[i],...Rr[i+1],...L[i+1]);if(skirt)for(const E of[L,Rr])s.push(...lo(E[i]),...E[i],...E[i+1],...lo(E[i]),...E[i+1],...lo(E[i+1]))}
 for(const[a,m]of[[p,mat],[s,skirt]])if(m){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(a.length/3*2),2));g.computeVertexNormals();if(m===mat)g.setAttribute('normal',new T.Float32BufferAttribute(a.map((_,i)=>i%3==1?1:0),3));const k=m.clone();k.onBeforeCompile=m.onBeforeCompile;k.side=T.DoubleSide;mesh(g,k).userData.src=m}}
const decal=(w,h,cw,ch,fn,x,y,z,ry=0,n=1)=>{const g=new T.PlaneGeometry(w,h,n);g.rotateX(-PI/2);g.rotateY(ry);const m=new T.Mesh(g,new T.MeshStandardMaterial({map:tex(canvas(cw,ch,fn)),transparent:true,roughness:.85,polygonOffset:true,polygonOffsetFactor:-3}));m.position.set(x,y,z);m.applyMatrix4(F);m.receiveShadow=true;m.userData.reg=REG;scene.add(m);return m};
const paintText=(t,bg,fg,size=.7,edge)=>(g,w,h)=>{if(bg){g.fillStyle=bg;g.fillRect(0,0,w,h)}if(edge){g.strokeStyle=edge;g.lineWidth=h*.09;g.strokeRect(h*.045,h*.045,w-h*.09,h-h*.09)}g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';g.font=`700 ${h*size}px ${FN}`;g.fillText(t,w/2,h*.53,w*.9)};
const sign=(w,h,t,bg,fg,x,y,z,ry=0,size=.6,edge)=>{const m=label(w,h,Math.round(512*w/h),512,paintText(t,bg,fg,size,edge));m.position.set(x,y,z);m.rotation.y=ry;m.applyMatrix4(F)};
// 세로로 내려쓴 바닥 글씨
const vtext=(t,fg,x,y,z,ry,w,h)=>decal(w,h,256,256*h/w|0,(g,W,H)=>{g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';g.font=`700 230px ${FN}`;const n=t.length,s=H/n;[...t].forEach((q,i)=>{g.save();g.translate(W/2,s*(i+.5));g.scale(1,s*.9/230);g.fillText(q,0,12);g.restore()})},x,y,z,ry);
// ── 정문 앞 배치: 사진 11장을 한꺼번에 묶어 계산한 좌표(solve.py) ──
// 송악로 북쪽 가장자리 선. 정문에서 동쪽으로 휘며 내려간다. RP(x,w): 가장자리에서 (w-109)m 떨어진 곳
const lin=(P,x)=>{for(let i=0;i<P.length-1;i++)if(x<=P[i+1][0]||i==P.length-2){const[a,b0]=P[i],[c,d]=P[i+1];return b0+(d-b0)*(x-a)/(c-a)}},soft=(P,x,s)=>[-1,-.5,0,.5,1].reduce((v,k)=>v+lin(P,x+k*s)/5,0),
EP=[[-330,190],[-120,141],[-40,116],[-18,107.4],[-6,104.9],[-.8,103.5],[5,101.2],[10,99],[16.9,96.6],[20.5,95.9],[27,94.7],[34,93.5],[60,89],[130,76.6],[330,41]],Yr=x=>soft([[-330,0],[-5,0],[-.5,-.06],[5,-.45],[11,-.85],[17,-1.06],[23,-1.2],[45,-1.7],[330,-1.7]],x,2.5),Ez=x=>soft(EP,x,3),RS=x=>(Ez(x+.5)-Ez(x-.5)),RP=(x,w,h=0)=>[x,Yr(x)+h,Ez(x)+(w-109)*Math.hypot(1,RS(x))];
const xs=[-330,-200,-120,-70,-40,-30,-24,-18,-13];for(let x=-9;x<48;x+=2)xs.push(x);xs.push(54,62,75,95,130,200,330);
const along=(w0,w1,mat,h,a=-330,e=330)=>{const X=[a,...xs.filter(x=>x>a+.05&&x<e-.05),e];return bank(X.map(x=>RP(x,w0,h)),X.map(x=>RP(x,w1,h)),mat)},road=(x,fn)=>at(x,Yr(x),Ez(x),-Math.atan(RS(x)),fn);
along(106.2,109.1,M.gran,.0,-1.2,20.3);along(107,108.7,M.greenp,.03,-1.2,20.2);
// 보도 끝은 횡단보도와 나란히 끊고 바깥 모서리를 둥글린다
{const e=(w,X,h)=>X.map(x=>{const[a,y,c]=RP(x,w),q=GF(a,c);return[q[0],y+h,q[1]]}),nose=(w0,w1,X,P,mat,h)=>{const I=e(w0,X,h),O2=P.map(([x,z],i)=>[x,I[i][1],z]).concat(e(w1,[-1.2],h));bank(I,O2,mat)};{const X=[-3.7,-3,-2.2,-1.1];bank(X.map(x=>RP(x,106.6,-.012)),X.map(x=>RP(x,109.2,-.012)),M.road)}REG='raw';
 nose(106.2,109.1,[-3,-2.95,-2.8,-2.5,-2,-1.2],[[-10.6,117.1],[-10.6,118.2],[-10.4,118.85],[-10,119.2],[-9.45,119.28]],M.gran,.012);nose(107,108.7,[-2.65,-2.55,-2.4,-2.1,-1.8,-1.2],[[-10.15,117.6],[-10.15,118.15],[-10,118.55],[-9.7,118.8],[-9.3,118.88]],M.greenp,.035);REG='gate'}
along(106.4,109.1,M.gran,.0,28.2,66);along(106.8,108.6,M.greenp,.03,28.4,66);
// 버스정류장
road(5.2,()=>{const d=std('#3b444d',.45,.3);b(d,-2.3,2.3,-.5,2.1,-3.3,-1.7);b(d,-2.5,2.5,2.1,2.4,-3.5,-1.4);for(let i=0;i<4;i++)b(M.glass,-2+i*1.02,-1.08+i*1.02,.25,1.95,-1.72,-1.67,new T.Color('#53707f'));sign(1.3,.26,'SMART BUS STATION','#3b444d','#eef1f3',-2.31,1.6,-2.5,-PI/2,.42);sign(3.2,.26,'송악중학교 정류장','#1f5fb4','#fff',.3,2.25,-1.38,0,.7)});
// 신호등 두 개, 보도 난간
const signal=(x,w,d,A)=>road(x,()=>{const z=w-109;rod(M.steel,.14,V(0,-.2,z),V(0,6.6,z));rod(M.steel,.07,V(0,5.9,z),V(0,6.1,A));for(const q of d>0?[A-.9]:[3.2,4.7,6.6,8.2]){b(M.black,-.17,.17,5.55,5.92,q-.55,q+.55);O.position.set(d*.18,5.73,q+.36);O.scale.set(.05,.14,.14);put(BOX,M.greenLamp)}if(d<0)sign(.8,1.1,'비보호','#1d5fc0','#fff',-.1,6.75,5.7,-PI/2,.26,'#fff')});
signal(16.7,106.5,1,5.5);signal(29,106.6,-1,8.9);
{const RW=(x,w)=>{const[a,y,c]=RP(x,w),q=GF(a,c);return[q[0],y,q[1]]},F=(a,e)=>{REG='raw';for(let x=a;x<=e+.01;x+=2.1){const[X,y,z]=RW(x,108.8);b(M.black,X-.08,X+.08,y-.1,y+1.05,z-.08,z+.08);b(M.lime,X-.1,X+.1,y+.96,y+1.07,z-.1,z+.1);if(x+2.1>e+.01)break;const n=RW(x+2.1,108.8);for(const h of[.3,.58,.82]){let q=null;for(let k=0;k<=6;k++){const t=k/6,v=V(X+(n[0]-X)*t,y+(n[1]-y)*t+h+Math.sin(PI*t)*.2-.06,z+(n[2]-z)*t);if(q)rod(M.steel,.026,q,v);q=v}}}REG='gate'};F(9.7,20.3);F(29.6,80)}
{const[x,y,z]=RP(50,123.4);rod(M.steel,.05,V(x,y,z),V(x,y+2.6,z));sign(.9,1.4,'30','#f3c21d','#1b1b1b',x-.06,y+2.4,z,-PI/2,.4)}
// 현수막 게시대
at(7.8,0,96.75,.4,()=>{for(const x of[-1.5,1.5])rod(M.steel,.07,V(x,-.6,0),V(x,3.7,0));for(const y of[.9,2.1,3.4])rod(M.steel,.04,V(-1.5,y,0),V(1.5,y,0));sign(2.8,1,'송악중학교','#fff','#1d5fc0',0,2.75,.08,0,.5);sign(2.8,1,'어서 오세요','#2f7fce','#fff',0,1.5,.08,0,.5)});
// 광장 → 차단기 → 북쪽으로 꺾여 동쪽 길
const lift=(A,y)=>A.map(([x,z])=>[x,y,z]),NC=[[10.6,77.2],[13,77.2],[17,77.2],[20,77.5],[24,78.1],[28,79.5],[31.2,81],[33.6,81.9],[36,81.4],[38.1,80.1],[40.1,78.6],[41.6,77.2],[41.7,73.5],[41,69.6]],SC=[[10.6,95.3],[13,92],[16,91.2],[20.8,89.9],[23.4,89.8],[24.8,87.4],[27,86.8],[31,86.6],[36.2,86.3],[39.4,85.5],[42.3,83.9],[45,81],[46.4,77],[46.2,69.6]];
// 상자 하나로 깔면 옮길 때 네모로만 늘어나 틈이 나고 모서리가 튀어나온다. 점마다 옮겨지는 촘촘한 면으로 깐다
for(let z=77.2;z<97.5;z+=2){const q=Math.min(z+2,97.6),X=[-14.1,-12,-10,-8,-5,-2,1,4,6,...(q>95.6?[]:[8,9,10.6,11.4])];bank(X.map(x=>[x,.011,z]),X.map(x=>[x,.011,q]),M.road)}
bank(lift(NC,.012),lift(SC,.012),M.road);
{const X=[-21,-20,-18,-14,-10,-6,-3.5];bank([[-28,.012,101],[-22,.012,99.5],[-17,.012,97],[-14,.012,97],[-10,.012,97],[-6,.012,97],[-3.5,.0,98.6]],X.map(x=>RP(x,109.1,.012)),M.road)}
ribbon(lift(SC.slice(5,11),.16),.22,M.gran,M.gran);ribbon(lift([[-8,77.2],[3,77.2],...NC.slice(1,8)],.13),.26,M.gran,M.gran);
bank(lift([[-8,74.9],[4,74.9],[17,74.9],[20.4,75.2],[24.7,75.9],[28.9,77.4],[32.1,78.9],[33.7,79.5]],.13),lift([[-8,77.2],[4,77.2],...NC.slice(2,8)],.13),M.chk);
// 모퉁이 인도: 동쪽 길 인도까지 같은 폭으로 둥글게 잇고, 튀어나왔던 자리는 차도로 메운다
{const old=NC.slice(7).map(p=>GF(...p)),a=old[0],i7=GF(33.7,79.5),O2=new T.CatmullRomCurve3([a,[39.3,92.75],[42.4,91.15],[44.6,89.1],[45.95,86.7],[46.38,84]].map(([x,z])=>V(x,0,z)),false,'centripetal').getPoints(24).map(p=>[p.x,p.z]),I2=new T.CatmullRomCurve3([i7,[38,90.9],[40.4,89.4],[42.3,87.6],[43.5,85.8],[43.9,84]].map(([x,z])=>V(x,0,z)),false,'centripetal').getPoints(24).map(p=>[p.x,p.z]),Q=new T.CatmullRomCurve3(old.map(([x,z])=>V(x,0,z)),false,'centripetal').getPoints(24).map(p=>[p.x,p.z]);
 REG='raw';bank(lift(O2,.013),lift(Q,.013),M.road);bank(lift(I2,.132),lift(O2,.132),M.chk);ribbon(lift(O2,.135),.26,M.gran,M.gran);REG='gate'}
// 드라이브스루 오르막: 송악로 x=21~26에서 서쪽으로 약 9m. DE=북쪽 벽 선, LS=남쪽 가장자리
const DE=[[13,.014,92],[16,-.02,91.2],[18.4,-.34,90.5],[20.8,-.74,89.9],[23.4,-1.06,89.8],[27.2,-1.2,91.4]],LS=[[10.6,.014,95.3],[13.2,-.02,94.9],[15.4,-.27,94.1],[17.4,-.62,93.7],[19.1,-.95,94.1],RP(20.3,109,.02)],mix=(t,h=0)=>DE.map((q,i)=>q.map((v,k)=>v+(LS[i][k]-v)*t+(k==1?h:0)));
bank(LS,DE,M.road);bank([LS[5],RP(20.4,109.3,.02)],[DE[5],RP(28.1,109.2,.02)],M.road);
{const T0=DE.slice(1).map(([x,y,z])=>[x,.16,z]),I=DE.slice(1).map(([x,y,z])=>[x+.03,.16,z-.3]);bank(T0,I,M.block);bank(I,I.map(([x,y,z])=>[x,0,z]),M.block);
 const seg=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t),haz=(n,w,c1,c2)=>{const t=tex(canvas(256,256,g=>{g.fillStyle=c1;g.fillRect(0,0,256,256);g.fillStyle=c2;const s=256/n;for(let i=-n;i<n;i++){g.beginPath();g.moveTo(i*s,256);g.lineTo(i*s+s*.5,256);g.lineTo(i*s+s*.5+256,0);g.lineTo(i*s+256,0);g.fill()}}));t.wrapS=T.RepeatWrapping;t.repeat.set(1/w,1);return std(0xffffff,.5,0,{map:t})};
 const face=(A,m)=>bank(A,A.map(([x,y,z])=>{const e=DE.findIndex(q=>q[0]>=x-.001),p=DE[Math.max(0,e-1)],q=DE[e],k=(x-p[0])/(q[0]-p[0]||1);return[x,p[1]+(q[1]-p[1])*k-.05,z]}),m),mv=A=>A.map(([x,y,z])=>[x,y-.01,z+.06]),h=seg(T0[1],T0[2],.8);
 M.wst=panel('#dcd9cf','rgba(96,90,76,.75)',3,3,5.4,2.1,14);
 face(mv([T0[0],T0[1],h]),haz(6,1,'#f0932f','#2a2422'));face(mv([h,T0[2],T0[3]]),haz(2,1.4,'#ffe11c','#141414'));face(T0,M.wst);bank([T0[4],[27.9,-.7,92.6]],[[27.2,-1.7,91.4],[27.9,-1.8,92.6]],M.wst);
 for(const L of[mix(.06,.03),mix(.93,.03).slice(0,5)])ribbon(L,.13,M.line);
 // 벽 뒤 풀밭: 경계석 끝에서 벽까지 둥글게 막고, 벽 윗선과 인도 사이를 한 장으로 잇는다
 bank([T0[4],[27.9,-.7,92.6]],[[27.23,.16,91.1],[27.95,-.7,92.3]],M.block);
 {const g=(x,z,y)=>{const q=GF(x,z);return[q[0],y,q[1]]},w=x=>{const q=RP(x,106.5,.03);return g(q[0],q[2],q[1])},N=[[22.85,.14,103],[24.85,.14,102.3],[27,.14,101.55],[29.5,.14,100.75],[31.6,.14,99.95],[34.2,.14,98.95],g(36.2,86.5,.14),g(38,86.1,.14),g(39.5,85.7,.14),g(42.5,84.1,.14),g(45.2,81.1,.14),g(52,76,.02)],S=[[22.68,.14,105.32],[24.9,.14,106.14],[27.1,.14,106.98],[28.3,-.72,108.25],w(28.7),w(31),w(34),w(38),w(42),w(46),w(51),w(60)],row=t=>N.map((p,i)=>p.map((v,k)=>v+(S[i][k]-v)*(k==1?t*t*(3-2*t):t)));
  REG='raw';for(let k=0;k<5;k++)bank(row(k/5),row((k+1)/5),M.lawn);ribbon([[22.8,.16,102.95],[22.98,.16,103.6],[23.02,.16,104.4],[22.8,.16,105.2]],.22,M.gran,M.gran);REG='gate'}
 // 정문과 오르막 사이 화단
 const N=[[-4.2,.13,97.1],[-.7,.13,95.9],[3,.13,95],[7,.12,95.2],[10,.1,95.6],[12.8,-.01,95.05],[15.2,-.26,94.25]],S=N.map(([x,y])=>{const q=RP(x+(x==-4.2?1.2:.4),106.4);return[q[0],Math.max(y-.12,q[1]+.05),q[2]]});bank(N,S,M.lawn);bank(S,S.map(([x,y,z])=>[x,-1.6,z]),M.wst);bank(N,N.map(([x,y,z])=>[x,-1,z]),M.gran);ribbon(N.map(([x,y,z])=>[x,y+.03,z]),.2,M.gran,M.gran);ribbon([N[0],S[0]].map(([x,y,z])=>[x,y+.03,z]),.2,M.gran,M.gran);bank([N[0],S[0]],[[-4.2,-.3,97.1],[S[0][0],-.4,S[0][2]]],M.stone);
 const curb=mix(.1);for(const t of[.1,.55,1]){const q=t<1?seg(curb[4],curb[5],t*.9):curb[5];rod(M.pole,.055,V(...q),V(q[0],q[1]+.78,q[2]));for(const h of[.45,.62])rod(M.trim,.058,V(q[0],q[1]+h,q[2]),V(q[0],q[1]+h+.07,q[2]))}}
REG='raw';const kerbL=[-9,-4,0,4,8,12,17].map(x=>GF(x,77.2)),kerbZ=x=>{let i=0;while(i<kerbL.length-2&&x>kerbL[i+1][0])i++;const[a,p]=kerbL[i],[c,q]=kerbL[i+1];return p+(q-p)*(x-a)/(c-a)+.16};
{const m=decal(17,2.7,1788,284,paintText('승 하 차 구 역','#2f7fce','#f6f6f2',.72,'#f6f6f2'),-3.2,.036,0,0,20),p=m.geometry.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)+1.35+kerbZ(p.getX(i)-3.2))}decal(1.45,12.1,256,2542,(g,w,h)=>{g.fillStyle='#2f7fce';g.fillRect(0,0,w,h);g.strokeStyle='#f6f6f2';g.lineWidth=26;g.strokeRect(13,13,w-26,h-26);g.fillStyle='#f6f6f2';g.textAlign='center';g.textBaseline='middle';g.font=`700 170px ${FN}`;[...'승하차구역'].forEach((t,i)=>{g.save();g.translate(w/2,h-340-i*465);g.scale(.92,1.95);g.fillText(t,0,8);g.restore()})},-16.88,.036,107);REG='gate';
// 횡단보도
REG='raw';for(let i=0;i<11;i++)at(-20.1+i*.9,.045,119.29-i*.092,.102,()=>bank([[-.225,0,-1.25],[.225,0,-1.25]],[[-.225,0,1.25],[.225,0,1.25]],M.line));REG='gate';
// 버스정류장, 차단기
for(const[x,z]of[[31.7,81.55],[33.4,82.4]]){b(M.yellow,x-.4,x+.4,0,.22,z-.25,z+.25);b(M.black,x-.17,x+.17,.22,.34,z-.17,z+.17);b(M.gwhite,x-.17,x+.17,.34,1.4,z-.17,z+.17);b(M.black,x-.18,x+.18,1.2,1.45,z-.18,z+.18)}for(const[x,z]of[[30.8,81.3],[34.3,82.3]]){rod(M.pole,.05,V(x,0,z),V(x,.75,z));for(const h of[.45,.6])rod(M.trim,.053,V(x,h,z),V(x,h+.06,z))}
// 배전함
b(M.steel,37.4,38.8,.14,1.65,86.8,87.5);b(M.alu,37.3,38.9,1.65,1.75,86.7,87.6);for(const x of[37.2,38.5]){rod(M.steel,.03,V(x,.1,86.35),V(x,.85,86.35));rod(M.steel,.03,V(x+.6,.1,86.25),V(x+.6,.85,86.25));rod(M.steel,.03,V(x,.85,86.35),V(x+.6,.85,86.25))}
// 태양광 가로등
const LAMPS=[],lamp=(x,y,z,s=-1)=>{{const f=MAPS[REG],[X,Z]=f?f(x,z):[x,z];LAMPS.push([X+s*.8,y,Z])}rod(M.dark,.09,V(x,y,z),V(x,y+4.6,z));rod(M.dark,.15,V(x,y,z),V(x,y+.9,z));rod(M.dark,.035,V(x,y+4,z),V(x+s*.8,y+4.25,z));O.position.set(x+s*.8,y+3.95,z);O.scale.set(.24,.24,.24);put(new T.SphereGeometry(1,14,10),M.lamp);O.position.set(x+s*.8,y+4.2,z);O.scale.set(.36,.06,.36);put(CYL,M.dark);O.position.set(x,y+4.85,z);O.rotation.z=.45;O.scale.set(1.3,.05,.85);put(BOX,M.blueroof)};
for(const[x,z]of[[-3.1,74.5],[15,74.5],[32.7,78]])lamp(x,0,z,1);
REG='m';
/* ---------- 제2관 동쪽 출구(1·2층 사이) → 고교 급식실 앞 광장 → 계단 → 언덕길 ---------- */
TAG='';
const roadY=z=>lerpY(eastR,z),XW=31.5,HS=-71.6,S0=-75.4;   // 광장 동쪽 벽, 광장 남쪽 끝, 계단 북쪽 끝
M.pat=panel('#8f8872','rgba(45,40,28,.8)',5,6,2.6,2.2,16);
const TX=8.6,TS=-70.6,DY=.48;   // 벽돌 테라스 서쪽 끝, 남쪽 끝, 통로와의 높이 차
b(M.block,-9,XW,C-.1,H-.02,-99.3,-78);b(M.block,TX,XW,C-.1,H-.02,-78,HS);b(M.block,-9,TX,C-.1,H-DY-.03,-78,HS);b(M.pave,TX,18.4,H-.03,H+.01,-78,HS);
// 급식실 옆 콘크리트 통로: 완만히 내려가다 세 칸 계단으로 테라스에 오른다
const wayY=x=>H-DY*Math.min(1,Math.max(0,(x+8)/9)),WX3=[-9,-8,-3.5,1,TX-.9];
bank(WX3.map(x=>[x,wayY(x)+.012,-78]),WX3.map(x=>[x,wayY(x)+.012,HS]),M.block);bank(WX3.map(x=>[x,wayY(x)+.03,HS-1.15]),WX3.map(x=>[x,wayY(x)+.03,HS-.35]),M.greenp);for(let x=-8.8;x<TX-1;x+=.3)b(M.dark,x,x+.03,wayY(x)+.031,wayY(x)+.036,HS-1.15,HS-.35);
for(let i=0;i<3;i++)b(M.block,TX-.9+i*.3,TX+.02,H-DY-.05,H-DY+(i+1)*.16,-78,HS-1.3);
// 테라스 남쪽으로 나온 부분과 무늬 난간
b(M.block,TX,24.7,C-.1,H-.02,HS,TS);b(M.pave,TX,24.7,H-.03,H+.01,HS,TS);b(M.greenp,TX+.2,24.4,H,H+.02,TS-.85,TS-.2);bank([[TX-.02,H-.05,-71.6],[TX-.02,H-.05,TS]],[[TX-.02,C,-71.6],[TX-.02,C,TS]],M.pat);bank([[TX,H-.05,TS+.02],[24.7,H-.05,TS+.02]],[[TX,C,TS+.02],[24.7,C,TS+.02]],M.pat);for(let k=0;k<6;k++)b(k%2?M.black:M.yellow,TX-.06,TX+.2,C+1.15+k*.22,C+1.37+k*.22,TS-.2,TS+.06);
const petal=(p,q)=>{const L=p.distanceTo(q),n=Math.max(1,Math.round(L/2.1)),up=(v,h)=>v.clone().add(V(0,h,0));rod(M.steel,.04,up(p,1.08),up(q,1.08));rod(M.steel,.022,up(p,.14),up(q,.14));for(let i=0;i<=n;i++)rod(M.steel,.042,p.clone().lerp(q,i/n),up(p.clone().lerp(q,i/n),1.12));
 const m=Math.round(L/.3);for(let i=0;i<m;i++)for(const s of[-1,1]){let a=null;for(let k=0;k<=8;k++){const h=k/8,w=.045+.075*Math.max(0,Math.sin(h*PI*3)),v=up(p.clone().lerp(q,(i+.5+s*w/.3)/m),.14+h*.94);if(a)rod(M.steel,.011,a,v);a=v}}};
petal(V(-8.8,wayY(-8.8),HS-.08),V(1,wayY(1),HS-.08));petal(V(1,wayY(1),HS-.08),V(TX,H-DY,HS-.08));petal(V(TX+.05,H,HS-.08),V(TX+.05,H,TS-.06));petal(V(TX+.05,H,TS-.06),V(24.6,H,TS-.06));
M.rubble=world(std(0xffffff,.95,0,{map:tex(canvas(512,512,g=>{g.fillStyle='#3b352c';g.fillRect(0,0,512,512);for(let j=-1;j<9;j++)for(let i=-1;i<9;i++){const x=i*64+(j%2)*32,y=j*64,v=R(-14,14),c=(a,b2)=>g.lineTo(x+32+a*36+R(-5,5),y+32+b2*36+R(-5,5));g.fillStyle=`rgb(${118+v},${108+v},${92+v})`;g.beginPath();c(0,-1);c(.75,-.45);c(.9,.2);c(.1,1);c(-.8,.5);c(-.85,-.3);g.closePath();g.fill()}noise(g,512,512,9000,.1,3)}))}),2.4,2.4);
bank([[-9,H-.6,HS+.04],[TX,H-.95,HS+.04]],[[-9,C,HS+.04],[TX,C,HS+.04]],M.rubble);bank([[24.7,H-.6,HS+.04],[XW,H-.6,HS+.04]],[[24.7,C,HS+.04],[XW,C,HS+.04]],M.rubble);bank([[TX,H-.6,TS+.05],[24.7,H-.6,TS+.05]],[[TX,C,TS+.05],[24.7,C,TS+.05]],M.rubble);
// 광장 바닥: 붉은 벽돌, 노란 줄, 네모 고리 무늬
{const w=XW-18.4,d=27.7,k=64,c=canvas(w*k|0,d*k|0,g=>{const W=w*k,D=d*k,u=16,cell=(i,j,col)=>{g.fillStyle=col;const v=(i+j)%2;if(v){g.fillRect(i*u*2+1,j*u*2+1,u*2-2,u-2);g.fillRect(i*u*2+1,j*u*2+u+1,u*2-2,u-2)}else{g.fillRect(i*u*2+1,j*u*2+1,u-2,u*2-2);g.fillRect(i*u*2+u+1,j*u*2+1,u-2,u*2-2)}};g.fillStyle='#8a5038';g.fillRect(0,0,W,D);
 const nx=Math.ceil(W/32),nz=Math.ceil(D/32);for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){let h=`hsl(${R(14,20)},${R(52,62)}%,${R(50,58)}%)`;const q=j/2,p=i/2;
  if(i==6||i==19||j%14==6)h=`hsl(28,68%,${R(60,66)}%)`;for(const cx of[9,16])for(const cz of[10,17,24,31]){const m=Math.max(Math.abs(i-cx),Math.abs(j-cz));if(m==2)h='#6d5346';if(m<2)h='#dd9455'}
  if(j>38&&j<48&&i>6&&i<19)h=R()<.18?'#8d8c90':`hsl(8,${R(34,44)}%,${R(66,74)}%)`;cell(i,j,h)}noise(g,W|0,D|0,12000,.07,3)});
 const g=new T.PlaneGeometry(w,d);g.rotateX(-PI/2);mesh(g,std(0xffffff,.6,0,{map:tex(c)}),18.4+w/2,H+.012,-99.3+d/2).castShadow=false}
b(M.greenp,XW-.5,XW,H,H+.02,-93,S0);b(M.greenp,XW-.6,XW,H,H+.025,S0,HS);
// 옹벽 두 단과 그 사이 풀밭, 위쪽 언덕길
{const y1=H+2.3,W1=[[XW,-75.7],[XW,-85.7],[XW,-93],[30.5,-94.75],[29.5,-96.5],[27,-99.3],[20,-99.3],[-9,-99.3]],W2=[[38.2,-75.7],[36.7,-85.7],[36.7,-97],[36.3,-100.3],[33.85,-103.5],[29.65,-107.05],[24,-110.4],[-9,-111]],y2=[roadY(-75.7),roadY(-85.7),roadY(-97),roadY(-100.3),11.3,11.95,12.6,12.6],P=(W,Y)=>W.map(([x,z],i)=>[x,Y(i),z]);
 bank(P(W1,()=>y1),P(W1,()=>H-.1),M.pat);bank(P(W1,()=>y1),P(W2,i=>y2[i]-(i<4?.9:.1)),M.lawn);bank(P(W2,i=>y2[i]+.1),P(W2,i=>y2[i]-.95),M.pat);
 for(let i=0;i<7;i++){const p=W1[i],q=W1[i+1];rod(M.block,.14,V(p[0],y1,p[1]),V(q[0],y1,q[1]))}
 // 인도: 차양 계단을 지나 서쪽으로 붙어 차도를 5m 넘게 비운다(위성사진). 난간은 part4에서 윗길까지 한 번에 세운다
 const R2=[[41,-75.7],[39.1,-85.7],[39.1,-96.1],[37.55,-100.3]];bank(W2.slice(0,4).map(([x,z],i)=>[x,y2[i]+.1,z]),R2.map(([x,z],i)=>[x,y2[i]+.04,z]),M.chk);for(let i=0;i<3;i++)ribbon([[R2[i][0]-.08,y2[i]+.08,R2[i][1]],[R2[i+1][0]-.08,y2[i+1]+.08,R2[i+1][1]]],.22,M.gran,M.gran)}
// 넓은 계단(두 번 나누어 오름)과 양옆 벽
{const n=9,r=(roadY((S0+HS)/2)-H)/(2*n),t=.31,X=i=>XW+i*t+(i>=n?1:0);for(let i=0;i<2*n;i++){b(M.gran,X(i),X(2*n)+.05,H+(i-1)*r-.3,H+(i+1)*r,S0,HS);b(M.dark,X(i)-.012,X(i),H+i*r,H+i*r+.03,S0,HS)}
 b(M.gran,X(2*n),41.02,C,H+2*n*r+.01,S0,HS);const e=X(2*n),h=2*n*r;
 for(const z of[S0-.3,HS])poly([[XW-.05,C],[XW-.05,H+(z<S0?2.3:.95)],[XW+1,H+(z<S0?2.35:1.2)],[e,H+h+.75],[e+.6,H+h+.75],[e+.6,C]],.3,z<S0?M.pale:M.block,0,0,z);
 for(const z of[S0+.2,HS-.2]){slopeRail(V(XW,H,z),V(X(n)-1,H+n*r,z));slopeRail(V(X(n),H+n*r,z),V(e,H+h,z))}}
// 계단 남쪽: 아래로 내려앉은 뒷마당과 옹벽, 풀밭
{
 at(0,0,HS+.05,0,()=>{fence(30.4,XW,H,0,1.05,.12)})}
// 출구 현관: 주황 차양, 유리문, 화강암 계단
const EX=B2+1.75;
REG='b2';at(0,0,-68.3,PI,()=>{b(M.pale,-30.2,-25,EX-.35,EX,0,2.4);for(const x of[-29.9,-25.6])b(M.trim,x,x+.36,C,EX-.35,1.7,2.06);b(M.orange,-30.3,-24.9,EX+2.8,EX+3.4,0,3.2);b(M.pale,-30,-25.2,EX+2.77,EX+2.8,0,3);b(M.dark,-29.4,-25.7,EX,EX+2.75,0,.05);b(M.steel,-29.4,-25.7,EX,EX+2.75,-.06,-.01);for(const x of[-29.3,-28.4,-27.5,-26.6])b(M.glass,x,x+.8,EX+.08,EX+2.65,-.1,-.05,new T.Color('#8fc7b8'));
 for(const[x,w]of[[-29.35,.65],[-28.6,.95],[-27.55,.95],[-26.5,.75]])b(M.glass,x,x+w,EX+.05,EX+2.1,.08,.12,new T.Color('#7fb5a8'));b(M.steel,-29.4,-25.7,EX+2.12,EX+2.22,.06,.16);for(const x of[-28.68,-27.63,-26.58])b(M.steel,x,x+.07,EX,EX+2.75,.06,.16);
 for(let i=1;i<3;i++)b(M.granite,-29.2,-25.9,EX-.8,EX-i*.16,2.4,2.4+i*.32);for(const[p,q]of[[-30.2,-29.2],[-25.9,-25]])b(M.granite,p,q,EX-.4,EX+.95,.9,3.3);b(M.rubber,-28.8,-26.4,H,H+.03,3.35,4.1)});
REG='m';
/* ---------- 고교 급식실 동쪽 현관 ---------- */
TAG='hs';
b(M.brick,-7.6,18,H+4.2,H+7.4,-97.6,-78.4);poly([[-98,0],[-98,7.4],[-88,10.4],[-78,7.4],[-78,0]],.35,M.brick,18.35,H,0,true);poly([[-98.4,7.35],[-88,10.5],[-77.6,7.35],[-77.6,7.6],[-88,10.75],[-98.4,7.6]],.6,M.metal,18.6,H,0,true);
at(0,0,-78,0,()=>{wall(M.brick,-8,18.35,H,H+7.4,0,[[H+1.1,H+2.9,[0,1,2,3,4].map(i=>[-6+i*4.8,-3.4+i*4.8])],[H+4.7,H+6.7,[0,1,2,3,4].map(i=>[-6+i*4.8,-3.4+i*4.8])]],4);
 // 깊은 벽돌 기둥, 기둥을 감싸는 흰 띠, 넓은 처마, 흰 상자 차양
 b(M.brick,-8,18.3,H-DY,H+.05,-.4,0);b(M.pale,-8,TX,H-DY-.05,H+.12,0,.06);for(let i=0;i<=5;i++){const x=-8+i*4.8;b(M.brick,x,x+.9,H-DY,H+7.2,0,.95);b(M.pale,x-.05,x+.95,H-DY-.05,H+.15,0,1);b(M.trim,x-.12,x+1.02,H+3.72,H+4.02,0,1.1)}b(M.trim,-8,18.5,H+3.75,H+4,0,.25);for(let i=0;i<5;i++)b(M.trim,-6.6+i*4.8,-3+i*4.8,H+6.72,H+6.92,0,.3);
 b(M.trim,-8.3,18.7,H+7.2,H+8,-.2,2.1);b(M.pale,-8.2,18.6,H+7.17,H+7.2,0,2);b(M.gwhite,7.6,11.2,H+3.05,H+4.35,.05,2.2);b(M.dark,8,10.6,H,H+2.5,0,.04)});
at(18.35,0,0,PI/2,()=>{b(M.trim,78,86,H+3.75,H+4,0,.15);
 for(const x of[80.6,82.4,84.1,94.4,95.4,96.4]){b(M.gray,x,x+.7,H+1.3,H+3.4,0,.05);b(M.alu,x+.06,x+.64,H+1.36,H+2,.05,.08);b(M.alu,x+.06,x+.64,H+2.08,H+3.34,.05,.08)}
 for(const[x,c,y]of[[81,81.7,5],[84.4,85.1,5],[87.6,91.2,4.9]]){b(M.dark,x,c,H+y,H+y+1.7,0,.03);b(M.glass,x+.06,c-.06,H+y+.06,H+y+1.64,.03,.06,new T.Color('#5f9298'));for(const v of[y-.18,y+1.7])b(M.trim,x-.15,c+.15,H+v,H+v+.2,0,.3)}
 b(M.gran,86,93.4,H+3.35,H+4.75,0,4.4);b(M.pale,86.2,93.2,H+3.32,H+3.35,.1,4.2);for(const x of[86.3,92.3]){b(M.gran,x,x+.8,H,H+3.35,3.3,4.1);b(M.block,x+.08,x+.72,H,H+3.3,4.1,4.16)}
 b(M.granite,86,93.4,H-.05,H+.6,0,3.2);for(let i=1;i<4;i++)b(M.granite,86.9,93.4,H-.05,H+.6-i*.15,3.2,3.2+i*.33);b(M.dark,86.6,92.9,H+.6,H+3.2,0,.04);for(let i=0;i<6;i++)b(M.glass,86.65+i*1.05,87.6+i*1.05,H+.65,H+2.8,.05,.09,new T.Color('#5d8f88'));b(M.rubber,87.6,91.6,H+.6,H+.62,.5,2.4);
 // 휠체어 경사로
 poly([[78.6,0],[78.6,.02],[86,.6],[86,0]],1.5,M.gran,0,H,.1);poly([[78.6,0],[78.6,.75],[86,1.45],[86,0]],.18,M.white,0,H,1.6);rod(M.steel,.03,V(78.6,H+.95,1.69),V(86,H+1.65,1.69));for(let i=0;i<8;i++)rod(M.steel,.02,V(78.8+i*1,H+.75+i*.1,1.69),V(78.8+i*1,H+.97+i*.095,1.69))});
TAG='tree';
// 아치 차양 셋: 광장을 가로지르는 것, 출구 앞, 급식실 경사로 위
at(0,0,(S0+HS)/2,PI/2,()=>arch(0,18.9,31,3.7,H+2.75,.75,[19.3,23,26.8,30.6],0,H));
{const zc=(S0+HS)/2,k=(roadY(zc)-H)/9.6,Y=(x,t)=>H+2.75+(x-31)*k+.75*Math.sin(PI*t),Zt=t=>zc+(t-.5)*3.7;for(let i=0;i<8;i++)for(let s=0;s<4;s++){const x0=31+s*2.5,x1=x0+2.5,a=i/8,d=(i+1)/8;bank([[x0,Y(x0,a),Zt(a)],[x1,Y(x1,a),Zt(a)]],[[x0,Y(x0,d),Zt(d)],[x1,Y(x1,d),Zt(d)]],s%2?M.gray:M.gwhite)}
 for(const t of[.03,.97]){rod(M.steel,.05,V(31,Y(31,t),Zt(t)),V(41,Y(41,t),Zt(t)));for(const x of[35.8,40.6]){const y=H+(x-31.5)*k;rod(M.steel,.075,V(x,y,Zt(t)),V(x,Y(x,t),Zt(t)));rod(M.black,.095,V(x,y+1.1,Zt(t)),V(x,y+1.2,Zt(t)));rod(M.yellow,.1,V(x,y+1.2,Zt(t)),V(x,y+1.42,Zt(t)))}}for(let x=31;x<=41;x+=1.25){let a=null;for(let j=0;j<=8;j++){const v=V(x,Y(x,j/8)-.05,Zt(j/8));if(a)rod(M.pipe,.025,a,v);a=v}}}
at(0,0,0,0,()=>arch(27.6,-74,-71.4,4.6,H+3.7,.5,[],0,H));arch(19.7,-86,-75.4,2.3,H+2.65,.4,[-84.4,-79.6],0,H);
TAG='';
// (중정 연못은 실제 좌표로 part4에서 만든다)
REG='raw';
// 먼 산
const HILLS=[];for(const[r,h,c]of[[385,44,'#7fae86'],[480,68,'#9cc0d8']]){const g=new T.CylinderGeometry(r,r,1,140,1,true),p=g.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)>0){const a=Math.atan2(p.getX(i),p.getZ(i));p.setY(i,h*(.45+.3*Math.sin(a*3+r)+.17*Math.sin(a*8+1)+.08*Math.sin(a*19)))}else p.setY(i,-3);g.computeVertexNormals();const m=mesh(g,new T.MeshBasicMaterial({color:c,side:T.DoubleSide,fog:false}));m.castShadow=m.receiveShadow=false;m.material.userData.day=m.material.color.clone();HILLS.push(m.material)}

{const g=new T.CircleGeometry(384,72);g.rotateX(-PI/2);g.translate(0,-2.5,0);mesh(g,M.lawn).castShadow=false}
REG='m';
TAG='tree';
/* ---------- 큰 나무: 휘어진 가지마다 바늘잎 다발을 단다 ---------- */
const spray=tex(canvas(512,256,(g,w,h)=>{const nd=(x,y,a,l,li)=>{g.strokeStyle=`hsl(${R(88,122)},${R(26,42)}%,${li*1.55}%)`;g.lineWidth=R(1.6,2.8);g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()};
 for(let i=0;i<46;i++){const t=i/46,x=8+t*480,y=h/2+Math.sin(t*3)*8,s=i%2?1:-1,L=(1-t)*105+18,a=s*R(.65,1.05);for(let q=0;q<L;q+=3.2){const X=x+Math.cos(a)*q,Y=y+Math.sin(a)*q;for(let e=0;e<3;e++)nd(X,Y,a+R(-1.3,1.3),R(7,14),R(12,24)+q/L*10)}for(let e=0;e<8;e++)nd(x+R(0,10),y,R(-1.6,1.6),R(8,15),R(12,25))}}));
spray.wrapS=spray.wrapT=T.ClampToEdgeWrapping;
const leafM=new T.MeshStandardMaterial({map:spray,alphaTest:.35,side:T.DoubleSide,roughness:.9,envMapIntensity:.75}),leafG=new T.PlaneGeometry(1,1);leafG.rotateX(-Math.PI/2);leafG.translate(.42,0,0);
function cedar(tx,tz,hgt,from,spread,lean){const n=Math.round((hgt-from)*(phone?6:8)),ax=y=>tx+lean(y);
 for(let y=0;y<hgt-.4;y+=.8)rod(M.bark,Math.max(.04,.42*(1-y/hgt)**.9),V(ax(y),G+y,tz),V(ax(y+.85),G+y+.85,tz));
 for(let i=0;i<n;i++){const t=(i+R())/n,y=from+t*(hgt-from),a=i*2.4+R(-.4,.4),len=spread*(1-t)**.8*R(.5,1.18)+.35,seg=Math.ceil(len/.55);let prev=V(ax(y),G+y,tz);
  for(let j=1;j<=seg;j++){const u=j/seg,r=u*len,q=V(ax(y)+Math.cos(a)*r,G+y+r*.2*(1-t*.2)-u*u*len*.27,tz+Math.sin(a)*r);
   if(len>1.2)rod(M.bark,.05*(1-u)+.012,prev,q);const dy=(q.y-prev.y)/prev.distanceTo(q);
   for(let k=0;k<(phone?2:3);k++){const s=R(.95,1.55)*(1-u*.25)*(t>.85?.6:1);O.position.copy(prev).lerp(q,R());O.position.y+=R(-.12,.1);O.rotation.set(R(-.7,.7),-a+R(-1,1)*(k?.75:.2),Math.asin(dy)-R(.05,.55),'YZX');O.scale.set(s*1.2,1,s*.6);
    const v=R(.75,1.15)*(.5+.6*u);put(leafG,leafM,new T.Color(v*1.02,v*1.08,v))}prev=q}}
 for(let i=0;i<9;i++){O.position.set(ax(hgt-.3),G+hgt-1.2+i*.14,tz);O.rotation.set(0,i*2.2,.9,'YZX');O.scale.set(.75,1,.5);put(leafG,leafM,new T.Color(.8,.85,.75))}O.rotation.order='XYZ'}
cedar(-13.3,-8,20.4,2.6,8,y=>y*.05+Math.sin(y*.3)*.12);
cedar(-13.7,-8.1,18.6,8,4.8,y=>y<5?0:-(Math.min(y,13)-5)*.24-Math.max(0,y-13)*.05);
TAG='';
// 교훈석(실제 좌표로 part4에서 만든다)

// 겨울 나뭇가지
const THIN=new T.CylinderGeometry(1,1,1,4,1,true),thin=(r,p,q)=>{const d=q.clone().sub(p);O.position.copy(p).addScaledVector(d,.5);O.scale.set(r,d.length(),r);O.quaternion.setFromUnitVectors(UP,d.normalize());put(THIN,M.bark);O.quaternion.identity()};
const twig=(p,d,l,r,n)=>{const q=p.clone().addScaledVector(d,l);r<.045?thin(Math.max(r,.009),p,q):rod(M.bark,r,p,q);if(n)for(let i=0;i<3;i++)twig(q,d.clone().add(V(R(-.8,.8),R(-.15,.45),R(-.8,.8))).normalize(),l*R(.6,.85),r*.55,n-1);else leafy(mLt,q,Math.min(.75,.3+l*.5),phone?1:2,l*.35)};
/* ---------- 본관 앞 화단 ---------- */
const cards=(map,at2)=>new T.MeshStandardMaterial({map,alphaTest:.4,side:T.DoubleSide,roughness:.95,envMapIntensity:.7});
const leafTex=(hue,sat,l,n,r)=>tex(canvas(128,128,g=>{for(let i=0;i<n;i++){g.fillStyle=`hsl(${R(...hue)},${R(...sat)}%,${R(...l)}%)`;g.save();g.translate(R(18,110),R(18,110));g.rotate(R(0,6.3));g.beginPath();g.ellipse(0,0,R(r,r*1.5),R(r*.35,r*.5),0,0,7);g.fill();g.restore()}}));
const quad=new T.PlaneGeometry(1,1),mBush=cards(leafTex([78,115],[32,48],[24,42],22,11)),mMag=cards(leafTex([92,120],[30,46],[19,40],16,17)),mYew=cards(leafTex([62,88],[34,50],[26,44],26,7)),mPine=cards(tex(canvas(128,128,g=>{for(let i=0;i<150;i++){g.strokeStyle=`hsl(${R(74,108)},${R(30,45)}%,${R(27,47)}%)`;g.lineWidth=2.4;const a=R(0,6.3);g.beginPath();g.moveTo(64+Math.cos(a)*10,64+Math.sin(a)*10);g.lineTo(64+Math.cos(a)*R(34,60),64+Math.sin(a)*R(34,60));g.stroke()}})));
const K=phone?.5:1;
// 계절 잎: 봄·여름·가을에만 보인다. 다른 물건의 자리가 바뀌지 않게 난수를 따로 쓴다
const leafW=()=>cards(tex(canvas(128,128,g=>{for(let i=0;i<30;i++){const v=150+rr()*105;g.fillStyle=`rgb(${v},${v},${v})`;g.save();g.translate(14+rr()*100,14+rr()*100);g.rotate(rr()*6.3);g.beginPath();g.ellipse(0,0,9+rr()*4,5+rr()*2,0,0,7);g.fill();g.restore()}})));let s2=11;const rr=()=>(s2=(s2*16807)%2147483647)/2147483647;
const mLt=leafW(),mLm=leafW(),mLp=leafW(),leafy=(m,q,s,n,d=.3)=>{for(let i=0;i<n;i++){O.position.set(q.x+(rr()-.5)*d*2,q.y+(rr()-.5)*d*2,q.z+(rr()-.5)*d*2);O.rotation.set(rr()*3,rr()*3,rr()*3);O.scale.setScalar(s*(.75+rr()*.5)*(phone?1.3:1));const v=.68+rr()*.5;put(quad,m,new T.Color(v,v*(.9+rr()*.2),v))}O.rotation.set(0,0,0)};
const blob=(m,x,y,z,rx,ry,rz,n,s)=>{for(let i=0;i<n*K;i++){const a=R(0,6.28),u=R(-1,1),q=Math.sqrt(1-u*u),k=R(.62,1)**.6;O.position.set(x+Math.cos(a)*q*rx*k,y+u*ry*k,z+Math.sin(a)*q*rz*k);O.rotation.set(R(0,3),R(0,3),R(0,3));O.scale.setScalar(s*R(.75,1.25)*(phone?1.25:1));const v=.55+.45*(u*.5+.5)*k;put(quad,m,new T.Color(v,v,v))}};
const hedge=(a,c,y,z,h=1.05,w=.62)=>{const n=Math.max(1,Math.floor((c-a)/2.9)),s=(c-a-.4)/n;for(let i=0;i<n;i++)b(M.hedge,a+.2+i*s-.02,a+.2+(i+1)*s+.02,y,y+h*.75,z-w*.65,z+w*.65);for(let i=0;i<(c-a)*110*K;i++){const x=R(a,c),e=Math.min(1,(x-a)/.6,(c-x)/.6);O.position.set(x,y+R(.05,h)*Math.sqrt(Math.max(.1,e)),z+R(-w,w));O.rotation.set(R(0,3),R(0,3),R(0,3));O.scale.setScalar(R(.3,.48)*(phone?1.3:1));put(quad,mBush)}};
for(const[a,c]of[[-29.5,-20.5],[-19.5,-15.6],[-6.3,-5.2],[7.4,12.6],[14.4,20.5],[29,36]])hedge(a,c,G,-5.35);
TAG='tree';
/* ---------- 나무 ---------- */
for(const x of[-27.6,-18,13.4,21.3,31.5])twig(V(x,G,-5.4),V(R(-.1,.1),1,0).normalize(),1.15,.07,4);
// 배롱나무: 여러 줄기가 낮게 벌어진다
const myrtle=(x,z,s,n=5)=>{for(let i=0;i<n;i++){const a=i*6.28/n+R(-.3,.3);twig(V(x,C+.1,z),V(Math.cos(a)*.8,R(.7,1.1),Math.sin(a)*.8).normalize(),1.2*s,.085*s,phone?4:5)}};
myrtle(-3.6,-38.6,1.15,6);myrtle(6.6,-38.4,1.2,6);myrtle(-10.5,-38,1);myrtle(12.4,-37.4,.9);
twig(V(-14,C,-39.6),V(.1,1,0).normalize(),1.7,.17,5);
// 태산목(잎이 넓은 상록수)
rod(M.bark,.32,V(18,C,-38.6),V(18.1,C+3,-38.6));rod(M.bark,.2,V(18.1,C+3,-38.6),V(18.2,C+8,-38.7));
for(const[dx,y,dz,r,h,n]of[[0,4,0,3.3,1.7,700],[1.2,5.2,.6,2.7,1.8,560],[-1.4,5.6,-.4,2.7,1.8,560],[.3,7.2,.2,2.6,1.8,560],[-.5,9,0,1.9,1.5,380],[.5,10.4,.1,1.2,1.4,220],[2.4,3.6,-1,1.8,1.2,260],[-2.6,3.5,1,1.8,1.2,260]])blob(mMag,18+dx,C+y,-38.6+dz,r,h,r,n,.62);
// 모양 소나무
function bonsai(x,z,s,y=C,tilt=.5){let p=V(x,y,z);const pts=[[.35,.8],[-.25,1.6],[.3,2.4],[0,3.2]].map(([a,h])=>V(x+a*s*tilt*2,y+h*s,z+a*s*.4));for(const q of pts){rod(M.bark,.13*s,p,q);p=q}
 for(const[a,h,d,r]of[[0,3.5,0,1.15],[1.5,2.7,.3,.85],[-1.5,2.5,-.3,.9],[.9,1.8,-1,.75],[-1.1,1.6,.9,.7],[2,1.75,.5,.6]]){const q=V(x+a*s,y+h*s,z+d*s);rod(M.bark,.05*s,pts[h>2.6?2:1],q);O.position.copy(q);O.scale.set(r*s*.85,r*s*.36,r*s*.85);put(new T.IcosahedronGeometry(1,2),M.hedge);blob(mPine,q.x,q.y+.05,q.z,r*s,r*s*.42,r*s,130*r,.46*s)}}
bonsai(-20,-39.4,1.05);bonsai(24.6,-38.6,1.25,C,.8);bonsai(28.4,-37,.95);
hedge(26.5,30,C+.1,-41.6,.7);
// 정자(사진): 본관 뒤 풀밭의 서쪽 끝, 북쪽 처마가 길에 닿게 놓였고 나무는 그 동쪽에 따로 서 있다
// 사진(중정 서쪽)의 원근에서 계산한 자리: 정자는 길가, 나무 그늘막은 그 남쪽(본관 쪽)에 60cm 떨어져 나란히, 나무는 정자 동쪽 앞
REG='raw';twig(V(-23.4,C,-34.7),V(.1,1,0).normalize(),1.75,.24,5);
{const x=-29,z=-34.95,m=std('#74503f',.85);for(const a of[-1.8,0,1.8])for(const c of[-.95,.95]){const k=Math.sign(c);rod(m,.19,V(x+a,C,z+c),V(x+a,C+1.1,z+c-k*.05));rod(m,.16,V(x+a,C+1.1,z+c-k*.05),V(x+a,C+2.45,z+c+k*.05))}
 b(m,x-1.95,x+1.95,C+.42,C+.57,z-1.08,z+1.08);for(const c of[-.97,.97]){b(m,x-1.7,x+1.7,C+.86,C+.93,z+c-.14,z+c+.14);b(m,x-1.7,x+1.7,C+1.2,C+1.28,z+c-.04,z+c+.04);for(const a of[-1.2,-.6,.6,1.2])b(m,x+a-.04,x+a+.04,C+.57,C+1.2,z+c-.04,z+c+.04)}
 const g=new T.ConeGeometry(1,1,4,1);g.rotateY(PI/4);const q=mesh(g,std('#74504a',.9),x,C+3,z);q.scale.set(3.6,1.1,2.05);b(m,x-2.4,x+2.4,C+2.38,C+2.46,z-1.35,z+1.35)}
{const x=-28.6,z=-31.35,m=std('#4a3a30',.8);for(const a of[-1.2,1.2])for(const c of[-1.05,1.05])b(m,x+a-.08,x+a+.08,C,C+2.4,z+c-.08,z+c+.08);for(const c of[-1.05,1.05])b(m,x-1.7,x+1.7,C+2.4,C+2.52,z+c-.06,z+c+.06);for(let a=-1.65;a<1.7;a+=.3)b(m,x+a-.05,x+a+.05,C+2.52,C+2.64,z-1.5,z+1.5);
 for(const c of[-.65,.65]){b(M.wood,x-.95,x+.95,C+.42,C+.48,z+c-.2,z+c+.2);b(M.wood,x-.95,x+.95,C+.62,C+.9,z+c*1.35-.03,z+c*1.35+.03);for(const a of[-.8,.8])b(m,x+a-.04,x+a+.04,C,C+.9,z+c*1.3-.04,z+c*1.3+.04)}}
REG='m';
TAG='';
// 자연석과 화분
{const geos=[0,1,2].map(k=>{const g=new T.IcosahedronGeometry(1,2),p=g.attributes.position,q=V();for(let i=0;i<p.count;i++){q.fromBufferAttribute(p,i);const f=1+.2*Math.sin(q.x*4+k*2)+.16*Math.sin(q.y*5+q.z*3+k);p.setXYZ(i,q.x*f,q.y*f*.75,q.z*f*.85)}g.computeVertexNormals();return g}),m=conc('#8d9296',.22,1.6,1.6);
 const rock=(x,y,z,s)=>{O.position.set(x,y+s*.25,z);O.rotation.set(R(-.3,.3),R(0,6),R(-.3,.3));O.scale.setScalar(s);const v=R(.72,1.1);put(geos[R(0,3)|0],m,new T.Color(v,v,v))};
 for(const[a,e,z]of[[-30.8,-3.2,-49.35],[17,32.9,-48.4]])for(let x=a;x<e;x+=.8){rock(x,C,z+R(-.15,.15),R(.5,.7));rock(x+.35,C+.42,z-.5+R(-.12,.12),R(.42,.58))}for(let z=-48.5;z>-52.8;z-=.7)rock(33,C+.2,z,R(.58,.7));for(let x=26.8;x<30;x+=.8)rock(x,C+.1,-42.4,R(.25,.45));
 // 제2관 경사로 끝과 동쪽 화단 사이: 흙과 돌담을 이어 붙인다(실제 좌표). 난수는 되돌려 다른 물건 자리를 지킨다
 {const s0=seed,A=[[8.05,C+1.02,-58.58],[14.2,C+1.01,-58.58]],F=[[8.05,C+.81,-55.1],[13,C+.8,-55]],st=std('#b79a5c',.9);REG='raw';bank(A,F,M.dry);bank(F,F.map(([x,,z])=>[x,C-.05,z]),M.dry);
  for(let x=8.75;x<11.7;x+=.75){rock(x,C,-54.68+R(-.1,.1),R(.5,.66));rock(x+.3,C+.42,-55.1+R(-.1,.1),R(.42,.55))}
  for(let i=0;i<(phone?8:22);i++){const t=R(.05,.85),x=R(8.3,13.2-1.7*t),y=C+1.02-.21*t,z=-58.58+3.48*t;for(let n=0;n<3;n++)rod(st,.01,V(x,y,z),V(x+R(-.16,.16),y+R(.12,.34),z+R(-.16,.16)))}
  REG='m';seed=s0}}
for(let i=0;i<14;i++){const x=9.8+i*.95;O.position.set(x,C+.3,-43.45);O.scale.set(.33,.34,.33);put(new T.CylinderGeometry(1,.75,1,16),M.rubber);blob(mBush,x,C+.55,-43.45,.28,.14,.28,12,.26)}
for(const[i,c]of['#e06a4a','#4c9ad8','#76b852','#f0b43c'].entries()){const x=3.4+i*1.6;b(M.wood,x,x+1.45,C,C+.42,-43.7,-43.2);b(std(c,.7),x+.08,x+1.37,C+.06,C+.36,-43.19-.52,-43.7+.0);b(std(c,.7),x+.08,x+1.37,C+.06,C+.36,-43.73,-43.7);blob(mBush,x+.7,C+.5,-43.45,.6,.14,.2,26,.26)}
for(let x=12;x<31;x+=3.7)at(x,C,-30.05,PI,()=>{for(let k=0;k<4;k++)b(M.wood,-.9,.9,.42,.46,.02+k*.12,.12+k*.12);for(let k=0;k<4;k++)b(M.wood,-.9,.9,.52+k*.11,.61+k*.11,-.06-k*.02,-.02-k*.02);for(const q of[-.95,.87]){b(M.pale,q,q+.08,0,.42,0,.08);b(M.pale,q,q+.08,0,.42,.42,.5);b(M.pale,q,q+.08,.36,.42,0,.5);b(M.pale,q,q+.08,.42,.95,-.1,-.02)}});
const TREE=(()=>{const g=new T.IcosahedronGeometry(1,2),p=g.attributes.position,q=V();for(let i=0;i<p.count;i++){q.fromBufferAttribute(p,i);const f=1+.16*Math.sin(q.x*7+q.y*4)+.13*Math.sin(q.z*8+q.y*6);p.setXYZ(i,q.x*f,q.y*f,q.z*f)}g.setAttribute('normal',new T.Float32BufferAttribute(Array.from({length:p.count},(_,i)=>q.fromBufferAttribute(p,i).normalize().toArray()).flat(),3));return g})();
// 전봇대와 언덕의 나무
for(const[x,z,y]of[[-54,-70,C],[-54,-94,H]]){rod(M.gray,.15,V(x,y,z),V(x,y+10.5,z));rod(M.gray,.06,V(x-1,y+9.6,z),V(x+1,y+9.6,z));rod(M.gray,.06,V(x-.8,y+8.9,z),V(x+.8,y+8.9,z))}
REG='raw';
{const g=new T.SphereGeometry(1,40,20,0,PI*2,0,PI/2),up=g.attributes.normal;for(let i=0;i<up.count;i++)up.setY(i,up.getY(i)+.5);   // 언덕 밑자락도 위를 보게 해 겨울에 눈이 덮인다
 for(const[x,z,rx,h,rz]of[[-124,-60,52,17,70],[-98,-182,54,27,62],[30,-237,150,40,72],[200,-185,60,30,60],[246,-92,48,28,104]]){const m=mesh(g,M.lawn,x,-.5,z);m.scale.set(rx,h,rz);
  for(let i=0;i<(phone?110:260)*(rx>100?1.7:1);i++){const a=R(0,6.28),q=Math.sqrt(R(0,.93)),px=x+Math.cos(a)*q*rx,pz=z+Math.sin(a)*q*rz;const y=h*Math.sqrt(1-q*q)-.5;if(px>-58&&px<96&&pz>-122||inSchool(px,pz)||px>-62&&y<hsH(px,pz)+.3)continue;const s=R(1.8,3.6);O.position.set(px,y+s*.8,pz);O.rotation.set(0,R(0,6),0);O.scale.set(s,s*R(.9,1.4),s);const v=R(.7,1.2);put(TREE,[M.tree,M.tree2,M.tree3][i%3],new T.Color(v*R(.85,1.1),v,v*.9))}}
 // 고등학교 운동장 바로 뒤 산자락: 길가까지 숲이 내려온다
 for(let i=0;i<(phone?60:130);i++){const x=R(-28,126),z=lin([[-28,-168],[0,-169],[40,-171],[113,-180],[126,-172]],x)-R(1,15),q=1-((x-30)/150)**2-((z+237)/72)**2,y=Math.max(hsH(x,z),40*Math.sqrt(Math.max(0,q))-.5),s=R(2,3.5),v=R(.7,1.15);O.position.set(x,y+s*.9,z);O.rotation.set(0,R(0,6),0);O.scale.set(s,s*R(1.1,1.7),s);put(TREE,[M.tree,M.tree2,M.tree3][i%3],new T.Color(v*R(.85,1.1),v,v*.9))}}
REG='m';
REG='gate';
TAG='tree';
/* ---------- 정문 쪽 나무 ---------- */
// 나무는 모양을 지키고 통째로 옮긴다
const plant=(x,z,fn)=>{const[X,Z]=GF(x,z),o=REG;REG='raw';at(X-x,0,Z-z,0,fn);REG=o};
// 메타세쿼이아: 곧은 줄기에 가는 가지가 원뿔 모양으로 퍼진다
const meta=(x,z,h,y=0)=>{rod(M.bark,.2,V(x,y,z),V(x,y+h*.45,z));rod(M.bark,.13,V(x,y+h*.45,z),V(x,y+h*.8,z));rod(M.bark,.07,V(x,y+h*.8,z),V(x,y+h,z));const n=phone?90:190;for(let i=0;i<n;i++){const t=.24+.75*i/n,a=i*2.4,L=(1-t)*h*.24+.3,p=V(x,y+h*t,z),q=V(x+Math.cos(a)*L*.7,y+h*t+L*.12,z+Math.sin(a)*L*.7),e=V(x+Math.cos(a)*L,y+h*t+L*.42,z+Math.sin(a)*L);thin(.03*(1.2-t),p,q);thin(.018,q,e);for(const w of[.45,.75,1])leafy(mLm,p.clone().lerp(e,w),.55+L*.22,phone?1:2,.2+L*.12);for(let k=0;k<(phone?2:5);k++){const m=p.clone().lerp(k%2?q:e,R(.4,1));thin(.01,m,V(m.x+R(-.5,.5),m.y+R(.1,.6),m.z+R(-.5,.5)))}}};
for(const[x,z,h]of[[.9,97,19],[5.4,96.3,20],[28.2,88.4,17],[31.9,88.1,18],[35.1,87.9,17],[40,87.2,17.5]])plant(x,z,()=>meta(x,z,h));
const mRed=cards(leafTex([5,28],[26,40],[24,36],24,8));
// 가지를 짧게 친 은행나무
const pollard=(x,z,s=1)=>{rod(M.bark,.29*s,V(x,0,z),V(x,2.6*s,z));rod(M.bark,.26*s,V(x,2.6*s,z),V(x+.1,4*s,z));const kn=[[0,4,0]];for(let i=0;i<4;i++){const a=i*1.6+x,k=[Math.cos(a)*.9,2.6+i*.35,Math.sin(a)*.9];rod(M.bark,.17*s,V(x,(k[1]-.45)*s,z),V(x+k[0]*s,k[1]*s,z+k[2]*s));kn.push(k)}for(const k of kn)for(let i=0;i<(phone?12:34);i++){const a=R(0,6.28),l=R(1.5,3.1)*s,p=V(x+k[0]*s,k[1]*s,z+k[2]*s),q=V(p.x+Math.cos(a)*l*.45,p.y+l*.35,p.z+Math.sin(a)*l*.45);thin(.017,p,q);const w=V(q.x+Math.cos(a)*l*.2,q.y+l*.7,q.z+Math.sin(a)*l*.2);thin(.01,q,w);for(const t of[.1,.5,.95])leafy(mLp,q.clone().lerp(w,t),.62*s,1,.3)}};
for(const[x,z]of[[-7.5,73.2],[-.8,73.2],[5,73.2],[17.9,73.4],[23.9,74.4],[29.5,76],[35.2,77]])plant(x,z,()=>pollard(x,z,R(.95,1.1)));plant(43.2,86.6,()=>twig(V(43.2,.1,86.6),V(0,1,0),1.9,.16,phone?4:6));plant(-2.6,97.6,()=>twig(V(-2.6,0,97.6),V(.1,1,0).normalize(),1.1,.07,phone?3:5));
// 소나무
const KNOB=new T.SphereGeometry(1,10,8),pine=(x,z,h,lean=0)=>{const red=M.pinebark;let p=V(x,0,z);const top=V(x+lean,h*.92,z);for(let i=1;i<=6;i++){const q=V(x,0,z).lerp(top,i/6).add(V(Math.sin(i*2+x)*.16,0,Math.cos(i*1.7+z)*.16));rod(red,.2*(1.1-i/8)*h/9,p,q);O.position.copy(q);O.scale.setScalar(.2*(1.1-i/8)*h/9);put(KNOB,red);p=q}
 for(let i=0;i<18;i++){const t=.46+.54*i/17,a=i*2.4+x,r=(1.12-t)*h*.3+.25,c=V(x+lean*t+Math.cos(a)*r*.9,h*t+.15+(i%3)*.12,z+Math.sin(a)*r*.9);rod(red,.045,V(x+lean*t,h*t-.3,z),c);blob(mPine,c.x,c.y,c.z,r*.62,r*.12+.08,r*.62,70*Math.min(1.4,r),.42)}};
// 보도 뒤를 따라 끝 나무까지 한 줄로 이어지는 덤불
REG='raw';{const E=[[-15.47,93.48],[-7.26,92.74],[14.66,92.34],[24.88,92.15],[33.19,92.35],[35.36,92.12],[38,90.9],[40.4,89.4],[42.3,87.6]];bank(E.map(([x,z])=>[x,.08,z]),E.map(([x,z],i)=>[x-(i>5?.5:0),-.03,z-1.5]),M.ground);
 const c=new T.CatmullRomCurve3([[-15,92.72],[-7.26,92.06],[14.66,91.68],[24.88,91.5],[33,91.66],[35.2,91.42],[37.5,90.42],[39.5,89.22]].map(([x,z])=>V(x,0,z)),false,'centripetal'),L=c.getLength(),n=Math.round(L/1.5);c.arcLengthDivisions=600;
 for(let i=0;i<n;i++){const p=c.getPointAt(i/n),q=c.getPointAt((i+1)/n),l=p.distanceTo(q);at(p.x,0,p.z,-Math.atan2(q.z-p.z,q.x-p.x),()=>b(M.hedge,-.03,l+.03,0,.82,-.42,.42))}
 for(let i=0;i<L*120*K;i++){const s=R(0,L),p=c.getPointAt(s/L),t=c.getTangentAt(s/L),e=Math.min(1,s/.5,(L-s)/.5),d=R(-.62,.62);O.position.set(p.x-t.z*d,R(.05,1.08)*Math.sqrt(Math.max(.2,e)),p.z+t.x*d);O.rotation.set(R(0,3),R(0,3),R(0,3));O.scale.setScalar(R(.3,.48)*(phone?1.3:1));put(quad,mBush)}}REG='gate';hedge(27.6,32,.12,87.5,.9,.55);hedge(32.2,37,.12,87.2,.9,.55);// 배전함 옆에서 벽돌담 끝까지 이어지는 화단: 생울타리와 그 앞의 낮은 꽃나무
REG='raw';{const P=[[40.4,97.25],[43.4,96.2],[46.6,94.7],[49.75,92.6]];for(let i=0;i<3;i++){const[x,z]=P[i],[X,Z]=P[i+1];at(x,0,z,-Math.atan2(Z-z,X-x),()=>{hedge(-.25,Math.hypot(X-x,Z-z)+.25,.05,0,.9,.5);for(let k=.3;k<3.4;k+=.62)blob(k%1.24<.62?mRed:mBush,k,.27,-.74,.36,.27,.3,phone?50:150,.2)})}}REG='gate';
at(-3.8,0,97.5,.33,()=>hedge(0,6.6,.12,.2,.85,.6));hedge(3,9.4,.12,95.9,.85,.6);for(const[x,z]of[[-4.1,99.6],[-3.1,98.9],[-2.6,99.6]])blob(mRed,x,.42,z,.6,.45,.5,110,.24);blob(mBush,-4.3,.45,98.7,.5,.45,.45,120,.3);
REG='raw';
/* ---------- 위성사진 좌표로 바로 만든 것(단위 m) ---------- */
TAG='';
/* 중·고등학교 구역: 사용자가 위성사진에 그은 선(m). 주차장·운동장 높이 12.6은 사진 속 급식실 지붕·제2관 옥상과 맞춰 확인, 나머지는 어림값 */
function inSchool(x,z){const P=[[-50,-159],[-30,-166],[0,-172],[50,-177],[105,-181],[120,-179],[135,-171],[150,-163],[158,-155],[160,-140],[165,-122],[172,-108],[182,-88],[192,-78],[200,-60],[203,-35],[190,-22],[167,-18],[165,-40],[155,-49],[115,-46],[93,-48],[94,-30],[88,-21],[57,-20],[52,-14],[52,10],[57,22],[54,60],[57,110],[50,118],[0,142],[-25,160],[-55,165],[-66,155],[-64,125],[-55,90],[-54,50],[-52,20],[-50,-60]];let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const[a,b1]=P[i],[d,e]=P[j];if(b1>z!=e>z&&x<(d-a)*(z-b1)/(e-b1)+a)c=!c}return c}
function hsH(x,z){const st=(a,c,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(c-a)));return t*t*(3-2*t)},mix=(a,c,t)=>a+(c-a)*t,pl=(P,v)=>{if(v<=P[0][0])return P[0][1];for(let i=1;i<P.length;i++)if(v<=P[i][0])return mix(P[i-1][1],P[i][1],(v-P[i-1][0])/(P[i][0]-P[i-1][0]));return P.at(-1)[1]};
 const yard=mix(10.8,12.6,st(-100.9,-104.6,z)),w=z<=-55?mix(yard,12.8,st(-72,-55,z)):pl([[-55,12.8],[-51,10.6],[-44,6.5],[-15,1.6],[6,-.25]],z);
 return mix(w,pl([[-108,12.6],[-78,9.6],[-27,9.5],[-17,8],[18,-.25]],z),st(150,166,x))}
const gEx=z=>93+4.35*Math.min(1,Math.max(0,(-19.3-z)/31.7)); // 체육관 뒤 포장의 동쪽 끝
// 고등학교 지대 높임: 사진의 눈높이가 뒷동 맨 위층 창에 걸린다 → 갈림길 땅 14.9m, 고등학교 앞 16m, 운동장·기숙사 18.3m. 체육관 터도 1.4m 올린다.
// 처음 높이(10.7m·12.6m)로 지은 것을 다 짓고 나서 hsUp만큼 한꺼번에 들어 올린다(part6). 중학교 쪽은 0
const hsUp=(()=>{const pl=(P,v)=>{if(v<=P[0][0])return P[0][1];for(let i=1;i<P.length;i++)if(v<=P[i][0])return P[i-1][1]+(P[i][1]-P[i-1][1])*(v-P[i-1][0])/(P[i][0]-P[i-1][0]);return P.at(-1)[1]},cl=v=>Math.min(1,Math.max(0,v)),sm=v=>{v=cl(v);return v*v*(3-2*v)},
 inP=(P,x,z)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const[a,b1]=P[i],[d,e]=P[j];if(b1>z!=e>z&&x<(d-a)*(z-b1)/(e-b1)+a)c=!c}return c},
 dist=(P,x,z)=>{let m=1e9;for(let i=1;i<P.length;i++){const[a,c]=P[i-1],[d,e]=P[i],u=d-a,w=e-c,t=cl(((x-a)*u+(z-c)*w)/(u*u+w*w));m=Math.min(m,Math.hypot(x-a-u*t,z-c-w*t))}return m},
 W1=[[-62,-112],[-46,-110.6],[-34,-107.8],[-19,-106],[-10,-105],[20,-104.4],[22.5,-103.6],[27.5,-103.5],[29.3,-100.65],[30,-98.95],[30.75,-97.2],[30.75,-80.95],[32.8,-80.8],[32.8,-75.6]],W2=[[-62,-116.6],[-41,-116.7],[-30,-116.1],[-12,-115],[5,-114.6],[24,-114.9],[25.2,-114.75],[29.17,-111.3],[32.87,-107.6],[35.35,-104.3],[35.76,-101],[35.76,-89.93],[37.28,-80.95],[38.1,-80.8],[38.1,-75.6]],
 LOW=[...W1,[37.3,-75.6],[38.3,-68],[38.3,20],[-62,20]],BAND=[...W1,...[...W2].reverse()],
 GU=1.4,WT=.4,J=x=>pl([[44,4.2],[66,5.2]],x),hi=(y,x=44)=>pl([[0,0],[10.85,J(x)],[12.6,5.7]],y),rl=z=>pl([[-92,4.2],[-80,2.6],[-62,1.3],[-56,.85],[-50,.45],[-42,0]],z),ux0=z=>pl([[-92,43.4],[-80,45.2],[-66,46.4],[-50,47.5]],z),mx=(a,c,t)=>a+(c-a)*t;
 // 옹벽(윗선 wy)은 낮게 두고, 그 뒤 땅은 풀 비탈로 고등학교 앞길(z≈-70.5)까지 솟는다
 const rise=(x,z,zw)=>{const wy=x<97.4?eY(-64)+3.15+.03*(x-46.4):12.8,base=10.85+(wy-10.85)*sm((z+72)/(zw+72)),t=cl((zw-z)/(zw+70.5));return mx(wy+WT,10.85+J(x),t*(1.3-.3*t))-base};
 const up=(x,y,z,raw)=>{if(z>-15||x<-62||x<20&&z>-104.3||z>-113&&inP(LOW,x,z)||x<97.4&&z>-29.38+.2343*(x-49.25)+(y>6.95?.4:x>49.3&&Math.abs(z+29.38-.2343*(x-49.25))>.04?-1.5:.04))return 0;if(z<-118.1)return hi(y);
  if(inP(BAND,x,z)){const a=dist(W1,x,z),c=dist(W2,x,z);return(z>-78.3?cl((y-7)/1.2):1)*a/(a+c||1)*(z>-101.5&&x>30?rl(z):pl([[-111.4,5.7],[-107.7,5.14],[-104.4,4.59],[-101.5,4.2]],z))}
  // 체육관 뒤 벽돌길이 끝나는 x=150 동쪽은 단 없이 이어지는 비탈
  if(x>150&&!raw)return mx(up(x,y,z,1),hi(y),sm((x-150)/16));
  const ed=ux0(z),far=GU*cl((-17-z)/12);
  if(x<150&&z>-51.01&&x>gEx(z)+.04)return far;
  if(x<97.4||z<-51){const zw=x<97.4?-66.5+.225*(x-46.4):-55,top=()=>{if(z<-92){const q=x<140?Math.max(y,10.85):y;return hi(x<40&&dist(W2,x,z)<1.7?Math.min(q,11.02+1.83*sm((-102.5-z)/15.5)):q,x)}const q=x>140?cl(y/10.85):1;return mx(mx(WT,rl(z),cl((zw-z)/4)),q*rise(x,z,zw),sm((x-ed)/7))};
   if(x<ed+.25&&z>-92&&(z<-50.7||x<46.9)){const r=rl(z)*(x<41?cl((y-5.4)/Math.max(1,eY(z)-6.6)):1);return z<zw+.3?mx(r,mx(WT,rl(z),cl((zw-z)/4)),cl((y-eY(z)-.1)/1.2)):r}
   if(z>zw+.3){if(x>97.4||z<zw+4.8&&y>8.6)return GU;
    // 체육관과 그 터: 아래쪽 지붕은 조금 더 높다
    const k=z<-50.7?cl((x-ed)/(51-ed)):cl((y-eY(z)-.1)/(GY-.3-eY(z))),g=mx(rl(z),GU,k);return g+(x>56.5&&x<81&&z<-50?.9*cl((y-13.6)/1.5):0)}
   if(z>zw-(x<52?2:.3)){const p=x<97.4?10.35+.03*(x-46.4)-1.2:10.6;return mx(GU,top(),cl((y-p)/2.1))}return top()}
  return far};return up})();
const eY=z=>z>83?.05:lerpY(eastR,unZ(z)),eX=(x,z)=>x==41&&z<-24&&z>-79?43.6+(z+24)*.0593:wx(x,unZ(z)),poly3=(P,y)=>P.map(([x,z])=>[x,typeof y=='function'?y(x,z):y,z]);
M.road2=conc('#a3a09a',.05,8,8);
// 마름모꼴 흰 돌을 회색 몰탈에 박은 담
M.dstone=world(std(0xffffff,.95,0,{map:tex(canvas(512,512,g=>{g.fillStyle='#8a8578';g.fillRect(0,0,512,512);for(let j=-1;j<9;j++)for(let i=-1;i<9;i++){const x=i*64+(j%2)*32,y=j*64,v=R(-14,14),c=(a,q)=>g.lineTo(x+32+a*27+R(-5,5),y+32+q*36+R(-5,5));g.fillStyle=`rgb(${205+v},${203+v},${192+v})`;g.beginPath();c(0,-1);c(.9,-.2);c(.15,1);c(-.9,.25);g.closePath();g.fill()}noise(g,512,512,9000,.08,3)}))}),2.6,2.6);M.cstone=panel('#dccba4','rgba(120,96,60,.75)',4,3,3.2,1.6,20);
// 물결 난간을 꺾은선 따라 세운다
const rail=(pts,cap=M.yellow,pair)=>{const c=new T.CatmullRomCurve3(pts.map(p=>V(...p)),false,'centripetal'),n=Math.round(c.getLength()/2.1),P=[...Array(n+1)].map((_,i)=>c.getPointAt(i/n));P.forEach((p,i)=>{b(M.black,p.x-.08,p.x+.08,p.y-.1,p.y+1.05,p.z-.08,p.z+.08);b(cap,p.x-.09,p.x+.09,p.y+.92,p.y+1.02,p.z-.09,p.z+.09);const q=P[i+1];if(pair&&q&&i%2){const e=p.clone().lerp(q,.1);b(M.black,e.x-.08,e.x+.08,e.y-.1,e.y+1.05,e.z-.08,e.z+.08);b(cap,e.x-.09,e.x+.09,e.y+.92,e.y+1.02,e.z-.09,e.z+.09)}if(q)for(const h of[.3,.58,.82]){let a=null;for(let k=0;k<=6;k++){const t=k/6,v=p.clone().lerp(q,t);v.y+=h+Math.sin(PI*t)*.2-.06;if(a)rod(M.steel,.026,a,v);a=v}}})};
const nets=(pts,h=1.5)=>{for(let i=0;i<pts.length-1;i++){const p=V(...pts[i]),q=V(...pts[i+1]),n=Math.max(1,Math.round(p.distanceTo(q)/2.2));for(let k=0;k<=n;k++){const a=p.clone().lerp(q,k/n);b(M.mesh,a.x-.04,a.x+.04,a.y,a.y+h+.1,a.z-.04,a.z+.04);if(k<n){const e=p.clone().lerp(q,(k+1)/n);for(let j=0;j<=8;j++)rod(M.mesh,.008,V(a.x,a.y+.1+j*h/8.2,a.z),V(e.x,e.y+.1+j*h/8.2,e.z));for(let j=1;j<14;j++){const m=a.clone().lerp(e,j/14);rod(M.mesh,.006,V(m.x,m.y+.1,m.z),V(m.x,m.y+h,m.z))}}}}};
const offL=(A,d)=>A.map(([x,y,z],i)=>{const q=A[Math.max(0,i-1)],e=A[Math.min(A.length-1,i+1)],l=Math.hypot(e[0]-q[0],e[2]-q[2]);return[x-(e[2]-q[2])/l*d,y,z+(e[0]-q[0])/l*d]});
/* 송악로: 위성사진과 거리뷰에서 읽은 남쪽 가장자리(S)와 그로부터의 거리 d(m)로 차선을 놓는다 */
const SP=[[-330,340],[-140,232],[-90,196],[-57.8,172.7],[-47,165],[-35.4,157.5],[-23.6,150.6],[-17.8,146.9],[-6.2,139.2],[8.5,131],[23.5,125.1],[38.6,120],[55.2,114.2],[73.3,108.4],[110,96.6],[200,68],[330,27]],Sz=x=>soft(SP,x,4),Sr=x=>Sz(x+.5)-Sz(x-.5);
const ON=xs.map(x=>{const[u,y,w]=RP(x,109),[X,Z]=GF(u,w);return[X,y,Z]}),yW=x=>lin(ON.map(p=>[p[0],p[1]]),x),Nz=x=>x<-27?Sz(x)-9.4*Math.hypot(1,Sr(x)):x>85?Sz(x)-10*Math.hypot(1,Sr(x)):lin(ON.map(p=>[p[0],p[2]]),x);
const rp=(x,d,h=0)=>{const k=Sr(x),n=Math.hypot(1,k),X=x+d*k/n;return[X,yW(X)+h,Sz(x)-d/n]},dd=(T,x)=>typeof T=='number'?T:lin(T,x),rng=(a,e,s=2)=>{const n=Math.max(1,Math.ceil((e-a)/s));return[...Array(n+1)].map((_,i)=>a+(e-a)*i/n)};
const lane=(T0,T1,mat,h,a,e)=>{const X=rng(a,e,Math.max(2,(e-a)/60));return bank(X.map(x=>rp(x,dd(T1,x),h)),X.map(x=>rp(x,dd(T0,x),h)),mat)},ln=(T,mat,a,e,w=.14,h=.03)=>lane(typeof T=='number'?T-w/2:T.map(([x,d])=>[x,d-w/2]),typeof T=='number'?T+w/2:T.map(([x,d])=>[x,d+w/2]),mat,h,a,e),dash=(T,a,e,w=.14,l=2.6,g=5)=>{for(let x=a;x<e;x+=g)ln(T,M.line,x,Math.min(e,x+l),w)};
{const X=[-330,-200,-140,-100,...rng(-75,95,2.5),130,200,330],n=X.map(x=>[x,yW(x)+.01,Nz(x)]),s=X.map(x=>[x,yW(x)+.01,Sz(x)]);bank(n,s,M.road);
 const E=n.map(([x,y,z])=>[x,y-(x>1&&x<32?1.1:.06),z]),M1=E.map(([x,,z])=>[x,-.12,Math.min(86,z-24)]);bank(M1.map(([x])=>[x,-.12,-330]),M1,M.lawn);bank(M1,E,M.lawn);bank(s.map(([x,y,z])=>[x,y-.03,z]),s.map(([x,y])=>[x,y-.4,430]),M.lawn);
 const Cc=[[-200,4.35],[-24,4.35],[-2,7.3],[26,7.3],[32,7.6],[62,7.6],[76,4.9],[330,4.9]],Rn=[[-200,8.3],[-24,8.3],[-2,10.9],[26,10.9],[32,11.1],[62,11.1],[76,8.2],[330,8.2]],mid=Cc.map(([x,d],i)=>[x,(d+Rn[i][1])/2]);
 // 북쪽 = 중흥리→기지시(서쪽으로), 남쪽 = 기지시→중흥리(동쪽으로). dir: 1=동쪽, -1=서쪽
 const chev=(x,d,dir,s=.5,h=.05)=>{const P=(a,c)=>rp(x+a*dir,d+c,h);bank([P(-.45,s),P(0,0),P(-.45,-s)],[P(.1,s),P(.55,0),P(.1,-s)],M.line)};
 // 중흥리→기지시: 붉은 차로와 초록 유도선. 드라이브스루 입구(x 23~29)에서는 옆 선이 끊긴다
 lane(Cc,Rn,M.redp,.02,-1,120);ln(mid,M.greenp,-19,61.4,.55,.028);
 ln(Rn,M.line,-1,21.6,.2);ln(Rn,M.line,29.8,61.4,.2);ln(Rn,M.line,61.4,330,.16);ribbon([rp(21.5,10.9,.035),rp(22.6,11.1,.035),rp(23.2,11.9,.035),rp(23.1,13.4,.035)],.2,M.line);
 ln(Cc,M.yellow,-1,21.8,.18);ln(Cc,M.yellow,29.8,61.4,.18);ln(Cc,M.yellow,61.4,330);ln(Cc.map(([x,d])=>[x,d-.32]),M.yellow,61.4,330);
 lane(Cc,Rn,M.line,.034,-1.1,-.5);lane(Cc,Rn,M.line,.034,29.5,30.1);
 for(const x of[-14,-7,3,9,15,21,34,40,46,52])chev(x,dd(mid,x),-1,.62);
 // 교차로 안 점선, 기지시→중흥리 두 차로(왼쪽=드라이브스루 좌회전, 오른쪽=직진)
 dash(Rn,-19,-2);dash(Cc,-19,-2,.2);dash(3.9,-14,12);ln(3.9,M.line,12,21.8,.16);lane(4,7.2,M.line,.034,21.4,21.9);
 ln(1.75,M.greenp,-17,40,.45,.028);for(const x of[-12,-4,5,14,23,32])chev(x,1.75,1,.5);ln(.35,M.line,-19,330);ln(.35,M.line,-330,-25);
 {const up=x=>Math.atan2(-1,-Sr(x)),put2=(x,d,w,h,cw,ch,fn,ry)=>{const[X,y,z]=rp(x,d,.05);decal(w,h,cw,ch,fn,X,y,z,ry)};
  put2(15,5.6,2.6,1.5,520,300,(g,w,h)=>paintText('비보호',null,'#f4f2ea',.62)(g,w,h),up(15));
  put2(18.6,5.6,1.9,3.8,190,380,g=>{g.strokeStyle=g.fillStyle='#f4f2ea';g.lineWidth=26;g.beginPath();g.moveTo(135,375);g.lineTo(135,190);g.lineTo(85,120);g.stroke();g.beginPath();g.moveTo(20,60);g.lineTo(125,72);g.lineTo(48,160);g.fill()},up(18.6));
  // 방향 안내 글씨(실제 노면에는 없음)
  for(const[x,d,t]of[[-33,10.4,'← 기지시'],[-9,12.7,'← 기지시'],[43,2.5,'중흥리 →']])put2(x,d==10.4?6.35:d,7.6,2,1000,263,paintText(t,null,'#f4f2ea',.72),-Math.atan(Sr(x)))}
 // 교문 서쪽 횡단보도
 for(let d=.7;d<8.8;d+=.95)lane(d,d+.5,M.line,.036,-23.6,-19.2);
 // 노란 빗금 안전지대와 탄력봉
 const Hs=[[27,7.2],[32,4.7],[62,4.7],[76,4.6]];ln(Hs,M.yellow,27.5,61.4);for(let x=30.5;x<59.5;x+=1.9){const a=dd(Hs,x)+.1,e=dd(Cc,x)-.1;bank([rp(x,a,.03),rp(x+1.5,e,.03)],[rp(x+.32,a,.03),rp(x+1.82,e,.03)],M.yellow)}for(let x=31;x<61;x+=3.4){const[X,y,z]=rp(x,dd(Hs,x)+.15);rod(M.pole,.05,V(X,y,z),V(X,y+.75,z));for(const h of[.42,.58])rod(M.trim,.053,V(X,y+h,z),V(X,y+h+.07,z))}
 // 교문 서쪽: 남쪽이 붉은 차로, 북쪽이 회색 차로
 lane(.5,4.2,M.redp,.02,-110,-25);ln(4.2,M.yellow,-330,-25);ln(4.52,M.yellow,-330,-25);ln(8.35,M.line,-330,-27);lane(9.4,11,M.greenp,.03,-40,-23.5);for(let x=-38;x<-25;x+=3){const[X,y,z]=rp(x,9.3);rod(M.pole,.05,V(X,y,z),V(X,y+.75,z))}
 // 분홍 유도선: 좌회전 차로에서 돌아 오르막으로
 ribbon([rp(4,5.6,.045),rp(8,5.6,.045),rp(13,5.6,.045)],.6,M.pink2);

 for(const x of[4.2,8.4,12.6])chev(x,5.6,1,.55,.055);
 // 남쪽 길가 덤불과 전봇대
 for(let x=-14;x<(phone?40:72);x+=2.6){const[X,y,Z]=rp(x,-2.6-R(0,.8));blob(mBush,X,y+.95,Z,1.7,R(.8,1.25),1.1,phone?26:60,.62)}
 for(const x of[-2.5,22,52,84]){const[X,y,Z]=rp(x,-1.7);rod(M.gray,.16,V(X,y,Z),V(X,y+11,Z));for(const h of[9.4,10.3])rod(M.dark,.06,V(X-.3,y+h,Z-1),V(X+.3,y+h,Z+1))}}
// 교차로 북서쪽 마을길
bank([[-28,.014,117],[-32.4,.014,119.6],[-37,.014,125.4]],[[-17,.014,138],[-26,.014,138.4],[-31.4,.014,141]],M.road);
ribbon([[-23,.018,138.6],[-34,.03,129],[-43,.05,121],[-52.4,.07,107],[-61,.1,92],[-69,.15,78.6],[-78,.25,64],[-90,.42,45]],3.8,M.road);
b(M.ground,-39.5,43.8,-.1,-.05,5,92);
/* 농구장: 위성사진에서 28m 규격 코트로 확인 */
{const X0=-33,X=72,Z0=5.9,D=17.4,W=phone?4096:6144,k=W/X,H=D*k|0,ct=canvas(W,H,g=>{g.fillStyle='#2f8a68';g.fillRect(0,0,W,H);for(let i=0;i<900;i++){const x=R(0,W),y=R(0,H),r=R(k*.2,k*2.2),q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,R()<.55?'rgba(18,70,52,.1)':'rgba(150,190,178,.09)');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r)}noise(g,W,H,60000,.07,3);
 const P=(x,z)=>[(x-X0)*k,(z-Z0)*k],line=(c,w,...p)=>{g.strokeStyle=c;g.lineWidth=w*k;g.beginPath();p.forEach((q,i)=>g[i?'lineTo':'moveTo'](...P(...q)));g.stroke()},w='#e4ebe8',y='#c9a23e',Z=14.6,L=14.05,Q=7.4,arc=(x,r,a,e)=>{g.strokeStyle=w;g.lineWidth=.07*k;g.beginPath();g.arc(...P(x,Z),r*k,a,e);g.stroke()},box=(c,l,a,d)=>line(c,l,[a,Z-Q],[d,Z-Q],[d,Z+Q],[a,Z+Q],[a,Z-Q]);
 const end=(B,s)=>{const q=B-s*1.6;arc(q,6.5,s<0?-PI/2:PI/2,s<0?PI/2:PI*1.5);for(const d of[-6.5,6.5])line(w,.07,[B,Z+d],[q,Z+d]);line(w,.07,[B,Z-2.45],[B-s*5.8,Z-2.45],[B-s*5.8,Z+2.45],[B,Z+2.45]);arc(B-s*5.8,1.8,0,7)};
 for(const c of[-3.7,24.5]){line(y,.05,[c-9,Z-5.6],[c+9,Z-5.6],[c+9,Z+5.6],[c-9,Z+5.6],[c-9,Z-5.6]);for(const x of[-3,3])line(y,.05,[c+x,Z-5.6],[c+x,Z+5.6]);box(w,.07,c-L,c+L);line(w,.07,[c,Z-Q],[c,Z+Q]);arc(c,1.8,0,7);end(c-L,-1);end(c+L,1)}
 box(w,.07,-32.6,-17.9);end(-17.9,1)});
 const g=new T.PlaneGeometry(X,D);g.rotateX(-PI/2);mesh(g,std(0xffffff,.55,0,{map:tex(ct)}),X0+X/2,.012,Z0+D/2).castShadow=false;
 // 농구대(사진 2장): 바퀴 달린 흰 받침, 파란 보호대, 투명 백보드. 왼쪽·오른쪽은 한 면, 가운데는 양면
 {const wt=M.gwhite,bl=M.hpad=std('#2b5fb0',.6),nv=M.hnavy=std('#23275e',.7),rd=M.hrim=std('#d8392c',.5),gl=M.hglass=std('#cfe3ec',.08,.1,{transparent:true,opacity:.28,depthWrite:false,side:T.DoubleSide}),bar=(w,a,c)=>rod(wt,w,V(...a),V(...c));
  // 팔과 백보드, 골대, 그물. px=기둥 자리, 백보드 앞면은 x=1.2
  const arm=px=>{b(wt,px,1.16,2.98,3.12,-.06,.06);bar(.035,[px,2.45,0],[px+.55,3,0]);for(const k of[-1,1]){bar(.022,[px,3.2,0],[1.15,3.92,k*.84]);bar(.022,[px,3.2,0],[1.15,3.3,k*.84])}
   b(gl,1.17,1.19,2.9,3.95,-.9,.9);for(const[y0,y1,z0,z1]of[[3.91,3.96,-.92,.92],[2.9,3.96,-.92,-.87],[2.9,3.96,.87,.92],[2.9,3.96,-.02,.02]])b(wt,1.15,1.2,y0,y1,z0,z1);
   for(const[y0,y1,z0,z1]of[[2.85,2.95,-.94,.94],[2.85,3.25,-.95,-.86],[2.85,3.25,.86,.95]])b(bl,1.14,1.215,y0,y1,z0,z1);for(const[y0,y1,z0,z1]of[[3.05,3.09,-.3,.3],[3.46,3.5,-.3,.3],[3.05,3.5,-.3,-.26],[3.05,3.5,.26,.3]])b(wt,1.19,1.205,y0,y1,z0,z1);
   b(rd,1.2,1.3,2.98,3.12,-.1,.1);const X=1.575,N=12,pt=(k,j)=>{const q=(k+(j%2)/2)/N*2*PI,r=[.225,.19,.155,.135,.145][j];return V(X+Math.cos(q)*r,3.04-j*.11,Math.sin(q)*r)};for(let k=0;k<16;k++){const q=k/8*PI,e=q+PI/8;rod(rd,.018,V(X+.235*Math.cos(q),3.05,.235*Math.sin(q)),V(X+.235*Math.cos(e),3.05,.235*Math.sin(e)))}
   for(let j=0;j<4;j++)for(let k=0;k<N;k++)for(const d of j%2?[0,1]:[-1,0])rod(M.trim,.0075,pt(k,j),pt(k+d,j+1))},
  wheel=(x,z)=>{rod(rd,.09,V(x,.09,z-.03),V(x,.09,z+.03));b(M.black,x-.03,x+.03,.12,.2,z-.05,z+.05)},boxes=(x0,x1,z0,z1)=>{b(wt,x0,x1,.28,.62,z0,z1);rod(M.steel,.014,V((x0+x1)/2-.12,.7,(z0+z1)/2),V((x0+x1)/2+.12,.7,(z0+z1)/2))};
  const one=(x,ry)=>at(x,0,14.6,ry,()=>{for(const z of[-.45,.45])b(wt,-2.05,.02,.2,.29,z-.045,z+.045);for(const X of[-2,-.03])b(wt,X-.045,X+.045,.2,.29,-.45,.45);b(wt,-.1,.04,.29,3.25,-.07,.07);
   for(const z of[-.42,.42])bar(.032,[-1.5,.28,z],[-.05,2.5,0]);for(const z of[-.34,0,.34])boxes(-1.98,-1.55,z-.155,z+.155);b(bl,.06,.13,.3,2.05,-.42,.42);b(wt,.03,.06,.28,2.07,-.44,.44);for(const X of[-1.9,-.1])for(const z of[-.45,.45])wheel(X,z);arm(-.03)});
  const two=x=>at(x,0,14.6,0,()=>{for(const z of[-.55,.55])b(wt,-.9,.9,.2,.3,z-.045,z+.045);for(const X of[-.86,.86])b(wt,X-.045,X+.045,.2,.3,-.55,.55);b(wt,-.045,.045,.2,.3,-.55,.55);b(wt,-.6,.6,2.98,3.12,-.06,.06);boxes(-.42,.42,-.2,.2);
   for(const k of[0,PI])at(0,0,0,k,()=>{b(wt,.53,.67,.25,3.25,-.07,.07);bank([[.88,.26,-.6],[.88,.26,.6]],[[.74,2.02,-.28],[.74,2.02,.28]],nv);bank([[.85,.26,.6],[.85,.26,-.6]],[[.71,2.02,.28],[.71,2.02,-.28]],nv);for(const z of[-1,1]){bar(.025,[.87,.26,z*.6],[.73,2.02,z*.28]);wheel(.8,z*.55)}for(const[y,X,z]of[[.28,.87,.6],[1.1,.81,.45],[2.02,.73,.28]])bar(.022,[X-.02,y,-z],[X-.02,y,z]);arm(.6)})});
  one(-17.8,0);two(10.4);one(39,PI)}}
/* 운동장과 트랙 */
{const X=81.4,D=61,x0=-38.7,z0=23.7,c=canvas(phone?1600:2600,(phone?1600:2600)*D/X|0,(g,w,h)=>{const k=w/X,P=(x,z)=>[(x-x0)*k,(z-z0)*k],rr=(a,b0,e,d,r)=>{g.beginPath();g.roundRect(...P(a,b0),(e-a)*k,(d-b0)*k,r*k)};g.fillStyle='#c65f4c';g.fillRect(0,0,w,h);noise(g,w,h,30000,.08,3);g.strokeStyle='rgba(255,255,255,.95)';g.lineWidth=.11*k;for(let i=0;i<=6;i++){g.beginPath();g.moveTo(...P(x0+.6,24.3+i*.95));g.lineTo(...P(x0+X-.6,24.3+i*.95));g.stroke()}
 // 양옆과 정문 쪽은 2레인: 잔디를 따라 도는 선 세 줄
 for(const o of[.3,1.55,2.8]){const a=-35.2-o,e=39.6+o,d=81+o,q=4+o;g.beginPath();g.moveTo(...P(a,30));g.lineTo(...P(a,d-q));g.arcTo(...P(a,d),...P(a+q,d),q*k);g.lineTo(...P(e-q,d));g.arcTo(...P(e,d),...P(e,d-q),q*k);g.lineTo(...P(e,30));g.stroke()}
 g.save();rr(-35.2,30.6,39.6,81,4);g.clip();for(let i=0;i<13;i++){g.fillStyle=i%2?'#3f9a45':'#4bab50';g.fillRect(...P(-35.2+i*5.77,30.6),5.8*k,51*k)}noise(g,w,h,20000,.06,3);g.restore();
 g.strokeStyle='#fff';g.lineWidth=.12*k;const B=(a,b0,e,d)=>g.strokeRect(...P(a,b0),(e-a)*k,(d-b0)*k);B(-32.8,32.2,37.6,79.4);g.beginPath();g.moveTo(...P(2.4,32.2));g.lineTo(...P(2.4,79.4));g.stroke();g.beginPath();g.arc(...P(2.4,55.8),6.7*k,0,7);g.stroke();
 for(const s of[-1,1]){const e=s<0?-32.8:37.6;B(Math.min(e,e-s*12.4),43,Math.max(e,e-s*12.4),68.6);B(Math.min(e,e-s*4),49,Math.max(e,e-s*4),62.6);g.beginPath();g.arc(...P(e-s*9.6,55.8),5*k,...(s<0?[-.95,.95]:[PI-.95,PI+.95]));g.stroke()}});
 const g=new T.PlaneGeometry(X,D);g.rotateX(-PI/2);mesh(g,std(0xffffff,.95,0,{map:tex(c)}),x0+X/2,.012,z0+D/2).castShadow=false;
 // 축구 골대: 7.32×2.44m 흰 틀, 양쪽 기둥의 보라색 보호대, 뒤로 처진 그물
 const cell=canvas(256,256,g=>{g.fillStyle='#262626';g.fillRect(0,0,256,256);g.strokeStyle='#fff';g.lineWidth=10;for(let k=0;k<4;k++){g.beginPath();g.moveTo(k*64+32,0);g.lineTo(k*64+32,256);g.moveTo(0,k*64+32);g.lineTo(256,k*64+32);g.stroke()}}),netM=std(0xffffff,.8,0,{alphaMap:tex(cell,0),transparent:true,side:T.DoubleSide,depthWrite:false}),pad=std('#6f3fb0',.6),seam=std('#4d2886',.6),
  net=(a,b1,c,d,w,q)=>{const n=12,m=8,p=[],u=[],ix=[],W=a.distanceTo(b1),Hh=a.distanceTo(c);for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){const U=i/n,Vv=j/m,v=a.clone().lerp(b1,U).lerp(c.clone().lerp(d,U),Vv).addScaledVector(w,q*Math.sin(PI*U)**.6*Math.sin(PI*Vv));p.push(v.x,v.y,v.z);u.push(U*W/.5,Vv*Hh/.5);if(i<n&&j<m){const k=j*(n+1)+i;ix.push(k,k+n+1,k+1,k+1,k+n+1,k+n+2)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();mesh(g,netM).castShadow=false};
 // a=그물이 처지는 쪽, W·H1=안쪽 폭과 높이
 const goal=(cx,y0,cz,a,W=7.32,H1=2.44,pd=pad,sm=seam)=>{const c=Math.cos(a),q=Math.sin(a),k0=H1/2.44,P=(d,y,l)=>V(cx+d*c-l*q,y0+y,cz+d*q+l*c),D=(d,y,l)=>V(d*c-l*q,y,d*q+l*c),t=.85*k0,f=1.75*k0,za=-W/2,zb=W/2;
  for(const z of[za,zb]){rod(M.trim,.06,P(0,0,z),P(0,H1,z));rod(pd,.15*k0,P(0,.02,z),P(0,1.85*k0,z));for(const y of[.62,1.24])rod(sm,.153*k0,P(0,y*k0,z),P(0,y*k0+.03,z));rod(M.trim,.032,P(0,H1,z),P(t,H1-.06,z));rod(M.trim,.032,P(t,H1-.06,z),P(f,.04,z));rod(M.trim,.032,P(0,.04,z),P(f,.04,z))}
  rod(M.trim,.06,P(0,H1,za-.06),P(0,H1,zb+.06));rod(M.trim,.028,P(t,H1-.06,za),P(t,H1-.06,zb));rod(M.trim,.032,P(f,.04,za),P(f,.04,zb));
  net(P(0,H1,za),P(0,H1,zb),P(t,H1-.06,za),P(t,H1-.06,zb),D(0,-1,0),.1);net(P(t,H1-.06,za),P(t,H1-.06,zb),P(f,.04,za),P(f,.04,zb),D(1,-.25,0),.2);for(const[z,k]of[[za,1],[zb,-1]])net(P(0,H1,z),P(t,H1-.06,z),P(0,.04,z),P(f,.04,z),D(0,0,k),.07)};
 goal(-32.8,0,55.8,PI);goal(37.6,0,55.8,0);
 // 고등학교 운동장: 파란 보호대를 두른 큰 골대 둘
 const bl=std('#2f62b8',.6),bs=std('#1f478c',.6);goal(39.22,12.66,-138.5,PI+.03,7.32,2.44,bl,bs);goal(122.48,12.66,-136,.03,7.32,2.44,bl,bs);}
// 방구망(동·서)과 남쪽 흰 철망
{const c=canvas(64,64,g=>{g.strokeStyle='#17191b';g.lineWidth=5;g.beginPath();g.moveTo(0,0);g.lineTo(64,64);g.moveTo(64,0);g.lineTo(0,64);g.stroke()}),t=tex(c);t.repeat.set(300,45);const mt=new T.MeshBasicMaterial({map:t,transparent:true,opacity:.6,side:T.DoubleSide,depthWrite:false});for(const[X,e]of[[43.3,84],[-39.5,70.5]]){const g=new T.PlaneGeometry(e-30,8),u=g.attributes.uv;for(let i=0;i<4;i++)u.setX(i,u.getX(i)*(e-30)/54);const m=mesh(g,mt,X,4.3,(30+e)/2);m.rotation.y=PI/2;m.castShadow=false;for(let z=30;z<=e;z+=4.5)rod(M.dark,.07,V(X,0,z),V(X,8.3,z));for(const y of[.3,8.3])rod(M.dark,.03,V(X,y,30),V(X,y,e))}}
nets([[-39.3,.05,88.75],[-37.6,.05,89.25],[-26.8,.05,89.4]],1.35);nets([[-23.4,.05,89.35],[40.2,0,88]],1.35);for(const z of[12,33,55,77])lamp(44.1,eY(z)+.1,z,1);
// 서쪽 길의 은색 태양광 가로등: 양쪽에 학교 마크판과 갈색 밑동
const DISC=new T.CircleGeometry(1,36),markM=new T.MeshStandardMaterial({roughness:.5});new T.TextureLoader().load('emblem.png',t=>{t.colorSpace=T.SRGBColorSpace;markM.map=t;markM.needsUpdate=true;draw()});
const lampS=(x,y,z)=>{LAMPS.push([x-1,y,z]);rod(M.steel,.075,V(x,y,z),V(x,y+5,z));rod(M.timber0,.17,V(x,y,z),V(x,y+1,z));rod(M.steel,.035,V(x,y+3.9,z),V(x-1.1,y+4.1,z));b(M.dark,x-1.5,x-.9,y+4.08,y+4.16,z-.14,z+.14);b(M.lamp,x-1.45,x-.95,y+4.05,y+4.08,z-.11,z+.11);
 at(x,y+5.05,z,0,()=>{O.position.set(0,0,0);O.rotation.set(.42,0,0);O.scale.set(1.7,.06,1.05);put(BOX,M.dark);O.position.set(0,.04,.01);O.rotation.set(.42,0,0);O.scale.set(1.6,.05,.96);put(BOX,M.panelS)});
 for(const a of[0,PI]){const d=a?-1:1;for(const[q,m,k]of[[.34,M.gwhite,.02],[.3,markM,.026]]){O.position.set(x+.42,y+3.75,z+d*k);O.rotation.set(0,a,0);O.scale.setScalar(q);put(DISC,m)}}O.rotation.set(0,0,0)};
const pavers=(lo,hi,dots)=>world(std(0xffffff,.88,0,{map:tex(canvas(512,512,g=>{for(let j=0;j<16;j++)for(let i=0;i<8;i++){const v=dots&&R()<.1?236:R(lo,hi);g.fillStyle=`rgb(${v},${v},${v+(dots?5:-7)})`;g.fillRect((i*64+(j%2)*32)%512,j*32,62.5,30.5);if(j%2&&i==7)g.fillRect(0,j*32,30.5,30.5)}noise(g,512,512,9000,.07,3)}))}),2,2);
M.walk=pavers(186,212);M.track=pavers(142,176,1);
M.timber0=std('#6a4a3a',.8);M.panelS=std('#33475f',.35,.3);
/* 서쪽 길: 정문에서 신설주차장을 지나 본관 앞마당으로 오른다 */
const WL=[[-28.6,.02,120],[-31.6,.03,112],[-35.6,.05,104],[-39.4,.08,96],[-42.8,.1,88],[-43.7,.12,78],[-44.1,.17,62],[-44.5,.3,49],[-44.8,.52,38],[-45,.78,29],[-44.2,1.2,19],[-41.2,1.85,9],[-38.8,2.45,1.4],[-38.2,G+.02,-4]];
ribbon([...WL.slice(0,-1),[-38.2,G-.04,-4]],5.8,M.road,M.block);const wy=z=>lerpY([...WL].map(([,y,z])=>[z,y]),z),sideW=d=>{const c=offL(WL,d);return c[7][0]>WL[7][0]?c:offL(WL,-d)},IE=sideW(3.05),OE=sideW(-2.9),lift4=(A,h)=>A.map(([x,y,z])=>[x,y+h,z]);
ribbon(lift4(sideW(2.65).slice(1,-1),.025),.14,M.line);{const o=lift4(sideW(-2.65),.025);ribbon(o.slice(1,6),.14,M.line);const q=[[-48.8,18.8],[-46.4,13.4],[-44.6,9],[-43.4,4.5],[-42.9,.5],[-42.8,-2.4]];ribbon(q.map(([x,z])=>[x,wy(z)+.03,z]),.14,M.line);const zz=[-2.4,1.4,5,9,13.4,18.6];bank([-43.35,-43.5,-44,-45.3,-47.2,-49.5].map((x,i)=>[x,wy(zz[i])-.006,zz[i]]),zz.map((z,i)=>[[-38,-38.6,-39.6,-41,-42.6,-44][i],wy(z)-.006,z]),M.road)}
// 운동장 쪽: 물결 난간이 선 화강석 턱, 넓은 콘크리트 갓돌, 돌담, 회색 보도블록
rail([[-39.36,.2,88.6],...lift4(IE.slice(4,13),.12)],M.yellow,1);{const I=IE.slice(4,13),W=I.map(([x,y,z])=>[x+(z>60?.2:z>45?.5:z<12?.6:.95),y+.1,z]);ribbon(lift4(I,.12),.34,M.gran,M.gran);bank(lift4(I,.1),W,M.pale);bank(W,W.map(([x,,z])=>[x,-.05,z]),M.cstone);
 const N=W.map(([x,,z])=>[x,.045,z]),E=N.map(([x,,z])=>[z>23?-38.6:Math.max(x+.1,-33.2),.045,z]);bank(N,E,M.track)}
for(const[x,z,y]of[[-40,82,.05],[-40.33,58,.05],[-40.72,37,.05],[-38.5,17,.05]])lampS(x,y,z);
vtext('통학로','#f0b72e',-31.6,.1,109,.42,1.7,6.4);[['통',-43.5,21.6],['학',-43.9,29.6],['로',-43.8,37.6]].forEach(([t,x,z])=>vtext(t,'#f0b72e',x,wy(z)+.09,z,0,2,2.7));
// 사이드동 서쪽 풀비탈 (샛길은 요청으로 뺐다)
{const Z4=[-2.5,-10,-20,-30,-37,-44,-50.4,-60,-81],LW=[-48.5,-49.2,-50.1,-51,-51.8,-52,-52,-51.4,-48],LEw=[-44.6,-45.4,-46.3,-47.2,-47.8,-48.2,-48.2,-48,-47.4],FX=[-43.3,-43.9,-44.5,-45.1,-45.5,-45.9,-46.3,-46.5,-46.5],Y4=[wy(-2.5),3.15,3.8,4.4,4.75,5.05,C+.75,C+1.1,C+1.2],R4=(X,h,a=0,e=9)=>X.slice(a,e).map((x,i)=>[x,Y4[a+i]+h,Z4[a+i]]);
 const e=[[-46.6,H,-110.4],[-46.6,H,-91],[-46.6,C+1.6,-82],...R4(LW,.03).reverse()];bank(e.map(([x,y,z])=>[x-18,y*.55,z]),e.map(([x,y,z])=>[x,y-.06,z]),M.lawn);bank(e.map(([x,y,z])=>[x-34,-.1,z]),e.map(([x,y,z])=>[x-18,y*.55,z]),M.lawn);
 // 마을길: 주차장 앞에서 사이드동 뒤를 따라 올라간다(마을 쪽 갈림길은 요청으로 뺐다)
 bank(R4(LW,.01,0,5),R4(LEw,.01,0,5),M.road2);bank(R4(LW,0,4),R4(LEw,0,4),M.dry);bank(R4(LEw,0),R4(FX,.12),M.dry);bank(R4(FX,.12,0,7),R4(FX.map(()=>-42.4),.12,0,7),M.dry);bank([[-46.4,C+.9,-50.4],[-42.4,C+.9,-50.4]],[[-46.4,C-.1,-50.4],[-42.4,C-.1,-50.4]],M.stone);
 // 필로티 뒤 돌담과 흰 울타리(사진): 끊김 없이 한 줄
 {const P=[[-46.5,-50.4],[-46.5,-60],[-46.5,-70],[-46.5,-81]],y=C+1.32;bank(P.map(([x,z])=>[x,y,z]),P.map(([x,z])=>[x,C-.1,z]),M.stone);ribbon(P.map(([x,z])=>[x-.1,y+.02,z]),.36,M.gran);nets(P.map(([x,z])=>[x-.1,y,z]),1.4)}
 // 파란 지붕 계단탑의 홈통
 {const q=(x,y,z)=>{const[X,Z]=MAPS.m(x,z);return V(X,y,Z)},a=q(X1+3.12,C,-41.7),t1=q(X1+3.12,BT-1.6,-41.7),t2=q(X1+3.12,BT-.9,-43.4),e=q(X1+.2,BT-1.7,-43.85);for(const[u,v]of[[a,t1],[t1,t2],[t2,e]])rod(M.steel,.07,u,v)}
 const F4=R4(FX,.3,0,7);ribbon(F4,.3,M.gran,M.gran);nets(F4,1.5)}
// 신설주차장 앞 마을길과 진입로가 만나는 넓은 아스팔트
const OR=[[-46.6,-3],[-46.9,.4],[-48.3,5.6],[-52.4,12],[-57,18.8],[-61.5,26],[-67,31.4],[-78,38.4],[-100,50],[-125,62]].map(([x,z])=>[x,Math.max(.12,wy(z))+.012,z]);ribbon(OR,3.9,M.road2);
{const zz=[17,20,24,29,34,38,42,46,50,54,58,63],w=[-54.2,-56,-58.6,-61.5,-65.5,-65,-61,-57,-53.4,-50.8,-49,-47.7];bank(w.map((x,i)=>[x,wy(zz[i])-.004,zz[i]]),zz.map(z=>[-46.6,wy(z)-.004,z]),M.road)}
// 새 포장과 옛 포장 사이의 굽은 이음띠
ribbon([[-50.2,20.6],[-50.6,27],[-50.2,34],[-48.8,41],[-46.6,48],[-44.2,55],[-42,62]].map(([x,z])=>[x,wy(z)+.02,z]),.32,M.gray);
{const La=[[-44.8,-3],[-45.2,.4],[-46.6,5.6],[-50.6,12],[-54,17]],Fa=[[-43.35,-3],[-43.5,1.4],[-44.15,5.6],[-46.6,12],[-49.2,18.2]],h=o=>(x,z)=>wy(z)+o;bank(poly3(La,h(-.01)),poly3(Fa,h(-.01)),M.road2);bank(poly3(Fa.map(([x,z])=>[x-.75,z]),h(.01)),poly3(Fa,h(.03)),M.dry)}
for(let i=0;i<9;i++)for(const o of[0,1.15]){const t=i/9,a=[-50.4-t*7-o*.9,20.4+t*15-o*.5],k=[a[0]-.62,a[1]+1.35],y=wy(a[1])+.035;bank([[a[0]-.07,y,a[1]-.05],[k[0]-.07,wy(k[1])+.035,k[1]-.05]],[[a[0]+.09,y,a[1]+.05],[k[0]+.09,wy(k[1])+.035,k[1]+.05]],M.line)}
// 신설주차장: 사진의 주차선에서 거리와 방향을 계산했다. 북쪽에 13칸이 길게, 남쪽에 6칸이 펜스에 붙어 비스듬히 놓이고 안으로 갈수록 좁아진다
const lotY=(x,z)=>wy(5.2+17.4*((x+51)*-10.6+14*(z-5.2))/364.4),lotRow=(x,z,dx,dz,nx,nz)=>(i,d=0)=>[x+dx*i+nx*d,z+dz*i+nz*d],LOT=lotRow(-55.5,3.9,-2.458,-.455,.182,-.983),LOT2=lotRow(-62.88,16.02,-1.961,-1.38,-.575,.817);
{const A=[-51,5.2],D=[-62.4,22.6],up=(P,h)=>P.map(([x,z])=>[x,lotY(x,z)+h,z]),mid=(P,m)=>P.flatMap((p,k)=>k<P.length-1?[...Array(m)].map((_,i)=>[p[0]+(P[k+1][0]-p[0])*i/m,p[1]+(P[k+1][1]-p[1])*i/m]):[p]),N=[A,[-52.6,-1],[-62,-2.7],[-76,-5.2],[-89.6,-7.5]],S=[D,D,[-67.7,18.9],[-77.6,11.9],[-90.2,2.2]],n=mid(N,5),s=mid(S,5);
 for(let k=0;k<8;k++){const r=v=>n.map((p,i)=>[p[0]+(s[i][0]-p[0])*v,p[1]+(s[i][1]-p[1])*v]);bank(up(r(k/8),.006),up(r((k+1)/8),.006),M.road)}
 const U=[0,.25,.5,.75,1],E=(u,h=0)=>{const x=A[0]+(D[0]-A[0])*u,z=A[1]+(D[1]-A[1])*u;return[x,lotY(x,z)+h,z]};bank(U.map(u=>{const[x,,z]=E(u);return[x+2.4,wy(z+1.7)+.001,z+1.7]}),U.map(u=>E(u,.004)),M.road);
 const rim=[...N.slice(1),...S.slice(1).reverse()],far=[[1,-4],[-1,-9],[-2,-10],[-8,-8],[-9,3],[-6,9],[-5,9],[-5,9]];bank(up(rim,0),rim.map(([x,z],i)=>[x+far[i][0],-.1,z+far[i][1]]),M.lawn);
 // 주차장 북동쪽 모서리와 마을길 사이 풀밭
 bank([[-48.9,wy(4.9)+.005,4.9],[-48.6,wy(-1)+.005,-1]],up([A,N[1]],.005),M.lawn);bank([[-48.6,wy(-1)+.005,-1],...up([N[1],[-57,-1.8],[-61,-2.52]],.005)],[-48.6,-52.6,-57,-61].map(x=>[x,wy(-2.5)*(1-.45*(-48.5-x)/18)-.03,-2.56]),M.lawn);
 const L=(p,q)=>{const l=Math.hypot(q[0]-p[0],q[1]-p[1]),x=-(q[1]-p[1])/l*.06,z=(q[0]-p[0])/l*.06,g=mid([p,q],Math.ceil(l/3));bank(up(g.map(([a,c])=>[a-x,c-z]),.03),up(g.map(([a,c])=>[a+x,c+z]),.03),M.line)};
 for(const[R0,m]of[[LOT,13],[LOT2,6]]){for(let i=0;i<=m;i++)L(R0(i),R0(i,5));L(R0(0),R0(m))}
 // 들어가는 곳 옆 물받이
 at(-59.6,lotY(-59.6,11.6)+.02,11.6,.95,()=>{b(M.steel,-.7,.7,0,.02,-.35,.35);for(let i=0;i<9;i++)b(M.dark,-.62+i*.145,-.54+i*.145,.02,.026,-.3,.3)});
 nets([...up(mid([[-52.6,-1],[-89.6,-7.5],[-90.2,2.2],[-77.6,11.9],[-62.4,22.6]],4),.01),E(.86,.01)]);nets([E(.5,.01),E(0,.01),...up([[-52.6,-1]],.01)])}
// 서쪽 길 옆 턱 위 흰 울타리
{const c=offL(WL,-3.05).slice(9),P=c[0][0]<WL[9][0]?c:offL(WL,3.05).slice(9),W=P.slice(1).concat();const T=[[-49.4,wy(18.6),18.6],[-45.2,wy(9),9],[-43.9,wy(4.5),4.5],[-43.4,wy(.5),.5],[-43.3,wy(-2.5)-.05,-2.5]];ribbon(T.map(([x,y,z])=>[x,y+.35,z]),.32,M.gran,M.gran);nets(T.map(([x,y,z])=>[x,y+.34,z]),1.45);rod(M.pole,.06,V(-49.8,wy(20),20),V(-49.8,wy(20)+.8,20))}
{const E=[[-66,38.6],[-61.4,41.6],[-57,45.9],[-53.4,50],[-50.8,54],[-49,58],[-47.7,64],[-47.3,75],[-46.6,86],[-42.8,97],[-38.8,105.5],[-35.4,112],[-34.1,114.6],[-33.2,117],[-32.8,119.4],[-33.5,121.8]].map(([x,z])=>[x,wy(Math.min(z,120))+.1,z]),W=[[-82,44],[-80,49],[-79,54],[-77,58],[-75,62],[-73,66],[-70,71],[-66,78],[-60,88],[-54,98],[-49,106],[-44,113],[-42.6,116.2],[-41,118.9],[-39.2,121.3],[-37,123.5]].map(([x,z])=>[x,.12,z]);bank(E,W,M.soil);{const F=[62,70,78,84,88,92,96,100,104,108,112,116,119.4,121.6],ex=z=>lerpY(E.map(([x,,z])=>[z,x]).reverse(),z),rx=z=>lerpY(WL.map(([x,,z])=>[z,x]),z);bank(F.map(z=>[ex(z),wy(Math.min(z,120))-.004,z]),F.map(z=>[rx(z)-1.5,wy(Math.min(z,120))-.004,z]),M.road)}   // 길 서쪽 가장자리와 밭 턱 사이를 아스팔트로 메운다
 ribbon(lift4([...E,[-34.7,.12,123.1],[-36.9,.12,123.7]],.06),.3,M.gran,M.gran);bank([E.at(-1),[-34.7,.12,123.1]],[W.at(-1),[-36.9,.12,123.7]],M.soil);ribbon(E.slice(3,-1).map(([x,y,z])=>[x+.45,y-.07,z]),.12,M.line);
 for(const[x,z]of[[-62.6,43],[-60.9,43.9],[-59.4,45]])b(M.cstone,x-.75,x+.75,.3,1,z-.3,z+.3)}
for(const[x,z]of[[-62.4,41.4]])for(const o of[-.5,.05,.6])rod(M.gwhite,.2,V(x+o,7.3,z+.35),V(x+o,8.2,z+.35));for(const[x,y,z]of[[-49.9,G+.6,-6.4],[-47.4,5,-41]])for(let k=0;k<6;k++)rod(k%2?M.black:M.yellow,.175,V(x,y+.5+k*.22,z),V(x,y+.72+k*.22,z));
for(const[x,z,y]of[[-62.4,41.4,.2],[-49.9,-6.4,G],[-47.4,-41,C],[-48.6,-72,C+1]]){rod(M.gray,.15,V(x,y,z),V(x,y+10.5,z));for(const h of[8.9,9.6])rod(M.gray,.06,V(x-.9,y+h,z),V(x+.9,y+h,z))}
// 정자 옆 흙과 벽돌 바닥
// ── 정자 마당(사진 10장): 길가 턱과 물받이, 흙, 벽돌 광장, 보도, 화단 벤치 ──
M.soil2=conc('#a88a68',.12,4,4);M.gutter=conc('#cbbfa4',.06,3,3);
bank([[-39.2,.056,84.75],[0,.056,84.75],[40,.056,84.75]],[[-39.3,.056,89.2],[0,.056,89.2],[40,.056,88]],M.track);
{const soil=[[-21.6,.05,117.6],[-24.4,.05,117],[-26.3,.05,115.3],...IE.slice(1,5).map(([x,,z])=>[x+.1,.05,z])],X=[-20.6,-20.6,-20.6,-20.6,-17.8,-17.8,-17.8],Z=[117.2,116,114,112,104,96,89.3];bank(soil,X.map((x,i)=>[x,.05,Z[i]]),M.soil2);bank([[-33,.008,108],[-33,.008,121]],[[-25.8,.008,108],[-20,.008,121]],M.road);bank([[-20.6,.05,117.2],[-17.8,.05,116.4]],[[-20.6,.05,104],[-17.8,.05,104]],M.soil2);bank([[-23.2,.05,95.4],[-15.2,.05,95.4]],[[-23.2,.05,89.4],[-15.2,.05,89.4]],M.soil2);
 // 길 양쪽: 화강석 턱과 콘크리트 물받이. 교문 기둥 앞에서 둥글게 끝난다
 // 교문 기둥 앞에서는 안으로 꺾여 기둥 옆면에 붙는다
 const gcv=(P,y)=>new T.CatmullRomCurve3(P.map(([x,z])=>V(x,0,z)),false,'centripetal').getPoints(24).map(p=>[p.x,y,p.z]),gc=gcv([[-21.5,117.8],[-23.1,117.62],[-24.8,116.9],[-26.4,115.4],[IE[1][0]+.1,IE[1][2]]],.15);
 bank(gc.map(([x,,z])=>[x,.052,z]),gc.map((p,i)=>[-21.2-4.8*i/24,.052,117-3.4*i/24]),M.soil2);
 ribbon([...gc,...IE.slice(2,5).map(([x,,z])=>[x+.1,.15,z])],.22,M.gran,M.gran);ribbon([...gcv([[-21.6,118.1],[-23.2,117.93],[-25,117.17],[-26.68,115.6]],.05),...sideW(2.86).slice(1,13).map(([x,y,z])=>[x,y+.032,z])],.32,M.gutter);ribbon(sideW(-2.84).slice(1,6).map(([x,y,z])=>[x,y+.032,z]),.3,M.gutter);
 // 보행자 문에서 광장으로 이어지는 회색 보도블록
 bank([[-20.4,.07,117.6],[-20.9,.07,115.4],[-22.9,.07,112.6],[-25,.07,110],[-26.2,.07,107.2]],[[-17.85,.07,116.8],[-17.85,.07,115.4],[-17.85,.07,112.6],[-17.85,.07,109.6],[-17.85,.07,107]],M.walk);
 // 벽돌 광장과 노란 벽돌 줄
 const Lx=[[-26.2,107.2],[-26.6,105],[-26.4,103.6],[-29.6,99.2],[-30.2,97],[-30.6,94.6],[-31.2,92.6]],Rx=[-17.85,-17.85,-17.85,-17.85,-22.6,-23,-23.1];bank(Lx.map(([x,z])=>[x,.075,z]),Lx.map(([,z],i)=>[Rx[i],.075,z]),M.pave);
 M.paveY=brick(27,42,63,'#a58c74',2.6,2.8,12,28,{roughness:.62});
 bank([[-31.9,.08,92.7],[-23.1,.08,92.7]],[[-31.9,.08,89.5],[-23.3,.08,89.5]],M.gutter);
 // 승하차 띠 옆 턱, 지킴이실 앞 보도와 바닥 표시
 ribbon([[-17.75,.1,116],[-17.75,.1,108],[-17.75,.1,100.7]],.18,M.gran,M.gran);b(M.walk,-20.6,-15.3,-.1,.11,97.5,100.6);b(M.walk,-17.75,-15.3,-.1,.11,93.4,97.5);b(M.gran,-17.8,-15.2,-.1,.12,100.6,100.8);b(M.gran,-15.3,-15.1,-.1,.13,96.4,100.8);
 // 돌 화단 벤치: 검은 돌담 위에 나무 상판
 const P=[[-20.75,97.9],[-21.8,97.3],[-22.6,96],[-22.95,94.4],[-23.05,92.6],[-22.95,90.6]];ribbon(P.map(([x,z])=>[x,.4,z]),.34,M.stone,M.stone);ribbon(P.map(([x,z])=>[x,.4,z]),.36,M.stone,M.stone);ribbon(P.map(([x,z])=>[x,.47,z]),.46,M.timber0);bank(P.map(([x,z])=>[x+.1,.33,z]),P.map(([,z])=>[-20.45,.33,z]),M.soil2);bank([[-20.45,.33,95.2],[-17.8,.33,95.2]],[[-20.45,.33,90.6],[-17.8,.33,90.6]],M.soil2);bank([[-17.8,.33,95.2],[-17.8,.33,90.5]],[[-17.75,-.1,95.2],[-17.75,-.1,90.5]],M.stone);bank([[-22.9,.33,90.6],[-17.8,.33,90.6]],[[-22.9,-.1,90.55],[-17.8,-.1,90.55]],M.stone)}
// 학교지킴이실
at(-19.2,0,96.2,0,()=>{b(M.gwhite,-1.25,1.25,.1,2.7,-1,1);for(const x of[-1.3,1.12])b(M.red,x,x+.18,.1,2.7,.9,1.05);b(M.trim,-1.4,1.4,2.7,3.05,-1.1,1.15);sign(1.9,.26,'학교지킴이실','#efefec','#26365c',0,2.88,1.17,0,.8);b(M.gray,-.95,-.05,.15,2.3,1,1.04);b(M.steel,-.2,-.15,1.1,1.4,1.04,1.1);b(M.glass,.2,.95,1.2,2.2,1,1.03);b(M.trim,.15,1,1.12,1.2,1,1.05)});
// 승하차 안내판: 은색 기둥에 둥근 판
rod(M.steel,.045,V(-17.95,0,112.1),V(-17.95,2.9,112.1));{const m=label(.72,.92,512,654,(g,w,h)=>{g.fillStyle='#1d55b8';g.beginPath();g.ellipse(w/2,h/2,w*.49,h*.49,0,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.ellipse(w/2,h/2,w*.42,h*.43,0,0,7);g.fill();g.textAlign='center';g.textBaseline='middle';g.font=`700 118px ${FN}`;for(const[t,c,y]of[['학생','#222',195],['승·하차','#d42a2a',332],['구역','#222',468]]){g.fillStyle=c;g.fillText(t,w/2,y,w*.8)}},{side:T.DoubleSide});m.position.set(-17.95,2.5,112.16);m.rotation.y=.2}
// 교문 기둥: 약 1.45×2.1m 화강석, 검은 띠 두 줄. 교문선을 따라 비스듬히 섰다
const pillar=(x,z,w,fn)=>at(x,0,z,.28,()=>{const d=.55;b(M.gran,-w/2,w/2,-.2,1.85,-d,d);for(const y of[.5,1.25])b(M.black,-w/2-.012,w/2+.012,y,y+.13,-d-.012,d+.012);b(M.gran,-w/2-.09,w/2+.09,1.85,2,-d-.09,d+.09);b(M.gran,-w/2+.14,w/2-.14,2,2.24,-d+.14,d-.14);fn&&fn(w/2)}),
 fold=x=>{b(M.dark,x-.02,x+.02,.1,1.7,-.36,.36);for(let z=-.3;z<.33;z+=.12)b(M.steel,x-.035,x+.035,.12,1.6,z,z+.035)},plate=t=>sign(1.1,.26,t,'#1b1b1b','#f3f3f0',0,1.56,.57,0,.66);
pillar(-31.6,121,1.6,h=>fold(h));pillar(-21,117.6,1.45,()=>sign(.42,.34,'165','#1d5fc0','#fff',0,1.62,.57,0,.62,'#fff'));pillar(-17.6,116.4,1.45,()=>plate('송악중학교'));pillar(-11,115,1.45,h=>{fold(-h);plate('송악고등학교')});
// 차가 드나드는 문 앞 배수로
{const A=[[-16.7,.022,115.1],[-14.4,.022,114.7],[-12,.022,114.2]];ribbon(A,.5,M.steel);for(let i=0;i<=36;i++){const t=i/36,x=-16.65+4.6*t,z=115.09-.86*t;b(M.dark,x-.035,x+.035,.02,.034,z-.2,z+.2)}}
// 기와 정자
at(-27.7,.03,101.6,.1,()=>{F.scale(V(.82,.82,.82));const w=std('#74492f',.8),w2=std('#5c3a26',.8),st=M.gran;for(const a of[-2.1,0,2.1])for(const c of[-2.1,0,2.1])if(a||c){b(st,a-.3,a+.3,0,.3,c-.3,c+.3);if(a&&c)rod(w,.17,V(a,.3,c),V(a,3,c))}
 b(w2,-2.45,2.45,.42,.6,-2.45,2.45);for(const s of[-2.25,2.25]){const N=8;for(const y of[.95,1.3]){b(w,-2.2,2.2,y,y+.09,s-.05,s+.05);if(s<0)b(w,s-.05,s+.05,y,y+.09,-2.2,2.2)}for(let i=0;i<=N;i++){const k=-2.2+4.4*i/N;b(w,k-.04,k+.04,.6,1.3,s-.035,s+.035);if(s<0)b(w,s-.035,s+.035,.6,1.3,k-.04,k+.04)}}
 // 동쪽(광장 쪽) 계단과 손잡이
 for(const c of[[-2.2,-.8],[.8,2.2]])for(const y of[.95,1.3])b(w,2.2,2.3,y,y+.09,...c);for(let i=0;i<3;i++)b(w2,2.45+i*.32,2.78+i*.32,0,.45-i*.15,-.75,.75);for(const c of[-.82,.82]){rod(w,.05,V(2.3,1.35,c),V(3.35,.85,c));rod(w,.05,V(3.35,0,c),V(3.35,.85,c))}
 b(w,-2.4,2.4,2.86,3.05,-2.4,2.4);for(const s of[-2.1,2.1])for(const k of[-1,1])for(const[x,z,X,Z]of[[k*2.1,s,k*1.4,s],[s,k*2.1,s,k*1.4]])rod(w,.06,V(x,2.3,z),V(X,2.9,Z));
 const tile=canvas(256,256,g=>{for(let i=0;i<8;i++){const q=g.createLinearGradient(i*32,0,i*32+32,0);q.addColorStop(0,'#3a4046');q.addColorStop(.45,'#8f989f');q.addColorStop(1,'#3a4046');g.fillStyle=q;g.fillRect(i*32,0,32,256)}g.fillStyle='rgba(0,0,0,.22)';for(let j=0;j<8;j++)g.fillRect(0,j*32,256,3)}),p=[],u=[],ring=(r,y,l)=>[[-r,y+l,-r],[0,y,-r*.96],[r,y+l,-r],[r*.96,y,0],[r,y+l,r],[0,y,r*.96],[-r,y+l,r],[-r*.96,y,0]],A=ring(3.5,2.95,.36),B=ring(1.8,3.75,.06),D=ring(.25,4.9,0);
 for(const[a,c]of[[A,B],[B,D]])for(let i=0;i<8;i++){const j=(i+1)%8;p.push(...a[i],...c[i],...a[j],...a[j],...c[i],...c[j]);const q=k=>[a,c].map(r=>Math.abs((i<2||i>3&&i<6)?r[k][0]:r[k][2])/2);const[ai,ci]=q(i),[aj,cj]=q(j);u.push(ai,0,ci,1,aj,0,aj,0,ci,1,cj,1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.computeVertexNormals();mesh(g,std(0xffffff,.75,.05,{map:tex(tile),side:T.DoubleSide}));
 const rg=std('#5b636a',.7);for(const i of[0,2,4,6]){rod(rg,.13,V(...A[i]),V(...B[i]));rod(rg,.13,V(...B[i]),V(...D[i]))}for(let i=0;i<8;i++)rod(rg,.07,V(...A[i]),V(...A[(i+1)%8]));rod(rg,.3,V(0,4.8,0),V(0,5.05,0));for(const[r,y]of[[.24,5.15],[.15,5.45]]){O.position.set(0,y,0);O.scale.setScalar(r);put(new T.SphereGeometry(1,14,10),rg)}});
// 운동기구 두 대
for(const[x,z,r]of[[-31.2,99.6,.5],[-30.9,96.4,.2]])at(x,.05,z,r,()=>{const q=std('#1f5a60',.5),h=std('#2f86a8',.45);b(q,-.16,.16,0,2,-.1,.1);b(h,-.36,.36,2,2.1,-.32,.32);O.position.set(0,2.2,0);O.rotation.z=0;O.scale.set(.5,.26,.5);put(BOX,h);b(M.gwhite,-.13,.13,.75,1.6,.1,.115);for(const s of[-1,1]){rod(M.steel,.03,V(s*.16,1.45,0),V(s*.5,1.5,0));rod(M.steel,.03,V(s*.5,1.5,0),V(s*.5,.25,.1));b(M.steel,s*.5-.13,s*.5+.13,.2,.24,-.12,.3)}});
// 자전거 거치대: 나무판 옆벽과 반투명 지붕
at(-29.8,.08,91,0,()=>{const wd=std('#b98a52',.75);for(const x of[-2,2]){b(M.steel,x-.05,x+.05,0,2.25,-.95,.95);for(let i=0;i<14;i++)b(wd,x-.06,x+.06,.1+i*.15,.235+i*.15,-.87,.87)}for(const z of[-.8,.75])b(M.steel,-2.1,2.1,2.25,2.33,z-.04,z+.04);b(std('#c9bfae',.4,.1,{transparent:true,opacity:.72}),-2.4,2.4,2.34,2.38,-1.1,1.15);b(wd,-2,2,.1,.9,-.93,-.88);rod(M.steel,.03,V(-1.8,.45,.1),V(1.8,.45,.1));
 const ring=new T.TorusGeometry(.32,.022,6,22);for(const[x,c]of[[-1.3,'#2b2b2b'],[-.6,'#2456b8'],[.2,'#b03a34'],[.9,'#30363c']]){const m=std(c,.5);for(const z of[-.35,.65]){O.position.set(x,.34,z);O.rotation.set(0,PI/2,0);O.scale.setScalar(1);put(ring,M.black)}for(const[a,e]of[[[.34,-.35],[.78,-.12]],[[.34,-.35],[.36,.12]],[[.36,.12],[.86,.02]],[[.36,.12],[.82,.5]],[[.78,-.1],[.82,.5]],[[.34,.65],[1,.48]]])rod(m,.02,V(x,a[0],a[1]),V(x,e[0],e[1]));b(M.black,x-.05,x+.05,.86,.92,-.12,.12);rod(M.black,.016,V(x-.25,1,.46),V(x+.25,1,.46))}});
// 쪽문: 흰 철망 양문. 학생이 드나드는 길이라 운동장 쪽으로 열어 두었다
for(const[X,s]of[[-26.75,1],[-23.45,-1]]){b(M.gwhite,X-.07,X+.07,.05,1.75,89.32,89.46);at(X,.05,89.39,s*1.25,()=>{for(const y of[.08,.85,1.55])rod(M.gwhite,.03,V(0,y,0),V(s*1.6,y,0));for(const x of[.03,1.6])rod(M.gwhite,.03,V(s*x,.08,0),V(s*x,1.55,0));for(let i=1;i<12;i++)rod(M.mesh,.007,V(s*i*.133,.08,0),V(s*i*.133,1.55,0));for(let i=1;i<9;i++)rod(M.mesh,.007,V(0,.08+i*.163,0),V(s*1.6,.08+i*.163,0))})}
sign(.6,.42,'금연 구역','#fff','#c62828',-27.5,1.05,89.48,0,.4,'#2f7fce');
// 쌍등 가로등
rod(M.dark,.07,V(-22.3,.3,91.6),V(-22.3,3.3,91.6));rod(M.dark,.14,V(-22.3,.3,91.6),V(-22.3,.75,91.6));rod(M.dark,.04,V(-22.85,3.25,91.6),V(-21.75,3.25,91.6));for(const x of[-22.85,-21.75]){O.position.set(x,3.45,91.6);O.scale.setScalar(.21);put(new T.SphereGeometry(1,14,10),M.lamp);O.position.set(x,3.66,91.6);O.scale.set(.26,.07,.26);put(CYL,M.dark)}
// 은색 전주
rod(M.steel,.13,V(-34.9,0,97),V(-34.9,9,97));for(let k=0;k<6;k++)rod(k%2?M.black:M.yellow,.14,V(-34.9,1+k*.22,97),V(-34.9,1.22+k*.22,97));
TAG='tree';for(const[x,z,h,l]of[[-22.7,115.8,8.8,-.3],[-23.5,113.7,7.4,.4],[-26,109.4,6.6,.4],[-25.3,112.3,7,.5],[-28.4,107.2,6.2,.4],[-32.7,99.2,6,.4],[-33,95.2,5.8,.4]])pine(x,z,h,l);at(-34.2,0,91.6,0,()=>pollard(0,0,1.3));for(const[x,z,l]of[[-21.6,93.6,1.3],[-20.4,91.8,1.1],[-21.9,95.4,.6]])twig(V(x,.3,z),V(.1,1,0).normalize(),l,l*.07,phone?4:5);TAG='';
/* 체육관 터: 길가 옹벽 위에 앉아 있다 */
{const W=[[51,-63],[51,-50.6],[47.65,-50.6],[48.4,-42],[49.4,-29.5]],Ew=[-52,-50.1,-50,-42,-19.3].map(z=>[gEx(z),z]),Wn=W[4],En=Ew[4],lo=(x,z)=>eY(z)-.4;bank(poly3(W,GY),poly3(Ew,GY),M.road);bank(poly3(W.slice(1),GY+.02),poly3(W.slice(1),lo),M.wallp);bank(poly3([Wn,En],GY+.02),[[Wn[0],eY(-30)-.5,Wn[1]],[En[0],G-.4,En[1]]],M.wallp);
 // 현관 앞: 줄무늬 보도블록, 길가 콘크리트 턱과 흰 난간, 빗금 칠한 턱 끝
 M.stripe=world(std(0xffffff,.88,0,{map:tex(canvas(512,512,g=>{for(let j=0;j<16;j++)for(let i=0;i<16;i++){const v=(j<8?92:176)+R(-10,10);g.fillStyle=`rgb(${v},${v},${v+3})`;g.fillRect(i*32,j*32,31,31)}noise(g,512,512,9000,.08,3)}))}),3,3);
 const zz=[-63,-62,-60,-58,-56,-54,-52,-50.6],e1=zz.map(z=>[46.84+Math.max(0,z+62)*.044,eY(z)+.03,z]),e2=zz.map(z=>[51,GY+.03,Math.max(z,-61.8)]);const eM=e1.map(([x,y,z])=>[x+.5,y,z]);bank(e1,eM,M.stripe);bank(eM,e2,M.stripe);bank([-61.8,-60,-57.4,-54,-50.6].map(z=>[51,GY+.03,z]),[[63.5,GY+.03,-58.6],[63.2,GY+.03,-57],[62.8,GY+.03,-55],[55.4,GY+.03,-54],[54.6,GY+.03,-50.6]],M.stripe);bank(poly3([[47.8,-50.6],[48.5,-42],[49.2,-33]],GY+.03),poly3([[54.8,-50.6],[52.9,-42],[51,-33]],GY+.03),M.stripe);
 const gGr=z=>hsH(97.4,z)+hsUp(99,5,z),gTop=z=>Math.max(GY+1.9,gGr(z)+.35),RZ=[-19.3,-22,-25,-29,-33,-37,-41,-44,-45.5,-47,-48.5,-50,-50.9];   // 뒤쪽 낮은 담의 윗선
 const Q=[...poly3([[47.75,-49.4],[48.1,-45.6],[48.5,-41.4],[49.5,-29.6],[70,-24.74]],GY+.5),...RZ.map(z=>[gEx(z),gTop(z)-1.4,z])];
 // 체육관 뒤 담: 안쪽·바깥쪽 면과 갓돌. 포장이 풀밭보다 높은 남쪽은 옹벽이 되고, 북쪽은 풀 비탈을 받친다
 {const I=RZ.map(z=>[gEx(z)-.2,gTop(z)-1.4,z]),O2=RZ.map(z=>[gEx(z)+.22,gTop(z)-hsUp(99,5,z),z]),dn=(P,f)=>P.map(([x,y,z])=>[x,y-f(z),z]),cg=conc('#98948a',.12,3,3);M.capG=cg;for(const[a,c,m]of[[I,O2,cg],[dn(I,z=>gTop(z)-GY-1.3),I,cg],[O2,dn(O2,()=>.6),cg],[dn(O2,()=>.6),dn(O2,z=>gTop(z)-Math.min(gGr(z),GY+1.4)+.6),M.pat]]){bank(a,c,m);bank(c,a,m)}}
 // 체육관 옆 두 통로를 막는 흰 펜스
 nets([[58.6,GY,-59.35],[59.25,GY,-56.1]],1.6);nets([[50.62,GY,-31.3],[51,GY,-29.55]],1.6);
 // 무늬 콘크리트 옹벽과 흰 장식 울타리: 서쪽 길가에서 남쪽 분리수거장 쪽까지 한 바퀴
 M.emb=(()=>{const c=canvas(1024,768,g=>{g.fillStyle='#b3afa2';g.fillRect(0,0,1024,768);for(let i=0;i<4;i++)for(let j=0;j<2;j++){const x=i*256,y=j*384,L=(...p)=>{g.beginPath();g.moveTo(x+p[0],y+p[1]);p.length>4?g.quadraticCurveTo(x+p[2],y+p[3],x+p[4],y+p[5]):g.lineTo(x+p[2],y+p[3]);g.stroke()};g.strokeStyle='rgba(92,84,70,.75)';g.lineWidth=5;L(118,0,120,200,215,384);L(190,0,176,110,232,196);L(118,96,190,96);L(0,206,256,206);L(60,206,46,290,0,384);L(60,250,120,250);L(196,60,256,60);L(214,96,256,130);L(30,300,150,300);L(150,206,150,300);L(214,206,190,300,256,340);g.strokeStyle='rgba(255,250,235,.35)';g.lineWidth=2;L(122,0,124,200,219,384);L(0,210,256,210);g.strokeStyle='rgba(60,54,46,.9)';g.lineWidth=7;g.strokeRect(x,y,256,384)}
   for(let k=0;k<26;k++){const x=R(0,1024),w=R(14,70),h=R(160,520),q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,`rgba(48,44,40,${R(.25,.55)})`);q.addColorStop(1,'rgba(48,44,40,0)');g.fillStyle=q;g.fillRect(x,0,w,h)}noise(g,1024,768,30000,.13,3)});return std(0xffffff,.92,0,{map:tex(c),bumpMap:tex(c,0),bumpScale:1.2,side:T.DoubleSide})})();
 {const top=GY+.24,skin=(P,lo)=>{const p=[],u=[];let s=0;for(let k=0;k<P.length-1;k++){const[a,c]=P[k],[d,e]=P[k+1],l=Math.hypot(d-a,e-c),q=[[a,top,c,s],[a,lo(a,c),c,s],[d,top,e,s+l],[d,lo(d,e),e,s+l]];for(const i of[0,1,2,2,1,3]){p.push(...q[i].slice(0,3));u.push(q[i][3]/4,(q[i][1]-top)/2.9)}s+=l}const m=new T.BufferGeometry();m.setAttribute('position',new T.Float32BufferAttribute(p,3));m.setAttribute('uv',new T.Float32BufferAttribute(u,2));m.computeVertexNormals();mesh(m,M.emb)},
  Wq=[[47.55,-49.4],[47.9,-45.6],[48.3,-41.4],[49.25,-29.38]],Sq=[[49.25,-29.38],[93,-19.07]];skin(Wq,(x,z)=>eY(z)-.4);skin(Sq,()=>2.4);
  const cap=[...Q.slice(0,-1),[49.5,GY+.5,-29.6],[70,GY+.5,-24.74],[93,GY+.5,-19.3]];for(let k=0;k<cap.length-1;k++){const[a,,c]=cap[k],[d,,e]=cap[k+1],l=Math.hypot(d-a,e-c);at(a,0,c,-Math.atan2(e-c,d-a),()=>b(M.capG,-.12,l+.12,GY-.1,GY+.5,-.22,.27))}
  ribbon([[49.2,4.56,-29.3],[62.2,4.5,-26.25]],.16,M.block,M.block);
  const cs=.9732,sn=.2300;for(let s=1;s<13.5;s+=1.9)for(const h of[.42,1.75])at(49.25+s*cs,4.42+h,-29.38+s*sn,-.2323,()=>b(M.dark,-.05,.05,-.05,.05,-.02,.02))}
for(let k=0;k<Q.length-1;k++){const p=V(...Q[k]),q=V(...Q[k+1]),n=Math.round(p.distanceTo(q)/.22);for(const h of[.12,.95])rod(M.trim,.03,p.clone().add(V(0,h,0)),q.clone().add(V(0,h,0)));for(let i=0;i<=n;i++){const v=p.clone().lerp(q,i/n);rod(M.trim,i%9?.014:.05,v,v.clone().add(V(0,i%9?1.06:1.2,0)));if(i%9==0||!phone){O.position.copy(v).add(V(0,i%9?1.08:1.27,0));O.rotation.set(0,0,0);O.scale.setScalar(i%9?.028:.085);put(KNOB,M.trim)}if(i%3==1&&i<n){const w=p.clone().lerp(q,(i+1)/n);for(const[h,k]of[[.2,.88],[.88,.2]])rod(M.trim,.01,v.clone().add(V(0,h,0)),w.clone().add(V(0,k,0)))}}}
 b(M.block,47.15,47.7,5.5,eY(-50.3)+.03,-50.7,-49.9);b(M.block,47.34,48.3,5.4,GY-.3,-50.2,-49.4);for(let i=0;i<6;i++)b(i%2?M.dark:M.pale,47.34,48.3,GY-.3+i*.17,GY-.13+i*.17,-50.2,-49.4);
 // 체육관 북쪽 길: 나무 계단으로 올라서는 벽돌길, 초록 울타리, 옹벽
 M.gfence=std('#6fc04a',.5);M.timber=std('#5b4436',.9);const y0=eY(-64),Y=x=>y0+.95+.03*x;
 bank([[46.2,eY(-66.5)+.015,-66.5],[46.55,eY(-62.3)+.015,-62.3]],[[49,eY(-66.4)+.012,-66.4],[48.4,eY(-62.4)+.012,-62.4]],M.road);
 at(46.4,0,-64.4,-.2213,()=>{for(let i=0;i<6;i++)b(M.timber,.95+i*.42,1.47+i*.42,y0-.4,y0+(i+1)*.16,-2.1,1.9);b(M.timber,3.36,3.42,y0+.4,Y(3.4)+.005,-2.1,1.9);bank([[3.4,Y(3.4),-2.1],[26,Y(26),-2.1],[52,Y(52),-2.1]],[[3.4,Y(3.4),1.9],[26,Y(26),1.9],[52,Y(52),1.9]],M.pave);
  const X=[-.5,3,14,30,52],XF=[.95,3,14,30,52];bank(X.map(x=>[x,Y(x)+2.2,-2.15]),X.map(x=>[x,y0-.5,-2.15]),M.pat);for(let i=0;i<4;i++)rod(M.block,.13,V(X[i],Y(X[i])+2.2,-2.2),V(X[i+1],Y(X[i+1])+2.2,-2.2));
  bank(XF.map(x=>[x,Y(x)+.12,1.9]),XF.map(x=>[x,GY-.3,1.9]),M.block);bank(XF.map(x=>[x,Y(x)+.12,1.9]),XF.map(x=>[x,Y(x)+.12,2.2]),M.block);bank(XF.map(x=>[x,Y(x)+.12,2.2]),XF.map(x=>[x,GY-.3,2.2]),M.block);b(M.block,.93,1,GY-.3,Y(.95)+.12,1.9,2.2);
  for(let x=1.05;x<36;x+=2){const p=V(x,Y(x)+.12,2.05),q=V(x+2,Y(x+2)+.12,2.05);rod(M.gfence,.05,p,p.clone().add(V(0,1.6,0)));for(let k=0;k<9;k++){const u=V(0,.1+k*.17,0);rod(M.gfence,.014,p.clone().add(u),q.clone().add(u))}for(let k=1;k<9;k++){const v=p.clone().lerp(q,k/9);rod(M.gfence,.012,v,v.clone().add(V(0,1.5,0)))}}});
 // 고등학교 구역: 위성사진에서 읽은 땅 모양. 건물 자리는 비워 둔다
 {const W=x=>x<97.4?[Y(x-46.4)+2.2,-66.5+.225*(x-46.4)]:[12.8,-55],U=[[-66.6,46.38],[-73,45.79],[-80,45.17],[-92,43.37],[-104,42.17],[-118,41.2]],mix=(a,c,t)=>a+(c-a)*t,st=(a,c,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(c-a)));return t*t*(3-2*t)},ux=z=>{let k=0;while(k<U.length-2&&z<U[k+1][0])k++;const[a,p]=U[k],[c,q]=U[k+1];return mix(p,q,Math.min(1,Math.max(0,(z-a)/(c-a))))};
  // 은행나무 둔덕의 북쪽 끝은 둥글게 깎였다. rim=둔덕 가장자리에서 안쪽으로 들어온 거리
  const nose=new T.CatmullRomCurve3([[43.8,-89.2],[44.6,-90.1],[46,-90.4],[47.8,-90.15],[49.4,-89.6]].map(([x,z])=>V(x,0,z)),false,'centripetal').getPoints(20).map(p=>[p.x,p.z]),rim=(x,z)=>Math.min(z-lin(nose,x),lin([[-89.6,49.4],[-84,50.5],[-78,51.5],[-75.3,54],[-70.5,62]],z)-x);
  // 길가 높이: 진입로부터 북쪽은 길과 같고 남쪽은 옹벽 위
  const edge=z=>eY(Math.max(z,-104))+mix(1.45,.05,st(-89,-92,z)),h=(x,z)=>{if(x>97.4||z<=-118||x<41)return hsH(x,z);let q=mix(edge(z),hsH(x,Math.min(z,-72)),st(ux(z),mix(59,46,st(-100.9,-104.6,z)),x));const[wy0,wz]=W(x);if(z>-93)q=mix(mix(eY(Math.min(z,-88))+.05,10.8,st(ux(z),50,x)),q,st(.25,2.6,rim(x,z)));else if(z<-100&&z>-110)q=mix(Math.min(q,10.77),q,st(.3,1.9,(x-lin([[-114.5,36.8],[-108,41.8],[-104.4,43.1],[-100.65,45.95]],z))*.8));return z>-72?mix(q,wy0,st(-72,wz,z)):q};
  const zs=[-118,-114,-110,-107.5,-106,-104.5,-103,-102,-101,-99,-97,-95,-93,-92,-91.5,-91,-90.5,-90,-89.5,-89,-88.5,-88,-87,-84,-81,-78,-75,-72],xs=z=>[...Array(61)].map((_,i)=>mix(ux(z),150,(i/60)**1.3)),G0=zs.map(z=>xs(z).map(x=>[x,h(x,z),z])),last=xs(-72);
  for(const t of[.2,.4,.6,.8,1])G0.push(last.map((x,i)=>{const X=i?x:mix(x,46.38,t),z=mix(-72,W(X)[1],t);return[X,h(X,z),z]}));
  {const g=new T.BufferGeometry(),n=61,ix=[];for(let i=1;i<G0.length;i++)for(let j=1;j<n;j++){const a=(i-1)*n+j-1;ix.push(a,a+n,a+1,a+1,a+n,a+n+1)}g.setAttribute('position',new T.Float32BufferAttribute(G0.flat(2),3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(G0.length*n*2),2));g.setIndex(ix);g.computeVertexNormals();const k=M.lawn.clone();k.onBeforeCompile=M.lawn.onBeforeCompile;k.side=T.DoubleSide;const o=mesh(g,k);o.userData.src=M.lawn;o.castShadow=false}const E=G0.filter(r=>r[0][2]>-93);bank(E.map(r=>r[0]),E.map(r=>[r[0][0],eY(r[0][2])-1,r[0][2]]),M.rubble);
  const grid=(x0,x1,z0,z1,d)=>{const nx=Math.ceil((x1-x0)/d),nz=Math.ceil((z1-z0)/d),r=k=>[...Array(nx+1)].map((_,i)=>{const x=x0+(x1-x0)*i/nx,z=z0+(z1-z0)*k/nz;return[x,hsH(x,z),z]});for(let k=0;k<nz;k++)bank(r(k+1),r(k),M.lawn)};
  grid(-47,236,-205,-118,4);grid(-47,236,-300,-205,12);bank([[-47,-2.6,-345],[236,-2.6,-345]],[[-47,12.6,-300],[236,12.6,-300]],M.lawn);grid(150,236,-118,-70,3);grid(150,174,-70,-34,1);grid(174,236,-70,-34,3);grid(150,236,-34,20,3);grid(97.4,150,-51,6,3);{const e=[-51,-50,-48.5,-47,-45,-42,-39,-36,-33,-30,-27,-24,-21,-19.4,-18,-15];bank(e.map(z=>[z<-19?gEx(z)+.1:91,hsH(97.4,z),z]),e.map(z=>[97.4,hsH(97.4,z),z]),M.lawn)}
  // 서쪽 밭 쪽 비탈과 바깥 가장자리
  {const e=[-205,-190,-175,-160,-145,-130,-118,-112];bank(e.map(z=>[-62,-.3,z]),e.map(z=>[-47,12.6,z]),M.lawn)}bank([[97.4,-.3,6],[97.4,-.3,-15]],[[97.4,hsH(97.4,6),6],[97.4,hsH(97.4,-15),-15]],M.lawn);bank([[97.4,-.3,-45],[97.4,-.3,-51]],[[97.4,hsH(97.4,-45),-45],[97.4,10.6,-51]],M.lawn);b(M.lawn,-47.3,-46.6,4,6.02,-82.2,-81);b(M.road,-49,-44.5,-.4,-.1,60,89);b(M.ground,-34,42,-.4,-.1,-.5,6);
  bank([[96,2.24,-17],[96,1.4,8],[96,.8,21],[96,-.14,34]],[[105,hsH(105,-17)-.05,-17],[107,-.15,8],[103,-.15,24],[97,-.15,34]],M.lawn);
  // 체육관 북쪽 벽돌길을 동쪽으로 잇는다
  bank([[95.6,10.6,-54.95],[150,10.6,-54.95]],[[95.6,10.6,-51],[150,10.6,-51]],M.pave);bank([[96,12.8,-55],[150,12.8,-55]],[[96,10.4,-55],[150,10.4,-55]],M.pat);bank([[150,hsH(150,-55),-55],[150,hsH(150,-51),-51]],[[150,10.4,-55],[150,10.4,-51]],M.lawn);
  // 마사토: 누런 흙에 굵은 모래알, 물기 밴 자국
  M.sand=world(std(0xffffff,1,0,{map:tex(canvas(1024,1024,g=>{g.fillStyle='#d3b68c';g.fillRect(0,0,1024,1024);for(let i=0;i<220;i++){const x=R(0,1024),y=R(0,1024),q=R(40,170),c=R()<.5?'112,76,40':'232,202,154';for(const X of[-1024,0,1024])for(const Y of[-1024,0,1024]){const d=g.createRadialGradient(x+X,y+Y,0,x+X,y+Y,q);d.addColorStop(0,`rgba(${c},.13)`);d.addColorStop(1,`rgba(${c},0)`);g.fillStyle=d;g.fillRect(x+X-q,y+Y-q,2*q,2*q)}}for(let i=0;i<(phone?14000:26000);i++){const v=R(-46,40);g.fillStyle=`rgba(${202+v},${172+v},${130+v},.7)`;const z=R(1,3.4);g.fillRect(R(0,1024),R(0,1024),z,z)}for(let i=0;i<260;i++){g.fillStyle=R()<.5?'#8d7048':'#e6d2aa';g.beginPath();g.arc(R(0,1024),R(0,1024),R(2,4.5),0,7);g.fill()}}))}),8,8);M.cc=conc('#bdbeb8',.05,5,5);M.grav=conc('#8f8f88',.1,5,5);
  const dense=(A,n=8)=>A.slice(1).flatMap((q,i)=>[...Array(n)].map((_,k)=>[mix(A[i][0],q[0],k/n),mix(A[i][1],q[1],k/n)])).concat([A.at(-1)]),sheet=(A,B,m,mat,up=.07,H=h)=>{A=dense(A);B=dense(B);const r=t=>A.map(([x,z],i)=>{const X=mix(x,B[i][0],t),Z=mix(z,B[i][1],t);return[X,H(X,Z)+up,Z]});for(let k=0;k<m;k++)bank(r(k/m),r((k+1)/m),mat)},curb=A=>{A=dense(A,3);for(let i=1;i<A.length;i++){const[p,q]=[A[i-1],A[i]].map(([x,z])=>V(x,h(x,z)+.09,z));rod(M.block,.11,p,q)}},line=(x0,z0,x1,z1,y)=>ribbon([[x0,y,z0],[x1,y,z1]],.1,M.line);
  // 진입로와 앞마당: 가운데까지 모두 아스팔트. 동쪽 땅은 풀만 있는 빈터로 둔다(사용자 확인)
  sheet([[42.1,-100.6],[60,-100.6],[128.2,-100.4]],[[43.2,-92.4],[60,-92.4],[128.2,-91]],6,M.road);
  const wl=[[46.6,-92.5],[49.4,-89.6],[50.5,-84],[51.5,-78],[54,-75.3],[62,-70.5],[90,-70.1],[122.6,-70.1],[127.6,-74]],el=[[60.2,-92.5],[57.8,-88.6],[57.8,-84],[58.4,-80],[61,-77.5],[66,-75.2],[90,-75.2],[120,-75.2],[122.9,-78]];
  sheet(wl,el,5,M.road,.09);sheet(el,el.map(([x])=>[x,-92.45]),6,M.road,.09);sheet([[127.6,-74],[128.2,-91.5]],[[122.9,-78],[122.9,-91.5]],3,M.road,.09);sheet([[43,-89.2],[42.9,-92.2],[44.6,-94],[47.4,-93.6],[49.9,-89.3]],[0,5,10,15,20].map(i=>nose[i]),4,M.road,.1);{const z=[-90,-91,-92,-93,-95,-97,-99,-101,-103];bank(z.map(q=>[ux(q)-1,eY(q)+.012,q]),z.map(q=>[ux(q)+.45,h(ux(q)+.45,q)+.1,q]),M.road)}{const z=[-66.4,-69,-71.5,-73,-75,-77,-79,-80,-82,-84,-86,-88,-89.3];bank(z.map(q=>[ux(q)-.9,eY(q)+.012,q]),z.map(q=>[ux(q)+.12,eY(q)+.055,q]),M.road)}curb([[43.98,-87.9],[43.9,-88.6],...nose.filter((_,i)=>i%2==0)]);curb(wl.slice(1));curb([[45.95,-100.7],[55.72,-100.68]]);curb([[58.48,-100.67],[91.32,-100.59]]);curb([[93.88,-100.58],[128.2,-100.5]]);curb([[127.6,-74],[128.2,-91.5],[128.2,-100.5]]);
  for(let x=57.5;x<=72;x+=2.5)line(x,-100.3,x,-95.6,10.92);
  // 앞쪽 흙마당과 둥근 나무
  sheet([[64,-69.6],[90,-69.4],[126,-69.4]],[[72,-62],[95,-60.5],[126,-60]],4,M.dry,.05);
  // 윗길: 아래 길에서 주차장 어귀로 굽어 오른다. 동쪽은 운동장을 받치는 굽은 돌담과 흰 울타리
  const ru=z=>10.77+1.83*st(-102.5,-118,z),K=[[43.1,-104.4],[41.8,-108],[36.8,-114.5],[32.5,-118.3],[28.5,-120.6]],top=(x,z)=>12.68;
  {const a=[[40.2,-80.9],[38.3,-89.95],[38.3,-100.15],[36.75,-104.4]];bank(a.map(([x,z])=>[x-.12,eY(z)+.006,z]),a.map(([,z])=>[40.35,eY(z)+.006,z]),M.road)}
  sheet([[37.3,-102.8],[36.6,-104.6],[34.3,-107.9],[30.2,-111.8],[25.6,-114.5],[21,-117]],[[43.2,-102.8],[42.9,-105.3],[41.7,-108.4],[37,-114.6],[32.6,-118.4],[25.5,-121.8]],6,M.road,.1,(x,z)=>ru(z));
  // 난간 밑 콘크리트 턱: 비탈 윗선(part3)과 길 사이를 빈틈없이 잇는다
  // 끝은 가로등 자리까지 넓혀 울타리 첫 기둥에서 반듯하게 마친다. at2: 들어 올린 뒤 높이가 Y가 되는 값
  const at2=(x,z,Y)=>{let y=12.6;for(let i=0;i<8;i++)y=Y-hsUp(x,y,z);return[x,y,z]};
  {const O1=[...[[36.95,-103.9],[36.4,-105.35],[34.7,-108.2],[30.7,-112]].map(([x,z])=>[x,ru(z)+.13,z]),at2(26.6,-114.7,18.3),at2(24.5,-115.2,18.46)],I1=[[35.4,10.98,-103.9],[35.1,11,-104.9],[32.9,11.41,-107.8],[28.9,12.04,-111.5],at2(26.1,-113.8,18.36),at2(24.5,-113.95,18.46)];
   bank(O1,I1,M.gran);const E=[...I1,O1[5]];bank(E,E.map(([x,y,z])=>[x,y-1.1,z]),M.pat)}
  // 앞마당 어귀: 담 끝과 둔덕 아래까지 아스팔트를 채운다
  sheet([[41.8,-100.2],[41.6,-105]],[[46,-100.3],[43.25,-104.6]],4,M.road,.07);rod(M.block,.12,V(45.95,10.93,-100.68),V(44.5,11,-102.6));rod(M.block,.12,V(44.5,11,-102.6),V(43.2,11.03,-104.4));bank([[41.6,ru(-106.2)+.11,-106.2],[41.9,ru(-104.6)+.13,-104.6],[41.9,10.95,-103],[42.4,10.9,-101],[42.4,10.88,-100]],[[42.75,ru(-106.2)+.13,-106.2],[43.35,ru(-104.6)+.17,-104.6],[44.2,11.02,-103],[45.72,10.95,-101],[46.6,10.89,-100]],M.road);
  bank(K.map(([x,z])=>[x,top(),z]),K.map(([x,z])=>[x,ru(z)-.3,z]),M.dstone);for(let i=1;i<K.length;i++)rod(M.block,.14,V(K[i-1][0],12.68,K[i-1][1]),V(K[i][0],12.68,K[i][1]));
  bank([[46.5,12.68,-105.6],[43.1,12.68,-104.4]],[[46.5,11.2,-105.6],[43.1,10.5,-104.4]],M.dstone);sheet(K,[[46.5,-105.6],[54,-112],[51,-121],[42,-123.5],[29.5,-122]],2,M.sand,0,top);nets(K.map(([x,z])=>[x+.2,12.7,z-.2]),1.3);
  // 갈림길: 길 여러 장이 겹쳐 생긴 턱을 한 장으로 덮는다. J=[서쪽 끝 x, 동쪽 끝 x, z], YJ=들어 올린 뒤 높이(14.5m에서 mm), 겹친 면보다 1.8cm 이상 위로 맞춘 값
  {const J=[[38.4,44.0,-91],[38.4,47.0,-93],[38.4,46.701,-95],[38.4,46.403,-97],[38.4,46.104,-99],[38.09,45.613,-101],[37.434,44.211,-102.8],[36.886,43.169,-104.3],[35.75,42.5,-106],[34.35,41.7,-108]],YJ=[[277,265,257,246,271,365,406,434,518],[383,389,393,398,441,548,590,641,695],[406,423,437,464,518,587,628,649,672],[423,429,447,487,547,601,630,635,644],[438,438,458,506,577,633,658,669,689],[468,479,504,552,624,685,722,768,808],[561,591,622,659,706,754,797,840,876],[758,806,838,863,887,912,929,930,943],[1091,1128,1148,1159,1167,1174,1173,1161,1160],[1535,1515,1506,1501,1497,1494,1494,1500,1501]],r=J.map(([a,c,z],i)=>YJ[i].map((v,k)=>at2(mix(a,c,k/8),z,14.5+v/1000)));for(let i=1;i<r.length;i++)bank(r[i],r[i-1],M.road)}
  // 콘크리트 주차장과 칸, 어귀의 아스팔트
  const cv=A=>new T.CatmullRomCurve3(A.map(([x,z])=>V(x,0,z)),false,'centripetal').getSpacedPoints(16).map(p=>[p.x,p.z]),ce=t=>[mix(9.3,10.53,t),mix(-135.55,-114.25,t)];   // 콘크리트와 아스팔트의 곧은 경계
  sheet([[-40,-131],[-37,-133.6],[-31.6,-137.9],[-11,-136.72],[9.3,-135.55]],[[-40,-117.2],[-36,-116.95],[-31.6,-116.7],[-11,-115.3],[10.53,-114.25]],7,M.cc,.09);
  sheet(cv([[13.9,-135.3],[13.6,-128],[13.8,-126.1],[17,-125.9],[21,-125.5],[25.6,-124.2],[29.7,-122]]),[...Array(17)].map((_,i)=>i<7?ce(i/6*.62):i<11?ce(.62+(i-6)/4*.38):[mix(10.53,23.9,(i-10)/6),mix(-114.25,-114.9,(i-10)/6)]),5,M.road,.08);b(M.road,23.4,24.3,12,12.67,-115.9,-114.95);
  // 주차장 끝에서 농구장까지 가로지르는 철망 덮개 배수로와 맨홀
  {const a=[9.35,-135.45],q=[13.6,-135.3],n=34;ribbon([[a[0],12.7,a[1]],[q[0],12.7,q[1]]],.62,M.block);ribbon([[a[0],12.712,a[1]],[q[0],12.712,q[1]]],.4,M.dark);for(let i=0;i<=n;i++){const x=mix(a[0],q[0],i/n),z=mix(a[1],q[1],i/n);rod(M.gray,.022,V(x-.04,12.715,z-.2),V(x+.04,12.715,z+.2))}for(const d of[-.1,.1])rod(M.gray,.016,V(a[0],12.72,a[1]+d),V(q[0],12.72,q[1]+d));
   O.position.set(12.4,12.69,-136.5);O.rotation.set(0,0,0);O.scale.set(.42,.05,.42);put(CYL,std('#6b5a4c',.8,.3))}
  // 주차칸: [칸 수, 뒤쪽 선 두 끝, 앞쪽 선 두 끝]. 인동학사 앞 15칸, 맞은편 18칸(위성사진에서 셈)
  for(const[n,[a0,a1],[b0,b1]]of[[15,[[-28.5,-137.29],[8,-135.18]],[[-28.77,-132.6],[7.73,-130.49]]],[18,[[-34.92,-122.2],[8.28,-119.7]],[[-35.2,-117.41],[8,-114.91]]]]){const P=(p,q,t)=>[mix(p[0],q[0],t),12.735,mix(p[1],q[1],t)];for(let i=0;i<=n;i++)ribbon([P(a0,a1,i/n),P(b0,b1,i/n)],.15,M.line);for(const[p,q]of[[a0,a1],[b0,b1]])ribbon([P(p,q,0),P(p,q,1)],.15,M.line)}
  // 주차장 남쪽·서쪽 흰 울타리, 둥근 등
  const Fw=[[24.5,12.6,-115.05],[9,12.6,-114.4],[-41,12.6,-117.3],[-41.4,12.6,-131],[-39,12.6,-139],[-33.5,12.6,-140]];nets(Fw,1.8);
  rail([[37.55,-81.4],[36.7,-86],[36.1,-90],[36.1,-101]].map(([x,z])=>[x,eY(z)+.1,z]).concat([[35.75,-104.5],[33.6,-107.8],[29.5,-111.6],[25.6,-114.6]].map(([x,z])=>[x,ru(z)+.13,z])));
  const globe=(x,z,two)=>{rod(M.steel,.06,V(x,12.6,z),V(x,16.3,z));rod(M.dark,.13,V(x,12.6,z),V(x,13.6,z));for(const d of two?[-.42,.42]:[0]){if(d)rod(M.dark,.035,V(x,16.2,z),V(x+d,16.35,z));LAMPS.push([x+d,12.6,z]);O.position.set(x+d,16.6,z);O.rotation.set(0,0,0);O.scale.setScalar(.27);put(new T.SphereGeometry(1,14,10),M.lamp);O.position.set(x+d,16.86,z);O.scale.set(.2,.05,.2);put(CYL,M.dark)}};
  globe(24.9,-114.35,1);globe(-9,-115.66);globe(-40.55,-118.05);
  // 주차장 서쪽 끝, 파란 지붕을 얹은 초록 철망 시설
  {const X0=-37.6,X1=-32.4,Z0=-138.2,Z1=-131.7,y=12.7,xm=(X0+X1)/2,mg=std('#3fc47c',.5);b(M.block,X0-.1,X1+.1,12.4,y+.05,Z0-.1,Z1+.1);b(std('#a9b795',.6),X0+1.3,X1-1.2,y,y+2.1,Z0+1.5,Z1-1.6);
   for(const x of[X0,X1])for(let k=0;k<4;k++){const z=mix(Z0,Z1,k/3);rod(M.steel,.06,V(x,y,z),V(x,y+2.7,z))}for(const z of[Z0,Z1])for(const x of[X0+1.75,X1-1.75])rod(M.steel,.06,V(x,y,z),V(x,y+2.9,z));
   for(const[e,s0]of[[X0-.45,1],[X1+.45,-1]]){const A=[[e,y+2.65,Z0-.5],[e,y+2.65,Z1+.5]],B=[[xm,y+3.6,Z0-.5],[xm,y+3.6,Z1+.5]];s0>0?bank(B,A,M.blueroof):bank(A,B,M.blueroof);for(const z of[Z0-.5,Z1+.5])rod(M.blueroof,.09,V(e,y+2.6,z),V(xm,y+3.55,z))}
   const C0=[[X0,Z0],[X1,Z0],[X1,Z1],[X0,Z1]];for(let i=0;i<4;i++){const p=V(C0[i][0],y,C0[i][1]),q=V(C0[(i+1)%4][0],y,C0[(i+1)%4][1]),n=Math.round(p.distanceTo(q)/.3);for(let k=0;k<=6;k++)rod(mg,.018,p.clone().add(V(0,.1+k*.25,0)),q.clone().add(V(0,.1+k*.25,0)));for(let k=0;k<=n;k++){const v=p.clone().lerp(q,k/n);rod(mg,.016,v,v.clone().add(V(0,1.65,0)))}}}
  // 인동학사 뒤 흙 둔덕: 마당 끝에서 산자락으로 올라붙는다
  {const A=[[-37,-156],[-34.9,-157.2],[-22.5,-162.9],[-15,-165.4],[-9.3,-167.3]],up=[0,1.5,1.9,1.7,.3],o=(d,f)=>A.map(([x,z],i)=>[x-d*.42,12.64+up[i]*f,z-d*.9]),L=[o(0,0),o(1.6,.62),o(3.6,1),o(8,1.05),o(13,.1)];L[4]=L[4].map(([x,,z])=>[x,12.5,z]);for(let i=0;i<4;i++)bank(L[i+1],L[i],i==2?M.sand:M.lawn);
   const gr=std('#b39a5c',.9);for(let i=0;i<(phone?40:110);i++){const t=R(0,1),k=R(.15,1),x=mix(-32,-11,t)-k*1.6,z=mix(-157.9,-166.6,t)-k*3.2;for(let n=0;n<5;n++)rod(gr,.014,V(x,13+k*.9,z),V(x+R(-.25,.25),13.2+k*1.2+R(.1,.5),z+R(-.25,.25)))}}
  // 위쪽 마당과, 산자락을 따라 운동장 북쪽으로 이어지는 길·콘크리트 턱
  sheet([[-34.9,-157.2],[-22.5,-162.9],[-10,-167],[15,-165.5]],[[-33.7,-139.9],[-20,-138.6],[-8,-137.5],[13.9,-135.3]],6,M.road,.08);
  // 기숙사 앞: 주차장까지 아스팔트, 시설 둘레와 서쪽 끝은 주차장과 같은 콘크리트
  sheet([[-33.7,-139.9],[-20,-138.6],[-8,-137.5],[13.9,-135.3]],[[-31.6,-137.9],[-20,-137.23],[-8,-136.54],[9.3,-135.55]],2,M.road,.08);
  sheet([[-41.4,-117.4],[-41.5,-131],[-39.1,-139.1],[-33.6,-140.1],[-31.5,-138]],[[-39.9,-117.4],[-39.9,-131],[-37,-133.5],[-34,-136.2],[-31.9,-137.9]],2,M.cc,.085);
  // 기숙사 마당 뒤쪽과 서쪽을 ㄴ자로 두르는 흰 울타리
  nets([[-9.3,12.65,-166.7],[-22.4,12.65,-162.5],[-34.5,12.65,-156.9],[-33.5,12.65,-140]],1.8);
  sheet([[14,-165.6],[40,-167.7],[60,-169.5],[88,-172.8],[104,-174.8]],[[14,-161.4],[40,-163.9],[60,-165.8],[88,-168.6],[104,-170.6]],2,M.road,.1);
  {const A=[[-9,-166.8],[14,-165.9],[40,-168],[60,-169.8],[88,-173.1],[113,-176.9]];bank(A.map(([x,z])=>[x,13.1,z]),A.map(([x,z])=>[x,12.5,z]),M.block);for(let i=1;i<A.length;i++)rod(M.block,.16,V(A[i-1][0],13.05,A[i-1][1]-.1),V(A[i][0],13.05,A[i][1]-.1))}
  // 흙 농구장: 배수로 덮개가 둘레를 두르고, 동쪽에는 높은 초록 그물
  sheet([[14.8,-158.7],[35.6,-158.1]],[[13.3,-126.3],[34.1,-125]],8,M.sand);sheet([[14,-161.6],[36.9,-163.6]],[[14.8,-158.7],[36.9,-158.1]],2,M.sand,.065);sheet([[35.5,-158.2],[37.2,-158.2]],[[34,-121.5],[37.2,-121.5]],6,M.sand,.065);sheet([[16,-126.5],[34.2,-125.3]],[[27,-120.8],[37,-121]],2,M.sand,.065);
  {const gr=std('#a7ad55',.9);for(let i=0;i<(phone?60:170);i++){const k=i%4,t=R(.02,.98),x=(k==0?mix(15.5,35,t):k==1?mix(14.6,33.6,t):k==2?mix(15.6,14.1,t):mix(35,33.6,t))+R(-.35,.35),z=(k==0?-158+R(-.9,.5):k==1?-125.8:mix(-157.5,-126.5,t))+R(-.3,.3);for(let n=0;n<5;n++)rod(gr,.014,V(x,12.66,z),V(x+R(-.2,.2),12.66+R(.12,.34),z+R(-.2,.2)))}for(let i=0;i<(phone?22:60);i++){const t=R(0,1),x=mix(14.15,13.25,t)+R(-.25,.12),z=mix(-157,-135.8,t);for(let n=0;n<5;n++)rod(gr,.014,V(x,12.66,z),V(x+R(-.2,.2),12.66+R(.1,.28),z+R(-.2,.2)))}}
  {const D0=[[14.8,-158.8],[13.3,-126.2],[34.1,-124.9],[35.6,-158.2],[14.8,-158.8]];for(let i=0;i<4;i++)ribbon([[D0[i][0],12.72,D0[i][1]],[D0[i+1][0],12.72,D0[i+1][1]]],.75,M.gran)}
  for(const[x,z,a]of[[23.41,-126.63,PI/2-.0606],[25.29,-157.57,-PI/2-.0606]])at(x,12.66,z,a,()=>{const bp=std('#4f7fb5',.6);b(M.gwhite,-1.9,.3,.06,.2,-.7,.7);b(M.gwhite,-1.9,-1.2,.2,.7,-.5,.5);rod(M.gwhite,.09,V(0,.2,0),V(0,3.1,0));b(bp,.06,.16,.15,2,-.4,.4);rod(M.gwhite,.05,V(-1.4,.6,0),V(0,2.5,0));rod(M.gwhite,.06,V(0,3.1,0),V(1.15,3.3,0));
   b(M.glass,1.16,1.2,2.9,3.95,-.9,.9);for(const[y0,y1,z0,z1]of[[2.86,2.94,-.94,.94],[3.91,3.99,-.94,.94],[2.9,3.95,-.94,-.86],[2.9,3.95,.86,.94],[3.05,3.1,-.3,.3],[3.5,3.55,-.3,.3]])b(M.gwhite,1.15,1.22,y0,y1,z0,z1);for(let i=0;i<12;i++){const p=i*PI/6,q=p+PI/6;rod(M.pole,.018,V(1.48+.23*Math.cos(p),3.05,.23*Math.sin(p)),V(1.48+.23*Math.cos(q),3.05,.23*Math.sin(q)))}});
  {const gp=std('#45c987',.5),t=tex(canvas(64,64,g=>{g.strokeStyle='#1f6b4c';g.lineWidth=5;g.beginPath();g.moveTo(0,0);g.lineTo(64,64);g.moveTo(64,0);g.lineTo(0,64);g.stroke()}));t.repeat.set(110,48);const mt=new T.MeshBasicMaterial({map:t,transparent:true,opacity:.55,side:T.DoubleSide,depthWrite:false});
   for(const[x,z0,z1,hh,s1,tl]of[[35.4,-148.2,-128.8,9,-1,.045],[127.2,-146.8,-125.2,8.5,1,.03]]){const g=new T.PlaneGeometry(z1-z0,hh-.3);const m=mesh(g,mt,x,12.9+hh/2,(z0+z1)/2);m.rotation.y=PI/2-tl;m.castShadow=false;const zc=(z0+z1)/2;at(x,0,zc,-tl,()=>{rod(gp,.03,V(0,12.6+hh,z0-zc),V(0,12.6+hh,z1-zc));rod(gp,.03,V(0,12.8,z0-zc),V(0,12.8,z1-zc));for(let k=0;k<6;k++){const z=mix(z0,z1,k/5),e=s1*.5;rod(gp,.07,V(0,12.5,z-zc),V(0,12.6+hh,z-zc));rod(gp,.05,V(e,12.5,z-zc),V(e,12.6+hh*.76,z-zc));for(let y=1;y<hh*.77;y+=hh*.145)rod(gp,.03,V(0,12.6+y,z-zc),V(e,12.6+y,z-zc))}})}}
  // 고등학교 운동장(흙)
  sheet([[36.8,-167.2],[60,-169.3],[90,-172.8],[113.5,-176.5],[124,-165],[134.6,-154.5]],[[34.5,-121],[43.5,-114],[48,-106.8],[70,-106.4],[100,-106],[126,-105.8],[134.6,-106]],14,M.sand);
  // 흙바닥에 그은 흰 선. u=골대에서 골대 쪽, v=옆. 사진에는 눈에 덮여 안 보여 규격 비율로 그렸다
  {const lay=(cx,cz,a,w)=>{const c=Math.cos(a),q=Math.sin(a),P=(u,v)=>[cx+u*c-v*q,12.725,cz+u*q+v*c],l=(...p)=>{for(let i=2;i<p.length;i+=2)ribbon([P(p[i-2],p[i-1]),P(p[i],p[i+1])],w,M.line)};return{l,box:(a0,b0,a1,b1)=>l(a0,b0,a1,b0,a1,b1,a0,b1,a0,b0),arc:(u,v,R0,f,t)=>{const e=d=>[...Array(41)].map((_,i)=>{const k=f+(t-f)*i/40;return P(u+(R0+d)*Math.cos(k),v+(R0+d)*Math.sin(k))});bank(e(w/2),e(-w/2),M.line)}}};
   // 농구장
   {const{l,box,arc}=lay(24.35,-142.1,Math.atan2(28,-1.7),.12),L=15.15,W=7.5;box(-L,-W,L,W);l(0,-W,0,W);arc(0,0,1.8,0,2*PI);for(const s of[-1,1]){const e=s*L,f=s*(L-5.8),h=s*14.02,m=s>0?PI:0,k=Math.asin(6.6/6.75);l(e,-2.45,f,-2.45,f,2.45,e,2.45);arc(f,0,1.8,m-PI/2,m+PI/2);arc(h,0,6.75,m-k,m+k);for(const v of[-6.6,6.6])l(e,v,h-s*1.42,v)}}
   // 축구장
   {const{l,box,arc}=lay(80.85,-137.25,Math.atan2(2.5,83.3),.2),L=41.65,W=20.3;box(-L,-W,L,W);l(0,-W,0,W);arc(0,0,7,0,2*PI);arc(0,0,.15,0,2*PI);for(const s of[-1,1]){const e=s*L,m=s>0?PI:0,k=Math.acos(3.8/7);l(e,-14,e-s*12,-14,e-s*12,14,e,14);l(e,-7,e-s*4.2,-7,e-s*4.2,7,e,7);arc(e-s*8.2,0,.15,0,2*PI);arc(e-s*8.2,0,7,m-k,m+k);for(const v of[-1,1]){const a=s>0?(v>0?PI:PI/2):(v>0?-PI/2:0);arc(e,v*W,1,a,a+PI/2)}}}}
  // 운동장 남쪽 둔덕: 앞마당에서 오르는 돌계단 둘, 게시판, 벤치, 관목과 향나무
  const stairs=(x0,x1)=>{const n=10,z0=-100.62,z1=-104.9,y0=10.86,y1=12.69,zz=k=>mix(z0,z1,k/n),yy=k=>mix(y0,y1,k/n);for(let k=0;k<n;k++){b(M.gran,x0,x1,10.2,yy(k+1),zz(k+1)-.02,zz(k));b(M.gray,x0,x1,yy(k)+.02,yy(k+1)-.035,zz(k),zz(k)+.012)}b(M.sand,x0,x1,12.3,12.7,-107.2,-104.88);
   // 양옆 낮은 콘크리트 턱: 윗면과 안팎 면을 모두 막아 풀이 비치지 않는다
   for(const[a,e]of[[x0-.26,x0],[x1,x1+.26]]){const t=(x,d)=>[[x,y0+.12+d,z0+.1],[x,y0+.2+d,z0],[x,y1+.16+d,z1+.25],[x,y1+.16+d,z1-.35]],L=t(a,0),Rr=t(e,0);bank(Rr,L,M.gran);for(const P of[L,Rr])bank(P,P.map(([x,y,z])=>[x,y-1.1,z]),M.gran);for(const k of[0,3])bank([L[k],Rr[k]],[L[k],Rr[k]].map(([x,y,z])=>[x,y-1.1,z]),M.gran)}};stairs(56,58.2);stairs(91.6,93.6);
  at(52.6,11.2,-102.2,0,()=>{for(const x of[-1.35,1.35])b(M.dark,x-.07,x+.07,-.3,2.5,-.07,.07);b(std('#4fb9a4',.6),-1.28,1.28,.95,2.15,-.03,.03);b(M.dark,-1.6,1.6,2.4,2.5,-.35,.35)});
  const bench=x=>at(x,12.66,-107.1,0,()=>{for(const s of[-.72,.72]){b(M.black,s-.03,s+.03,0,.45,-.5,-.02);b(M.black,s-.03,s+.03,.4,.9,-.02,.05);rod(M.black,.025,V(s,.65,-.5),V(s,.65,0))}for(let k=0;k<4;k++)b(M.wood,-.75,.75,.42,.46,-.5+k*.12,-.41+k*.12);for(let k=0;k<3;k++)b(M.wood,-.75,.75,.55+k*.13,.64+k*.13,-.01,.03)});for(const x of[51.6,53.3,60.8,62.5,65.6,67.3,84.4,86.1,99.2,103.2,104.9,108.2,109.9,113])bench(x);
  const bush=(x,z,s,t=1)=>{const v=R(.75,1.05);O.position.set(x,h(x,z)+s*t*.7,z);O.rotation.set(0,x,0);O.scale.set(s,s*t,s);put(new T.IcosahedronGeometry(1,1),M.hedge,new T.Color(v*1.5,v*1.5,v))};for(const[x,z,s]of[[48,-103.4,.7],[55,-103.6,.55],[60.5,-103.5,.75],[63,-103.3,.6],[65.8,-103.6,1],[69.8,-103.2,.6],[84.5,-103.2,.6],[98.5,-103,.6],[104,-103,.6],[109,-103,.6],[114,-103,.6],[46.4,-102.7,.5]])bush(x,z,s);for(const x of[90,95])for(const[d,s]of[[0,1],[.7,.8],[-.6,.7]])bush(x+d,-104.8+d*.5,.95*s,3.4);
  // 사열대: 운동장 쪽은 분홍 연단과 지붕, 앞마당 쪽은 방이 있는 2층
  {const pk=std('#e6bcae',.8),pd=std('#8d7468',.85),x0=72.5,x1=79,P=13.9;b(pk,x0,x1,10.5,P,-105,-101.2);b(pd,x0,x1,10.5,17,-101.2,-95);b(pk,x0-.9,x1+.9,16.95,17.35,-106.1,-100.4);b(pk,x0-.3,x1+.3,17,17.3,-100.4,-94.7);b(M.capG||pd,x0-.1,x1+.1,17.3,17.34,-100.3,-94.9);
   for(const x of[x0+.5,x1-.5]){b(pk,x-.2,x+.2,P,16.95,-104.7,-104.3);b(pk,x-.15,x+.15,16.55,16.95,-105.8,-101.2)}for(const z of[-104.5,-102.6])b(pk,x0,x1,16.65,16.95,z-.12,z+.12);b(M.dark,74.4,75.3,P,P+2.1,-101.22,-101.19);b(M.dark,76.3,77.2,P,P+2.1,-101.22,-101.19);
   for(const[xa,ya]of[[73.3,11.4],[75.9,11.4],[73.3,14.6],[75.9,14.6]])b(M.glass,xa,xa+1.5,ya,ya+1.1,-95,-94.96);b(M.steel,77.9,78.7,10.8,12.7,-95,-94.95);
   const ry=(p,q)=>{p=V(...p);q=V(...q);for(const k of[.35,1.05])rod(M.steel,.03,p.clone().add(V(0,k,0)),q.clone().add(V(0,k,0)));const n=Math.round(p.distanceTo(q)/.2);for(let i=0;i<=n;i++){const v=p.clone().lerp(q,i/n);rod(M.steel,i%8?.013:.03,v,v.clone().add(V(0,1.05,0)))}};ry([x0,P,-104.9],[x1,P,-104.9]);
   for(const[a,s]of[[x0,-1],[x1,1]]){for(let i=0;i<7;i++)b(pk,Math.min(a,a+s*1.2),Math.max(a,a+s*1.2),12.3,12.66+(i+1)*.177,-105.6+i*.32,-105.28+i*.32);b(pk,Math.min(a,a+s*1.2),Math.max(a,a+s*1.2),13.7,P,-103.4,-101.2);ry([a+s*1.15,12.7,-105.6],[a+s*1.15,P,-103.4]);ry([a+s*1.15,P,-103.4],[a+s*1.15,P,-101.3])}
   rod(M.steel,.06,V(78.6,12.6,-105.3),V(78.6,20.7,-105.3));O.position.set(78.6,20.75,-105.3);O.scale.setScalar(.1);put(new T.SphereGeometry(1,10,8),M.yellow)}
  // 인동학사: 붉은 벽돌 2층, 초록 지붕, 아치 창이 있는 가운데 탑
  {const y=12.68,X0=-23,X1=-3.4,Z0=-140.2,Z1=-154,E=y+6.7,RZ=-147.1,RY=y+10,T0=-14.9,T1=-11.1,TE=y+9,TR=y+10.9,br=M.brickR,gn=world(std(0xffffff,.9,0,{map:tex(canvas(512,512,g=>{g.fillStyle='#2f4a30';g.fillRect(0,0,512,512);for(let j=0;j<16;j++)for(let i=-1;i<12;i++){const v=R(-9,12);g.fillStyle=`rgb(${62+v},${94+v},${62+v})`;g.fillRect(i*46+(j%2)*23,j*32+3,43,28)}}))}),3.2,2.4),fr=std('#7d7a68',.5,.3),gl=std('#6f858c',.15,.55,{envMapIntensity:1.1});
   b(M.gwhite,X0-.05,X1+.05,12.4,y+.25,Z1-.05,Z0+.05);b(br,X0,X1,y,E,Z1,Z0);for(const x of[X0,X1])bank([[x,E,Z0],[x,RY,RZ],[x,E,Z1]],[[x,E-.1,Z0],[x,E-.1,RZ],[x,E-.1,Z1]],br);
   const roof=(p,q)=>{bank(p,q,gn);bank(p.map(([a,h,c])=>[a,h-.16,c]),q.map(([a,h,c])=>[a,h-.16,c]),M.trim)};
   for(const[a,c]of[[X0-.5,T0],[T1,X1+.5]])roof([[a,RY+.12,RZ],[c,RY+.12,RZ]],[[a,E-.12,Z0+.6],[c,E-.12,Z0+.6]]);roof([[X0-.5,RY+.12,RZ],[X1+.5,RY+.12,RZ]],[[X0-.5,E-.12,Z1-.6],[X1+.5,E-.12,Z1-.6]]);
   for(const x of[X0-.5,X1+.5])for(const z of[Z0+.6,Z1-.6])rod(M.trim,.13,V(x,E-.16,z),V(x,RY+.08,RZ));for(const[a,c]of[[X0-.5,T0],[T1,X1+.5]])b(M.trim,a,c,E-.34,E-.06,Z0+.45,Z0+.65);b(M.trim,X0-.5,X1+.5,E-.34,E-.06,Z1-.65,Z1-.45);
   // 탑: 앞뒤로 긴 박공 지붕
   const tx=(T0+T1)/2,tz=-152.5;b(br,T0,T1,y,TE,tz,Z0+.35);for(const z of[Z0+.35,tz])bank([[T0,TE,z],[tx,TR,z],[T1,TE,z]],[[T0,TE-.1,z],[tx,TE-.1,z],[T1,TE-.1,z]],br);for(const e of[T0-.4,T1+.4]){roof([[tx,TR+.12,Z0+.8],[tx,TR+.12,tz-.4]],[[e,TE-.1,Z0+.8],[e,TE-.1,tz-.4]]);rod(M.trim,.13,V(tx,TR+.05,Z0+.8),V(e,TE-.16,Z0+.8));b(M.trim,e-.08,e+.08,TE-.3,TE-.06,tz-.4,Z0+.8)}
   {const z=Z0+.37,w=.86,top=y+7.9,sh=new T.Shape();sh.moveTo(-w,0);sh.lineTo(w,0);sh.lineTo(w,7.2);sh.absarc(0,7.2,w,0,PI);sh.lineTo(-w,0);mesh(new T.ShapeGeometry(sh,20),std('#4e6f78',.12,.6,{envMapIntensity:1.2}),tx+.3,y+.7,z+.02).castShadow=false;
    const ring=new T.Shape();ring.absarc(0,0,w+.24,0,PI);ring.absarc(0,0,w,PI,0,true);const g=new T.ExtrudeGeometry(ring,{depth:.12,bevelEnabled:false,curveSegments:20});mesh(g,M.gwhite,tx+.3,top,z);for(const d of[-w,-.28,.28,w])b(fr,tx+.3+d-.04,tx+.3+d+.04,y+.7,top+(Math.abs(d)>.5?0:.6),z+.02,z+.08);for(let k=0;k<=9;k++)b(fr,tx+.3-w,tx+.3+w,y+.66+k*.8,y+.74+k*.8,z+.02,z+.08);for(const a of[PI/4,PI/2,PI*.75])rod(fr,.035,V(tx+.3,top,z+.05),V(tx+.3+w*Math.cos(a),top+w*Math.sin(a),z+.05))}
   const win=(x,h,w=1.5)=>{const z=Z0;b(fr,x-w/2-.05,x+w/2+.05,y+h-.05,y+h+1.6,z-.02,z+.05);b(gl,x-w/2+.03,x-.03,y+h+.05,y+h+1.52,z+.05,z+.07);b(gl,x+.03,x+w/2-.03,y+h+.05,y+h+1.52,z+.05,z+.07);b(fr,x-w/2,x+w/2,y+h+.5,y+h+.56,z+.06,z+.09);b(M.gwhite,x-w/2-.14,x+w/2+.14,y+h+1.6,y+h+1.8,z,z+.2);b(br,x-w/2-.08,x+w/2+.08,y+h-.14,y+h-.05,z,z+.1)};
   for(const x of[-21.4,-18.9,-16.4,-9.5,-7.2,-4.9])win(x,4.45);for(const x of[-21.4,-18.9,-9.5,-7.2,-4.9])win(x,1.05);const bw=(x,h,w,H,z,bar)=>{b(fr,x-w/2-.05,x+w/2+.05,y+h,y+h+H,z-.05,z+.02);b(gl,x-w/2,x+w/2,y+h+.05,y+h+H-.05,z-.07,z-.05);if(w>1)b(fr,x-.03,x+.03,y+h,y+h+H,z-.09,z-.05);b(M.gwhite,x-w/2-.14,x+w/2+.14,y+h+H,y+h+H+.24,z-.16,z);if(bar)for(let k=0;k<=5;k++)rod(M.trim,.014,V(x-w/2+w*k/5,y+h,z-.14),V(x-w/2+w*k/5,y+h+H,z-.14))};
   for(const x of[-21.2,-17.6,-7.3,-4.8])for(const h of[1.1,4.45])bw(x,h,1.25,1.65,Z1);for(const h of[1.1,4.45])b(gl,X0-.05,X0-.02,y+h,y+h+1.5,-149,-148);
   // 현관과 간판, 계단, 경사로
   const nm=(w,h,x,yy,z,ry)=>{const m=label(w,h,1024,Math.round(1024*h/w),(g,W,H)=>{g.fillStyle='#2b2825';g.font=`700 ${H*.62}px 'Noto Serif KR','Batang','Nanum Myeongjo',serif`;g.textAlign='center';g.textBaseline='middle';[...'仁同學舍'].forEach((t,i)=>g.fillText(t,W*(.14+i*.24),H*.52))});m.position.set(x,yy,z);m.rotation.y=ry};
   const pk=conc('#cfc2b3',.05,3,3),dx=-16.3;b(pk,dx-1.75,dx+1.6,y+3,y+4.2,Z0,Z0+1.3);b(M.gray,dx-1.8,dx+1.65,y+4.2,y+4.26,Z0,Z0+1.35);nm(2.1,.56,dx-.07,y+3.6,Z0+1.315,0);b(M.dark,dx-1,dx+1,y+.6,y+2.95,Z0,Z0+.03);b(gl,dx-.92,dx-.04,y+.65,y+2.4,Z0+.03,Z0+.05);b(gl,dx+.04,dx+.92,y+.65,y+2.4,Z0+.03,Z0+.05);for(const d of[-.96,0,.96])b(M.steel,dx+d-.04,dx+d+.04,y+.6,y+2.5,Z0+.03,Z0+.08);
   for(let i=0;i<4;i++)b(M.gran,dx-1.5-i*.3,dx+1.35,12.5,y+.6-i*.15,Z0,Z0+1.2+i*.32);bank([[dx+1.35,y+.6,Z0+.1],[dx+6,y+.03,Z0+.1]],[[dx+1.35,y+.6,Z0+1.3],[dx+6,y+.03,Z0+1.3]],M.gran);bank([[dx+1.35,y+.6,Z0+1.3],[dx+6,y+.03,Z0+1.3]],[[dx+1.35,12.5,Z0+1.3],[dx+6,12.5,Z0+1.3]],M.gwhite);
   const hr=P=>{for(let i=1;i<P.length;i++)for(const k of[.45,.9])rod(M.steel,.028,V(P[i-1][0],P[i-1][1]+k,P[i-1][2]),V(P[i][0],P[i][1]+k,P[i][2]));for(const[a,h,c]of P)rod(M.steel,.032,V(a,h,c),V(a,h+.92,c))};hr([0,.25,.5,.75,1].map(t=>[dx+1.4+4.5*t,y+.6-.56*t,Z0+1.25]));hr([[dx+1.25,y+.6,Z0+1.15],[dx+1.25,y+.15,Z0+2.1]]);
   // 동쪽 면: 둥근 발코니와 문
   {const z=-147,x=X1,A=[...Array(13)].map((_,i)=>{const a=-1+i/6;return[x+.5+.9*Math.sqrt(Math.max(0,1-a*a*.8)),z+a*2.3]});bank(A.map(([a,c])=>[a,y+4.25,c]),A.map(([a,c])=>[a,y+2.95,c]),pk);for(const h of[2.95,4.25])bank(A.map(([a,c])=>[a,y+h,c]),A.map(([,c])=>[x,y+h,c]),pk);for(const k of[0,12])bank([[x,y+4.25,A[k][1]],[A[k][0],y+4.25,A[k][1]]],[[x,y+2.95,A[k][1]],[A[k][0],y+2.95,A[k][1]]],pk);hr(A.map(([a,c])=>[a-.08,y+4.25,c]));nm(2.1,.5,x+1.43,y+3.6,z,PI/2);
    for(const h of[.7,4.3]){b(M.dark,x,x+.03,y+h,y+h+2.2,z-.85,z+.85);b(gl,x+.03,x+.05,y+h+.05,y+h+2.1,z-.8,z-.03);b(gl,x+.03,x+.05,y+h+.05,y+h+2.1,z+.03,z+.8)}b(M.gray,x,x+.9,y+6.62,y+6.68,z-1.2,z+1.2);for(let i=0;i<4;i++)b(M.gran,x,x+1+i*.3,12.5,y+.7-i*.17,z-1.1,z+1.1);for(const d of[-1.05,1.05])hr([[x+.1,y+.7,z+d],[x+1,y+.7,z+d],[x+1.9,y+.19,z+d]])}
   // 뒤쪽 평지붕 칸, 지붕 안테나
   const B0=-15.5,B1=-8.6,BZ1=Z1-2.5;b(M.gwhite,B0-.04,B1+.04,12.4,y+.2,BZ1-.04,Z1);b(br,B0,B1,y,y+6.1,BZ1,Z1+.1);b(M.gwhite,B0-.07,B1+.07,y+6.1,y+6.75,BZ1-.07,Z1+.1);b(M.gray,B0+.2,B1-.2,y+6.7,y+6.77,BZ1+.2,Z1);
   for(const[x,H0]of[[-9.5,1],[-10.5,1],[-11.6,1.5]]){bw(x,4.95-H0+.35,.55,H0,BZ1);bw(x,2.95-H0+.1,.55,H0,BZ1,1)}
   // 은색 연통과 낮은 콘크리트 창고턱
   rod(M.steel,.14,V(-12.9,y,BZ1-.32),V(-12.9,y+7.5,BZ1-.32));O.position.set(-12.9,y+7.6,BZ1-.32);O.rotation.set(0,0,0);O.scale.set(.3,.1,.3);put(CYL,M.steel);for(const h of[1.6,4.4])b(M.steel,-12.95,-12.85,y+h,y+h+.06,BZ1-.3,BZ1);
   b(M.block,-12.4,-9.1,12.5,y+1.05,BZ1-1.1,BZ1);b(M.gray,-12.5,-9,y+1.05,y+1.15,BZ1-1.2,BZ1);for(let k=0;k<4;k++)b(gl,-12.25+k*.78,-11.6+k*.78,y+.35,y+.95,BZ1-1.13,BZ1-1.1);
   // 탑 옆창과 뒤창
   b(fr,T1-.02,T1+.04,y+7.75,y+8.75,-152,-151);b(gl,T1+.04,T1+.06,y+7.8,y+8.7,-151.95,-151.05);b(M.gwhite,T1,T1+.16,y+8.75,y+8.92,-152.1,-150.9);bw(tx,7.6,1,1,tz);rod(M.steel,.03,V(-9.5,RY-.2,RZ),V(-9.5,RY+2.6,RZ));for(const[h,w]of[[2.5,.6],[2.1,.8],[1.7,1]])rod(M.steel,.015,V(-9.5-w,RY+h,RZ),V(-9.5+w,RY+h,RZ))
   // 시설 뒤 전봇대
   ;rod(M.block,.16,V(-35.4,12.4,-139.2),V(-35.4,24,-139.2));for(const h of[23.1,21.8,19.2])rod(M.gray,.05,V(-36.6,h,-139.2),V(-34.2,h,-139.2))}
  // 운동장 동쪽 끝 낮은 은색 난간
  for(let z=-152;z<-109;z+=2){const p=V(134.2,12.7,z),q=V(134.2,12.7,z+2);rod(M.steel,.04,p,p.clone().add(V(0,1.05,0)));for(const k of[.15,.6,1.05])rod(M.steel,.025,p.clone().add(V(0,k,0)),q.clone().add(V(0,k,0)));for(let k=1;k<8;k++){const v=p.clone().lerp(q,k/8);rod(M.steel,.012,v.clone().add(V(0,.15,0)),v.clone().add(V(0,1.05,0)))}}
  // 길 어귀: 가로등, 볼록거울, 안내판
  {const x=35.6,z=-101.9,y=9.7;rod(M.gray,.09,V(x,y,z),V(x,y+6.2,z));rod(M.gray,.14,V(x,y,z),V(x,y+1.3,z));rod(M.gray,.04,V(x,y+6.05,z),V(x+1.1,y+6.15,z));b(M.gray,x+1.05,x+1.9,y+6.1,y+6.22,z-.16,z+.16);b(M.lamp,x+1.15,x+1.8,y+6.07,y+6.1,z-.12,z+.12);LAMPS.push([x+1.4,y+1.5,z]);
   rod(M.steel,.04,V(35.1,y,-104.2),V(35.1,y+3.7,-104.2));at(35.1,y+3.6,-104.1,.5,()=>{O.position.set(0,0,0);O.rotation.set(0,0,0);O.scale.set(.45,.45,.1);put(new T.SphereGeometry(1,18,12),M.steel)})}
  const stand=(x,z,a,w,hh,t,bg,fg,y=h(x,z))=>at(x,y,z,a,()=>{for(const s of[-w/2+.05,w/2-.05])rod(M.steel,.025,V(s,0,-.04),V(s,1+hh,-.04));b(M.gwhite,-w/2,w/2,1,1+hh,-.03,0);sign(w-.06,hh-.06,t,bg,fg,0,1+hh/2,.012)});
  stand(47.5,-101.5,.1,2.3,.5,'등하교 시 학부모 차량 출입금지','#ffffff','#c8202c',10.8);stand(49.9,-103.2,.1,1.7,.5,'운동장 개방 안내','#ffffff','#26323c');
  for(const[x,z,k]of[[47,-87,1.3],[47.9,-81.5,1.2],[48.9,-76,1.15],[53,-70,.9],[66,-65.5,.9],[91,-66.5,1.25],[50,-105.6,1.15],[54.2,-105.5,.95],[59.2,-105.6,.95],[64,-105.5,.9],[68.7,-105.5,.9],[82.8,-105.2,.9],[87.5,-105,.85],[97.5,-105,.8],[101.6,-105,.85],[106.4,-105,.85],[111.5,-105,.85],[116,-105,.85]])at(x,h(x,z)-.1,z,x,()=>pollard(0,0,k))}
 // 분리수거장: 사진에서 잰 방향과 거리로 자리를 잡았다. 옹벽을 따라 품목 표지와 봉투 걸이대 → 서쪽을 보는 수거함, 그 앞 남쪽에 창고
 M.yard=conc('#66625c',.06,6,6);const gardenY=x=>3.02+(x-51.8)*.068,GL=x=>[x,gardenY(x),-16.6-(x-51.8)*.249];
 // 마당 서쪽 끝은 길 가장자리를 그대로 따라가 틈이 없다
 {const row=v=>{const z=-30+13.6*v,mid=(a,c)=>a.map((q,k)=>q+(c[k]-q)*v);return[[48.35+(z+29)*.118,eY(z)+.014,z],mid([52,4.4,-28.7],[52,gardenY(52)+.02,-16.5]),mid([60,4.38,-26.9],[60,gardenY(60),-18.6]),mid([70,4.3,-24.5],[69,gardenY(69),-20.9])]};for(let i=0;i<8;i++){const p=row(i/8),q=row((i+1)/8);bank(p.slice(0,2),q.slice(0,2),M.road);bank(p.slice(1),q.slice(1),M.yard)}}
 bank([[69.6,4.3,-25],[92.9,2.5,-19.1]],[[69,gardenY(69),-20.8],[92.5,2.2,-17.2]],M.lawn);bank([52,56,60,65,69].map(GL),[52,56,60,65,69].map(x=>[x,G+.11-(x-52)*.007,-15.5]),M.lawn);bank([GL(69),[96,2.24,-16.8]],[[69,G-.01,-15.5],[96,2.22,-15.5]],M.lawn);
  at(49.5,0,-29.6,-.2323,()=>{const y=4.42;
   [['병류','#1f9d55'],['플라스틱','#2446b8'],['캔류','#f0a81c'],['일반쓰레기','#dc4a1e']].forEach(([t,c],i)=>sign(.74,.36,t,c,'#fff',10.3+i*.98,6.15,.36,0,.56,'#fff'));
   b(M.gran,9.7,15.7,3.6,y,.22,1.6);b(M.gran,13.6,15.7,3.6,y,1.6,3.5);
   const bag=(x,c,o)=>{O.position.set(x,y+.5,.72);O.rotation.set(0,x*3,0);O.scale.set(.27,.5,.27);put(new T.SphereGeometry(1,12,9),std(c,.35,0,{transparent:true,opacity:o}));b(M.gwhite,x-.25,x+.25,y+1.06,y+1.22,.98,1)};
   for(const x of[10.62,12.9])for(const z of[.45,.98])rod(M.steel,.022,V(x,y,z),V(x,y+1.15,z));for(const h of[.1,1.05])for(const z of[.45,.98])rod(M.steel,.02,V(10.62,y+h,z),V(12.9,y+h,z));[['#eef2f4',.55],['#e6ecef',.55],['#f27a1a',.9],['#f27a1a',.9]].forEach(([c,o],i)=>bag(10.92+i*.56,c,o));
   O.position.set(10.15,y+.24,.75);O.rotation.set(0,0,0);O.scale.set(.27,.48,.27);put(new T.CylinderGeometry(1,.8,1,18),std('#8f3a26',.7));O.position.set(13.3,y+.45,.75);O.scale.set(.27,.9,.27);put(new T.CylinderGeometry(1,.85,1,18),std('#2f6fb0',.6));
   rod(M.pipe,.07,V(13.45,y+1.5,.3),V(14.1,y+1.5,.6));rod(M.pipe,.07,V(13.45,y+1.5,.3),V(13.45,y+1.8,.25));
   // 파란 지붕 수거함: 문이 서쪽(길 쪽)을 본다
   at(15.6,0,0,-PI/2,()=>{const s=y,cr=std('#d9d4b4',.7),gr=std('#2f9a48',.5),a=.45,e=3.25;b(cr,a,e,3.6,s+2.5,-5.8,-2.4);b(cr,a,a+.12,s,s+2.5,-2.4,0);b(cr,e-.12,e,s,s+2.5,-2.4,0);b(cr,a,e,s+2.08,s+2.5,-.12,0);b(M.dark,a+.12,e-.12,s+.01,s+2.08,-2.4,-2.36);b(M.gran,a,e,3.6,s+.01,-2.4,0);b(M.capB,.2,3.42,s+2.5,s+2.68,-6,.35);
    const x0=a+.1,x1=e-.1,xm=(x0+x1)/2,z=.06;for(const x of[x0,xm,x1])rod(gr,.04,V(x,s,z),V(x,s+1.75,z));for(const h of[.1,.95,1.75])rod(gr,.03,V(x0,s+h,z),V(x1,s+h,z));for(let x=x0+.08;x<x1;x+=.1)rod(gr,.007,V(x,s+.1,z),V(x,s+.95,z));for(let h=.2;h<.95;h+=.1)rod(gr,.007,V(x0,s+h,z),V(x1,s+h,z));
    sign(1.3,.72,'중학교 배출시간 안내','#3f7fd0','#fff',(x0+xm)/2,s+1.35,z+.05,0,.15,'#2f9a48');sign(1.3,.72,'고등학교 배출시간 안내','#f3d32c','#22303c',(xm+x1)/2,s+1.35,z+.05,0,.15,'#2f9a48')})});
  // 창고: 벽돌담과 나란히 동서로 길고, 남쪽이 높은 지붕
  at(58.43,0,-19.355,.227,()=>{const w=panel('#c9ccd2','rgba(105,112,122,.75)',2,2,2.4,2.6,3),br=std('#9a4f26',.6),W=5.4,D=2.5,f=3,g=3.5,T0=6.55,T1=6.1,Y=z=>T0+(T1-T0)*(-z/D);b(w,0,W,f,T0-.04,-.06,0);b(w,0,.05,f,T1,-D,0);b(w,W-.05,W,f,T1,-D,0);for(const x of[W/3,W*2/3])b(M.steel,x-.05,x+.05,f,T1,-D,-D+.1);b(M.steel,0,W,T1-.12,T1,-D,-D+.08);bank([[0,T0,0],[W,T0,0]],[[0,T1-.02,0],[W,T1-.02,0]],w);for(const x of[0,W-.03]){at(x,0,0,-PI/2,()=>poly([[-D,T1-.02],[0,T1-.02],[0,T0]],.03,w,0,0,-.03))}
   for(const x of[0,W*.55,W])b(br,x-.1,x+.1,f,g+1.75,.02,.2),b(M.steel,x-.07,x+.07,g+1.75,T0,.04,.18);for(const x of[W*.25,W*.8])b(M.steel,x-.03,x+.03,f,T0,-.01,.03);b(M.steel,0,W,g+1.35,g+1.4,-.01,.03);for(const z of[-D,0])b(M.steel,-.04,.02,f,Y(z),z-.04,z+.04);b(M.steel,-.03,0,g+1.45,g+1.5,-D,0);
   for(const[k,h]of[[-.42,.02],[-.3,.12],[-.36,.24]])rod(br,.05,V(k,Y(-D-.3)+h,-D-.3),V(k,Y(.5)+h,.5));for(let x=.2;x<=W+.1;x+=.7)rod(br,.045,V(x,Y(-D-.08)+.06,-D-.08),V(x,Y(.5)+.06,.5));bank([[-.5,Y(-D-.15)+.3,-D-.15],[W+.25,Y(-D-.15)+.3,-D-.15]],[[-.5,Y(.55)+.3,.55],[W+.25,Y(.55)+.3,.55]],M.metal);b(M.metal,-.5,W+.25,Y(.55)+.12,Y(.55)+.3,.53,.57)});
  // 전봇대와 등: 창고 서쪽 벽 바로 앞
  {const x=57.43,z=-20.18;rod(M.block,.16,V(x,3,z),V(x,12.5,z));for(let k=0;k<9;k++)rod(M.steel,.014,V(x-.2,7.6+k*.5,z),V(x+.2,7.6+k*.5,z));rod(M.steel,.03,V(x,9.2,z),V(x-.6,9.6,z+.1));rod(M.steel,.03,V(x-.6,9.6,z+.1),V(x-.85,9.3,z+.15));O.position.set(x-.85,8.95,z+.15);O.rotation.set(0,0,0);O.scale.setScalar(.27);put(KNOB,M.lamp);O.position.set(x-.85,9.15,z+.15);O.scale.set(.38,.09,.38);put(CYL,M.dark)}
  bonsai(58,-14.2,1.2,2.6,.6);
  // 볼록거울(북서쪽을 본다), 제설함, 고깔 두 개
  {const x=52.5,z=-18,y=3.15;rod(M.steel,.05,V(x,y-.2,z),V(x,y+2.75,z));at(x-.06,y+2.1,z-.06,-1.9,()=>{const face=new T.SphereGeometry(.95,28,12,0,PI*2,0,.55);face.rotateX(PI/2);face.translate(0,0,-.78);mesh(face,std('#dfe9f0',.04,1,{envMapIntensity:1.6})).castShadow=false;mesh(new T.TorusGeometry(.5,.035,8,32),M.pole);mesh(new T.CylinderGeometry(.55,.55,.24,24,1,true,PI*.55,PI*.9).rotateX(PI/2),Object.assign(M.pole.clone(),{side:T.DoubleSide}),0,0,.1)})}
  at(54.9,gardenY(54.9)+.12,-18.6,.23,()=>{const p=std('#d99f86',.6);poly([[-.38,0],[.38,0],[.48,.75],[-.48,.75]],.75,p,0,0,-.37);b(p,-.53,.53,.75,.83,-.43,.43);const g=new T.CylinderGeometry(.42,.42,1.02,20,1,false,0,PI);g.rotateZ(PI/2);g.scale(1,.75,1);mesh(g,p,0,.83,0)});
  for(const[x,z]of[[52.4,-27.6],[51.4,-19.6]])at(x,4.36+(-29-z)*.113,z,0,()=>{const r=std('#e2483a',.55);b(r,-.26,.26,0,.06,-.26,.26);[[.2,.17,.24,r],[.17,.135,.2,M.gwhite],[.135,.11,.14,r],[.11,.075,.2,M.gwhite],[.075,.04,.2,r]].reduce((h,[a,c,l,m])=>{mesh(new T.CylinderGeometry(c,a,l,18),m,0,h+l/2,0);return h+l},.06)})}
// 동쪽 담장과 바깥
{const post=(x,y,z)=>{b(M.gbrick,x-.32,x+.32,y-.4,y+1.65,z-.32,z+.32);b(M.gray,x-.36,x+.36,y+1.65,y+1.73,z-.36,z+.36)},P=[[51.8,-16.6]];for(let z=-13.8;z<=91;z+=2.8)P.push([51.9-Math.max(0,z-86)*.12,z]);P.push([50.2,92.1]);const run=(P,yy,join)=>P.forEach(([x,z],i)=>{const y=yy(x,z),n=P[i+1];if(i||!join)post(x,y,z);if(!n)return;const Y=yy(...n);bank([[x-.14,y+.55,z],[n[0]-.14,Y+.55,n[1]]],[[x-.14,y-.5,z],[n[0]-.14,Y-.5,n[1]]],M.gbrick);bank([[x-.14,y+.55,z],[n[0]-.14,Y+.55,n[1]]],[[x+.14,y+.55,z],[n[0]+.14,Y+.55,n[1]]],M.gray);for(let k=1;k<10;k++){const t=.1+k*.08,q=[x+(n[0]-x)*t,y+(Y-y)*t,z+(n[1]-z)*t];rod(M.pipe,.032,V(q[0],q[1]+.55,q[2]),V(q[0],q[1]+1.45,q[2]))}for(const h of[.75,1.3])rod(M.pipe,.02,V(x,y+h,z),V(n[0],Y+h,n[1]))});run(P,(x,z)=>Math.max(0,eY(z)));run([0,2.85,5.7,8.55,11.4,14.25,17.1].map(t=>[51.8+t*.97,-16.6-t*.2415]),x=>3.02+(x-51.8)*.068,1);
 bank([[52,G+.1,-17],[52,2,8],[52,1.4,21],[52,-.14,34]],[[96,G-.4,-17],[96,1.4,8],[96,.8,21],[96,-.14,34]],M.lawn);for(const z of[-12,-5,3,11,18])bonsai(54.4,z,1.15,eY(z)-.1,.5);
 for(let i=0;i<(phone?24:70);i++){const x=R(53.6,84),z=R(24,88);twig(V(x,0,z),V(R(-.2,.2),1,R(-.2,.2)).normalize(),R(1,1.6),.08,phone?3:4)}}
/* 교문 앞 큰길(사진 6장): 횡단보도 신호등, 긴 차양 정류장, 길가 기둥과 표지 */
{const ry=x=>-Math.atan(Sr(x)),on=(x,d,fn,h=0)=>{const[X,y,z]=rp(x,d,h);at(X,y,z,ry(x),fn)},OR=M.orw=std('#b5592b',.6),BK=M.ironb=std('#2b3236',.55,.3),sig=(c,e)=>std(c,.4,0,{emissive:c,emissiveIntensity:e});
 M.sgR=sig('#ff3a2c',1.5);M.sgY=sig('#4a3c12',.1);M.sgG=sig('#123a2a',.1);
 // 신호등 머리: 앞면이 +z. 세로 또는 가로로 세 알, 보행자용은 두 칸
 const head=(x,y,z,r,flat)=>at(x,y,z,r,()=>{b(M.black,...(flat?[-.56,.56,-.19,.19]:[-.19,.19,-.56,.56]),-.12,.06);[M.sgR,M.sgY,M.sgG].forEach((m,i)=>{const o=(i-1)*.36,u=flat?o:0,v=flat?0:-o;rod(m,.13,V(u,v,.05),V(u,v,.08));b(M.black,u-.16,u+.16,v+.13,v+.16,.06,.3)})});
 const ped=(x,y,z,r)=>at(x,y,z,r,()=>{b(M.black,-.19,.19,-.56,.56,-.12,.06);[0,1,2].forEach(i=>{const v=.36-i*.36;b(M.black,-.17,.17,v+.14,v+.17,.06,.3);for(const s of[-.17,.15])b(M.black,s,s+.02,v-.02,v+.17,.06,.24)});const m=label(.3,.32,150,160,(g,w,h)=>{g.fillStyle='#0b0d0e';g.fillRect(0,0,w,h);g.fillStyle='#ff4a38';g.beginPath();g.arc(75,28,15,0,7);g.fill();g.fillRect(57,48,36,52);g.fillRect(58,98,14,48);g.fillRect(78,98,14,48)});m.position.set(0,.36,.07);m.applyMatrix4(F)});
 // 전봇대 밑동의 노랑·검정 사선 띠
 const band=tex(canvas(256,256,g=>{g.fillStyle='#f2c21c';g.fillRect(0,0,256,256);g.fillStyle='#1c1c1b';for(let i=-2;i<3;i++){g.beginPath();g.moveTo(i*128,256);g.lineTo(i*128+64,256);g.lineTo(i*128+320,0);g.lineTo(i*128+256,0);g.fill()}})),wrapM=std(0xffffff,.6,0,{map:band}),util=(x,y,z,h)=>{rod(M.gray,.17,V(x,y-.1,z),V(x,y+h,z));const m=mesh(new T.CylinderGeometry(.19,.19,1.5,18,1,true),wrapM,x,y+1.45,z);return m};
 // 길 건너 보도(벽돌): 서쪽 끝은 샛길 모퉁이를 따라 둥글게 낮아지고, 동쪽은 횡단보도를 지나 좁아진다
 {const O3=[[-51.6,-.12],[-51.5,-.9],[-51.1,-1.7],[-50.5,-2.4],[-49.7,-2.95],[-48.7,-3.3],[-47.5,-3.5],[-47.2,-5.75],[-44,-5.8],[-41,-5.75],[-40.7,-3.5],...rng(-39,-26,2).map(x=>[x,-3.45]),[-24,-3.4],[-22,-3.1],[-20,-2.6],[-18,-1.8],[-16,-.9],[-14.5,-.14]],hh=x=>.04+.09*Math.min(1,Math.max(0,(x+51.6)/2.6),Math.max(0,(-14.5-x)/2)),bk=O3.map(([x,d])=>rp(x,d,hh(x))),fr=O3.map(([x])=>rp(x,-.02,hh(x)));
  M.walkb=brick(27,42,63,'#a58c74',2.6,2.8,12,28,{roughness:.75});bank(fr,bk,M.walkb);ribbon(fr.map(([x,y,z])=>[x,y+.008,z]),.2,M.gran,M.gran);ribbon(bk.map(([x,y,z])=>[x,y+.006,z]),.14,M.gran,M.gran)}
 // 샛길(거북미길): 위성사진의 선. 큰길에서 남동쪽으로 갈라진다
 ribbon([[-57.4,.013,168.6],[-54,.014,171],[-50,.015,173.4],[-45,.016,176],[-38,.017,179],[-28,.018,183],[-8,.02,191],[30,.02,206]],3.6,M.road);bank([rp(-60.5,.3,.012),[-58.2,.013,173.6],[-55.6,.013,173.5],[-53,.014,174.2],[-49,.014,175.6]],[rp(-51.3,.3,.012),rp(-51.3,-.6,.012),[-50.5,.013,170.1],[-49.6,.013,171.2],[-47.5,.014,172.7]],M.road);
 lane(.5,4.2,M.redp,.022,-25.1,-23.6);
 // 횡단보도 북쪽 끝: 차도를 잇고, 기둥이 선 자리는 흙
 lane(8.6,12.8,M.road,.014,-22.9,-17);lane(11.05,13,M.soil2,.016,-42,-22.9);lane(9.4,11.1,M.soil2,.017,-23.5,-22.4);
 // 긴 차양: 둥근 지붕, 안쪽 주황 기둥, 길 쪽 은색 기둥, 서쪽 끝은 주황 살
 const A0=-46.8,A1=-24.6,PR=[...Array(9)].map((_,i)=>{const t=i/8;return[-.1-3.5*t,2.9+.38*Math.sin(PI*(.12+.88*t))-.12*t]}),X=rng(A0,A1,2);M.cano=std('#d3d8d6',.4,.1,{side:T.DoubleSide});
 const P9=(f,h=0)=>PR.map(([d,y])=>V(...rp(f,d,y+h)));for(let i=0;i<8;i++)bank(X.map(x=>rp(x,PR[i][0],PR[i][1]+.05)),X.map(x=>rp(x,PR[i+1][0],PR[i+1][1]+.05)),M.cano);
 const arch=(x,m,r,h=0)=>{const q=P9(x,h);for(let i=1;i<q.length;i++)rod(m,r,q[i-1],q[i])};X.forEach(x=>arch(x,M.trim,.04));for(const q of[PR[0],PR[4],PR[8]])for(let i=1;i<X.length;i++)rod(M.trim,.055,V(...rp(X[i-1],...q)),V(...rp(X[i],...q)));
 // 양 끝의 주황 살
 for(const[a,e]of[[A0-1.15,A0],[A1,A1+1.15]])for(const[d,h]of PR){const p=V(...rp(a,d,h)),q=V(...rp(e,d,h));rod(OR,.045,p,q)}arch(A0-1.15,OR,.05);arch(A1+1.15,OR,.05);
 const N8=8;for(let i=0;i<N8;i++){const x=A0+.2+(A1-A0-.4)*i/(N8-1),a=rp(x,-3.05),t=rp(x,-1.3,3.18);rod(OR,.095,V(a[0],a[1]+.45,a[2]),V(a[0],a[1]+2.95,a[2]));rod(M.steel,.12,V(a[0],a[1]+.1,a[2]),V(a[0],a[1]+.45,a[2]));rod(M.steel,.04,V(a[0],a[1]+2.5,a[2]),V(...t));if(i<N8-1&&i!=0){const f=rp(x+1.55,-.45);rod(M.steel,.045,V(f[0],f[1]+.12,f[2]),V(f[0],f[1]+3.02,f[2]))}}
 // 보도 난간: 길 쪽으로 휜 검은 기둥과 은색 가로대 넷
 {const P=rng(-41.3,-24.6,2);P.forEach((x,i)=>{on(x,-.35,()=>{for(const[y0,y1,z0,z1]of[[.1,.45,0,.03],[.43,.8,.03,0],[.78,1.1,0,-.1]])poly([[z0-.07,y0],[z0+.07,y0],[z1+.07,y1],[z1-.07,y1]],.09,BK,-.045,0,0,true)});const q=P[i+1];if(q!=null)for(const[h,o]of[[.35,.02],[.58,.03],[.81,0],[1.06,-.08]])rod(h>1?BK:M.steel,h>1?.035:.03,V(...rp(x,-.35-o,h)),V(...rp(q,-.35-o,h)))})}
 // 정류장 부스: 차양의 주황 기둥 줄 바로 뒤에 붙어 선다. 초록 머리판, 유리벽, 주황 기둥, 안쪽 긴 의자와 노선 안내판
 on(-44.1,-4.62,()=>{const gr=M.busg=std('#2f8d76',.5),gl=M.busgl=std('#9fd0c4',.08,.1,{transparent:true,opacity:.38,depthWrite:false});b(gr,-2.1,2.1,2.05,2.4,-.85,.85);for(const x of[-2,2])for(const z of[-.75,.75])b(OR,x-.09,x+.09,0,2.05,z-.09,z+.09);b(gl,-1.95,1.95,.25,2.05,.76,.79);for(const x of[-2,2])b(gl,x-.015,x+.015,.25,2.05,-.66,.66);for(const[p,q]of[[-1.9,-.85],[.85,1.9]]){b(gl,p,q,.25,2.05,-.79,-.76);b(M.alu,p,q,.18,.25,-.8,-.74)}for(const x of[-.85,.85])b(M.alu,x-.03,x+.03,0,2.05,-.8,-.74);
  b(M.dark,-1.3,1.3,.42,.48,.2,.6);for(const x of[-1,1])b(M.dark,x-.05,x+.05,0,.42,.3,.5);
  const m=label(4.1,.33,1640,132,(g,w,h)=>{g.fillStyle='#2f8d76';g.fillRect(0,0,w,h);g.fillStyle='#8c3b31';g.fillRect(0,0,330,h);g.fillStyle='#fff';g.textBaseline='middle';g.textAlign='center';g.font=`700 52px ${FN}`;g.fillText('BUS STOP',165,70);g.font=`700 64px ${FN}`;g.fillText('중흥리',520,70);g.font=`700 84px ${FN}`;g.fillText('송악중·고',960,70);g.font=`700 64px ${FN}`;g.fillText('기지시리',1430,70);g.fillStyle='#e0a13a';for(const[x,s]of[[690,-1],[1220,1]]){g.beginPath();g.moveTo(x+s*24,68);g.lineTo(x-s*16,44);g.lineTo(x-s*16,92);g.fill()}});m.position.set(0,2.225,-.86);m.rotation.y=PI;m.applyMatrix4(F);
  const n=label(.95,1.15,380,460,(g,w,h)=>{g.fillStyle='#eef0ec';g.fillRect(0,0,w,h);g.fillStyle='#2f6f8f';g.fillRect(0,0,w,52);g.fillStyle='#fff';g.font=`700 30px ${FN}`;g.textAlign='center';g.fillText('버스 노선 안내',w/2,37);g.strokeStyle='#8a9692';g.lineWidth=3;for(let i=0;i<6;i++){g.beginPath();g.moveTo(40,120+i*52);g.bezierCurveTo(140,80+i*52,240,160+i*50,340,110+i*54);g.stroke()}});n.position.set(0,1.35,.73);n.rotation.y=PI;n.applyMatrix4(F)},.13);
 // 횡단보도 남쪽: 보행자 신호
 {const[x,y,z]=rp(-20.4,-1,.12),e=ry(-20.4)+PI;rod(M.steel,.1,V(x,y,z),V(x,y+3.9,z));ped(x+Math.sin(e)*.24,y+2.95,z+Math.cos(e)*.24,e)}
 // 횡단보도 북쪽: 신호등과 횡단보도 표지를 단 전봇대
 {const[x,y,z]=rp(-22.95,9.95),r=ry(-23);rod(M.steel,.1,V(x,y,z),V(x,y+3.9,z));ped(x+Math.sin(r)*.24,y+2.95,z+Math.cos(r)*.24,r);const[u,h,w]=rp(-23,10.75);util(u,h,w,8.6);const e=r+PI/2;
  const m=label(.95,.95,420,420,(g)=>{g.clearRect(0,0,420,420);const tri=(k,c)=>{g.fillStyle=g.strokeStyle=c;g.lineJoin='round';g.lineWidth=40;g.beginPath();g.moveTo(210,50+k*1.5);g.lineTo(375-k,330);g.lineTo(375-k,385-k*.6);g.lineTo(45+k,385-k*.6);g.lineTo(45+k,330);g.closePath();g.stroke();g.fill()};tri(0,'#f3f4f2');tri(14,'#1b49a6');g.fillStyle=g.strokeStyle='#fff';g.beginPath();g.arc(214,112,17,0,7);g.fill();g.lineCap='round';g.lineWidth=24;g.beginPath();g.moveTo(212,142);g.lineTo(206,205);g.stroke();g.lineWidth=15;for(const[a,c,d,e,f,h]of[[206,205,190,250,168,290],[206,205,236,245,250,290],[212,150,180,180,160,200],[212,150,240,180,256,196]]){g.beginPath();g.moveTo(a,c);g.lineTo(d,e);g.lineTo(f,h);g.stroke()}for(let i=0;i<4;i++){g.beginPath();g.moveTo(96+i*62,318);g.lineTo(130+i*58,318);g.lineTo(140+i*48,284);g.lineTo(114+i*52,284);g.fill()}g.font=`700 50px ${FN}`;g.textAlign='center';g.fillText('횡단보도',210,378)},{transparent:true,alphaTest:.5,side:T.DoubleSide});m.position.set(u+Math.sin(e)*.24,h+2.95,w+Math.cos(e)*.24);m.rotation.y=e}
 // 교문 정면: 가로 신호등이 달린 긴 팔, 가로등, 제어함
 {const[x,y,z]=rp(-13.3,-.9),H=6.4;rod(M.steel,.13,V(x,y,z),V(x,y+H,z));const ex=x+4.2,ez=z-2.4;rod(M.steel,.065,V(x,y+5.35,z),V(ex-.56,y+5.5,ez+.02));head(ex,y+5.5,ez,PI+.1,1);rod(M.steel,.04,V(x,y+6,z),V(x-1.5,y+6.55,z+.3));b(M.lamp,x-2.1,x-1.4,y+6.5,y+6.62,z+.18,z+.44);b(M.steel,x-2.2,x-1.5,y,y+1.55,z+.5,z+1)}
 // 가운데 노란 선의 탄력봉
 for(const x of[-27,-31,-35,-39]){const[X,y,z]=rp(x,4.36);rod(M.pole,.05,V(X,y,z),V(X,y+.75,z));for(const h of[.42,.58])rod(M.trim,.053,V(X,y+h,z),V(X,y+h+.07,z))}
 // 정류장 서쪽 끝: 길 이름과 송암공원 표지를 단 전봇대, 큰 돌
 {const[x,y,z]=rp(-49.3,-2.35,.1),r=ry(-49);util(x,y,z,10.5);for(const h of[8.9,9.8])rod(M.dark,.06,V(x-.5,y+h,z+.85),V(x+.5,y+h,z-.85));for(const s of[-1,1])rod(M.gray,.24,V(x+s*.42,y+7.7,z),V(x+s*.42,y+8.5,z));
  at(x,y,z,r,()=>{for(const[w,h,t,c,X,Y]of[[1.25,.42,'거북미길','#1f4fae',.85,5.35],[1.7,.52,'송암공원 500m →','#6d4526',1.1,4.75],[1.5,.44,'160  송악로  156','#1f4fae',-1,3.5]]){rod(M.steel,.03,V(0,Y+h/2+.08,0),V(X+Math.sign(X)*w/2,Y+h/2+.08,0));for(const[q,o]of[[PI,-.03],[0,.03]]){const m=label(w,h,Math.round(256*w/h),256,paintText(q==0?t:t.replace(/(.*) →/,'← $1'),c,'#fff',.5,'#fff'));m.position.set(X,Y,o);m.rotation.y=q;m.applyMatrix4(F)}}});
  // 큰 자연석과 마른 풀
  M.brock=conc('#9a9384',.16,2,2);const g=new T.SphereGeometry(1,36,24),p=g.attributes.position;for(let i=0;i<p.count;i++){const a=p.getX(i),c=p.getY(i),e=p.getZ(i),f=1+.1*Math.sin(a*3.1+c*2)+.07*Math.sin(e*5+a*2)+.035*Math.sin(c*11+a*7);p.setXYZ(i,a*1.3*f,(c>0?c**1.3:c)*.78*f,e*.72*f)}g.computeVertexNormals();const k=rp(-50.9,-3.15,.12),K=mesh(g,M.brock,...k);K.rotation.y=r;for(let i=0;i<5;i++)blob(mBush,k[0]+R(-1.3,1.3),.14,k[2]+R(.3,.8),.35,.16,.25,14,.22)}}
/* 본관 앞마당(사진 9장): 주차칸, 현관 계단과 양옆 비탈, 낙토건설탑, 교훈석 */
{const y=G+.03,ln2=(x0,z0,x1,z1)=>b(M.line,Math.min(x0,x1)-.06,Math.max(x0,x1)+.06,y-.015,y,Math.min(z0,z1)-.06,Math.max(z0,z1)+.06);
 // 스탠드 쪽은 계단을 사이에 두고 9칸과 3칸, 건물 쪽은 건물과 나란히 3칸, 경비실 앞 2칸, 건물과 경비실 사이 1칸(사용자가 화면에 그린 자리)
 const box=(x0,x1,z0,z1,nx=1,nz=1)=>{for(let i=0;i<=nx;i++){const x=x0+(x1-x0)*i/nx;ln2(x,z0,x,z1)}for(let i=0;i<=nz;i++){const z=z0+(z1-z0)*i/nz;ln2(x0,z,x1,z)}};
 box(8.95,29.2,-6.5,-2.1,9);box(33.5,40.55,-6.5,-2.1,3);box(38.2,42.7,-15.2,-10.8,1,2);box(32.05,34.45,-17.9,-13.4);box(11.2,25.3,-15.95,-13.65,3);
 // 서쪽 끝: 스탠드 쪽 6칸, 건물 쪽 3칸
 box(-31.6,-18.1,-6.5,-2.1,6);box(-31.4,-17.3,-15.95,-13.65,3);
 // 현관: 가운데 계단, 양옆 검은 돌담과 기둥, 건물을 따라 좌우로 펼쳐 내려가는 돌 비탈
 TAG='main';M.dgr=conc('#4b4e52',.1,3,3);const X0=-7.5,X1=3.7,P=G+.6;b(M.gran,X0-.7,X1+.7,G-.1,P,-16.5,-9.3);for(let i=0;i<4;i++)b(M.gran,X0,X1,G-.1,P-(i+1)*.12,-9.3,-9.3+(i+1)*.32);
 for(const[a,e]of[[X0-.7,X0],[X1,X1+.7]]){poly([[-10.6,-.1],[-10.6,1.4],[-9.5,1.4],[-7.8,.75],[-7.8,-.1]],e-a,M.dgr,e,G,0,true);b(M.dgr,a,e,P,G+3.76,-10.7,-9.75);rod(M.steel,.05,V(a<-5?a-.07:e+.07,P,-10),V(a<-5?a-.07:e+.07,G+3.7,-10));b(M.gray,Math.min(a-.1,a),Math.max(e+.1,e),G+3.55,G+3.75,-10.1,-9.9)}
 for(const s of[-1,1]){const ex=s<0?X0-.7:X1+.7,A=[[0,-16.45],[0,-14.4],[0,-12.4],[0,-10.7]],B=[[4.6,-16.45],[4.5,-14],[4,-11.4],[2.3,-9.1]],row=t=>A.map(([d,z],i)=>[ex+s*(d+(B[i][0]-d)*t),P+.005-(.585)*t,z+(B[i][1]-z)*t]);
  for(let k=0;k<5;k++){const a=row(k/5),c=row((k+1)/5);bank(a,c,M.gran)}const S=[0,.25,.5,.75,1].map(t=>row(t)[3]);bank(S,S.map(([x,,z])=>[x,G-.05,z]),M.gran);const E=row(1);for(let i=1;i<4;i++)rod(M.pale,.05,V(...E[i-1]),V(...E[i]));
  blob(mRed,ex+s*.75,G+.45,-8.75,.75,.45,.6,150,.3);b(M.soil,ex+(s<0?-1.5:0),ex+(s<0?0:1.5),G-.05,G+.03,-9.3,-8.1)}
 TAG='';
 // 낙토건설탑: 자갈을 갈아 낸 돌을 단으로 쌓고, 위에 주황 봉오리
 const SER="'Nanum Myeongjo','Noto Serif KR','Noto Serif CJK KR',Batang,Gungsuh,serif",terr=(c,d)=>world(std(0xffffff,.95,0,{map:tex(canvas(512,512,g=>{g.fillStyle=c;g.fillRect(0,0,512,512);for(let i=0;i<5200;i++){g.fillStyle=R()<.4?'rgba(52,54,52,.8)':R()<.6?'rgba(236,230,212,.85)':'rgba(150,140,118,.8)';const q=R(1.2,4.6);g.beginPath();g.ellipse(R(0,512),R(0,512),q,q*R(.5,.9),R(0,3),0,7);g.fill()}for(let i=0;i<26;i++){const x=R(0,512),h=R(80,300),q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,`rgba(30,28,22,${d})`);q.addColorStop(1,'rgba(30,28,22,0)');g.fillStyle=q;g.fillRect(x,0,R(10,50),h)}}))}),1.5,1.5);
 M.ter1=terr('#a39a84',.12);M.ter2=terr('#948c78',.26);const tx=1.05,tz=-2.75,bx=(m,w,y0,y1)=>b(m,tx-w/2,tx+w/2,G+y0,G+y1,tz-w/2,tz+w/2);
 bx(M.ter2,2.1,0,.2);bx(M.ter2,1.7,.2,.45);bx(M.ter2,1.34,.45,1.07);for(let i=0;i<5;i++){bx(M.ter1,1.28,1.07+i*.42,1.07+(i+1)*.42-.02);bx(M.ter2,1.05,3.17+i*.4,3.17+(i+1)*.4-.02)}bx(M.dark,1.24,1.05,3.17);bx(M.dark,1.01,3.15,5.15);
 rod(M.ter1,.2,V(tx,G+5.1,tz),V(tx,G+5.52,tz));{const g=new T.SphereGeometry(.3,32,20),p=g.attributes.position;for(let i=0;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i)),h=p.getY(i)/.3,f=1+.07*Math.cos(a*6)*(1-Math.max(0,-h)*.8);p.setXYZ(i,p.getX(i)*f,p.getY(i)*(h>.7?.86:1),p.getZ(i)*f)}g.computeVertexNormals();M.bud=std('#cf5f45',.75);mesh(g,M.bud,tx,G+5.75,tz)}
 // 새긴 글씨: 아래쪽에 밝은 테를 두어 파인 듯 보이게 한다
 const cut2=(g,t,x,y,s=1)=>{g.fillStyle='rgba(255,255,245,.38)';g.fillText(t,x+s,y+s*1.2);g.fillStyle=g.ink;g.fillText(t,x,y)};
 const plate=(w,h,cw,draw,dx,yy,dz,ry=0)=>{const m=label(w,h,cw,Math.round(cw*h/w),draw);m.position.set(tx+dx,G+yy,tz+dz);m.rotation.y=ry;return m};
 plate(.22,1.55,160,(g,w,h)=>{g.fillStyle='#e6e6df';g.fillRect(0,0,w,h);for(let i=0;i<260;i++){g.fillStyle='rgba(120,120,112,.22)';g.fillRect(R(0,w),R(0,h),R(1,9),R(1,5))}g.ink='#3a3f45';g.font=`900 ${w*.9}px ${SER}`;g.textAlign='center';g.textBaseline='middle';[...'樂土建設塔'].forEach((c,i)=>cut2(g,c,w/2,h*(.105+i*.2),2))},0,4.22,.535);
 // 세로로, 오른쪽 줄부터 읽는다. [칸 시작, 글]
 const song=[[1,'낙토건설의 노래'],[0,'예서 내 살과 뼈 받고 자랐다'],[2,'내 조국 내 고장에 은혜를 갚자'],[0,'성실한 땀의 값은 헛되지 아니하다'],[2,'빛나는 내일이 증언하리라'],null,[0,'의기와 정열은 우리의 생명'],[2,'온갖 고난 박차고 이겨 나가자'],[0,'오직 자유와 정의와 사랑 위에'],[2,'뭉치어 민주 낙토 이룩하리라'],[9,'노산 이은상 작사'],[9,'낙석 김성태 작곡'],[9,'원곡 김기승 씀']];
 plate(.66,1.24,960,(g,w,h)=>{g.fillStyle='#a3a59f';g.fillRect(0,0,w,h);for(let i=0;i<5000;i++){const v=R(120,205);g.fillStyle=`rgba(${v},${v},${v-6},.35)`;g.fillRect(R(0,w),R(0,h),R(1,4),R(1,4))}for(let i=0;i<14;i++){g.fillStyle='rgba(150,112,66,.1)';g.fillRect(R(0,w),R(0,h*.5),R(10,46),R(200,700))}g.ink='#17191b';g.font=`800 62px ${SER}`;g.textAlign='center';g.textBaseline='middle';const st2=h/21.5;song.forEach((q,i)=>{if(q)[...q[1]].forEach((c,j)=>c!=' '&&cut2(g,c,w*.945-i*w*.0735,st2*(1.2+q[0]+j*.97),2))})},0,2.12,.645);
 plate(.5,1.1,64,(g,w,h)=>{g.fillStyle='#a9aaa3';g.fillRect(0,0,w,h)},0,2.1,-.645,PI);
 // 교훈석: 남쪽 면은 교훈, 북쪽 면은 교가, 받침돌에는 기념 글
 {const ry=.1,sx=-11,sz=-2.5;M.slate=world(std(0xffffff,.78,.05,{map:tex(canvas(512,512,g=>{g.fillStyle='#8d9092';g.fillRect(0,0,512,512);for(let i=0;i<60;i++){g.fillStyle=`rgba(${R()<.5?'40,42,46':'150,152,150'},${R(.04,.12)})`;g.fillRect(0,R(0,512),512,R(2,18))}for(let i=0;i<9000;i++){const v=R()<.5?R(60,95):R(140,190);g.fillStyle=`rgba(${v},${v},${v},.5)`;g.fillRect(R(0,512),R(0,512),R(1,2.6),R(1,2.6))}}))}),1.6,1.6);
  const boulder=(pts,t,yc)=>{const cv2=new T.CatmullRomCurve3(pts.map(([x,y])=>V(x,y,0)),true).getPoints(240).map(p=>[Math.atan2(p.y,p.x),Math.hypot(p.x,p.y)]).sort((a,b)=>a[0]-b[0]),rho=a=>{let i=cv2.findIndex(q=>q[0]>=a);if(i<1)return cv2[i<0?cv2.length-1:0][1];const[p,r0]=cv2[i-1],[q,r1]=cv2[i];return r0+(r1-r0)*(a-p)/(q-p||1)},zz=(x,y)=>{const u=Math.min(1,Math.hypot(x,y)/rho(Math.atan2(y,x)));return t*Math.sqrt(Math.max(0,1-u**5))*(1+.035*Math.sin(x*2.1+y*1.3))},put3=(x,y,z)=>{const c=Math.cos(ry),s=Math.sin(ry);return[sx+x*c+z*s,G+yc+y,sz-x*s+z*c]};
   const na=56,nr=12,V3=[],ix=[];for(const f of[1,-1]){const o=V3.length/3;for(let i=0;i<=nr;i++){const u=i/nr,q=1-(1-u)**2.2;for(let j=0;j<=na;j++){const a=-PI+j/na*PI*2,l=rho(a)*q;V3.push(...put3(l*Math.cos(a),l*Math.sin(a),f*zz(l*Math.cos(a),l*Math.sin(a))))}}for(let i=0;i<nr;i++)for(let j=0;j<na;j++){const a=o+i*(na+1)+j,c=a+na+1;f>0?ix.push(a,c,a+1,a+1,c,c+1):ix.push(a,a+1,c,a+1,c+1,c)}}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(V3,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(V3.length/3*2),2));g.setIndex(ix);g.computeVertexNormals();mesh(g,M.slate);
   // 글씨 판을 돌의 굽은 면에 붙인다
   return(w,h,cx,cy,f,cw,draw)=>{const nx=24,ny=14,p=[],u=[],k=[];for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const x=(i/nx-.5)*w*f+cx,y=(.5-j/ny)*h+cy;p.push(...put3(x,y,f*(zz(x,y)+.012)));u.push(i/nx,1-j/ny);if(i<nx&&j<ny){const a=j*(nx+1)+i;k.push(a,a+nx+1,a+1,a+1,a+nx+1,a+nx+2)}}const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(p,3));q.setAttribute('uv',new T.Float32BufferAttribute(u,2));q.setIndex(k);q.computeVertexNormals();mesh(q,std(0xffffff,.9,0,{map:tex(canvas(cw,Math.round(cw*h/w),draw)),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3})).castShadow=false}};
  const base=boulder([[-1.28,-.6],[-1.3,-.2],[-1.12,.25],[-.8,.5],[0,.53],[.75,.52],[1.05,.28],[1.3,-.15],[1.32,-.6],[0,-.7]],.55,.48),top=boulder([[-1.72,.1],[-1.5,.52],[-.9,.7],[-.2,.84],[.5,1.02],[1.1,1],[1.52,.68],[1.74,.12],[1.6,-.38],[1.2,-.76],[.4,-.98],[-.5,-.95],[-1.2,-.7],[-1.6,-.28]],.52,1.9);
  top(2.3,1.62,0,-.03,1,1400,(g,w,h)=>{g.ink='#121416';g.textAlign='center';g.textBaseline='middle';g.font=`900 ${h*.19}px ${SER}`;cut2(g,'校',w*.4,h*.19,4);cut2(g,'訓',w*.62,h*.19,4);g.font=`900 ${h*.185}px ${SER}`;[['眞','實',.79],['勤','勉',.5],['強','韌',.21]].forEach(([a,c,x])=>{g.fillStyle='rgba(255,255,245,.38)';g.fillRect(w*x-w*.05+4,h*.4+5,w*.1,h*.03);g.fillStyle=g.ink;g.fillRect(w*x-w*.05,h*.395,w*.1,h*.03);g.beginPath();g.arc(w*x+w*.045,h*.465,h*.014,0,7);g.fill();cut2(g,a,w*x,h*.6,4);cut2(g,c,w*x,h*.82,4)})});
  top(2.5,1.36,0,-.02,-1,2048,(g,w,h)=>{g.ink='#101214';g.textAlign='center';g.textBaseline='middle';g.font=`700 ${h*.088}px ${FN}`;cut2(g,'교',w*.45,h*.07,2);cut2(g,'가',w*.53,h*.07,2);g.font=`700 ${h*.045}px ${FN}`;cut2(g,'이식상 작사',w*.84,h*.17,2);cut2(g,'나운영 작곡',w*.84,h*.225,2);g.textAlign='left';g.font=`800 ${h*.064}px ${FN}`;
   ['팔아산 정기서린 한나루 마을','문화의 발상지 여기가 그 곳','슬기와 끈기로 줄다리기하며','배우고 닦아가는 인동의 건아들'].forEach((t,i)=>cut2(g,t,w*.02,h*(.33+i*.095),2));['상록의 푸른꿈 의롭게 피고','후박의 짙은 향기 그윽히 퍼지','다같이 큰이상 이룩해갈제','내일의 주인공 여기에 자란다'].forEach((t,i)=>cut2(g,t,w*.54,h*(.33+i*.095),2));['조상의 높은 뜻 성실히 받드니','우리는 겨레의 꽃 나라의 기둥','나날이 새로워라 화랑의 후예','빛내자 우리학교 송악중학교'].forEach((t,i)=>cut2(g,t,w*.28,h*(.715+i*.075),2))});
  base(1.6,.5,0,.02,1,1200,(g,w,h)=>{g.ink='#121416';g.textAlign='center';g.textBaseline='middle';g.font=`700 ${h*.2}px ${FN}`;['개교60주년 기념','2010년 5월 25일','송악중학교총동문회'].forEach((t,i)=>cut2(g,t,w/2,h*(.18+i*.31),2))})}
 // 경비실: 서쪽 창 둘, 흰 띠, 은색 물받이
 {const fr2=std('#d9dbd8',.5,.2),gs=std('#5d6a70',.2,.4);at(37.6,0,0,-PI/2,()=>{b(M.gwhite,-23.1,-15.58,G+.98,G+1.1,0,.03);for(const[a,c]of[[-17.75,-16.6],[-19.75,-19.3]]){b(fr2,a,c,G+1.95,G+2.95,0,.04);b(gs,a+.06,c-.06,G+2.01,G+2.89,.04,.05);b(fr2,(a+c)/2-.03,(a+c)/2+.03,G+1.95,G+2.95,.04,.07);b(M.gwhite,a-.14,c+.14,G+2.95,G+3.1,0,.12);b(M.gwhite,a-.14,c+.14,G+1.8,G+1.95,0,.12)}
   for(const x of[-16.05,-22.9]){rod(M.steel,.05,V(x,G+.1,.09),V(x,G+3.7,.09));b(M.steel,x-.12,x+.12,G+3.6,G+3.85,.02,.22)}rod(M.gray,.08,V(-22.45,G,.12),V(-22.45,G+3.9,.12));rod(M.gray,.08,V(-22.45,G+3.9,.12),V(-22.1,G+4.2,-.3))});
  at(0,0,-15.58,0,()=>b(M.gwhite,37.57,41,G+.98,G+1.1,0,.03))}
 // 큰 나무 밑 흙과, 밑동에서 북쪽으로 낮게 휘어 오르는 굵은 가지
 {const g=new T.CircleGeometry(1,40);g.rotateX(-PI/2);g.scale(4,1,3.1);mesh(g,M.soil2,-13.95,G+.022,-3.3).castShadow=false;const L=[[-15.3,.9,-5.2],[-15.5,1.15,-6.3],[-15.6,1.5,-7.3],[-15.7,2.3,-8],[-15.7,3.5,-8.35],[-15.6,5,-8.4],[-15.5,7,-8.3]];for(let i=1;i<L.length;i++)rod(M.bark,.34-i*.032,V(L[i-1][0],G+L[i-1][1],L[i-1][2]),V(L[i][0],G+L[i][1],L[i][2]))}}
/* 본관 뒤 틈(사진 7장): 벽을 따라 한 층 낮은 통로가 튀어나온 계단실을 ㄷ자로 돌아 나간다. 통로 위는 파란 철골 다리로 건넌다 */
{const Ed=[[-31.5,-29.2],[-17,-29.2],[-17,-34.4],[4.2,-34.4],[4.2,-29.25],[33.3,-29.25]],q4=(x0,x1,z0,z1,y,m)=>bank([[x0,y,z0],[x1,y,z0]],[[x0,y,z1],[x1,y,z1]],m),old=conc('#7d7a6f',.1,3,3),T0=C+.02;
 // 위쪽 마당
 q4(-32,-17,-37,-29.2,T0,M.lawn);q4(-17,-7.3,-37,-34.4,T0,M.lawn);q4(-32,-7.3,-38.1,-37,T0,M.pave);q4(-7.3,4.2,-38.1,-34.4,T0,M.pave);q4(4.2,33.3,-38.1,-32.4,T0,M.pave);q4(4.2,33.3,-32.4,-29.25,T0,M.dry);b(M.gray,-32,-7.3,C-.04,C+.06,-37.08,-36.98);
 // 낮은 바닥과 옹벽
 q4(-31.6,-17,-29.2,-27.3,G+.03,M.lawn);q4(-17,4.2,-34.4,-27.3,G+.03,M.lawn);q4(4.2,33.3,-29.25,-27.3,G+.03,M.lawn);
 for(let i=1;i<Ed.length;i++){const P=[Ed[i-1],Ed[i]];bank(P.map(([x,z])=>[x,C+.07,z]),P.map(([x,z])=>[x,G-.1,z]),i<3?old:M.pat);const[[x0,z0],[x1,z1]]=P;b(M.block,Math.min(x0,x1)-.13,Math.max(x0,x1)+.13,C-.12,C+.08,Math.min(z0,z1)-.13,Math.max(z0,z1)+.13)}
 // 은색 난간: 굵은 기둥과 윗대, 그 안에 세로살 칸
 const rl=pts=>{for(let i=1;i<pts.length;i++){const a=V(...pts[i-1]),e=V(...pts[i]),n=Math.max(1,Math.round(a.distanceTo(e)/2)),up=(p,h)=>p.clone().add(V(0,h,0));rod(M.steel,.036,up(a,1.1),up(e,1.1));for(let k=0;k<=n;k++){const p=a.clone().lerp(e,k/n);rod(M.steel,.046,p,up(p,1.14));if(k==n)break;const c=a.clone().lerp(e,(k+1)/n),l=p.distanceTo(c),s=p.clone().lerp(c,.13/l),t=p.clone().lerp(c,1-.13/l);rod(M.steel,.022,up(s,.93),up(t,.93));rod(M.steel,.024,up(p,.13),up(c,.13));for(const w of[s,t])rod(M.steel,.02,up(w,.13),up(w,1.1));const m=Math.round(l/.16);for(let j=1;j<m;j++){const w=s.clone().lerp(t,j/m);rod(M.steel,.011,up(w,.13),up(w,.93))}}}},y=C+.08;
 rl([[-31.4,y,-29.2],[-17,y,-29.2],[-17,y,-34.4],[-7.25,y,-34.4],[-7.25,y,-32.5]]);rl([[-4.05,y,-32.5],[-4.05,y,-34.4],[4.2,y,-34.4],[4.2,y,-29.25],[33.2,y,-29.25]]);
 // 다리: 파란 철골 위 붉은 깔판
 {const bl=std('#1f57b8',.45,.2);b(M.gran,-7.3,-4,C-.14,C+.06,-34.5,-32.35);b(std('#6b3a33',.95),-7.05,-4.25,C+.06,C+.08,-34.5,-32.4);for(const x of[-7.3,-4.12]){b(bl,x,x+.12,C-.52,C-.14,-34.4,-32.4);b(bl,x-.08,x+.2,C-.17,C-.13,-34.4,-32.4);b(bl,x-.08,x+.2,C-.55,C-.51,-34.4,-32.4)}}
 // 벽을 따라가는 철망 덮개 배수로
 const gr=(x0,x1,z0,z1)=>{b(M.dark,x0,x1,G,G+.045,z0,z1);const lx=x1-x0>z1-z0,L=lx?x1-x0:z1-z0;for(let k=.07;k<L;k+=.14)lx?b(M.gray,x0+k,x0+k+.03,G+.045,G+.06,z0,z1):b(M.gray,x0,x1,G+.045,G+.06,z0+k,z0+k+.03)};
 gr(-31.3,-15.7,-28.4,-27.9);gr(-15.7,-15.15,-33.9,-27.9);gr(-15.15,2.3,-33.9,-33.4);gr(2.3,2.85,-33.9,-27.9);gr(2.85,32.5,-28.4,-27.9);
 // 계단실 서쪽 벽 밑의 낮은 콘크리트 턱과 환기창
 b(old,-14.4,-8,G,G+1,-33.15,-32.35);for(const x of[-13.5,-9.8]){b(M.black,x,x+1.3,G+.15,G+.72,-33.17,-33.14);for(let k=0;k<4;k++)b(M.dark,x,x+1.3,G+.22+k*.13,G+.26+k*.13,-33.2,-33.16)}
 // 배관과 붉은 이음쇠, 벽의 둥근 환기구, 맨홀, 실외기
 const red=std('#a8324a',.5);rod(M.steel,.09,V(-11.4,G,-33.5),V(-11.4,G+.55,-33.5));rod(red,.115,V(-11.4,G+.5,-33.5),V(-11.4,G+.72,-33.2));
 rod(M.steel,.09,V(4.9,C+.4,-32.9),V(3.98,C+.4,-32.9));rod(M.steel,.09,V(3.98,C+.4,-32.9),V(3.98,G+.5,-32.9));rod(M.steel,.09,V(3.98,G+.5,-32.9),V(3.6,G+.12,-32.9));for(const[h,k]of[[C+.05,.12],[G+.6,.16]])rod(red,.12,V(3.98,h,-32.9),V(3.98,h+k,-32.9));
 for(const x of[-11.4,-8.3]){O.position.set(x,C+1.3,-32.42);O.scale.set(.1,.1,.07);put(new T.SphereGeometry(1,14,10),M.steel)}
 for(const[x,z]of[[-16.2,-28.9],[3.5,-30.6]]){O.position.set(x,G+.045,z);O.scale.set(.36,.04,.36);put(CYL,std('#5f5348',.8,.3))}
 {const x=2.15,z=-28.9,w=M.gwhite;b(M.gray,x-.05,x+.33,G,G+.1,z-.4,z+.4);b(w,x,x+.3,G+.1,G+.72,z-.42,z+.42);const t=mesh(new T.TorusGeometry(.2,.018,6,24),M.gray,x+.31,G+.42,z-.1);t.rotation.y=PI/2;const d=mesh(new T.CircleGeometry(.19,24),M.dark,x+.305,G+.42,z-.1);d.rotation.y=PI/2}
 // 동쪽 모서리의 잎 넓은 상록수
 rod(M.bark,.07,V(5.6,C,-31.4),V(5.5,C+1.5,-31.5));for(const[a,h,c,r]of[[0,1.9,0,.85],[.4,2.5,.2,.7],[-.4,2.6,-.2,.6]])blob(mMag,5.5+a,C+h,-31.5+c,r,r*.9,r,120,.34)}
/* 뒤편 윗마당: 급식실 서쪽 단층 건물, 창고, 북쪽 옹벽 */
at(-14,0,0,-PI/2,()=>{wall(M.brickR,-100.3,-82.2,H,H+3.7,0,[[H+1.1,H+2.5,[[-96,-92.4],[-90.8,-89.2]]]],4,false);b(M.trim,-88.6,-83.6,H+2.7,H+3.6,0,1);b(M.trim,-99.6,-96.8,H+2.7,H+3.6,0,1);b(M.gray,-98.9,-97.8,H,H+2.2,0,.06);
 // 급식실 서쪽 흰 유리문
 b(M.trim,-87.2,-85.1,H,H+2.7,0,.08);for(const z of[-87.1,-86.1])b(M.glass,z,z+.9,H+.12,H+2.05,.08,.11);b(M.glass,-87.1,-85.2,H+2.15,H+2.6,.08,.11);b(M.granite,-87.8,-84.5,H,H+.13,0,1)});
b(M.brickR,-13.6,-1.4,H,H+3.6,-100.2,-82.4);b(M.brickR,-14,-1.4,H,H+3.7,-82.5,-82.2);b(M.brickR,-14,-1.4,H,H+3.7,-100.4,-100.1);b(M.gray,-13.9,-1.5,H+3.6,H+3.66,-100.2,-82.4);for(const[x,z]of[[-11,-97],[-8,-90],[-11,-86]])b(M.gwhite,x,x+1.6,H+3.6,H+4.5,z,z+1.2);
{b(M.gwhite,-44.2,-34.6,H,H+2.9,-106.6,-98.4);bank([[-44.6,H+5.4,-107],[-34.2,H+5.4,-107]],[[-44.6,H+2.9,-97.8],[-34.2,H+2.9,-97.8]],M.blueroof);b(M.gwhite,-44.2,-34.6,H+2.9,H+4.6,-106.6,-106.4);for(const x of[-42.8,-37.4])b(M.pale,x,x+2.4,H,H+2.3,-98.38,-98.32);
 for(const x of[-33.6,-28.6])for(const z of[-103,-99.6,-96.4])b(M.pipe,x-.09,x+.09,H,H+3.4,z-.09,z+.09);for(const s of[-1,1]){const z=[-103.6,-95.8];if(s>0)z.reverse();bank(z.map(z=>[-31.1,H+4.8,z]),z.map(z=>[-31.1+s*3.1,H+3.4,z]),M.blueroof)}b(M.wst,-32.6,-29.6,H,H+2.2,-102.6,-99.8);for(const z of[-97])for(let x=-33.5;x<-28.6;x+=.4)rod(M.greenp,.02,V(x,H,z),V(x,H+1.5,z));
 b(M.gwhite,-27.8,-24.8,H,H+2.1,-103,-99.6);poly([[-1.9,0],[0,.9],[1.9,0]],3.8,M.cap,-26.3,H+2.1,-103.2);
 const N=[[-2.1,-103.38],[-16,-106.4],[-30,-108.6],[-47,-109.6]];bank(poly3(N,H+2.2),poly3(N,H-.1),M.pat);const N2=N.map(([x,z],i)=>[x,z-[12.1,10,8,7][i]]);bank(poly3(N,H+2.2),poly3(N2,H+4.9),M.lawn);bank(poly3(N2,H+4.9),poly3(N2.map(([x])=>[x,-165]),H+4.9),M.lawn);bank([[-47,H-.05,-104],[-47,H+2.2,-109.6],[-47,H+4.9,-116.6],[-47,H+4.9,-165]],[[-66,.5,-104],[-70,.5,-109.6],[-74,.5,-116.6],[-74,.5,-165]],M.lawn)}
M.straw=std('#b79a5c',.9);
// 뒷길에서 전기시설 앞 윗마당으로 오르는 언덕
{const zz=[-75.5,-79,-83,-86.4,-89.5,-97],yy=[C+1.13,C+1.2,C+1.62,C+2.25,H+.016,H+.016],xe=[-36.4,-37.2,-37.2,-37,-36.4,-36.4];for(let i=0;i<5;i++){const n=4;for(let k=0;k<n;k++){const f=j=>-46.5+(xe[j]+46.5),X=(j,t)=>-46.5+(xe[j]+46.5)*t;bank([[X(i+1,k/n),yy[i+1],zz[i+1]],[X(i+1,(k+1)/n),yy[i+1],zz[i+1]]],[[X(i,k/n),yy[i],zz[i]],[X(i,(k+1)/n),yy[i],zz[i]]],M.road)}}
 bank([[-37.4,H+.015,-97],[-30.4,H+.015,-97]],[[-37.4,H+.015,-90.4],[-30.4,H+.015,-90.4]],M.road);b(M.block,-46.7,-46.4,C-.2,C+1.1,-91,-75.5);bank(xe.slice(0,4).map((x,i)=>[x,yy[i],zz[i]]),xe.slice(0,4).map((x,i)=>[x,C-.1,zz[i]]),M.block)}
// 윗마당 끝 옹벽 난간과 돌 화단
{const y=H+.02,z=-80.6,x0=-31;b(M.block,x0,-9,C-.1,y,z-.35,z);const E=[[-31,-80.6],[-14,-77.35],[-2.1,-77.35]],hi=E.map(([x,z])=>[x,y,z]);bank(hi,[[-31,y,-80.9],[-14,y,-81],[-2.1,y,-81]],M.road);bank(hi,E.map(([x,z])=>[x,C,z]),M.pat);for(let i=0;i<2;i++)petal(V(E[i][0],y,E[i][1]-.1),V(E[i+1][0],y,E[i+1][1]-.1));}
// 고등학교 급식실 북쪽 통로 양 끝의 흰 펜스
nets([[-13.5,H,-100.45],[-13.8,H,-105.5]],1.6);nets([[21,H,-101.65],[21,H,-103.95]],1.6);
// 뒷길과 윗마당 사이 풀 비탈: 서쪽은 길 높이, 동쪽은 윗마당 높이에 맞춘 한 장짜리 면. 둘레는 경계석, 남쪽은 낮은 돌담
{const yr=z=>lin([[-97,H+.016],[-89.5,H+.016],[-86.4,C+2.25],[-83,C+1.62],[-79,C+1.2]],z),xw=z=>lin([[-90,-35.6],[-89.6,-36.5],[-88.8,-37.05],[-88,-37.2],[-79,-37.2]],z),xo=z=>lin([[-90,-32.2],[-89.6,-31.5],[-88.8,-31.1],[-88,-31],[-79,-31]],z),
 Y=(x,z)=>{const t=Math.min(1,Math.max(0,(x-xw(z))/(xo(z)-xw(z)))),e=t*t*(3-2*t);return yr(z)+.05+(H+.1-yr(z))*e+.16*Math.sin(PI*t)*Math.min(1,(z+90)/1.5)},zs=[-90,-89.8,-89.6,-89.2,-88.8,-88.4,-88,-87,-86,-85,-84,-83,-82,-81,-80.2],row=z=>[...Array(13)].map((_,i)=>{const x=xw(z)+(xo(z)-xw(z))*i/12;return[x,Y(x,z),z]});
 {const P=zs.flatMap(row).flat(),ix=[];for(let i=1;i<zs.length;i++)for(let j=1;j<13;j++){const a=(i-1)*13+j-1;ix.push(a,a+13,a+1,a+1,a+13,a+14)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(P.length/3*2),2));g.setIndex(ix);g.computeVertexNormals();const k=M.dry.clone();k.onBeforeCompile=M.dry.onBeforeCompile;k.side=T.DoubleSide;const o=mesh(g,k);o.userData.src=M.dry;o.castShadow=false}
 {const z=[-80.25,-79.4,-78.4,-77.2];bank(z.map(q=>[-37.45,lin([[-83,C+1.62],[-79,C+1.2],[-75.5,C+1.13]],q)+.006,q]),z.map(q=>[-35.7,C+1.126,q]),M.road)}bank([[-34,H+.018,-90.7],[-30.4,H+.018,-90.7]],[[-34,H+.018,-88],[-30.4,H+.018,-88]],M.road);
 const S=row(-80.2),W=zs.map(z=>row(z)[0]),Ea=zs.map(z=>row(z)[12]);bank(S,S.map(([x,,z])=>[x,C-.1,z]),M.pat);for(const L of[W,Ea,row(-90),S])for(let i=1;i<L.length;i++)rod(M.block,.1,V(...L[i-1]),V(...L[i]));
 for(let i=0;i<9;i++){const x=-36.7+i*.66,s=R(.24,.36);O.position.set(x,Y(x,-80.75)+s*.35,-80.75-R(0,.25));O.rotation.set(R(0,3),R(0,3),R(0,3));O.scale.setScalar(s);put(new T.IcosahedronGeometry(1,1),M.granite)}
 for(let i=0;i<(phone?25:60);i++){const x=R(-36.6,-31.6),z=R(-88.6,-81.6),y=Y(x,z);for(let k=0;k<4;k++)rod(M.straw,.012,V(x,y,z),V(x+R(-.2,.2),y+R(.2,.5),z+R(-.2,.2)))}
 for(const[x,z,r]of[[-34.4,-83,.8],[-33,-85,.9],[-35.4,-86,.7],[-32.8,-87.8,.7]])blob(mBush,x,Y(x,z)+.25,z,r,.4,r,110,.3)}
/* 중정 연못(사진 2장, 북쪽에서 봄): 자연석을 두세 단 쌓아 두르고, 물 가운데 선돌, 둘레에 회양목과 철쭉, 남서쪽에서 향나무가 물 위로 기운다 */
{const cx=26.2,cz=-43.9,TAU=PI*2,bump=(a,m,w)=>Math.exp(-((((a-m+PI*3)%TAU-PI)/w)**2)),k=a=>1+.07*Math.sin(2*a+1)+.04*Math.sin(3*a)-.3*bump(a,-.5,.34),P=(a,d=0)=>[cx+Math.cos(a)*(3.15*k(a)+d),cz+Math.sin(a)*(2.65*k(a)+d)],n=72,A=[...Array(n+1)].map((_,i)=>i/n*TAU);
 // 물과 흙 둔덕
 {const sh=new T.Shape(A.map(a=>{const[x,z]=P(a,.12);return new T.Vector2(x,-z)})),g=new T.ShapeGeometry(sh);g.rotateX(-PI/2);M.pond=std('#15262b',.05,.35,{envMapIntensity:1.35});mesh(g,M.pond,0,C+.07,0).castShadow=false}
 {const hh=[[-.05,.03],[.25,.34],[.7,.4],[1.25,.22],[1.75,.0]],row=([d,h])=>A.map(a=>{const[x,z]=P(a,d);return[x,C+.02+h,z]});for(let i=1;i<hh.length;i++)bank(row(hh[i-1]),row(hh[i]),M.dry)}
 // 흰 결이 있는 검회색 자연석
 const st=world(std(0xffffff,.8,0,{map:tex(canvas(512,512,g=>{g.fillStyle='#8b8e88';g.fillRect(0,0,512,512);for(let i=0;i<34;i++){const y=R(0,512),l=R()<.4;g.strokeStyle=l?`rgba(222,220,208,${R(.15,.45)})`:`rgba(58,64,60,${R(.1,.32)})`;g.lineWidth=R(3,l?12:34);g.beginPath();for(let x=-20;x<=532;x+=26)g.lineTo(x,y+Math.sin(x*.018+i)*16+Math.sin(x*.05+i*2)*6);g.stroke()}noise(g,512,512,14000,.12,3)}))}),2.1,2.1),
  geo=[0,1,2,3].map(q=>{const g=new T.IcosahedronGeometry(1,1),p=g.attributes.position,v=V();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const f=1+.22*Math.sin(v.x*3.1+q*2.3+v.y)+.17*Math.sin(v.z*4.3-v.y*3+q);p.setXYZ(i,v.x*f,v.y*f,v.z*f)}g.computeVertexNormals();return g});
 const rk=(x,y,z,sx,sy,sz,ry=R(0,6))=>{O.position.set(x,y,z);O.rotation.set(R(-.25,.25),ry,R(-.25,.25));O.scale.set(sx,sy,sz);const v=R(.72,1.12);put(geo[R(0,4)|0],st,new T.Color(v,v,v))};
 for(let a=0;a<TAU;a+=.215+R(0,.05)){const[x,z]=P(a,.12);rk(x,C+.2,z,R(.34,.5),R(.26,.38),R(.28,.38),-a+PI/2+R(-.3,.3));const s=Math.sin(a);if(s>-.15||bump(a,-.5,.6)>.3){const[u,w]=P(a+.1,.5);rk(u,C+.56,w,R(.34,.5),R(.3,.42),R(.28,.38),-a+PI/2)}if(s>.35&&R()<.7){const[u,w]=P(a+.05,.85);rk(u,C+.86,w,R(.28,.42),R(.24,.34),R(.26,.36))}}
 for(let i=0;i<9;i++){const[x,z]=P(-2.3+i*.2,1.55);rk(x,C+.1,z,R(.35,.55),R(.18,.26),R(.25,.34),R(-.3,.3))}
 // 선돌
 rk(26.1,C+.45,-45,.34,.62,.3,.4);rk(26.14,C+.98,-44.98,.2,.28,.18,1);rk(26.5,C+.08,-44.85,.3,.14,.26);
 // 둥글게 다듬은 회양목과 철쭉. 속을 채워 비어 보이지 않게 한다
 const bu=(a,d,r,h,m)=>{const[x,z]=P(a,d),v=R(.75,1.05);O.position.set(x,C+.25+h*.75,z);O.rotation.set(0,a,0);O.scale.set(r*.68,h*.68,r*.68);put(TREE,M.hedge,new T.Color(v*.9,v*1.05,v*.7));blob(m,x,C+.25+h*.75,z,r,h,r,phone?120:420,.27)};
 for(const[a,d,r,h,i]of[[-2.75,1.1,.85,.75,0],[-2.3,1.15,1,.85,1],[-1.9,1.2,.95,.7,0],[-1.2,1.25,.95,.75,1],[-.8,1.35,1,.8,0],[-.35,1.3,.9,.75,1],[.1,1.25,1,.9,0],[.5,1.35,.75,.6,1],[1,1.45,.8,.75,0],[1.45,1.5,1,.8,0],[2.05,1.5,.8,.6,1],[2.75,1.3,.95,.8,0],[3.2,1.2,.9,.8,1]])bu(a,d,r,h,i?mRed:mBush);
 // 낙엽수 둘: 밑동에서 여러 줄기로 갈라진다
 const tr=(x,z,l,r,D)=>{for(const[dx,dz]of D)twig(V(x+dx*.15,C+.1,z+dz*.15),V(dx,1.5,dz).normalize(),l,r,phone?3:4)};tr(23.1,-47.1,2,.13,[[-.5,-.1],[.35,-.3],[.1,.45]]);tr(30.4,-45.3,1.6,.1,[[-.55,.1],[.4,-.2]]);
 // 물 위로 누운 향나무
 const L=(r,...p)=>{for(let i=1;i<p.length;i++)rod(M.bark,r*(1-.22*(i-1)),V(...p[i-1]),V(...p[i]))},y=C;L(.27,[22.5,y,-40.9],[22.9,y+.9,-41.1],[23.5,y+1.7,-41.2],[23.8,y+3.2,-41],[23.7,y+4.8,-40.9]);L(.17,[23.3,y+1.5,-41.2],[24.6,y+1.75,-41.7],[26,y+2.3,-41.6],[27.6,y+2.5,-41.1]);L(.14,[23.1,y+1.2,-41.1],[22,y+1.9,-40.7],[21,y+2.5,-40.4]);L(.12,[23.6,y+2.4,-41.1],[25,y+3.2,-40.5]);
 for(const[x,h,z,r,t]of[[23.6,5,-40.9,2,1.45],[24.9,3.7,-40.6,1.9,1],[26.2,2.95,-41.4,1.7,.75],[27.9,2.9,-41,1.25,.6],[21.3,3.1,-40.4,1.5,.9],[22.4,4,-41.4,1.6,.9]]){O.position.set(x,y+h,z);O.rotation.set(0,x,0);O.scale.set(r*.72,t*.7,r*.72);put(TREE,M.hedge,new T.Color(.95,1.15,.8));blob(mPine,x,y+h,z,r,t,r,phone?200:520,.5)}}
nets([[-46.4,H,-110],[-46.4,H,-90],[-46.4,C+1.6,-83],[-46.6,C+1.34,-81]],1.4);
{const e=z=>[44.35,eY(z)+.02,z];rail([e(-12),e(-17.5)]);rail([e(-18.4),e(-23.2)]);
 // 중정 입구: 길에서 이어지는 아스팔트, 본관 동쪽 문 쪽(서쪽)으로 내려가는 계단, 경비실 옆 벽돌 비탈
 {const X1=z=>eX(41,z)+.1,yT=G+1.42,xT=39.9,yA=z=>Math.min(C+.02,eY(z)+.012),row=(x,y,z)=>[x,y,z];
  const Z=[-33,-31.4,-30.4,-28.7,-27.2,-25.7],W=[row(36.4,C+.02,-33),row(36.6,yA(-31.4),-31.4),row(38.3,yA(-30.4)-.03,-30.4),row(xT,yT,-28.7),row(xT,yT,-27.2),row(xT,yT,-25.7)];bank(W,Z.map(z=>[X1(z),eY(z)+.012,z]),M.road);
  // 계단: 위쪽이 길 쪽, 아래쪽이 본관 쪽
  const n=8,h=yT/n-G/n,t=.35,xB=xT-n*t;for(let i=0;i<n;i++)b(M.block,xT-(i+1)*t,xT-i*t+.02,G-.05,yT-(i+1)*h+.012,-28.7,-25.7),b(M.dark,xT-i*t-.02,xT-i*t+.022,G,yT-i*h-.02,-28.7,-25.7),b(M.gran,xT-(i+1)*t,xT-(i+1)*t+.06,G,yT-(i+1)*h+.018,-28.7,-25.7);
  for(let i=0;i<n;i++)b(M.gran,xT-(i+1)*t,xT-i*t,G-.05,yT-i*h+.05,-25.7,-25.5);b(M.gran,xB-.1,xT,G-.05,G+.1,-28.9,-28.7);
  // 북쪽 풀비탈
  bank([[36.4,C,-31.4],[38.3,yA(-30.4)-.03,-30.4],[xT,yT,-28.8]],[[36.2,G+.02,-28.7],[37.4,G+.1,-28.75],[xT,yT-.05,-28.7]],M.dry);for(const[x,z,q]of[[36.9,-29.6,.4],[37.8,-29.3,.32]]){O.position.set(x,G+1,z);O.rotation.set(.4,x,.2);O.scale.set(q*1.4,q*.7,q);put(new T.IcosahedronGeometry(1,1),M.granite)}
  // 경비실 옆 벽돌 비탈과 통로 바닥
  const xs=[37.4,38.4,xT,41.3];bank([...xs,X1(-25.5)].map((x,i)=>[x,i==4?eY(-25.5)+.012:[G+.02,G+.5,yT-.02,(yT+eY(-25.5))/2][i],-25.5]),[...xs,X1(-23.13)].map((x,i)=>[x,i==4?eY(-23.13)+.012:[G+.02,G+.2,G+.6,G+.85][i],-23.13]),M.pave);
  bank([[34.62,G+.022,-28.7],[34.62,G+.022,-25.5]],[[37.2,G+.022,-28.7],[37.2,G+.022,-25.5]],M.pave);bank([[34.62,G+.022,-25.5],[34.62,G+.022,-15.6]],[[37.62,G+.022,-25.5],[37.62,G+.022,-15.6]],M.pave);
  rail([[42,eY(-23.6)+.02,-23.6],[38.7,G+.35,-23.6]]);for(let k=0;k<4;k++){const x=40.4+k*.72,z=-25.1,y=yT+.02+k*.05;O.position.set(x,y+.26,z);O.rotation.set(0,0,0);O.scale.set(.34,.54,.34);put(new T.CylinderGeometry(1,.72,1,16),M.rubber);blob(mRed,x,y+.72,z,.4,.34,.4,60,.24)}
  const D=[-32.3,-31,-29.6,-28,-26.6,-25.8].map(z=>[X1(z)+.1,eY(z)+.03,z]);ribbon(D,.7,M.gray);for(let z=-32.2;z<-25.8;z+=.16)b(M.dark,X1(z)-.2,X1(z)+.4,eY(z)+.035,eY(z)+.045,z,z+.07);
  // 본관 동쪽 문: 파란 차양, 경사로, 위층 창
  const wall2=std('#b3a283',.7),blu=panel('#4f86b8','rgba(215,225,232,.6)',2,1,3.1,1.45,3);at(34.62,0,0,PI/2,()=>{b(wall2,19.4,26.9,G,G+3.9,0,.04);b(M.dark,24.6,26.2,G+.12,G+2.55,.04,.08);for(const x of[24.65,25.45])b(M.glass,x,x+.7,G+.18,G+2.1,.08,.12,new T.Color('#33505a'));for(const x of[24.55,25.36,26.16])b(M.steel,x,x+.08,G+.12,G+2.6,.08,.16);b(M.steel,24.6,26.2,G+2.14,G+2.22,.08,.16);
   b(blu,22.6,26.6,G+2.6,G+3.95,0,1.3);b(M.pale,22.7,26.5,G+2.57,G+2.6,.05,1.2);for(let i=1;i<4;i++)win(24.4,26.3,fl(i)+.75,fl(i)+2.45,.22,2);
   b(M.granite,24,26.9,G-.05,G+.12,0,1.9);poly([[0,0],[0,.02],[4,.12],[4,0]],1.5,M.granite,20,G,.05);for(const z of[.12,1.5])for(let i=0;i<=16;i++)rod(M.steel,.016,V(20+i*.25,G,z),V(20+i*.25,G+.95,z));for(const z of[.12,1.5])rod(M.steel,.03,V(20,G+.95,z),V(24,G+1.05,z));b(M.yellow,24.6,26.2,G+.12,G+.135,1.1,1.4);rod(M.pipe,.06,V(26.75,G,.1),V(26.75,G+2.7,.1))});
  // 경비실 북쪽 창
  at(0,0,-23.12,PI,()=>{win(-40.4,-38,G+1.3,G+2.6,.2,2);b(M.trim,-40.6,-37.8,G+2.62,G+2.8,0,.12);b(M.trim,-40.6,-37.8,G+1.12,G+1.28,0,.12)});
  // 측백나무
  for(const[a,c]of[[0,0],[.5,.2],[-.4,.3],[.1,-.4]])rod(M.bark,.09,V(35.4+a*.5,C,-30.6+c*.5),V(35.4+a*1.5,C+1.7,-30.6+c*1.5));for(const[a,y,c,r,k]of[[0,2.6,0,1.35,1.5],[.5,3.4,.2,1.1,1.6],[-.4,3.7,-.2,1,1.6],[.1,4.8,0,.75,1.2]])blob(mYew,35.4+a,C+y,-30.6+c,r,k,r,phone?180:420,.4)}
 // 길 아래 옹벽: 중정에서 뒷동 옆을 지나 계단 밑까지
 {const Z=[-34,-38,-43,-48,-53,-58,-63,-68,-73,-77.2],wx2=z=>eX(41,z)-2.95,top=Z.map(z=>[wx2(z),Math.max(C+.35,eY(z)+.06),z]),fl2=z=>z>-56?C+.02:Math.min(C+.61,C+.02+(-56-z)*.06);bank(top,Z.map(z=>[wx2(z),C-.1,z]),M.wst);ribbon(top.map(([x,y,z])=>[x+.12,y+.06,z]),.28,M.gran);bank(top,Z.map(z=>[eX(41,z)-1.55,eY(z)+.06,z]),M.dry);b(M.block,top[0][0]-.05,eX(41,-34)-2,C-.1,top[0][1]+.05,-34.1,-33.85);
  const Q=Z.slice(4);bank(Q.map(z=>[z>-58?31:34.2,fl2(z)+.012,z]),Q.map(z=>[wx2(z),fl2(z)+.012,z]),M.pave);bank([[29.6,C+.622,-69.3],[29.6,C+.622,-77.2]],[[34.4,C+.622,-69.3],[34.4,C+.622,-77.2]],M.pave);ribbon(Z.slice(0,9).map(z=>[wx2(z)-.4,(z>-56?C+.02:fl2(z))+.06,z]),.45,M.gray);
  rail(top.map(([x,y,z])=>[x+.12,y+.08,z]));
  // 뒷동 북동쪽 현관: 주황 차양과 초록 유리문
  at(0,0,-69.25,PI,()=>{const y=C+.95,g=new T.Color('#2f5a50');b(M.brick,-34.4,-33.5,C,C+4.2,0,1.2);b(M.granite,-34.3,-29.9,C,y,0,4.2);b(M.granite,-34.3,-29.9,C,y-.17,4.2,4.6);b(M.dark,-33.5,-29.9,y,y+2.9,0,.04);for(const[a,c]of[[-33.45,-32.2],[-32.1,-31.3],[-31.25,-30.5],[-30.4,-29.95]]){b(M.glass,a,c,y+.08,y+2.2,.06,.1,g);b(M.glass,a,c,y+2.32,y+2.85,.06,.1,g);b(M.steel,c,c+.08,y,y+2.9,.05,.16)}b(M.steel,-33.5,-29.9,y+2.2,y+2.32,.05,.16);b(M.steel,-33.5,-29.9,y,y+.09,.05,.16);b(M.orange,-34.4,-29.8,y+2.95,y+4.2,0,3.6);b(M.pale,-34.3,-29.9,y+2.92,y+2.95,.05,3.5);b(M.rubber,-32.6,-30.6,y,y+.02,1.2,2.6)})}
 const S=[];for(let z=-38.5;z>=-75;z-=4)S.push([eX(41,z)-1.15,eY(z)+.09,z]);S.push([eX(41,-77.35)-1.15,10.5,-77.35]);bank([[38.3,10.5,-77.3],[38.05,10.5,-80.55],[37.4,10.79,-80.95]],[[eX(41,-77.3)-.12,10.5,-77.3],[40.1,10.5,-80.55],[40.1,10.7,-80.95]],M.chk);const S0=[-33.3,-35.8].map(z=>[eX(41,z)-1.15,eY(z)+.09,z]).concat(S);S0.push([39.05,10.5,-80.55],[39.05,10.72,-80.95]);ribbon(S0.slice(0,-2).map(([x,y,z])=>[x+.35,y,z]),1.35,M.chk);ribbon(S0.slice(0,-2).map(([x,y,z])=>[x-.42,y+.03,z]),.2,M.gran,M.gran);ribbon(S0.map(([x,y,z])=>[x+1.05,y+.03,z]),.2,M.gran,M.gran);b(M.gran,S0[0][0]-.5,S0[0][0]+1.15,C-.1,S0[0][1]+.03,-33.3,-33.1);
 // 난간 앞에 한 그루씩 심은 둥근 주목(사진): 밑동에서 여러 줄기가 벌어지고 위는 납작한 반구로 다듬었다
 for(let z=-36.2;z>-74;z-=2.15){const x=eX(41,z)-2.2,y=eY(z)+.05,r=R(.55,.63);for(let k=0;k<6;k++){const a=k*1.05+z,c=Math.cos(a),e=Math.sin(a);rod(M.bark,.035,V(x+c*.05,y,z+e*.05),V(x+c*r*.4,y+.32,z+e*r*.4));rod(M.bark,.024,V(x+c*r*.4,y+.32,z+e*r*.4),V(x+c*r*.75,y+.62,z+e*r*.75))}
  blob(mYew,x,y+.72,z,r,.36,r,phone?160:560,.3)}}
// 앞마당 벽돌과 동쪽 길 사이를 턱 없이 잇는다
{const Z=[.9,-2,-5,-8,-11,-14,-17];const up=z=>Math.max(eY(z)+.006,G+.022),lip=Z.map(z=>[eX(41,z)+.25,up(z),z]);bank(Z.map(z=>[43,G+.022,z]),lip,M.road);bank(lip,Z.map(z=>[eX(41,z)+1.3,eY(z)+.004,z]),M.road);b(M.block,42.6,43.1,G-.6,G+.005,-17,.9);bank([[43,G+.013,.9],[eX(41,.9)+.25,eY(.9)+.006,.9]],[[43,0,.9],[eX(41,.9)+.25,0,.9]],M.block)}
/* 동쪽 길: 서쪽·동쪽 가장자리를 이어진 선으로 잡고, 담과 옹벽까지 빈틈 없이 메운다 */
{const Er=[[-156,41.5],[-104,42.2],[-92,43.4],[-80,45.2],[-28,48.6],[-17.9,49.8],[-16.1,51],[84,51]],rx=z=>lin(Er,z),Z=[];for(let z=84;z>-104.5;z-=2)Z.push(z);Z.push(-104.5);
 const ry=z=>z>82?.02:eY(z),We=Z.map(z=>[eX(41,z)-.03,ry(z),z]),Ea=Z.map(z=>[rx(z),ry(z),z]),low=A=>A.map(([x,y,z])=>[x,Math.min(y-.05,-.2),z]);bank(We,Ea,M.road);bank(We,low(We),M.block);bank(Ea,low(Ea),M.block);
 // 벽돌담 아래까지
 const bw=z=>51.95-Math.max(0,z-86)*.12,A=Ea.filter(p=>p[2]>=-17);A.push([51,eY(-17.2),-17.2]);bank(A,A.map(([x,y,z])=>[bw(z),y,z]),M.road);bank([[50.2,eY(-15.4)+.01,-15.4],[50,eY(-17.2)+.01,-17.2]],[[51.9,eY(-15.4)+.06,-15.4],[51.6,3.07,-16.75]],M.road);// 인도 없이 차도가 벽돌담까지 닿는다(사용자 확인). 모퉁이도 담까지 차도로 메우고, 경계석은 화단 앞에만 둔다
 {const cv=(P,n)=>new T.CatmullRomCurve3(P.map(([x,z])=>V(x,0,z)),false,'centripetal').getPoints(n).map(p=>[p.x,.014,p.z]);bank(cv([[50.9,83.9],[50.3,86.2],[49.6,88.4],[48.4,90.6],[47,92.4]],20),cv([[bw(84),83.9],[bw(86),86.2],[51.62,88.3],[51.2,90.1],[50,92.1]],20),M.road);ribbon(cv([[49.95,91.75],[48.8,92.15],[47.6,92.9],GF(...SC[10])],12).map(([x,,z])=>[x,.14,z]),.22,M.gran,M.gran)}
 // 운동장 쪽 인도의 차도 쪽 경계석: 스탠드 앞에서 모퉁이까지 한 줄로
 {const P=[];for(let z=84;z>.6;z-=2)P.push(z);P.push(.1);const y=z=>lerpY([[70,.14],[30,1.02],[-2,G+.06],[-4.6,G+.1]],unZ(z)),q=P.filter(z=>z<=10);ribbon(P.map(z=>[46.38,y(z)+.02,z]),.24,M.gran,M.gran);
  // 스탠드 앞에서 인도가 안으로 휘던 틈을 같은 블록으로 채워 가장자리를 곧게 한다
  bank(q.map(z=>[eX(41,z)-.05,y(z)+.004,z]),q.map(z=>[46.38,y(z)+.004,z]),M.chk);ribbon([[43.7,y(.1)+.02,.1],[46.5,y(.1)+.02,.1]],.24,M.gran,M.gran)}
bank(A.map(([,y,z])=>[bw(z),y+.05,z]),A.map(([,y,z])=>[bw(z)+3,Math.min(y-.1,.02+Math.max(0,y-.4)*.8),z]),M.lawn);
 // 체육관 옹벽 바로 아래까지 차도
 const wl=z=>lin([[-73,46.6],[-56,47.2],[-42,48.4],[-29.5,49.4]],z),Q=Ea.filter(p=>p[2]<=-28&&p[2]>=-50.4);bank(Q.map(([x,y,z])=>[x-.02,y+.012,z]),Q.map(([x,y,z])=>[Math.max(x,wl(z))+.05,y+.012,z]),M.road);
 // 길이 체육관 마당보다 높아지는 구간은 풀비탈로 내려간다
 // 곧게 편 길 가장자리와 돌담·앞마당 사이의 틈을 차도로 메운다
 {const F=[[-50.1,47.36],[-56,47.13],[-62,46.87],[-62.4,46.8],[-66.5,46.5],[-73,45.92],[-80,45.28],[-86,44.5],[-92,43.6]];bank(F.map(([z])=>[rx(z)-.15,eY(z)+.02,z]),F.map(([z,x])=>[x,eY(z)+.02,z]),M.road)}
 const top=eY(-80)+.6,S=Ea.filter(p=>p[2]<=-64&&p[2]>=-81),dn=A=>A.map(([x,y,z])=>[x+4.6,(z<-73?GY+(top-GY)*Math.min(1,(-73-z)/7):GY)+.03,z]);bank(S,dn(S),M.lawn)}
REG='m';
TAG='';
function flush(to){for(const{geo,mat,m,c,reg}of batches.values()){const im=new T.InstancedMesh(geo,mat,m.length);m.forEach((q,i)=>{im.setMatrixAt(i,q);if(c[i])im.setColorAt(i,c[i])});im.castShadow=!NOSHADOW.has(mat);im.receiveShadow=true;im.frustumCulled=false;im.userData.reg=reg;to.add(im)}batches.clear()}
flush(scene);

for(const o of[...scene.children])if(o.userData.reg)place(o,o.userData.reg);
/* ---------- 층별 교실 배치 ---------- */
const base={main:f=>fl(f-1),b2:f=>g2(f-1),b3:f=>f3(f-1),gym:f=>f==1?GY+1.8:GY+5.8,hs:f=>f==1?H+.3:H+4.1},maxF={main:4,b2:3,b3:3,gym:2,hs:2};
const outline={main:[[-31.1,31.2,-27.1,-16.9],[-8.4,5.5,-31.7,-27.1],[31.2,34.4,-26.8,-19.3]],b2:[[-31.1,31.2,-63.1,-53.4],[-31.1,-24.7,-68,-63.1],[-6.6,6.2,-67.6,-63.1],[22.9,29.6,-67.8,-63.1]],b3:[[-42.2,-32.3,-43.8,-14.8]],gym:[[50.5,79.6,-61.5,-17.5]],hs:[[-7.5,17.5,-97.5,-78.5]]};
const BR=[[-42.2,-32.3,-52.8,-43.8],[-34.4,-32.3,-53.8,-52.8]];   // 3-9반 다리와 제2관 2층 홀로 이어지는 복도
const kind=n=>/^1-/.test(n)?'#bfe3ff':/^2-/.test(n)?'#c9efc4':/^3-/.test(n)?'#dcd0f7':/교무|행정|교장|회의/.test(n)?'#ffe3a1':/화장실/.test(n)?'#cfe0e6':/계단|엘리/.test(n)?'#c9cccf':/^홀$/.test(n)?'#f4eee2':/급식|체육|다목적/.test(n)?'#ffd2a8':'#ffc9cf';
const PM={wall:std('#fbf8f1',.8),cap:std('#5b4038',.7),corr:std('#efe7d6',.85),wood:std('#cf9f66',.7),board:std('#2c6148',.7),leg:std('#7f8890',.5),soft:std('#6fa6c9',.8),white:std('#f7f7f4',.6),step:std('#aeb3b7',.8)},roomMats={};
const pick=[];const floors={};
function furnish(r,y){const[x0,x1,z0,z1]=r.r,n=r.name,w=x1-x0,d=z1-z0,cx=(x0+x1)/2,cz=(z0+z1)/2,q=(m,x,z,a,h,c,lift=0)=>b(m,x-a/2,x+a/2,y+lift,y+lift+h,z-c/2,z+c/2);
 if(/^\d-\d/.test(n)){const flip=w<7;const cols=5,rows=4;b(PM.board,x0+.12,x0+.18,y+.6,y+1.12,cz-1.7,cz+1.7);q(PM.wood,x0+1.1,cz-1.6,.6,.8,1);for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){const X=x0+2.3+i*(w-3)/(cols-.4),Z=z0+1+j*(d-1.9)/(rows-1);q(PM.wood,X,Z,.42,.68,.62);q(PM.leg,X+.42,Z,.34,.42,.38)}}
 else if(/출구/.test(n)){const N=11,s=1.75/N;for(let i=0;i<N;i++){const X=x0+.5+i*.33;b(PM.step,X,x0+.5+N*.33,y,y+(i+1)*s,z0+.1,z0+2.2);if(i%4!=3)b(i%2?PM.white:M.greenp,X-.02,X,y+i*s+.03,y+(i+1)*s-.03,z0+.6,z0+1.7)}b(PM.step,x0+.5+N*.33,x1-.1,y,y+1.75,z0+.1,z1-.1);rod(M.steel,.04,V(x0+.4,y+.9,z0+2.25),V(x0+.5+N*.33,y+2.65,z0+2.25));b(M.greenLamp,x1-2.4,x1-1.6,y+3.9,y+4.2,z0-.05,z0)}
 else if(/계단/.test(n)){const m=Math.min(w,d)*.42;for(let i=0;i<7;i++)q(PM.step,cx-w*.22,z0+.5+i*(d-1)/7,w*.4,.14*(i+1),(d-1)/7);for(let i=0;i<7;i++)q(PM.step,cx+w*.22,z1-.5-i*(d-1)/7,w*.4,.98+.02*i-.02*i,(d-1)/7*.9)}
 else if(/화장실/.test(n))for(let i=0;i<3;i++){q(PM.white,x0+.55+i*(w-1.1)/2,z0+.6,.45,.45,.7);q(PM.leg,x0+.1+i*(w-.4)/3,z0+.9,.05,1,1.6)}
 else if(/체육관/.test(n)){}
 else if(/급식|도서|열람|다목적/.test(n)){const L=/급식|다목/.test(n)?2.6:1.8,nx=Math.max(1,Math.floor((w-1.5)/(L+1.4))),nz=Math.max(1,Math.floor((d-1.5)/2.6));for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const X=x0+(i+.5)*w/nx,Z=z0+(j+.5)*d/nz;q(PM.wood,X,Z,L,.72,.8);for(const s of[-.7,.7])q(PM.soft,X,Z+s,L*.9,.42,.3)}if(/도서/.test(n))for(let x=x0+.8;x<x1-.6;x+=1.3)q(PM.cap,x,z0+.4,1.1,1.1,.35)}
 else if(/보건/.test(n))for(const s of[-.25,.25]){q(PM.white,cx,cz+s*d,2,.5,.95);q(PM.soft,cx+.4,cz+s*d,1.1,.56,.96)}
 else if(!/^홀$|엘리|탈의/.test(n)&&w>1.8){const nx=Math.max(1,Math.floor(w/2.6)),nz=Math.max(1,Math.floor(d/2.8));for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const X=x0+(i+.5)*w/nx,Z=z0+(j+.5)*d/nz;q(PM.wood,X,Z,1.4,.72,.75);q(PM.leg,X,Z+.75,.42,.45,.42)}}}
function tag(g,lines,W,x,y,z){const Hh=W*.5,c=canvas(512,256,q=>{q.textAlign='center';q.textBaseline='middle';let s=lines.length>1?104:170;const fit=()=>{q.font=`700 ${s}px ${FN}`;return Math.max(...lines.map(v=>q.measureText(v).width))>470};while(fit())s-=6;q.lineJoin='round';lines.forEach((v,i)=>{const Y=128+(i-(lines.length-1)/2)*s*1.12;q.strokeStyle='rgba(255,255,255,.96)';q.lineWidth=26;q.strokeText(v,256,Y);q.fillStyle='#2a1c17';q.fillText(v,256,Y)})}),tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=8;
   const m=new T.Sprite(new T.SpriteMaterial({map:tx,depthTest:false,toneMapped:false}));m.scale.set(W,Hh,1);m.position.set(x,y,z);m.renderOrder=5;place(m,REG);g.add(m)}
function buildFloor(f){if(floors[f])return floors[f];const g=new T.Group,rg=k=>k=='b2'||k=='gym'?k:'m';TAG='';F.identity();
 for(const k of Object.keys(maxF)){if(f>maxF[k])continue;REG=rg(k);const y=base[k](f),os=k=='b3'&&f==3?[...outline.b3,...BR]:outline[k];for(const[a,c,d,e]of os)b(PM.corr,a,c,y-.12,y+.02,d,e)}
 // 본관과 제3관은 붙은 건물: 사이를 바닥으로 메우고 복도끼리 잇는다(바닥 높이 차이만큼 얕은 계단)
 if(f<4){const y=base.b3(f),d=base.main(f)-y;b(PM.corr,-32.35,-31.1,y-.12,y+.02,-24.6,-16.9);REG='m';for(let i=0;i<4;i++)b(PM.corr,-32.3+i*.3,-31.05,y-.12,y+.02+d*(i+1)/4,-27.1,-24.6)}
 REG='m';if(f==2)for(const[a,c,d,e]of BR)b(PM.corr,a,c,base.b2(2)-.12,base.b2(2)+.02,d,e);
 for(const r of RD.rooms){const up=f==2&&r.bridge;if(r.f!==f&&!up)continue;REG=rg(r.b);const y=up?base.b2(2):base[r.b](f),[x0,x1,z0,z1]=r.r,n=r.hidden?'':r.name,col=r.hidden?'#d9d6cf':kind(r.name),h=1.12;
  roomMats[col]??=std(col,.85);const p=new T.Mesh(BOX,roomMats[col]);p.position.set((x0+x1)/2,y+.03,(z0+z1)/2);p.scale.set(x1-x0-.05,.05,z1-z0-.05);p.receiveShadow=false;p.userData=r;place(p,REG);g.add(p);if(!r.hidden)pick.push(p);
  const wall=(a,c,d,e)=>{b(PM.wall,a,c,y,y+h,d,e);b(PM.cap,a-.01,c+.01,y+h,y+h+.06,d-.01,e+.01)},t=.07,D=.55;
  const side=(ax,at0,s0,s1,door)=>{const m=(s0+s1)/2,segs=door?[[s0,m-D],[m+D,s1]]:[[s0,s1]];for(const[a,c]of segs)ax=='x'?wall(a,c,at0-t,at0+t):wall(at0-t,at0+t,a,c)};
  if(r.name=='탈의실'){const n=6,s=(z1-z0)/n;wall(x0,x0+.07,z0,z1);for(let i=0;i<=n;i++)wall(x0,x1,z0+i*s-.03,z0+i*s+.03);for(let i=0;i<n;i++)b(PM.soft,x1-.05,x1,y+.15,y+1.05,z0+i*s+.05,z0+i*s+s*.55)}
  else if(r.name!='홀'){side('z',x0,z0,z1,0);side('z',x1,z0,z1,r.door=='e');side('x',z0,x0,x1,r.door=='n');side('x',z1,x0,x1,r.door=='s')}
  if(!r.hidden)furnish(r,y+.05);
  if(n){const w=x1-x0,d=z1-z0,vert=w<d*.62&&n.length>3,lines=/출구/.test(n)?['급식실','방향 출구']:n=='계단·엘리베이터'?['계단','엘리베이터']:n=='고등학교 급식실'?['고등학교','급식실']:n.length>4&&w<5.2?[n.slice(0,Math.ceil(n.length/2)),n.slice(Math.ceil(n.length/2))]:[n],W=/출구/.test(n)?3.6:Math.min(Math.max(w-.3,3.4),/급식|체육|다목/.test(n)?13:7);
   tag(g,lines,W,(x0+x1)/2,y+1.3,/출구/.test(n)?z1+1.4:(z0+z1)/2)}}
 REG='m';if(f==3)tag(g,['제2관 2층','홀로 이어짐'],5,-33.4,base.b3(3)+1.2,-51.5);if(f==2)tag(g,['제3관','3층 복도'],3.6,-33.3,base.b2(2)+1.2,-49);
 flush(g);for(const o of g.children)if(o.isInstancedMesh)place(o,o.userData.reg);g.traverse(o=>{o.castShadow=false;o.receiveShadow=false});scene.add(g);return floors[f]=g}
const pin=new T.Group;{const m=new T.MeshBasicMaterial({color:'#e11d2e',depthTest:false,toneMapped:false}),c=new T.Mesh(new T.ConeGeometry(.75,1.9,20),m);c.rotation.x=PI;c.position.y=1.2;const s=new T.Mesh(new T.SphereGeometry(.95,20,14),m);s.position.y=2.5;for(const o of[c,s]){o.renderOrder=9;pin.add(o)}pin.visible=false;scene.add(pin)}
let curF=0;
function setFloor(f){curF=f;document.body.classList.toggle('in',!!f);for(const k in floors)floors[k].visible=false;if(f)buildFloor(f).visible=true;for(const k in maxF)cutAt[k].constant=f&&f<=maxF[k]?base[k](f)+1.05:1e4;cutAt.tree.constant=f?-1e4:1e4;cutAt.br.constant=[1e4,base.b3(1)+1.05,base.b2(2)+1.05,base.b3(3)+1.05,1e4][f];pin.visible=false;$('#where').hidden=true;document.querySelectorAll('[data-f]').forEach(e=>e.setAttribute('aria-pressed',+e.dataset.f===f));draw()}
function goRoom(r){setFloor(r.f);const f=MAPS[r.b=='b2'||r.b=='gym'?r.b:'m'],[x,z]=f((r.r[0]+r.r[1])/2,(r.r[2]+r.r[3])/2),y=base[r.b](r.f),s=Math.max(30,(r.r[1]-r.r[0])*1.7);pin.position.set(x,y+1.6,z-(r.r[3]-r.r[2])*.3);pin.visible=true;if(/출구/.test(r.name)){pin.position.set(x+2.6,y+2.2,z);fly({p:[x-7,y+6,z+6.5],t:[x+.6,y+1,z-.8],f:55})}else fly({p:[x+3,y+s*.95,z+s*.75],t:[x,y,z],f:45});mark('');$('#where').hidden=false;$('#where').textContent=`${BN2[r.b]} ${r.f}층 · ${r.name}`}
/* ---------- 시점과 조작 ---------- */
// p=눈 위치, t=바라보는 곳, f=화각, img=같은 자리에서 찍은 실제 사진
const VIEW={all:{raw:1,p:[88,100,184],t:[4,0,20],f:44},
photo:{raw:1,p:[-2.5,1.6,18],t:[-2.5,6.38,3],f:75.9,img:'photo.jpg'},
right:{p:[9,1.7,13.5],t:[21.9,6.4,-1],f:75.9,img:'p-right.jpg'},
door:{p:[6.8,G+2.1,-6.3],t:[-.4,G+2.6,-13],f:74},
gate:{raw:1,p:[-20,1.6,127],t:[-19.2,3.6,117],f:74.3,img:'p-gate.jpg'},
drop:{p:[-12.44,1.60,96.16],t:[-14.10,0.47,86.30],f:74.3,img:'p-drop.jpg'},
gym:{raw:1,p:[45.6,G+2.6,-20],t:[53.5,G+6,-32],f:75.9},
gatebar:{raw:1,p:[23.2,1.6,99.6],t:[33,1.7,96.6],f:74.3},
barin:{p:[43.82,1.60,76.86],t:[35.54,1.62,82.47],f:74.3},
lotside:{raw:1,p:[-51.4,2.7,32],t:[-56,3,10],f:70},
road:{p:[40.8,2,59.6],t:[41.6,2.75,49.6],f:75.9,img:'p-road.jpg'},
inside:{p:[-12.24,1.60,81.93],t:[-2.60,2.70,84.58],f:74.3},
busstop:{raw:1,p:[-10,1.7,125.5],t:[-1.5,1.7,115.5],f:74.3},
walltop:{p:[16.11,1.60,90.79],t:[24.51,0.31,85.36],f:74.3},
drive:{p:[24.77,0.42,93.82],t:[17.32,0.15,87.16],f:74.3},
pond:{p:[29.4,C+2.6,-33.6],t:[35.6,C+.2,-39.4],f:62},
street:{p:[14.08,0.65,99.20],t:[23.96,1.17,97.62],f:74.3,img:'p-street.jpg'},
plaza:{p:[22.4,H+1.6,-77.4],t:[17.6,H+2.4,-86.2],f:75.9,img:'p-plaza.jpg'},
hill:{p:[25.8,H+1.6,-73.6],t:[35.8,H+2.4,-73.4],f:75.9,img:'p-hill.jpg'},
walk:{p:[1.2,B2+1.6,-50.8],t:[.9,B2+1.25,-45],f:75.9,img:'p-walk.jpg'},
court:{p:[-29.6,C+1.6,-39.6],t:[-20,C+2.9,-39.9],f:75.9,img:'p-court.jpg'},
pilo:{p:[-21.5,C+1.6,-45.6],t:[-28,C+3,-47.9],f:75.9,img:'p-pilo.jpg'},
alley:{raw:1,p:[-41.4,C+2.75,-78.7],t:[-20,C+3.1,-79.1],f:50},
upyard:{raw:1,p:[-43,C+2.8,-77.6],t:[-38,C+2.9,-86.2],f:74.3},
pier:{raw:1,p:[-39.7,C+2.5,-69.6],t:[-39.9,C+3.6,-58],f:50},
rear:{raw:1,p:[-44.6,C+4,-87.5],t:[-38,C+4.9,-73.4],f:74.3},
west:{raw:1,p:[-50.5,3.1,37],t:[-41,6.4,0],f:62}};
// 시점도 실제 위치로 옮긴다
for(const[k,q]of Object.entries(VIEW))if(!q.raw){const f=MAPS[/^(gate|drop|inside|busstop|walltop|drive|street|gatebar|barin)$/.test(k)?'gate':'m'];const d=[q.t[0]-q.p[0],q.t[2]-q.p[2]];[q.p[0],q.p[2]]=f(q.p[0],q.p[2]);[q.t[0],q.t[2]]=f==GF?GF(q.t[0],q.t[2]):[q.p[0]+d[0],q.p[2]+d[1]]}
const ctl=new OrbitControls(cam,ren.domElement);Object.assign(ctl,{maxPolarAngle:PI*.97,minDistance:.3,maxDistance:420,enableDamping:true,dampingFactor:.12,zoomToCursor:true});
/* 자유 이동: 땅 가까이에서는 제자리에서 고개를 돌리고 걷는다. 높은 곳에서는 땅을 잡고 돌리고 날아다닌다 */
const GM=new Set([M.sand,M.cc,M.pave,M.road,M.road2,M.chk,M.block,M.ground,M.zig,M.stair,M.stand,M.granite,M.gran,M.lawn,M.soil,M.soil2,M.yard,M.walk,M.track,M.stripe,M.paveY,M.gutter,M.dry,M.gray]),GND=scene.children.filter(o=>GM.has(o.userData.src||o.material?.userData.src||o.material)),SM=new Set([M.emb,M.wallp,M.stone,M.cstone,M.dstone,M.rubble,M.wst]),AIM=scene.children.filter(o=>o.isMesh&&!o.isPoints&&o.material&&!(o.material.alphaTest>0)&&o.geometry!==THIN&&o.geometry.type!='IcosahedronGeometry'&&![M.bark,M.pinebark,M.mesh,M.steel,M.pipe,M.trim].includes(o.material.userData?.src||o.material)&&o!==sky),SOLID=GND.concat(scene.children.filter(o=>SM.has(o.userData.src||o.material?.userData.src||o.material))),gray=new T.Raycaster,DOWN=V(0,-1,0);
const ground=(x,y,z)=>{gray.set(V(x,y,z),DOWN);for(const h of gray.intersectObjects(GND,false))if(!h.face||Math.abs(h.face.normal.y)>.45)return h.point.y;return 0};
const look=()=>ctl.target.clone().sub(cam.position).normalize(),alt=()=>cam.position.y-ground(cam.position.x,cam.position.y+.2,cam.position.z),eye=()=>!curF&&alt()<3.6;
// 화면은 그대로 두고 회전 중심만 옮긴다
const anchor=()=>{const L=look(),e=eye(),d=ctl.target.distanceTo(cam.position),h=Math.max(6,alt()),k=e?.5:Math.min(180,Math.max(3,aim(innerWidth/2,VT+VH/2).distanceTo(cam.position)));ctl.target.copy(cam.position).addScaledVector(L,k);ctl.panSpeed=e?18:1;ctl.rotateSpeed=e?.34:.65;ctl.enableZoom=!e;return e};
const held=new Set,KEY={KeyW:'f',ArrowUp:'f',KeyS:'b',ArrowDown:'b',KeyA:'l',KeyD:'r',ArrowLeft:'tl',ArrowRight:'tr',KeyE:'u',PageUp:'u',KeyQ:'d',PageDown:'d'};let fast=1,gy=null;
const MOUSE=matchMedia('(hover:hover) and (pointer:fine)').matches;if(MOUSE){$('#tip').textContent=$('#tip').dataset.pc;$('#tip').className='pc'}let tipT;const free=()=>{fxLeft=25;simOff();go=null;compare(false);mark('');if(!MOUSE)$('#tip').hidden=true;else if(!$('#tip').hidden)tipT??=setTimeout(()=>{$('#tip').hidden=true;tipT=undefined},9000);if(!$('#home').hidden)sheet()};
// 걷다가 벽에 닿으면 벽을 따라 미끄러진다
const wallM=new Set([M.brick,M.brickR,M.cream,M.gwhite,M.emb,M.wallp,M.metal,M.gyel,M.gbrick]),WALLS=scene.children.filter(o=>wallM.has(o.userData.src||o.material?.userData.src||o.material)),wray=new T.Raycaster;
const bump=(o,m)=>{const l=Math.hypot(m.x,m.z);if(l<1e-4)return;wray.set(V(o.x,o.y-.5,o.z),V(m.x/l,0,m.z/l));wray.far=l+.6;const h=wray.intersectObjects(WALLS,false)[0];if(!h)return;const n=h.face.normal.clone().transformDirection(h.object.matrixWorld).setY(0).normalize(),s=m.x*n.x+m.z*n.z;if(s<0){m.x-=n.x*s;m.z-=n.z*s}};
function step(dt,keys=held){const e=anchor(),a=alt(),v=(e?5.5:Math.max(7,a*.9))*fast*dt,L=look(),f=V(L.x,0,L.z);if(f.lengthSq()<1e-4)f.set(0,0,-1).applyQuaternion(cam.quaternion).setY(0);f.normalize();const s=V(-f.z,0,f.x),m=V(),n=k=>keys.has(k)?1:0;
 m.addScaledVector(f,n('f')-n('b')).addScaledVector(s,n('r')-n('l'));if(m.lengthSq())m.normalize().multiplyScalar(v);const up=(n('u')-n('d'))*Math.max(4,a*.8)*dt*fast;m.y=up;
 const p=cam.position,o=p.clone();if(e)bump(p,m);p.add(m);p.x=Math.min(260,Math.max(-260,p.x));p.z=Math.min(300,Math.max(-240,p.z));p.y=Math.min(330,p.y);
 // 걷는 동안에는 계단과 언덕을 따라 오르내린다
 const g=ground(p.x,p.y+(e?.15:1),p.z);if(e&&!up)p.y+=(g+1.6-p.y)*Math.min(1,dt*9);if(p.y<g+1.2)p.y=g+1.2;
 ctl.target.add(p.clone().sub(o));const t=(n('tl')-n('tr'))*1.5*dt;if(t){const[a1,b1]=e?[ctl.target,p]:[p,ctl.target];a1.sub(b1).applyAxisAngle(V(0,1,0),t).add(b1)}draw()}
addEventListener('keydown',e=>{if(tour||/^(INPUT|BUTTON)$/.test(e.target.tagName)&&e.code.startsWith('Arrow')&&e.target.id==='s'||e.target.id==='find'||e.ctrlKey||e.metaKey||e.altKey)return;fast=e.shiftKey?2.5:1;const k=KEY[e.code];if(k){e.preventDefault();if(!held.size)free();held.add(k)}});
addEventListener('keyup',e=>{fast=e.shiftKey?2.5:1;held.delete(KEY[e.code])});addEventListener('blur',()=>held.clear());
document.querySelectorAll('[data-m]').forEach(e=>{const k=e.dataset.m,off2=()=>{held.delete(k);clearInterval(e.t)};e.addEventListener('pointerdown',v=>{v.preventDefault();e.setPointerCapture(v.pointerId);free();if(k=='zi'||k=='zo'){const go1=()=>zoomBy(k=='zi'?.16:-.16);go1();clearInterval(e.t);e.t=setInterval(go1,90);return}held.add(k)});for(const n of['pointerup','pointercancel','lostpointercapture'])e.addEventListener(n,off2);e.addEventListener('contextmenu',v=>v.preventDefault());e.addEventListener('click',v=>{if(!v.detail){free();if(k=='zi'||k=='zo')return zoomBy(k=='zi'?.4:-.4);for(let i=0;i<10;i++)step(.04,new Set([k]))}})});
/* 마우스는 지도처럼: 왼쪽 끌기=잡아서 옮기기, 휠=가리킨 곳으로 확대·축소, 오른쪽(또는 Shift+왼쪽) 끌기=돌려 보기, 두 번 누르기=그 자리에 서기 */
const aimRay=new T.Raycaster,aim=(x,y)=>{aimRay.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-(y-VT)/VH*2),cam);const L=aimRay.ray.direction,h=aimRay.intersectObjects(AIM,false).find(h=>h.object.visible&&!h.object.material.clippingPlanes?.some(q=>q.distanceToPoint(h.point)<0));return h&&h.distance<600?h.point:cam.position.clone().addScaledVector(L,Math.max(25,alt()*2))};
let zoom=null,grab=null,rise=false;ctl.mouseButtons={LEFT:null,MIDDLE:T.MOUSE.ROTATE,RIGHT:T.MOUSE.ROTATE};
const zoomBy=(k,x=innerWidth/2,y=VT+VH/2)=>{free();if(!zoom||zoom.k*k<0||Math.hypot(x-zoom.x,y-zoom.y)>6)zoom={k:0,x,y,p:aim(x,y)};zoom.k=Math.max(-1.6,Math.min(1.6,zoom.k+k));draw()};
ren.domElement.addEventListener('wheel',e=>{e.preventDefault();e.stopImmediatePropagation();if(tour||grab)return;const d=e.deltaY*(e.deltaMode==1?33:e.deltaMode==2?400:1);zoomBy(-Math.max(-160,Math.min(160,d*(e.ctrlKey?5:1)))*.0022,e.clientX,e.clientY)},{passive:false,capture:true});
// 가리킨 곳(p)이 화면의 같은 자리에 머물게 다가가거나 물러난다. 땅에서 물러날 때는 차츰 떠올라 내려다본다
function zoomTick(dt){const z=zoom,q=Math.abs(z.k)<.004?z.k:z.k*(1-Math.exp(-dt*11)),p=cam.position,L=look(),v=p.clone().sub(z.p),d=v.length()||1;z.k-=q;
 let n=d*Math.exp(-q);if(q>0)n=Math.max(Math.min(d,3),n);else n=Math.max(n,d-q*4);
 if(q<0){v.divideScalar(d);const el=Math.asin(Math.max(-1,Math.min(1,v.y))),up=Math.max(el,Math.min(.7,(n-6)*.016)),r=V(-L.z,0,L.x).normalize();if(up>el&&r.lengthSq()>.5&&Math.hypot(v.x,v.z)>.05){const a=Math.min(up-el,dt*1.2),ax=V(v.z,0,-v.x).normalize();v.applyAxisAngle(ax,-a);L.applyAxisAngle(r,-a)}p.copy(z.p).addScaledVector(v,n);rise=true}
 else p.copy(z.p).addScaledVector(v.divideScalar(d),n);
 p.x=Math.min(260,Math.max(-260,p.x));p.z=Math.min(230,Math.max(-240,p.z));p.y=Math.min(130,p.y);ctl.target.copy(p).addScaledVector(L,Math.max(2,Math.min(120,n)));if(!z.k||q>0&&n<=3||q<0&&p.y>=130)zoom=null;draw()}
{const el=ren.domElement,hit=(e,h,o)=>{aimRay.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-(e.clientY-VT)/VH*2),cam);const d=aimRay.ray.direction,t=(h-cam.position.y)/d.y,far=o+60;return d.y<-.02&&t>0&&t<far?cam.position.clone().addScaledVector(d,t):null};
 el.addEventListener('pointerdown',e=>{if(e.pointerType!='mouse'||tour)return;ctl.mouseButtons.LEFT=e.shiftKey||e.ctrlKey||e.metaKey?T.MOUSE.PAN:null;zoom=null;if(e.button||ctl.mouseButtons.LEFT!==null)return;const p=aim(e.clientX,e.clientY);grab={p,y:Math.min(p.y,cam.position.y-1.2),x0:e.clientX,y0:e.clientY,x:e.clientX,v:e.clientY,d:cam.position.distanceTo(p),on:false};el.setPointerCapture(e.pointerId)},{capture:true});
 el.addEventListener('pointermove',e=>{const g=grab;if(!g||e.pointerType!='mouse')return;if(!g.on){if(Math.hypot(e.clientX-g.x0,e.clientY-g.y0)<4)return;g.on=true;free();el.style.cursor='grabbing';g.at=hit({clientX:g.x0,clientY:g.y0},g.y,g.d)}
  // 땅을 잡고 끈다. 지평선 가까이를 잡았으면 끈 만큼만 움직인다
  const h=g.at&&hit(e,g.y,g.d),m=V();if(h)m.copy(g.at).sub(h);else{const L=look(),f=V(L.x,0,L.z).normalize(),k=Math.min(60,Math.max(4,g.d))/VH*1.4;m.addScaledVector(f,(e.clientY-g.v)*k).addScaledVector(V(-f.z,0,f.x),-(e.clientX-g.x)*k)}g.x=e.clientX;g.v=e.clientY;m.y=0;const w=Math.max(12,g.d);if(m.length()>w)m.setLength(w);
  const p=cam.position,o=p.clone();if(eye())bump(p,m);else rise=true;p.add(m);p.x=Math.min(260,Math.max(-260,p.x));p.z=Math.min(300,Math.max(-240,p.z));ctl.target.add(p).sub(o);if(!h)g.at=null;draw()});
 for(const n of['pointerup','pointercancel','lostpointercapture'])el.addEventListener(n,()=>{grab=null;el.style.cursor=''})}
let fov=75.9,go=null,dirty=2,cur='all';function draw(){dirty=2}
ren.shadowMap.autoUpdate=false;const off=sun.position.clone().sub(sun.target.position),lit=V(1e9);let litWide=false;
const lens=()=>{const a=innerWidth/VH,t=Math.tan(fov*PI/360);cam.aspect=a;cam.fov=a>16/9?Math.atan(t*16/9/a)*360/PI:fov;cam.updateProjectionMatrix()};
const compare=on=>{if(on)$('#photo').src=VIEW[cur].img;for(const s of['#photo','#s','#bar'])$(s).hidden=!on;$('#cmp').setAttribute('aria-pressed',on)};
const mark=v=>{document.querySelectorAll('[data-v]').forEach(e=>e.setAttribute('aria-pressed',e.dataset.v===v));$('#cmp').hidden=!(v&&VIEW[v].img)};
function view(v,now){const q=VIEW[v];cur=v;if(curF)setFloor(0);compare(false);mark(v);fly(q,now)}
const gentle=matchMedia('(prefers-reduced-motion:reduce)');
function fly(q,now){go={k:now?1:0,s:q.s||1.1,hop:q.s||gentle.matches?0:1,p0:cam.position.clone(),t0:ctl.target.clone(),f0:fov,p:V(...q.p),t:V(...q.t),f:q.f};draw()}
document.querySelectorAll('[data-v]').forEach(e=>e.onclick=()=>{view(e.dataset.v);$('#tip').hidden=false;if(e.dataset.v=='all'||innerWidth<=700)sheet()});
$('#cmp').onclick=()=>{const on=$('#photo').hidden;if(on)view(cur,true);compare(on)};
$('#s').oninput=e=>document.body.style.setProperty('--p',e.target.value+'%');
// 층 버튼과 교실 목록
document.querySelectorAll('[data-f]').forEach(e=>e.onclick=()=>{const f=+e.dataset.f;compare(false);if(!f)return view('all');if(moodNow!='day')mood('day');setFloor(f);mark('');const tall=innerWidth<innerHeight;fly(tall?{p:[-4,146,20],t:[-4,G+f*2,-50],f:62}:{p:[14,100,10],t:[14,G+f*2,-51],f:46})});
const list=$('#list'),find=$('#find'),dlg=$('#rooms');
let kindNow='class';
document.querySelectorAll('[data-kind]').forEach(e=>e.onclick=()=>{kindNow=e.dataset.kind;find.value='';show();list.scrollTop=0});
function show(){const q=find.value.trim().replace(/\s/g,'');list.textContent='';let n=0;document.querySelectorAll('[data-kind]').forEach(e=>e.setAttribute('aria-pressed',!q&&e.dataset.kind==kindNow));
 const add=(title,rs,name=r=>r.name)=>{if(!rs.length)return;const h=document.createElement('h3');h.textContent=title;const d=document.createElement('div');d.className='g3';for(const r of rs){n++;const e=document.createElement('button');e.textContent=name(r);e.onclick=()=>{if(innerWidth<=700)sheet();compare(false);if(moodNow!='day')mood('day');goRoom(r)};d.append(e)}list.append(h,d)},
  all=RD.rooms.filter(r=>!r.hidden),cls=r=>/^\d-\d+$/.test(r.name),wc=r=>/화장실/.test(r.name),floorsOf=t=>{for(const k in BN2)for(let f=1;f<=maxF[k];f++)add(`${BN2[k]} ${f}층`,all.filter(r=>r.b==k&&r.f==f&&t(r)))};
 if(q)floorsOf(r=>(r.name+BN2[r.b]).replace(/\s/g,'').includes(q));
 else if(kindNow=='class')for(const g of[1,2,3])add(`${g}학년`,all.filter(r=>cls(r)&&r.name[0]==g).sort((a,b)=>a.name.slice(2)-b.name.slice(2)));
 else{floorsOf(r=>!cls(r)&&!wc(r)&&!/^홀$|계단|엘리베이터/.test(r.name));add('화장실',all.filter(wc),r=>`${BN2[r.b]} ${r.f}층 ${r.name.replace('화장실','')}`)}
 if(!n){const p=document.createElement('p');p.textContent='찾는 교실이 없어요. 이름을 짧게 넣어 보세요.';list.append(p)}}
// 왼쪽(휴대폰은 아래) 창은 한 번에 하나만 연다
const sheet=id=>{for(const s of['home','places','rooms','guide','visit','share','install'])$('#'+s).hidden=s!==id;document.querySelectorAll('[aria-controls]').forEach(e=>e.setAttribute('aria-expanded',e.getAttribute('aria-controls')===id));document.body.classList.toggle('rooms',id=='rooms')};
find.oninput=show;const toggle=o=>{sheet(o?'rooms':null);if(o){show();if(innerWidth>700)find.focus()}};$('#open').onclick=()=>toggle(dlg.hidden);
$('#placebtn').onclick=()=>{const o=$('#places').hidden;sheet(o?'places':null);if(o)$('#mainrooms').replaceChildren(...RD.rooms.filter(r=>!r.hidden&&!/^\d-\d+$|화장실|계단|^홀$|엘리베이터|준비실|휴게실|탈의실|실장실/.test(r.name)).map(r=>{const e=document.createElement('button');e.textContent=r.name;e.onclick=()=>{if(innerWidth<=700)sheet();compare(false);if(moodNow!='day')mood('day');goRoom(r)};return e}))};$('#brand').onclick=()=>sheet($('#home').hidden?'home':null);
document.querySelectorAll('[data-go]').forEach(e=>e.onclick=()=>$('#'+e.dataset.go).click());document.querySelectorAll('[data-close]').forEach(e=>e.onclick=()=>{const b=document.querySelector(`[aria-controls=${e.closest('.sheet').id}]`);sheet();(b||$("#brand")).focus()});
addEventListener('keydown',e=>{const s=document.querySelector('.sheet:not([hidden])');if(e.key=='Escape'&&s)s.querySelector('[data-close]').click()});
// 누르기: 층 보기에서는 교실 이름, 밖에서는 그 자리로 걸어가기(건물을 누르면 가까이 가기)
const spot=mesh(new T.RingGeometry(.42,.6,40).rotateX(-PI/2),new T.MeshBasicMaterial({color:'#ffd23f',transparent:true,opacity:.95,depthWrite:false,side:T.DoubleSide,toneMapped:false}),0,0,0);spot.castShadow=spot.receiveShadow=spot.visible=false;
const seen=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true};
function goTo(ray){const near=eye(),h=ray.intersectObjects(scene.children,true).find(h=>h.object!==spot&&h.object!==sky&&!h.object.isSprite&&!h.object.isPoints&&seen(h.object));if(!h||Math.hypot(h.point.x,h.point.z)>230)return;
 const P=h.point,L=look(),flat=(!h.face||Math.abs(h.face.normal.y)>.45)&&P.y-ground(P.x,P.y+.3,P.z)<.5,out=P.x<-95||P.x>105||P.z<-125||P.z>185;free();
 if(near||flat&&!out){const D=P.clone().sub(cam.position).setY(0),l=D.length();D.normalize();if(!flat)P.addScaledVector(D,-Math.min(2.5,l));if(near&&l>45)P.copy(cam.position).addScaledVector(D,45);
  const y=ground(P.x,(near&&!flat?cam.position.y:P.y)+.6,P.z);if(!near)L.setY(0).normalize();spot.position.set(P.x,y+.05,P.z);spot.visible=true;fly({p:[P.x,y+1.6,P.z],t:[P.x+L.x*25,y+1.6+L.y*25,P.z+L.z*25],f:near?fov:72,s:near?Math.min(2.2,Math.max(.7,l/11)):2})}
 else{const d=cam.position.distanceTo(P),n=Math.max(26,d*.5),C=P.clone().addScaledVector(L,-n);C.y=Math.max(C.y,ground(C.x,200,C.z)+8);fly({p:C.toArray(),t:P.toArray(),f:fov,s:1.3})}}
{const ray=new T.Raycaster,m=new T.Vector2;let sx,sy,st,fingers=0;ren.domElement.addEventListener('pointerdown',e=>{sx=e.clientX;sy=e.clientY;st=e.timeStamp;fingers=e.isPrimary?1:2});ren.domElement.addEventListener('pointerup',e=>{if(e.button||fingers>1||e.timeStamp-st>450||Math.hypot(e.clientX-sx,e.clientY-sy)>8||sim||tour)return;m.set(e.clientX/innerWidth*2-1,1-(e.clientY-VT)/VH*2);ray.setFromCamera(m,cam);if(!curF)return e.pointerType=='mouse'?0:goTo(ray);const h=ray.intersectObjects(pick.filter(p=>p.userData.f==curF))[0];if(h)goRoom(h.object.userData)});ren.domElement.addEventListener('dblclick',e=>{if(sim||tour||curF)return;m.set(e.clientX/innerWidth*2-1,1-(e.clientY-VT)/VH*2);ray.setFromCamera(m,cam);goTo(ray)})}
ctl.addEventListener('start',()=>{zoom=null;free();anchor()});ctl.addEventListener('change',draw);
// 카카오톡 같은 앱 안의 화면은 위아래 막대가 움직이면서 페이지가 밀린다. 실제로 보이는 칸에 화면 전체를 맞춘다
const vv=window.visualViewport,size=()=>{if(vv&&Math.abs(vv.scale-1)>.02)return;scrollTo(0,0);VH=vv?Math.round(vv.height):innerHeight;VT=vv?vv.offsetTop:0;const s=document.body.style;s.height=VH+'px';s.transform=`translateY(${VT}px)`;ren.setSize(innerWidth,VH);lens();draw()};for(const n of['resize','pageshow'])addEventListener(n,size);
if(vv){for(const n of['resize','scroll'])vv.addEventListener(n,size);setInterval(()=>{if(Math.round(vv.height)!=VH||vv.offsetTop!=VT||scrollY)size()},500)}
let last=0,moved=0,px,py,pz;
ren.setAnimationLoop(t=>{const gap=t-last,dt=Math.min(.12,gap/1000);last=t;
 if(go){go.k=Math.min(1,go.k+dt/go.s);const e=go.k*go.k*(3-2*go.k);cam.position.lerpVectors(go.p0,go.p,e);cam.position.y+=go.hop*Math.sin(PI*e)*Math.min(18,go.p0.distanceTo(go.p)*.25);ctl.target.lerpVectors(go.t0,go.t,e);fov=go.f0+(go.f-go.f0)*e;lens();if(go.k===1){go=null;spot.visible=false}draw()}else spot.visible=false;
 simTick(dt);showTick(dt);seasonTick(dt);flagTick(dt,t);ledTick(t);if(held.size){zoom=null;step(dt)}if(zoom)go?zoom=null:zoomTick(dt);ctl.update();
 const p=cam.position;if(!go&&!(sim&&auto)&&!tour&&px!==undefined&&(p.x!==px||p.y!==py||p.z!==pz)){const o=p.clone(),q=V(px,py,pz),m=o.clone().sub(q);
  // 확대하거나 끌 때 땅·언덕·옹벽을 뚫고 들어가려 하면 그 앞에서 멈춘다
  gray.set(q,m.clone().normalize());gray.far=m.length()+.3;if(!rise&&gray.intersectObjects(SOLID,false).length){p.copy(q);zoom=null}gray.far=Infinity;p.y=Math.max(p.y,ground(p.x,rise?200:Math.max(p.y,py)+1.5,p.z)+1.2);if(!p.equals(o)){ctl.target.add(p).sub(o);draw()}}rise=false;px=p.x;py=p.y;pz=p.z
 const nr=Math.min(2,Math.max(.1,p.y/50));if(Math.abs(nr-cam.near)>.02){cam.near=nr;cam.updateProjectionMatrix()}   // 멀리서 볼 때 바닥이 겹쳐 깜빡이지 않게
 if(dirty>0){dirty--;moved=t;if(rested){rested=false;frames=slow=0}else if(++frames>3){slow+=Math.min(gap,500);if(frames>=15){if(slow/12>28&&quick>1)quick=Math.max(1,quick*.8);frames=slow=0}}ratio(Math.min(quick,fine()));sky.position.copy(p);
  const f=ctl.target.clone().lerp(p,.25);f.y=4;if(tour)f.copy(tour.s.c);const wide=p.y>45||!!tour;if(!go&&(f.distanceTo(lit)>(wide?28:10)||wide!==litWide)){litWide=wide;const q=sun.shadow.camera,k=wide?1.75:1;q.left=-62*k;q.right=62*k;q.top=55*k;q.bottom=-55*k;q.updateProjectionMatrix();lit.copy(f);sun.target.position.copy(f);sun.position.copy(f).add(off);sun.target.updateMatrixWorld();ren.shadowMap.needsUpdate=true}
  ren.render(scene,cam)}else if(!rested&&t-moved>300){rested=true;if(ren.getPixelRatio()<fine()-.01){ratio(fine());ren.render(scene,cam)}}});
size();view('all',true);tick();setInterval(tick,20000);$('#load').remove();sheet('home');
window.__cam=()=>[...cam.position.toArray(),...look().toArray()].map(v=>+v.toFixed(2));window.__info=()=>({calls:ren.info.render.calls,tris:ren.info.render.triangles});
window.__view=v=>{sheet();if(v.startsWith('c:')){const a=v.slice(2).split(',').map(Number);VIEW.c={raw:1,p:a.slice(0,3),t:a.slice(3,6),f:a[6]};v='c'}if(v=='top'){VIEW.top={raw:1,p:[6,224,8.5],t:[6,0,8.4],f:57};v='top'}if(v[0]=='f'){document.querySelector(`[data-f="${v[1]}"]`).click()}else if(v.startsWith('room:'))goRoom(RD.rooms.find(r=>r.name==v.slice(5)));else return view(v,true);if(go)go.k=.999};
/* ---------- 차량·주차 안내: 모든 장면이 시각 t의 함수라서 앞뒤로 자유롭게 넘길 수 있다 ---------- */
const basic=(c,o={})=>new T.MeshBasicMaterial({color:c,toneMapped:false,...o}),SG=new T.Group;SG.visible=false;scene.add(SG);
// 길: 지나는 점들을 잇고 1m마다 땅 높이를 잰다
function track(pts,y0=7.5){const c=new T.CatmullRomCurve3(pts.map(([x,z])=>V(x,0,z)),false,'centripetal');c.arcLengthDivisions=1500;const L=c.getLength(),n=Math.ceil(L),P=[...Array(n+1)].map((_,i)=>c.getPointAt(i/n));let y=null;for(const p of P){const g=ground(p.x,y===null?y0:y+1.6,p.z);y=p.y=y!==null&&g<y-2.5?y:g}const raw=P.map(p=>p.y);
 const Y=P.map((_,i)=>{let s=0,k=0;for(let j=Math.max(0,i-2);j<=Math.min(n,i+2);j++){s+=P[j].y;k++}return s/k});P.forEach((p,i)=>p.y=Math.max(Y[i],raw[i]-.03));
 const at3=s=>{const u=Math.min(n-1e-4,Math.max(0,s/L*n)),i=u|0;return P[i].clone().lerp(P[i+1],u-i)};
 return{L,at:at3,top:s=>{const u=Math.min(n-1e-4,Math.max(0,s/L*n)),i=u|0;return raw[i]+(raw[i+1]-raw[i])*(u-i)+.2},dir:(s,w=1.3)=>at3(Math.min(L,s+w)).sub(at3(Math.max(0,s-w))).normalize(),mark:([x,z])=>{let b=0,d=1e9;P.forEach((p,i)=>{const q=(p.x-x)**2+(p.z-z)**2;if(q<d){d=q;b=i}});return b/n*L}}}
// 출발·정지가 부드러운 움직임
const mover=(tr,s0)=>({tr,s:s0,s0,legs:[],go(t,to,v=8,a=3){const D=Math.max(0,to-this.s),vm=Math.min(v,Math.sqrt(D*a)),d=D?D/vm+vm/a:0;this.legs.push({t,d,D,vm,a,s:this.s});this.s=to;return t+d},
 at(t){let s=this.s0,v=0;for(const l of this.legs){if(t<l.t)break;const u=Math.min(t-l.t,l.d),ta=l.vm/l.a;s=l.s+(u<ta?l.a*u*u/2:u>l.d-ta?l.D-l.a*(l.d-u)**2/2:l.vm*(u-ta/2));v=u>=l.d?0:Math.min(l.vm,l.a*u,l.a*(l.d-u))}return{s,v}},
 when(s){let t=0;while(t<400&&this.at(t).s<s-.05)t+=.1;return t}});
// 글씨 표지
function board(text,bg,h=1.1,fg='#fff'){const q=document.createElement('canvas').getContext('2d');q.font=`700 96px ${FN}`;const w=q.measureText(text).width+90,c=canvas(w,150,g=>{g.fillStyle=bg;g.beginPath();g.roundRect(4,4,w-8,142,26);g.fill();g.lineWidth=7;g.strokeStyle='#fff';g.stroke();g.fillStyle=fg;g.font=`700 96px ${FN}`;g.textAlign='center';g.textBaseline='middle';g.fillText(text,w/2,80)}),t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const m=new T.Sprite(new T.SpriteMaterial({map:t,depthTest:false,toneMapped:false,fog:false}));m.scale.set(h*w/150,h,1);m.renderOrder=12;return m}
// 바닥에 흐르는 화살표 길
function trail(tr,a,z,w,color,mark){const n=Math.ceil(z-a),p=[],u=[];for(let i=0;i<n;i++){const q=[i,i+1].map(k=>{const s=a+(z-a)*k/n,c=tr.at(s),d=tr.dir(s),x=-d.z*w/2,y=d.x*w/2;const h=tr.top(s);return[[c.x-x,h,c.z-y],[c.x+x,h,c.z+y],s/1.7]});p.push(...q[0][0],...q[0][1],...q[1][1],...q[0][0],...q[1][1],...q[1][0]);u.push(0,q[0][2],1,q[0][2],1,q[1][2],0,q[0][2],1,q[1][2],0,q[1][2])}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));const t=new T.CanvasTexture(canvas(128,128,g=>{g.fillStyle=color;g.fillRect(0,0,128,128);g.strokeStyle='#fff';g.lineWidth=17;g.beginPath();if(mark=='x'){g.moveTo(38,38);g.lineTo(90,90);g.moveTo(90,38);g.lineTo(38,90)}else{g.moveTo(28,86);g.lineTo(64,46);g.lineTo(100,86)}g.stroke()}));t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;const m=new T.Mesh(g,basic(0xffffff,{map:t,transparent:true,opacity:.88,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6}));m.frustumCulled=false;m.renderOrder=3;m.userData.flow=mark!='x';return m}
const shade=(w,l)=>{const t=new T.CanvasTexture(canvas(64,64,g=>{const q=g.createRadialGradient(32,32,6,32,32,32);q.addColorStop(0,'rgba(0,0,0,.6)');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(0,0,64,64)})),g=new T.PlaneGeometry(l,w);g.rotateX(-PI/2);const m=new T.Mesh(g,basic(0xffffff,{map:t,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}));m.position.y=.05;return m};
// 모형 자동차: 특정 차종이 아닌 큰 세단과 SUV. 단면을 이어 붙인 곡면 차체에 창, 등, 바퀴를 얹는다
function car(color,suv){const g=new T.Group,paint=new T.MeshPhysicalMaterial({color,roughness:.3,metalness:.45,clearcoat:1,clearcoatRoughness:.05,envMapIntensity:1.1,side:T.DoubleSide}),gl=std('#0f161c',.06,.55,{side:T.DoubleSide}),trim=std('#17191b',.65,0,{side:T.DoubleSide}),chrome=std('#cfd4d8',.2,.9,{side:T.DoubleSide}),head=std('#f4f8ff',.15,.1,{emissive:'#dfeaff',emissiveIntensity:.55,side:T.DoubleSide}),tail=std('#a01218',.25,.1,{emissive:'#7a0a0e',emissiveIntensity:.5,side:T.DoubleSide});
 const add=(geo,m)=>{const o=new T.Mesh(geo,m);g.add(o);return o},box=(m,x0,x1,y0,y1,z0,z1)=>{const o=add(BOX,m);o.scale.set(x1-x0,y1-y0,z1-z0);o.position.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);return o};
 // 매끈하게 이은 값, 격자 면
 const val=(K,k,j)=>{let i=0;while(i<K.length-2&&k>K[i+1][0])i++;const a=K[i],c=K[i+1],h=c[0]-a[0],t=(k-a[0])/h,s=(p,q)=>p&&q?(q[j]-p[j])/(q[0]-p[0]):0,m0=s(K[i-1]||a,c),m1=s(a,K[i+2]||c),t2=t*t,t3=t2*t;return(2*t3-3*t2+1)*a[j]+(t3-2*t2+t)*h*m0+(-2*t3+3*t2)*c[j]+(t3-t2)*h*m1};
 const grid=(f,u0,u1,nu,v0,v1,nv,m)=>{const p=[],ix=[];for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++)p.push(...f(u0+(u1-u0)*i/nu,v0+(v1-v0)*j/nv));for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=i*(nv+1)+j,c=a+nv+1;ix.push(a,c,a+1,a+1,c,c+1)}const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(p,3));q.setIndex(ix);q.computeVertexNormals();return add(q,m)},pw2=(v,e)=>Math.sign(v)*Math.abs(v)**e,R1=PI/180;
 // 차체: [앞뒤 위치, 아래, 위, 반폭]
 const B=suv?[[-2.36,.5,1.02,.8],[-2.3,.36,1.12,.88],[-2.1,.3,1.17,.93],[-1.2,.28,1.17,.955],[0,.28,1.14,.955],[1.1,.28,1.14,.95],[1.7,.29,1.12,.945],[2.12,.31,1.08,.92],[2.31,.35,1.02,.87],[2.39,.46,.92,.8]]
  :[[-2.46,.46,.9,.74],[-2.38,.34,1.01,.84],[-2.1,.27,1.06,.9],[-1.3,.23,1.05,.935],[0,.22,.99,.94],[1.05,.22,.985,.935],[1.7,.24,.95,.925],[2.15,.26,.9,.89],[2.38,.3,.84,.82],[2.47,.42,.75,.73]],
  body=(x,a,o=0)=>{const y0=val(B,x,1),y1=val(B,x,2),w=val(B,x,3),c=Math.cos(a*R1),s=Math.sin(a*R1),yc=y0+(y1-y0)*.52;return[x,yc+pw2(s,.5)*((s>0?y1-yc:yc-y0)+o),pw2(c,s>0?.42:.3)*(w+o)]},X0=B[0][0],X1=B.at(-1)[0];
 grid((x,a)=>body(x,a),X0,X1,64,0,360,72,paint);for(const x of[X0,X1])grid((r,a)=>{const p=body(x,a),q=(B.find(b2=>b2[0]==x)[1]+B.find(b2=>b2[0]==x)[2])/2;return[x+(x>0?1:-1)*.03*(1-r*r),q+(p[1]-q)*r,p[2]*r]},.02,1,6,0,360,48,paint);
 // 지붕: [높이 비율, 뒤끝, 앞끝, 반폭]. 앞뒤로 굽은 네모 고리를 쌓는다
 const yb=suv?1.1:.96,yt=suv?1.7:1.45,C=suv?[[0,-2.26,1.3,.9],[.5,-2.2,.93,.85],[.85,-2.1,.62,.78],[1,-1.98,.4,.7]]:[[0,-2.0,1.36,.87],[.5,-1.62,.86,.78],[.85,-1.22,.4,.69],[1,-.95,.1,.6]],
  cab=(t,a,o=0)=>{const xr=val(C,t,1),xf=val(C,t,2),w=val(C,t,3),c=Math.cos(a*R1),s=Math.sin(a*R1);return[(xr+xf)/2+pw2(c,.42)*((xf-xr)/2+o),yb+(yt-yb)*(1-(1-t)**1.25)+o*.3,pw2(s,.36)*(w+o)]};
 grid((t,a)=>cab(t,a),0,1,18,0,360,96,paint);grid((r,a)=>{const p=cab(1,a),x=(val(C,1,1)+val(C,1,2))/2;return[x+(p[0]-x)*r,p[1]+.035*(1-r*r),p[2]*r]},.01,1,8,0,360,64,suv?trim:paint);
 // 창: 앞유리, 뒷유리, 옆 창(앞뒤 두 칸 + 쪽창)과 은색 테두리
 grid((t,a)=>cab(t,a,.008),.1,.93,12,-34,34,20,gl);grid((t,a)=>cab(t,a,.008),suv?.34:.14,.9,10,146,214,20,gl);
 const T0=suv?.13:.14,T1=.84,sides=suv?[[50,86],[88.5,116],[118.5,134]]:[[50,87],[89.5,124]];for(const s of[1,-1]){for(const[a,e]of sides)grid((t,a)=>cab(t,a*s,.008),T0,T1,10,a,e,16,gl);
  grid((t,a)=>cab(t,a*s,.012),T0-.035,T0-.005,1,48,suv?135:126,24,chrome);
  // 문틈, 손잡이, 아랫단, 거울
  for(const x of suv?[1.02,.02,-1.0]:[.98,-.02,-1.02])grid((d,a)=>body(x+d,s>0?a:180-a,.003),-.006,.006,1,-32,30,14,trim);for(const x of suv?[.18,-.84]:[.14,-.86]){const z=val(B,x,3);box(suv?trim:chrome,x-.11,x+.11,suv?.96:.83,suv?.99:.86,s>0?z-.02:-z-.018,s>0?z+.018:-z+.02)}
  grid((x,a)=>body(x,s>0?a:180-a,.012),suv?-2.05:-1.0,suv?2.05:1.0,30,suv?-60:-58,suv?-20:-40,6,suv?trim:chrome);
  const m=add(new T.SphereGeometry(1,16,12),paint);m.scale.set(.1,.075,.12);m.position.set(suv?1:.95,suv?1.2:1.06,s*1.03);box(trim,suv?.98:.93,suv?1.04:.99,suv?1.13:.99,suv?1.17:1.03,s>0?.86:-1,s>0?1:-.86);
  // 등: 앞은 얇은 흰 등, 뒤는 붉은 등
  grid((x,a)=>body(x,s>0?a:180-a,.01),suv?2.18:2.16,suv?2.385:2.46,8,suv?16:18,suv?48:42,6,head);grid((x,a)=>body(x,s>0?a:180-a,.01),suv?-2.355:-2.45,suv?-2.16:-2.2,8,suv?-6:16,suv?46:40,8,tail)}
 // 앞면 그릴과 뒷면
 const fx=X1+.025,gy=suv?[.54,.82]:[.47,.69],gw=suv?.6:.56;box(trim,fx-.05,fx+.012,...gy,-gw,gw);for(let i=1;i<(suv?4:5);i++){const y=gy[0]+(gy[1]-gy[0])*i/(suv?4:5);box(chrome,fx,fx+.02,y-.006,y+.006,-gw+.03,gw-.03)}
 box(tail,X0-.035,X0+.02,suv?.96:.83,suv?.985:.86,-.6,.6);box(trim,X0-.02,X0+.1,suv?.38:.34,suv?.52:.46,-.66,.66);box(std('#f1f1ec',.6),X0-.045,X0,suv?.7:.6,suv?.81:.71,-.26,.26);box(std('#f1f1ec',.6),fx,fx+.03,suv?.38:.34,suv?.48:.44,-.26,.26);
 if(suv)for(const s of[1,-1]){const c=new T.CatmullRomCurve3([[.2,1.7],[0,1.77],[-1.6,1.79],[-1.9,1.73]].map(([x,y])=>V(x,y,s*.62)));add(new T.TubeGeometry(c,20,.018,8),chrome)}
 // 바퀴집과 살 있는 바퀴
 const r=suv?.37:.345,ax=suv?[-1.4,1.42]:[-1.42,1.46],rim=canvas(256,256,q=>{q.translate(128,128);q.fillStyle='#1b1d1f';q.beginPath();q.arc(0,0,128,0,7);q.fill();q.fillStyle='#c9ced2';q.beginPath();q.arc(0,0,126,0,7);q.arc(0,0,112,0,7,true);q.fill();for(let i=0;i<5;i++){q.save();q.rotate(i*PI*.4);for(const d of suv?[0]:[-.17,.17]){q.save();q.rotate(d);q.beginPath();const w=suv?20:9;q.moveTo(-w*.8,-14);q.lineTo(-w,-116);q.lineTo(w,-116);q.lineTo(w*.8,-14);q.fill();q.restore()}q.restore()}q.beginPath();q.arc(0,0,24,0,7);q.fill();q.fillStyle='#6d7276';q.beginPath();q.arc(0,0,11,0,7);q.fill()}),rm=std(0xffffff,.35,.55,{map:tex(rim)}),tg=new T.TorusGeometry(r-.075,.085,12,36);tg.scale(1,1,1.25);const w=[];
 for(const x of ax)for(const s of[1,-1]){const z=s*(val(B,x,3)+.004),a=add(new T.CircleGeometry(r+.075,32,-.25,PI+.5),trim);a.position.set(x,r,z);if(s<0)a.rotation.y=PI;const q=new T.Group;q.add(new T.Mesh(tg,M.rubber));const d=new T.Mesh(new T.CircleGeometry(r-.06,36),rm);d.position.z=s*.07;if(s<0)d.rotation.y=PI;q.add(d);q.position.set(x,r,s*(val(B,x,3)-.045));g.add(q);w.push(q)}
 return{m:g,w,r,X0,X1,body}}
const cars=[['#8d1f24',1,'1번 차','#a3262c'],['#24508a',0,'2번 차','#1a5fae']].map(([c,suv,name,bg])=>{const g=new T.Group,{m,w,r,X0,X1,body}=car(c,suv);g.add(m,shade(3,6.4));g.rotation.order='YXZ';const amb=basic('#ffab1a',{side:T.DoubleSide}),lamps=[-1,1].map(s=>{const q=new T.Group;for(const[x,h]of[[X1-.2,suv?.86:.68],[X0+.17,suv?.8:.74]]){const b2=new T.Mesh(BOX,amb);b2.scale.set(.2,.07,.05);b2.position.set(x,h,s*(suv?.89:.83));q.add(b2)}m.add(q);return q}),br=new T.Mesh(BOX,basic('#ff3524'));br.scale.set(.07,.05,1.2);br.position.set(X0-.03,suv?.973:.845,0);m.add(br);const b=board(name,bg,.95);b.position.y=3;g.add(b);g.userData.tag=b;SG.add(g);return{g,m,w,r,lamps,br}});
// 사람
const people=[['#ffd23f','#2f4a7a',1],['#ef5b5b','#39424e',1],['#7ed0ff','#2f4a7a',1],['#a5dd6b','#39424e',1],['#ff9f43','#2f4a7a',1],['#c79bff','#39424e',1],['#ffffff','#2f4a7a',1]].map(([top,pants])=>{const g=new T.Group,add=(geo,c,x,y,z)=>{const m=new T.Mesh(geo,std(c,.8));m.position.set(x,y,z);g.add(m);return m},leg=new T.CapsuleGeometry(.085,.5,4,8);leg.translate(0,-.34,0);const arm=new T.CapsuleGeometry(.06,.42,4,8);arm.translate(0,-.25,0);
 add(new T.CapsuleGeometry(.2,.38,6,12),top,0,1.12,0);add(new T.SphereGeometry(.185,18,14),'#f2c39c',0,1.66,0);const hair=add(new T.SphereGeometry(.2,18,12,0,PI*2,0,PI*.55),'#2a211d',-.02,1.69,0);hair.rotation.z=.25;const bag=add(new T.BoxGeometry(.2,.42,.34),'#8a3f7a',-.27,1.16,0),L=[-.1,.1].map(z=>add(leg,pants,0,.82,z)),A=[-.27,.27].map(z=>add(arm,top,0,1.36,z));g.add(shade(1.1,1.1));g.scale.setScalar(1.12);SG.add(g);return{g,L,A,bag}});
// 차단기 봉: 평소에는 내려와 있고 안내 중에 올라간다
// 승하차 구역의 차로 쪽 끝에 붙여 세운 큰 안전 고깔
{const O=[1,.33,.05],Wt=[.95,.95,.93],K=[.08,.08,.09],pr=[[.36,0,K],[.36,.07,K],[.27,.07,K],[.27,.07,O],[.2,.36,O],[.2,.36,Wt],[.155,.55,Wt],[.155,.55,O],[.11,.74,O],[.11,.74,Wt],[.08,.87,Wt],[.08,.87,O],[.045,1.02,O],[0,1.02,O]],g=new T.LatheGeometry(pr.map(p=>new T.Vector2(p[0],p[1])),20);
 g.setAttribute('color',new T.Float32BufferAttribute(Array.from({length:21},()=>pr.flatMap(p=>p[2])).flat(),3));
 const at=[...[2.6,-1.6,-5.9,-10.2].map(x=>[x,kerbZ(x)+3.08]),...[102.8,105.6,109.4].map(z=>[-15.76,z])],m=new T.InstancedMesh(g,std(0xffffff,.55,0,{vertexColors:true}),at.length),q=new T.Matrix4;at.forEach(([x,z],i)=>m.setMatrixAt(i,q.makeTranslation(x,ground(x,9,z),z)));m.castShadow=m.receiveShadow=true;scene.add(m)}
const barArm=(()=>{const o=new T.Group,arm=new T.Group,add=(g,m,x,y,z,ry=0)=>{const k=new T.Mesh(g,m);k.position.set(x,y,z);k.rotation.y=ry;arm.add(k);return k};add(BOX,std('#f2f2ee',.5),2.15,0,0).scale.set(4.4,.11,.09);for(let i=0;i<4;i++)add(BOX,std('#d8402e',.5),.75+i*1.05,0,0).scale.set(.5,.115,.095);const t=tex(canvas(1184,102,paintText('천천히 서행하세요','#ffd51f','#b3221c',.72)));for(const s of[1,-1])add(new T.PlaneGeometry(3.7,.32),new T.MeshStandardMaterial({map:t,roughness:.6}),2.25,-.24,s*.05,s>0?0:PI);o.add(arm);o.position.set(33.45,1.18,95.15);o.rotation.y=Math.atan2(-4.15,-.75);scene.add(o);return arm})();
// 등교 시간에 닫히는 서쪽 교문
const westGate=(()=>{const o=new T.Group,m=std('#aeb6bd',.35,.6),r1=(p,q2,r)=>{const d=q2.clone().sub(p),k=new T.Mesh(CYL,m);k.position.copy(p).addScaledVector(d,.5);k.scale.set(r,d.length(),r);k.quaternion.setFromUnitVectors(UP,d.normalize());o.add(k)},A=V(-30.5,.04,120.4),B=V(-21.9,.04,117.7),n=9,P=(i,y)=>A.clone().lerp(B,i/n).add(V(0,y,0));for(let i=0;i<=n;i++){r1(P(i,0),P(i,1.45),.04);if(i<n){r1(P(i,.2),P(i+1,1.35),.025);r1(P(i,1.35),P(i+1,.2),.025)}}r1(P(0,1.4),P(n,1.4),.035);SG.add(o);return o})();
/* 드라이브스루 유도선: 곧은 선과 둥근 모퉁이로만 그린다. 승하차 구역 두 곳에 바짝 붙어 ㄱ자로 돌고, 흰 선 두 줄은 똑같은 간격으로 나란하다 */
const DRV=(()=>{const P=[[25.5,110],[20.2,108.2],[15.2,106.95],[6.9,100.3],[-13.45,101],[-13.85,115.3]],R=[0,12,12,8,3.7],o=[P[0]],go=q=>{const a=o.at(-1),n=Math.ceil(Math.hypot(q[0]-a[0],q[1]-a[1])/.6);for(let k=1;k<=n;k++)o.push([a[0]+(q[0]-a[0])*k/n,a[1]+(q[1]-a[1])*k/n])};
 for(let i=1;i<P.length-1;i++){const v=new T.Vector2(...P[i]),a=new T.Vector2(...P[i-1]).sub(v).normalize(),b2=new T.Vector2(...P[i+1]).sub(v).normalize(),h=a.angleTo(b2)/2,t=R[i]/Math.tan(h),c=v.clone().addScaledVector(a.clone().add(b2).normalize(),R[i]/Math.sin(h)),A=v.clone().addScaledVector(a,t).sub(c),B=v.clone().addScaledVector(b2,t).sub(c),w=A.angleTo(B);go(A.clone().add(c).toArray());for(let k=1;k<=16;k++){const f=k/16;go(A.clone().multiplyScalar(Math.sin((1-f)*w)/Math.sin(w)).addScaledVector(B,Math.sin(f*w)/Math.sin(w)).add(c).toArray())}}
 go(P.at(-1));return o})();
{REG='raw';const on=(q,h)=>[q[0],ground(q[0],1.2,q[1])+h,q[1]],cv=P=>new T.CatmullRomCurve3(P.map(q=>V(q[0],0,q[1])),false,'centripetal'),c=cv([...[[23.2,5.7],[26,6],[28.8,7.2],[30.1,9.4]].map(p=>{const q=rp(...p);return[q[0],q[2]]}),[26.9,112.6],[24.7,109.8],...DRV.filter(p=>p[0]<22.4)]);c.arcLengthDivisions=900;const L=c.getLength(),S=[...Array(Math.round(L/.5)+1)].map((_,i,a)=>c.getPointAt(i/(a.length-1)));
 ribbon(S.map(p=>on([p.x,p.z],.05)),.6,M.pink2);
 for(let s=5;s<L-2;s+=4.4){const p=c.getPointAt(s/L),d=c.getTangentAt(s/L),P=(a,n)=>on([p.x+d.x*a-d.z*n,p.z+d.z*a+d.x*n],.075);bank([P(-.05,-.4),P(.35,0),P(-.05,.4)],[P(-.4,-.4),P(0,0),P(-.4,.4)],M.line)}
 const mid=DRV.filter(p=>p[0]<13&&p[1]<112.6),off=k=>mid.map(([x,z],i)=>{const a=mid[Math.max(0,i-1)],e=mid[Math.min(mid.length-1,i+1)],l=Math.hypot(e[0]-a[0],e[1]-a[1]);return on([x-(e[1]-a[1])/l*k,z+(e[0]-a[0])/l*k],.03)});for(const k of[-1.6,1.6])ribbon(off(k),.14,M.line);REG='m'}
/* 길 좌표 (m) */
const R2=(x,d)=>{const p=rp(x,d);return[p[0],p[2]]},INg=[R2(-66,2.3),R2(-46,2.3),R2(-28,2.3),R2(-18,3.6),R2(-8,5.4),R2(4,5.6),R2(16,5.6)],INj=[R2(104,6.6),R2(88,6.6),R2(76,6.7),R2(62,9.2),R2(48,9.35)],
 RAMP={g:[R2(23.2,5.7),R2(26,6),R2(28.8,7.2),R2(30,9.4),[26.9,112.5],[24.8,109.6]],j:[R2(38,9.6),[29.4,112.9],[25.3,109.6]]},TOP=[[21.5,107.6],[17.5,107.4],[13,108.2]],
 ZONE=DRV.filter(p=>p[0]<22.4),
 OUT={g:[[-14.6,121],[-15.3,128.5],[-17.8,135.8],[-21.4,141.2],R2(-27.5,6.35),R2(-38,6.35),R2(-54,6.35),R2(-84,6.35)],j:[[-14,121],[-12.8,127.4],[-9.6,132.8],R2(-3,2.6),R2(6,1.85),R2(20,1.75),R2(44,2.2),R2(90,2.3)]},
 OFF=[[-14.5,107.4],[-16.8,107.3]],
 DOOR=[[-2.4,-8.2],[-2.6,-10.6]],EASTIN=[[7,-7.2],[.6,-6.7],...DOOR],WESTIN=[[-20,-9.3],[-14,-9.4],[-10,-7],[-5.2,-6.2],...DOOR],
 WAYS={side:[[-3,94.3],[6,94.1],[14,93.9],[24,94],[31,93.95],[36,93.6],[40,91.9],[43.4,89.6],[45.4,87],[45.3,83],[45.1,60],[45.1,30],[45,10],[44.6,2],[43.6,-3.6],[41.4,-7.6],[36,-8],[20,-7.8],...EASTIN],
  corner:[[-3,94.3],[6,94.1],[14,93.9],[24,94],[31,93.95],[36,93.4],[39.4,91.7],[41.6,89.4],[42,86.2],[41.5,81],[41.5,60],[41.5,30],[42,20],[42.1,15],[41.8,11],[39.6,6.6],[34.4,5.4],[31.4,5],[31.3,.4],[31.2,-4.6],[29.4,-7.7],[20,-7.9],...EASTIN],
  gap:[...OFF,[-18.5,107],[-19.9,105.4],[-21.6,101.6],[-23.4,98.2],[-24.5,95],[-25,92],[-25.1,89.4],[-25.3,87.2],[-27.6,86],[-33,85.6],[-37,83],[-37.9,77],[-37.9,40],[-37.7,20],[-36.4,10],[-33.6,6.4],[-33.3,5],[-33.3,.3],[-33,-5.6],[-29.5,-8.8],...WESTIN]},
 WLo=offL(WL,-1.2)[3][0]>WL[3][0]?offL(WL,-1.2):offL(WL,1.2),WUP=WLo.slice(0,9).map(p=>[p[0],p[2]]);
{const c=offL(WL,1.4),E=c[3][0]>WL[3][0]?c:offL(WL,-1.4);WAYS.west=[...OFF,[-18.5,107],[-20.2,106],[-23.4,106.1],[-27.6,105.6],[-30.5,104.2],[-32,102.3],[-34.6,101],...E.slice(3).map(p=>[p[0],p[2]]),[-35.4,-5.8],[-31.5,-8.6],...WESTIN]}
const PARK={new:'신설주차장',front:'앞동 주차공간',high:'고등학교 기숙사 앞·운동장'};
// 건물로 바로 이어지는 길: 제3관 현관 / 경비실 뒤 계단을 올라 뒷동 / 동쪽 길로 뒷동
const WEND=WAYS.west.findIndex(p=>p[0]==-35.4&&p[1]==-5.8),SEND=WAYS.side.findIndex(p=>p[0]==44.6),CEND=WAYS.corner.findIndex(p=>p[0]==29.4);
WAYS.b3=[...WAYS.west.slice(0,WEND),[-36,-5.6],[-34.6,-8.4],[-34.3,-13.4]];
WAYS.road=[...WAYS.side.slice(0,SEND+1),[45.6,-4],[46,-10],[45.8,-18],[45.4,-25],[44.4,-29.4],[41,-31.8],[36.6,-33.2]];
WAYS.back=[...WAYS.corner.slice(0,CEND),[31.8,-6],[34.4,-9],[36.2,-13],[36.9,-19.6],[36.8,-24.6],[37.2,-26.6],[39.9,-27.2],[40.4,-29.8],[38.6,-33.2],[37,-38.6],[36.6,-46]];
const EASTGO=[[9.6,107.2],[6.9,105.2],[5.8,101.8],[7.8,98.9],[12,97.9],[21,97.9],[30,97.4],[36,96.2],[41.5,93.8],[46,91],[48.8,87.4],[49.3,82],[49.3,60],[49.3,30],[49.1,8],[48.2,0],[46.2,-6],[41.4,-8.9]],WDN=(()=>{const c=offL(WL,1.3),E=c[3][0]<WL[3][0]?c:offL(WL,-1.3);return[E[12],E[11],E[10]].map(p=>[p[0],p[2]])})();
// 고등학교 쪽: 동쪽 길을 끝까지 올라가 인동학사 앞으로. 걸어서는 인도를 따라 내려와 길을 건너 중학교 체육관으로 들어간다(행사 주차)
const HILLUP=[...EASTGO.slice(0,-2),[48.4,-5],[48.1,-14],[47.2,-24],[46.7,-34],[45.9,-46],[44.9,-58],[43.9,-69],[43,-79],[41.9,-89],[40.9,-96],[39.9,-102],[37.9,-106.6],[34.8,-110.6],[31,-113.7]],
 HILLDOWN=[[37.1,-91],[38.1,-85],[38.9,-81],[39.1,-78.4],[39.5,-74],[40.3,-60],[42.6,-56.4],[45.4,-54],[47.8,-53],[50.2,-52.4],[51,-49.4],MAPS.gym(47.6,-36.8),MAPS.gym(48.7,-36.8)];
const NAME={g:'기지시',j:'중흥리'},other=k=>k=='g'?'j':'g';
/* 카메라 */
const chase=(o,back=15,up=9,side=0,ahead=5)=>t=>{const{s}=o.at(t),p=o.tr.at(s),d=o.tr.dir(s,9).setY(0).normalize(),r=V(-d.z,0,d.x);return[p.clone().addScaledVector(d,-back).addScaledVector(r,side).add(V(0,up,0)),p.clone().addScaledVector(d,ahead).add(V(0,1,0))]},upV=p=>V(p[0],p[1]+hsUp(...p),p[2]),fixed=(p,q,wide)=>Object.assign(()=>[upV(p),upV(q)],{wide});
// 두 시점 사이를 천천히 앞으로 나아간다
const glide=(a,b,t0,t1,wide)=>Object.assign(t=>{const k=Math.min(1,Math.max(0,(t-t0)/(t1-t0))),e=k*k*(3-2*k);return[V(...a[0]).lerp(V(...b[0]),e),V(...a[1]).lerp(V(...b[1]),e)]},{wide});
/* 장면 만들기 */
// 체육관 현관: 앞마당 동쪽 끝에서 동쪽 길을 올라가 체육관 앞마당으로 들어간다
const GYMWAY=[[24,-8],[36,-8],[41.6,-7.9],[45.2,-8.6],[46,-12],[45.8,-18],[45.6,-25],[45.6,-34],[45.4,-44],[45.6,-50],[47.6,-53],[50.2,-52.4],[51,-49.4],MAPS.gym(47.6,-36.8),MAPS.gym(48.7,-36.8)],BLUE=[[.6,-6.8],[-2.4,-8.2],[-2.6,-10.6]];
function plan(from,goal,to){const gym=to=='gym'||goal=='high',sim={gym,T:0,steps:[],show:[],cars:[],walk:[],blink:[],from,goal},step=(title,text,cam,until)=>{sim.steps.push({t:sim.T,title,text,cam});sim.T=until},vis=(o,a,z)=>{SG.add(o);sim.show.push({o,a,z});return o},put3=(o,x,y,z)=>{o.position.set(x,y+hsUp(x,y,z),z);return o},left=from=='g';
 const toGym=m=>{const c=m.when(m.tr.mark([45.8,-18]));vis(put3(board('체육관 현관','#0f7a42',2.2),50.8,12.4,-43),sim.T,1e9);step('앞마당 동쪽 끝에서 길을 올라가요','경비실 옆을 지나 동쪽 길로 나가요. 차가 다니는 길이니 가장자리로 걸으세요.',glide(goal=='new'?[[4,27,20],[-8,0,-8]]:[[24,25,14],[34,1,-10]],[[24,25,14],[38,1,-12]],sim.T,sim.T+8,1.5),c);step('오른쪽 체육관 현관으로 들어가요','길을 올라가면 오른쪽에 흰색과 노란색 건물이 보여요. 그 앞마당으로 들어가면 현관이에요. 도착했어요!',fixed([34.6,24,-61],[49,6.5,-42],1.3),m.when(m.tr.L-.4)+2.5)},walkers=(paths,t0,first,y0)=>paths.map((p,i)=>{const w=mover(track(p,y0),0);sim.walk.push({w,from:t0+(i%2)*.9});w.go(t0+(i%2)*.9,first+(i%2?-.9:0),1.5,2);return w});
 if(goal=='g'||goal=='new')vis(put3(board('등교 시간 닫힘','#d11f1f',1.7),-26.2,3.4,119.2),0,1e9);vis(put3(board('기지시 방향','#4e3933',2.4),...((p)=>[p[0],6.4,p[1]])(R2(-74,4))),0,1e9);vis(put3(board('중흥리 방향','#4e3933',2.4),...((p)=>[p[0],5.4,p[1]])(R2(112,5))),0,1e9);
 // 공통: 송악로에서 오르막으로
 const enter=(A,B,note)=>{const a=A.tr.mark(left?R2(17,5.6):R2(44,9.4)),e=A.go(0,a,9);B.go(.2,a-9.5,9);sim.blink.push([0,left?0:1,e-4,e+7],[1,left?0:1,e-3,e+9]);
  step(`${NAME[from]} 방향에서 와요`,note||(left?'분홍색 유도선이 있는 왼쪽 차로로 미리 들어오세요.':'붉은색 차로를 따라 천천히 오세요. 학교는 오른쪽에 있어요.'),chase(A,17,10,left?3:-3),e);return e};
 const viaBar=(A,B,e,why)=>{const w=left?1.8:0,g=A.tr.mark([28.2,97.5]),d1=A.go(e+w,g,6.5),r=A.when(A.tr.mark([13,108.2])),b1=B.go(e+w+1.9,g-9.5,6.2);
  step(left?'비보호 좌회전으로 들어가요':'우회전으로 들어가요',left?'맞은편에서 오는 차를 먼저 보낸 뒤, 드라이브스루 오르막으로 올라가세요.':'오른쪽 깜빡이를 켜고 드라이브스루 오르막으로 올라가세요.',chase(A,14,9,left?-4:5),r);sim.blink.push([0,1,r-1,r+6],[1,1,r+1,r+8]);
  step('오른쪽으로 돌아 차단기로',why,fixed([6,18,120],[15,0,100]),d1-.6);const up=d1+.7,go1=up+1.9;
  step('차단기가 올라가면 지나가요','차단기 앞에 멈춰 기다리세요. 봉이 끝까지 올라간 다음 천천히 지나가세요.',fixed([17.5,7.2,98.6],[32,1.4,97]),0);return{go1,go2:Math.max(go1+1.8,b1+.4),gate(A2,B2){sim.gate=[up,B2.when(B2.tr.mark([39.5,95]))+.4];const s=A2.when(A2.tr.mark([44,92.2]));sim.steps.at(-1).end=s;sim.T=s}}};
 if(goal=='g'){
  // 나갈 때는 1번 차가 기지시로, 2번 차가 중흥리로 한 대씩 나뉜다(멈춤 위치까지는 같은 길)
  const[tr,tj]=['g','j'].map(k=>track([...(left?INg:INj),...RAMP[from],...ZONE,...OUT[k]])),A=mover(tr,11),B=mover(tj,0);sim.cars=[A,B];const e=enter(A,B),w=left?1.8:0,z1=tr.mark([-13,107.2]),z2=tj.mark([-3.4,102.6]),r=tr.mark([13,108.2]),a1=A.go(e+w,z1,6.5),a2=B.go(e+w+1.9,z2,6.2),tm=A.when(r);
  step(left?'비보호 좌회전으로 들어가요':'우회전으로 들어가요',left?'맞은편에서 오는 차를 먼저 보낸 뒤, 분홍 유도선을 따라 드라이브스루 오르막으로 올라가세요.':'오른쪽 깜빡이를 켜고 드라이브스루 오르막으로 올라가세요. 보행자를 꼭 확인하세요.',fixed([8,50,140],[7,0,115],1.7),tm);const ZC=fixed([-5,41,122.5],[-6,0,108.6],1.8);
  const tD=Math.max(a1,a2)+.8;step('분홍 유도선 위에 멈춰요','파란 승하차 구역은 학생이 내리는 자리예요. 차는 들어가지 말고, 분홍 유도선을 따라 앞차부터 앞쪽에 서세요.',ZC,tD);
  // 내리기
  const near=[[-3.8,99.5],[-3.8,96.6],[-3.6,95]],K=walkers([WAYS.west,WAYS.gap,[...near,...WAYS.side],[...near,...WAYS.corner]],tD+.3,2.6),
   // 뒤따라가는 세 명: 앞사람과 같은 길로 가다가 건물 앞에서 갈라진다
   N=[WAYS.b3,[...near,...WAYS.road],[...near,...WAYS.back]].map((p,i)=>{const w=mover(track(p),0);sim.walk.push({w,from:tD+1.5});w.go(tD+1.5,[1.1,.9,.2][i],1.5,2);return w});
  step('오른쪽 문으로, 파란 구역에 내려요','차가 완전히 멈춘 다음 오른쪽 문으로 내려요. 파란 구역을 지나 바로 인도로 올라가세요.',ZC,tD+3.7);
  // 먼저 차가 한 대씩 빠져나간다. 학생은 인도를 천천히 걷기 시작한다
  const t6=sim.T,X=[-14.3,115.2],x=tr.mark(X),xj=tj.mark(X),far=38,EX=fixed([-11,40,164],[-10,0,129],1.9),sign=(t,x,y,z,c='#0f7a42',h=1.9,a=t9,e=1e9)=>vis(put3(board(t,c,h),x,y,z),a,e),up=(p,h)=>[p[0],h,p[1]];
  const g1=A.go(t6,x,7)+.6;A.go(g1,tr.L-6,9);const tA=A.when(x+far);B.go(t6+1.6,tj.mark([-13,107.2]),6);const g2=B.go(Math.max(tA-1.2,t6+8),xj,6)+.6;B.go(g2,tj.L-6,9);const t9=B.when(xj+far);sim.blink.push([0,1,t6,g1+4],[1,0,tA-1.2,g2+4]);
  vis(trail(tr,x+1,x+far+14,2.1,'#d9660f'),t6,t9);vis(trail(tj,xj+1,xj+far+14,2.1,'#1d5fc0'),tA,t9);sign('← 기지시 방향',-28.3,4.5,135,'#d9660f',3.4,t6,t9);sign('중흥리 방향 →',...up(R2(13,12.5),4.5),'#1d5fc0',3.4,tA,t9);
  const W=[...K,...N];W.forEach((w,i)=>w.go(t6+.2+i%4*.15,w.s+(t9-t6-3)*.9+[1.5,0,4.2,2.8,0,1.4,0][i],1.7,3));
  step('1번 차 · 기지시로 갈 때는 우회전','횡단보도에서 한 번 멈춰 살핀 뒤 오른쪽으로 돌면 기지시 방향이에요.',EX,tA);
  step('2번 차 · 중흥리로 갈 때는 좌회전','횡단보도에서 한 번 멈추고, 양쪽에서 오는 차를 모두 확인한 뒤 왼쪽으로 돌면 중흥리 방향이에요.',EX,t9);
  sim.far=t9;   // 넓게 비추는 장면에서도 보이게 학생 모형을 실제보다 크게
  // 그다음은 학생만: 모두 같은 때 도착하도록 걷는 빠르기를 맞춘다
  const T=23,arrive=(w,to)=>{const D=to-w.s,a=4;return w.go(t9+.1,to,a*(T-Math.sqrt(T*T-4*D/a))/2,a)};W.forEach((w,i)=>arrive(w,w.tr.L-[1.5,0,.8,2.4,0,0,0][i]));
  const forks=[N[0].tr.mark([-37,-3]),N[1].tr.mark([44.9,-1]),N[2].tr.mark([31.6,-4.4])],bad=track([[-3,102.7],[3,102.9],[9,101.6],[16,98.8],[26,97.8],[33,97.2],[41,94]]);
  vis(trail(bad,0,bad.L,1.7,'#e02828','x'),t9,1e9);sign('✕ 차도로 걷지 않아요',12,4.2,103.4,'#d11f1f');K.forEach(k=>vis(trail(k.tr,1.4,k.tr.L,1.3,'#12924f'),t9,1e9));N.forEach((k,i)=>vis(trail(k.tr,forks[i]-[2,1,1][i],k.tr.L,1.3,'#12924f'),t9,1e9));
  sign('① 정자 옆 펜스 트인 곳',-25,5.2,89.4);sign('② 서쪽 통학로',-36,5.2,101);sign('③ 운동장 옆 인도',46,6,77);sign('④ 모퉁이 펜스 트인 곳',37,4.4,86.6);sign('본관 현관',-2.4,9.6,-9,'#0f7a42',2.6);sign('제3관 현관',-34.4,8.6,-13,'#0f7a42',2.6);sign('뒷동 쪽으로',39,9.4,-40,'#0f7a42',2.6);
  const v1=[[2,50,134],[2,0,90]],v2=[[1,54,82],[1,0,28]],v3=[[5,50,38],[4,0,-17]];
  step('이제 학생들이 들어가요 · 길은 네 곳','내린 곳에서 가까운 초록색 길로 가요. ✕ 표시한 차도에는 차가 계속 다니니 걷지 마세요.',fixed(...v1,1.9),t9+7);
  step('운동장 양옆을 따라 학교로','인도나 운동장 가장자리로 걸어 스탠드 끝 계단까지 가요. (빠르게 보여 드려요)',glide(v1,v2,t9+7,t9+14,1.9),t9+15);
  step('가는 건물 현관으로 들어가요','가운데 파란 지붕이 본관, 왼쪽 벽돌 건물이 제3관이에요. 뒷동은 오른쪽 경비실 옆이나 동쪽 길로 돌아가요.',glide(v2,v3,t9+15,t9+19,1.9),t9+T+3)
 }else if(goal=='new'){
  const mk=u=>track([...(left?INg:INj),...RAMP[from],...TOP,...EASTGO,[30,-9],[14,-9.3],[8,-8.3],[4,-6.3],[-3,-5.8],[-8.6,-6.2],[-12,-8.2],[-16,-9.6],[-22,-9.9],[-30,-9.3],[-35.2,-6.6],...WDN,[-49.6,23.2],[-52.6,26],[-56.2,25],[-59.2,19.6],[-60.5+(6-u)*.35,14.6],LOT(u-.35,-9+(6-u)*.6),LOT(u-.1,-4.5),LOT(u,-1),LOT(u,2.7)]),A=mover(mk(5.5),11),B=mover(mk(3.5),0);sim.cars=[A,B];
  vis(put3(board('P 신설주차장','#1d5fc0',2.1),-70,8.8,2),0,1e9);
  const e=enter(A,B,'등교 시간에는 신설주차장 쪽 교문이 닫혀 있어요. 어느 방향에서 오든 드라이브스루로 들어오세요.'),G=viaBar(A,B,e,'승하차 구역으로 내려가지 말고, 다 올라와서 오른쪽으로 돌아 차단기 앞에 멈추세요.'),p1=A.go(G.go1,A.tr.L,9.5),p2=B.go(G.go2,B.tr.L,9.2);G.gate(A,B);const at4=z=>A.when(A.tr.mark(z)),u=at4([48.2,0]),v=at4([-30,-9.3]),x=at4(WDN[2]);
  step('동쪽 길로 천천히 올라가요','왼쪽 인도로 학생들이 걸어가요. 인도에 바짝 붙지 말고 천천히 운전하세요.',chase(A,15,9,3),u);sim.blink.push([0,0,u-2.5,u+3],[1,0,u-1,u+5]);
  step('앞동과 스탠드 사이로 지나가요','왼쪽 앞마당으로 들어가 본관 현관 앞을 지나 끝까지 직진하세요. 걸어가는 학생이 많으니 아주 천천히 가세요.',chase(A,15,12,-2,4),v);
  step('서쪽 길로 조금 내려가요','앞마당 끝에서 왼쪽 내리막으로 내려가면 오른쪽에 흰 울타리와 신설주차장이 보여요.',chase(A,14,9,2),x);sim.blink.push([0,1,x-1.5,x+4],[1,1,x+.5,x+7]);
  step('신설주차장 빈 칸에 세워요','흰 울타리가 끝나는 곳에서 오른쪽으로 돌아 들어가 흰 선 안에 반듯하게 세우세요.',fixed([-41,22,32],[-66,1,5]),Math.max(p1,p2)+1.2);
  const t0=sim.parked=sim.T,end=[[-48.2,20.4],[-46.4,16],[-43.2,9],[-41,3],[-39.6,-3],[-36,-6.8],[-31,-8.7],...(gym?[[-20,-9.3],[-14,-9.4],[-8,-6.2],[2,-6.4],[14,-7.6],...GYMWAY]:WESTIN)],K=walkers([[LOT(4.75,1.5),LOT(4.6,-2),[-61.6,11.5],[-58.6,17.2],[-52.6,21.2],...end],[LOT(2.75,1.5),LOT(2.7,-2),[-60.2,11.2],[-58.2,16.8],[-52.4,21.4],...end]],t0,2);K.forEach((w,i)=>w.go(t0+2.6+i*.3,w.tr.L-i*1.4,7.5,3));const m=K[0];vis(trail(m.tr,1.5,m.tr.L,1.3,'#12924f'),t0,1e9);
  step('흰 울타리를 따라 걸어요','주차장에서 나와 흰 울타리 옆 길 가장자리로 올라가요. 차가 다니는 길이니 가운데로 걷지 마세요.',chase(m,10,6.5,3,4),m.when(m.tr.mark([-39.6,-3])));if(gym)toGym(m);else step('앞마당을 지나 본관 현관으로','학교 앞마당에 도착하면 가운데 파란 지붕이 본관 현관이에요. 도착했어요!',fixed([9.5,9,-3.6],[-5,2.4,-9.2]),m.when(m.tr.L-.4)+2.5)
 }else if(goal=='high'){
  // 고등학교: 언덕을 다 올라와 1번 차는 기숙사 앞 흰 칸, 2번 차는 농구장을 돌아 운동장으로 갈라진다
  const aisle=x=>-125+x*.116,a0=-10.25,f0=52.1,way=p=>track([...(left?INg:INj),...RAMP[from],...TOP,...HILLUP,[26.6,-116.9],...p]),
   A=mover(way([[20,-119.6],[13,-122.6],[7,-124],[a0+5.6,aisle(a0)+1],[a0+1.9,aisle(a0)-.3],[a0+.15,aisle(a0)-2.9],[a0,aisle(a0)-6.7],[a0,aisle(a0)-7.6]]),11),
   B=mover(way([[20,-119.4],[14.6,-121.8],[11.7,-126],[11,-134],[10.7,-146],[11.5,-155.6],[15.4,-161.4],[22,-163.7],[32,-165],[41,-165.7],[47,-164.9],[50.8,-161.2],[51.9,-155],[f0,-144],[f0,-130],[f0,-120.6]]),0);sim.cars=[A,B];
  const sg=[vis(put3(board('P 기숙사 앞 · 행사 시에만','#1d5fc0',2.6),-7,18.5,-131),0,1e9),vis(put3(board('P 운동장 · 행사 시에만','#1d5fc0',2.6),46,24,-119),0,1e9)];
  const e=enter(A,B),G=viaBar(A,B,e,'승하차 구역으로 내려가지 말고, 다 올라와서 오른쪽으로 돌아 차단기 앞에 멈추세요.'),p1=A.go(G.go1,A.tr.L,9.5),p2=B.go(G.go2,B.tr.L,9.2);G.gate(A,B);
  const at4=(c,p)=>c.when(c.tr.mark(p)),u=at4(A,[48.4,-5]),v=at4(A,[42.4,-84]),x=at4(A,[26.6,-116.9]),n=at4(B,[10.7,-146]),q=at4(B,[47,-164.9]);
  step('동쪽 길로 천천히 올라가요','왼쪽 인도로 학생들이 걸어가요. 인도에 바짝 붙지 말고 천천히 운전하세요.',chase(A,15,9,3),u);
  step('체육관 옆 언덕길을 계속 올라가요','왼쪽 앞마당으로 들어가지 말고, 오른쪽 체육관을 지나 언덕 위까지 곧장 올라가세요.',chase(A,15,9,2),v);
  step('갈림길에서 왼쪽 굽은 길로','오른쪽은 고등학교 앞마당이에요. 왼쪽 굽은 길로 올라가고, 내려오는 차가 있으면 먼저 보내세요.',fixed([20,27,-86],[38,11,-103],1.5),x);sim.blink.push([0,0,v-1,x-2],[1,0,v+1,x]);
  step('여기서 두 갈래로 나뉘어요','왼쪽은 기숙사(인동학사) 앞 흰 칸, 곧장 가면 운동장이에요. 1번 차는 왼쪽 흰 칸에 세워요.',fixed([33,50,-90],[13,12.7,-125],1.5),Math.max(p1,n));sim.blink.push([0,0,x,x+4]);
  step('2번 차는 농구장을 돌아 운동장으로','농구장을 오른쪽에 두고 끝까지 간 다음, 오른쪽으로 돌아 산 쪽 길을 따라가세요.',chase(B,16,13,-2,5),q);sim.blink.push([1,1,n,n+4],[1,1,q-2,q+2]);
  step('나무 쪽 가장자리에 나란히 세워요','운동장을 가로질러 은행나무 쪽 끝에 나란히 세우세요.',fixed([92,36,-140],[56,12.7,-137],1.5),Math.max(p1,p2)+1.2);
  for(const o of sg)sim.show.find(w=>w.o==o).z=sim.T;
  const t0=sim.parked=sim.T,K=walkers([[[-7.9,-132.6],[-7.9,-128.6],[-2,-125.4],[8,-122.6],[17,-118.8],[25,-116.4],[30.2,-112.9],[33.8,-109],[36.2,-105.6],[37,-101],[37.1,-96],...HILLDOWN],[[53.9,-120.2],[54.9,-116],[56.8,-112],[57.1,-108.6],[57.1,-104.8],[57.1,-100.4],[54,-97.6],[46,-95.6],[40,-94],...HILLDOWN]],t0,2,21);K.forEach((w,i)=>w.go(t0+2.6+i*.3,w.tr.L-i*1.4,9,3));const m=K[0],y=m.when(m.tr.mark([37.1,-91])),z=m.when(m.tr.mark([40.3,-60]));
  for(const w of K)vis(trail(w.tr,1.5,w===m?w.tr.L:w.tr.mark([39,-92.5]),1.3,'#12924f'),t0,1e9);vis(put3(board('체육관 현관','#0f7a42',2.2),50.8,12.4,-43),t0,1e9);
  step('걸어 내려가는 길도 두 갈래','기숙사 앞에서는 난간 옆으로, 운동장에서는 나무 사이 돌계단으로 내려가요. 올라오는 차를 꼭 살피세요.',fixed([22,47,-149],[32,11,-111],1.6),y);
  step('난간 옆 인도로 언덕을 내려가요','지붕 있는 계단 옆을 지나 인도로 내려가면 왼쪽에 중학교 체육관이 나와요. (빠르게 보여 드려요)',chase(m,11,7,-3,4),z);
  step('길을 건너 중학교 체육관 현관으로','차가 오는지 살핀 뒤 길을 건너면 체육관 앞마당이에요. 도착했어요!',fixed([34.6,24,-61],[49,6.5,-42],1.3),m.when(m.tr.L-.4)+2.5)
 }else{
  const mk=x=>track([...(left?INg:INj),...RAMP[from],...TOP,...EASTGO,[x+7,-9.3],[x+2.3,-9.2],[x,-7],[x,-4.3]]),A=mover(mk(19.08),11),B=mover(mk(23.58),0);sim.cars=[A,B];vis(put3(board('P 앞동 주차공간','#1d5fc0',2.1),20,9.4,-6),0,1e9);
  const e=enter(A,B),G=viaBar(A,B,e,'승하차 구역으로 내려가지 말고, 다 올라와서 오른쪽으로 돌아 차단기 앞에 멈추세요.'),f1=A.go(G.go1,A.tr.L,9.5),f2=B.go(G.go2,B.tr.L,9.2);G.gate(A,B);const u=A.when(A.tr.mark([48.2,0]));
  step('동쪽 길로 천천히 올라가요','왼쪽 인도로 학생들이 걸어가요. 인도에 바짝 붙지 말고 천천히 운전하세요.',chase(A,15,9,3),u);sim.blink.push([0,0,u-2.5,u+3],[1,0,u-1,u+5]);
  step('앞마당에 들어와 세워요','스탠드를 지나 왼쪽 앞마당으로 들어가세요. 화단 쪽 주차공간에 나란히 세우면 돼요.',fixed([40,14,7],[23,2.6,-6.5]),Math.max(f1,f2)+1.2);
  const t0=sim.parked=sim.T,K=walkers([[[17.75,-5.4],[17.7,-8],...(gym?GYMWAY:[[12,-8],[6,-7],...BLUE])],[[22.25,-5.4],[22,-8.2],...(gym?GYMWAY:[[14,-8.2],[6,-7.2],...BLUE])]],t0,1.6);K.forEach((w,i)=>w.go(t0+2.2+i*.3,w.tr.L-i*1.2,4.5,2.5));const m=K[0];vis(trail(m.tr,1,m.tr.L,1.3,'#12924f'),t0,1e9);if(gym)toGym(m);else step('본관 현관으로 걸어가요','차에서 내려 건물 쪽으로 걸으면 파란 지붕이 본관 현관이에요. 도착했어요!',fixed([15,9,2.5],[4,2.6,-8.5]),m.when(m.tr.L-.4)+2.5)}
 return sim}
/* 재생 */
let sim=null,playing=false,simT=0,rate=2,auto=true,cam0=null,camK=1,stepNo=-1;
const simOff=()=>{if(sim&&auto){auto=false;$('#follow').setAttribute('aria-pressed',false)}};
function camAt(t){const S=sim.steps,i=Math.max(0,S.findLastIndex(s=>s.t<=t+1e-6)),c=S[i].cam(t);let wide=S[i].cam.wide||1.32;if(i&&t-S[i].t<2){const k=(t-S[i].t)/2,e=k*k*(3-2*k),q=S[i-1].cam(t);c[0]=q[0].lerp(c[0],e);c[1]=q[1].lerp(c[1],e);const w0=S[i-1].cam.wide||1.32;wide=w0+(wide-w0)*e}if(innerWidth<VH)c[0].sub(c[1]).multiplyScalar(wide).add(c[1]);return c}
function pose(t){if(sim.gate){const f=x=>Math.min(1,Math.max(0,x)),k=f((t-sim.gate[0])/1.7)-f((t-sim.gate[1])/1.7);barArm.rotation.z=k*k*(3-2*k)*1.45}else barArm.rotation.z=0;westGate.visible=sim.goal=='g'||sim.goal=='new';const S=sim.steps,i=Math.max(0,S.findLastIndex(s=>s.t<=t+1e-6));
 sim.cars.forEach((c,k)=>{const{s,v}=c.at(t),o=cars[k],p=c.tr.at(s),d=c.tr.dir(s,1.5);o.g.position.copy(p);o.g.position.y+=.03;o.g.rotation.set(0,Math.atan2(-d.z,d.x),0);o.m.rotation.z=Math.asin(d.y);for(const w of o.w)w.rotation.z=-s/o.r;o.g.visible=!(t>1&&s>c.tr.L-16&&sim.goal=='g');const on=(t*2.6%1)<.55;[0,1].forEach(q=>o.lamps[q].visible=on&&sim.blink.some(b=>b[0]==k&&b[1]==q&&t>b[2]&&t<b[3]));o.g.userData.tag.visible=!(sim.parked&&t>sim.parked);o.br.visible=v<.2||c.at(t+.15).v<v-.2});
 people.forEach((o,k)=>{const c=sim.walk[k];o.g.visible=!!c&&t>=c.from;if(!o.g.visible)return;o.g.scale.setScalar(sim.far?1.35+1.25*Math.min(1,Math.max(0,(t-sim.far)/2)):1);const{s,v}=c.w.at(t),p=c.w.tr.at(s),d=c.w.tr.dir(s,.7),a=v>.05?Math.sin(s*(v>4?1.3:3.6))*.6:0;o.g.position.copy(p);o.g.position.y+=.02+Math.abs(a)*.04;o.g.rotation.y=Math.atan2(-d.z,d.x);o.L[0].rotation.z=a;o.L[1].rotation.z=-a;o.A[0].rotation.z=-a;o.A[1].rotation.z=a;o.bag.visible=sim.goal=='g'});
 for(const{o,a,z}of sim.show){o.visible=t>=a&&t<z;if(o.userData.flow)o.material.map.offset.y=-t*.7%1}
 if(i!==stepNo){stepNo=i;$('#stepno').textContent=`${i+1} / ${S.length}`;$('#steptitle').textContent=S[i].title;$('#steptext').textContent=S[i].text}}
function simTick(dt){if(!sim)return;if(playing){simT=Math.min(sim.T,simT+dt*rate);if(simT>=sim.T)play(false);$('#seek').value=simT/sim.T*1000}if(!playing&&camK>=1&&!simTick.once)return;simTick.once=false;pose(simT);
 if(auto){const c=camAt(simT);if(camK<1){camK=Math.min(1,camK+dt/1.4);const e=camK*camK*(3-2*camK);c[0]=cam0[0].clone().lerp(c[0],e);c[1]=cam0[1].clone().lerp(c[1],e)}cam.position.copy(c[0]);ctl.target.copy(c[1]);const f=innerWidth<VH?62:50;if(fov!==f){fov=f;lens()}}draw()}
const play=on=>{playing=on;$('#play').textContent=on?'멈춤':simT>=(sim?.T??1)-.01?'다시 보기':'재생'},seek=t=>{simT=Math.min(sim.T,Math.max(0,t));$('#seek').value=simT/sim.T*1000;simTick.once=true;if(!playing)play(false)},fromHere=()=>{cam0=[cam.position.clone(),cam.position.clone().addScaledVector(look(),25)];camK=0;auto=true;simTick.once=true;$('#follow').setAttribute('aria-pressed',true)};
const inset=()=>{if(sim)cam.setViewOffset(innerWidth,VH,0,$('#player').offsetHeight*.42,innerWidth,VH);else cam.clearViewOffset()};
function endSim(){if(!sim)return;for(const{o}of sim.show){SG.remove(o);o.geometry?.dispose();o.material.map?.dispose();o.material.dispose()}sim=null;SG.visible=false;barArm.rotation.z=0;document.body.classList.remove('sim');$('#player').hidden=true;inset();draw()}
function startSim(from,goal,to){endShow();endSim();if(curF)setFloor(0);compare(false);mark('');go=null;held.clear();sim=plan(from,goal,to);SG.visible=true;stepNo=-1;simT=0;document.body.classList.add('sim');sheet();$('#player').hidden=false;$('#route').textContent=`${NAME[from]} 방향 → ${PARK[goal]||'내려주고 나가기'}`+(sim.gym?' → 중학교 체육관':'');fromHere();seek(0);play(true);inset();$('#play').focus({preventScroll:true})}
// 방문 목적별 안내: 상담·전학은 본관, 행사는 체육관
let fromVisit='';
const VISIT={talk:['상담 오신 분','front'],move:['전학 오신 분','front'],event:['행사 오신 분','high','gym']};
function visit(k){const[h,main,gym]=VISIT[k],sub=main=='new'?'front':'new',door=gym?'체육관 현관':'본관 현관',go=(b,p)=>{b.textContent=PARK[p]+' 길 보기';b.onclick=()=>{fromVisit=k;startSim(fromSide,p,gym)}};
 $('#visith').textContent=h;$('#vpark').textContent=PARK[main];$('#vpark2').textContent=gym?'':`자리가 없으면 ${PARK[sub]}에 세우세요.`;$('#vgo2').hidden=!!gym;$('#vdoor').textContent=door;
 $('#vdoor2').textContent=gym?'행사 장소가 체육관이 아니면 안내문에 적힌 곳으로 가세요.':'학교 앞마당 가운데, 파란 지붕이 있는 문이에요. 만날 교실은 약속한 선생님께 확인해 주세요.';
 go($('#vgo'),main);go($('#vgo2'),sub);$('#vsee').textContent=door+' 보기';$('#vsee').onclick=()=>{sheet();view(gym||'door')};
 sheet('visit');$('#visit .body').scrollTop=0;$('#visit [data-from][aria-pressed=true]').focus({preventScroll:true})}
document.querySelectorAll('[data-visit]').forEach(e=>e.onclick=()=>visit(e.dataset.visit));
const openGuide=o=>{sheet(o?'guide':null);if(o){endSim();$('#guide button[aria-pressed=true]').focus()}};let fromSide='g';
$('#carbtn').onclick=()=>openGuide($('#guide').hidden);
document.querySelectorAll('[data-from]').forEach(e=>e.onclick=()=>{fromSide=e.dataset.from;document.querySelectorAll('[data-from]').forEach(q=>q.setAttribute('aria-pressed',q.dataset.from==fromSide))});document.querySelectorAll('#guide [data-goal]').forEach(e=>e.onclick=()=>{fromVisit='';startSim(fromSide,e.dataset.goal)});
$('#play').onclick=()=>{if(simT>=sim.T-.01)seek(0);play(!playing)};$('#seek').oninput=e=>{play(false);seek(e.target.value/1000*sim.T)};$('#prev').onclick=()=>seek(sim.steps[Math.max(0,simT-sim.steps[stepNo].t>1.5?stepNo:stepNo-1)].t);$('#next').onclick=()=>seek(sim.steps[stepNo+1]?.t??sim.T);
$('#speed').onclick=()=>{rate=rate%6+2;$('#speed').textContent=rate/2+'배속'};$('#follow').onclick=()=>auto?simOff():fromHere();$('#again').onclick=()=>{if(fromVisit){endSim();visit(fromVisit)}else openGuide(true)};$('#quit').onclick=()=>{endSim();view('all');$('#carbtn').focus()};
addEventListener('keydown',e=>{if(e.key!='Escape')return;if(sim)$('#quit').click()});addEventListener('resize',inset);
window.__sim=(a,g,t)=>{startSim(a,...g.split('>'));play(false);camK=1;seek(t<0?sim.steps[-t-1].t+1.7:t);return sim.steps.map(s=>[+s.t.toFixed(1),s.title]).concat([[+sim.T.toFixed(1),'끝']])};
// 자체 점검: 두 차가 겹치지 않고, 급하게 튀지 않는지
window.__simcheck=()=>{const out=[];for(const a of['g','j'])for(const g of['g','new','front','high','new>gym','high>gym']){const S=plan(a,...g.split('>'));let gap=99,jump=0,gt=0,turn=0;for(let t=0;t<S.T;t+=.1){const[p,q]=S.cars.map(c=>c.tr.at(c.at(t).s)),n=S.cars[0].tr.at(S.cars[0].at(t+.1).s);const gone=S.cars[0].at(t).s>S.cars[0].tr.L-16;if(!gone&&p.distanceTo(q)<gap){gap=p.distanceTo(q);gt=t}jump=Math.max(jump,p.distanceTo(n))}for(const c of S.cars)for(let s=4;s<c.tr.L-4;s+=1)turn=Math.max(turn,c.tr.dir(s-1).angleTo(c.tr.dir(s+1)));let slope=0;for(const w of[...S.cars.map(c=>c.tr),...S.walk.map(w=>w.w.tr)])for(let s=1;s<w.L;s++)slope=Math.max(slope,Math.abs(w.at(s).y-w.at(s-1).y));for(const{o}of S.show)SG.remove(o);out.push([a+'→'+g,'길이',+S.T.toFixed(0)+'초','최소간격',+gap.toFixed(1),'@'+gt.toFixed(1),'0.1초이동',+jump.toFixed(2),'회전반경',+(2/turn).toFixed(1),'높이차',+slope.toFixed(2)].join(' '))}return out};
// 교차로 밖(서쪽 x<-24.5, 동쪽 x>-1)에서 가는 방향의 차로를 벗어나는지
window.__lanes=()=>{const bad=[];for(const a of['g','j'])for(const g of['g','new','front','high']){const S=plan(a,g);for(const c of S.cars)for(let s=2;s<c.tr.L-2;s++){const p=c.tr.at(s),d=c.tr.dir(s);for(let x=-90;x<110;x+=1){if(x>-24.5&&x<-1||x>21&&x<31)continue;const o=rp(x,0),k=Sr(x),n=Math.hypot(1,k),u=(p.x-o[0])*k/n-(p.z-o[2])/n,l=(p.x-o[0])/n+(p.z-o[2])*k/n;if(Math.abs(l)<.6&&u>-1&&u<11){const mid=x<0?4.35:x<62?7.4:4.9,east=d.x>0;if(east&&u>mid-.8||!east&&u<mid+.8)bad.push([a+g,x,+u.toFixed(1)].join(' '))}}}for(const{o}of S.show)SG.remove(o)}return bad.slice(0,20)};

/* ---------- 하늘 테마: 기본 / 노을 / 저녁 ---------- */
// 다 지은 고등학교 구역을 들어 올린다: 판은 꼭짓점마다, 반복 물체는 위아래 끝마다 hsUp을 더한다
{// 높이가 달라지는 곳의 긴 판은 2.5m보다 짧게 잘게 나눈다. 안 그러면 이음매가 벌어진다
 const fine=g0=>{const g=g0.index?g0.toNonIndexed():g0.clone(),P=g.attributes.position,N=Object.entries(g.attributes),n=P.count;N.sort((a,c)=>(c[0]=='position')-(a[0]=='position'));
  {const A=P.array;let L=0;for(let i=0;i<n*3;i+=9)for(const[a,c]of[[0,3],[3,6],[6,0]])L=Math.max(L,(A[i+a]-A[i+c])**2+(A[i+a+1]-A[i+c+1])**2+(A[i+a+2]-A[i+c+2])**2);if(L<6.25)return g}const W=N.reduce((t,[,A])=>t+A.itemSize,0);let D=new Float32Array(W*n),w=0;for(const[,A]of N){const k=A.itemSize;for(let i=0;i<n;i++)for(let c=0;c<k;c++)D[i*W+w+c]=A.array[i*k+c];w+=k}
  const out=[],st=[],d3=(a,c)=>(a[0]-c[0])**2+(a[1]-c[1])**2+(a[2]-c[2])**2;for(let i=0;i<n;i+=3){st.push([0,1,2].map(k=>D.subarray((i+k)*W,(i+k+1)*W)));while(st.length){const t=st.pop(),e0=d3(t[0],t[1]),e1=d3(t[1],t[2]),e2=d3(t[2],t[0]),m=Math.max(e0,e1,e2);if(m<6.25||out.length>60000){out.push(t[0],t[1],t[2]);continue}const k=m==e0?0:m==e1?1:2,a=t[k],c=t[(k+1)%3],o=t[(k+2)%3],h=new Float32Array(W);for(let q=0;q<W;q++)h[q]=(a[q]+c[q])/2;st.push([a,h,o],[h,c,o])}}
  const r=new T.BufferGeometry;w=0;for(const[name,A]of N){const k=A.itemSize,f=new Float32Array(out.length*k);for(let i=0;i<out.length;i++)for(let c=0;c<k;c++)f[i*k+c]=out[i][w+c];r.setAttribute(name,new T.BufferAttribute(f,k));w+=k}return r};
 const v=V(),q=V(),I=new T.Matrix4,m=new T.Matrix4,bb=new T.Box3,hm=new Set(HILLS);
 for(const o of scene.children){if(!o.geometry||o===sky||hm.has(o.material))continue;o.updateMatrixWorld();
  if(o.isInstancedMesh){const g=o.geometry;g.boundingBox||g.computeBoundingBox();const y0=g.boundingBox.min.y,y1=g.boundingBox.max.y,h=y1-y0;let ch=false;
   for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);const e=m.elements;if(e[14]>-15||e[12]<-64)continue;v.set(0,y0,0).applyMatrix4(m);q.set(0,y1,0).applyMatrix4(m);const a=hsUp(v.x,v.y,v.z),c=hsUp(q.x,q.y,q.z);if(!a&&!c)continue;ch=true;if(h<.01){e[13]+=a}else{const k=(c-a)/h;e[5]+=k;e[13]+=a-k*y0}o.setMatrixAt(i,m)}
   if(ch){o.instanceMatrix.needsUpdate=true;o.boundingSphere=null;o.boundingBox=null}continue}
  if(!o.isMesh&&!o.isSprite||o.children.length)continue;if(o.isSprite){o.position.y+=hsUp(o.position.x,o.position.y,o.position.z);continue}
  o.geometry.boundingBox||o.geometry.computeBoundingBox();bb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);if(bb.min.z>-15||bb.max.x<-64||bb.max.y<1)continue;
  const near=(bb.max.x>20||o.geometry.attributes.position.count<40&&bb.max.x-bb.min.x<80)&&bb.max.y>3&&bb.min.x<100&&bb.max.z>-120&&bb.min.z<-15&&Math.max(bb.max.x-bb.min.x,bb.max.y-bb.min.y,bb.max.z-bb.min.z)>2.5,g=near?fine(o.geometry):o.geometry.clone(),p=g.attributes.position;I.copy(o.matrixWorld).invert();let ch=false;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);const d=hsUp(v.x,v.y,v.z);if(d){ch=true;v.y+=d;v.applyMatrix4(I);p.setXYZ(i,v.x,v.y,v.z)}}
  if(ch){g.computeBoundingBox();g.computeBoundingSphere();if(g.index)g.computeVertexNormals();o.geometry=g}}
 for(const l of LAMPS)l[1]+=hsUp(...l)}
const MOOD={day:{top:[.30,.56,.90],hor:[.80,.90,.98],cl:[.985,.99,1],glow:[0,0,0],sd:[0,1,0],star:0,gray:.72,sun:0xfff4e2,si:2.5,at:off.toArray(),env:1.3,fog:0xcfe4f7,near:190,far:720,lit:0,lamp:0,hill:[1,1,1]},
sunset:{top:[.33,.40,.66],hor:[.99,.72,.50],cl:[.98,.66,.56],glow:[.26,.09,0],sd:[-.92,.16,-.36],star:0,gray:.45,sun:0xffa45c,si:3.1,at:[-78,27,38],env:1.75,fog:0xf3bd97,near:190,far:720,lit:.35,lamp:.35,hill:[1,.74,.62]},
evening:{top:[.07,.11,.30],hor:[.42,.36,.56],cl:[.32,.29,.47],glow:[.34,.14,.02],sd:[-.92,.1,-.36],star:.85,gray:.2,sun:0x9db4ff,si:1.7,at:[46,62,50],env:3.6,fog:0x6a639a,near:190,far:720,lit:1.7,lamp:1,hill:[.36,.36,.60]}};
let moodNow='day';const envs={day:scene.environment};
// 가로등 불빛: 등 주위의 번짐과 바닥에 떨어지는 빛
const lampLight=(()=>{const t=new T.CanvasTexture(canvas(128,128,g=>{const q=g.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,'rgba(255,226,168,1)');q.addColorStop(.25,'rgba(255,200,120,.42)');q.addColorStop(1,'rgba(255,180,90,0)');g.fillStyle=q;g.fillRect(0,0,128,128)}));t.colorSpace=T.SRGBColorSpace;
 const o={map:t,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false},p=new T.BufferGeometry;p.setAttribute('position',new T.Float32BufferAttribute(LAMPS.flatMap(([x,y,z])=>[x,y+3.95,z]),3));
 const halo=new T.Points(p,new T.PointsMaterial({...o,size:6})),disc=new T.PlaneGeometry(13,13);disc.rotateX(-PI/2);const pool=new T.InstancedMesh(disc,new T.MeshBasicMaterial({...o,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),LAMPS.length),m=new T.Matrix4;LAMPS.forEach(([x,y,z],i)=>pool.setMatrixAt(i,m.makeTranslation(x,ground(x,Math.max(9,y+1),z)+.12,z)));
 const g=new T.Group;halo.frustumCulled=pool.frustumCulled=false;g.add(halo,pool);g.visible=false;scene.add(g);return{g,halo,pool}})();
function mood(k){const m=MOOD[k];moodNow=k;for(const n of['top','hor','cl','glow'])SKY[n].value.set(...m[n]);SKY.sd.value.set(...m.sd).normalize();SKY.star.value=m.star;SKY.gray.value=m.gray;
 scene.environment=envs[k]??=envMake();scene.environmentIntensity=m.env;sun.color.set(m.sun);sun.intensity=m.si;off.set(...m.at);scene.fog.color.set(m.fog);scene.fog.near=m.near;scene.fog.far=m.far;LIT.value=m.lit;for(const h of HILLS)h.color.copy(h.userData.day).multiply(new T.Color().setRGB(...m.hill)).multiply(new T.Color().setRGB(...(SEASON[seasonNow]?.hill||[1,1,1])));if(seasonNow=='winter')for(const h of HILLS)h.color.lerp(new T.Color('#e8eef4').multiply(new T.Color().setRGB(...m.hill)),.6);
 lampLight.g.visible=m.lamp>0;lampLight.halo.material.opacity=m.lamp;lampLight.pool.material.opacity=m.lamp*.75;
 lit.set(1e9,0,0);document.querySelectorAll('[data-mood]').forEach(e=>e.setAttribute('aria-pressed',e.dataset.mood===k));draw()}
document.querySelectorAll('[data-mood]').forEach(e=>e.onclick=()=>{if(curF&&e.dataset.mood!='day')view('all');mood(e.dataset.mood)});
/* ---------- 사계절: 잎과 풀 색, 쌓인 눈, 날리는 눈송이 ---------- */
// 색은 원래 색에 곱하는 값, 잎(lt 벚나무, lm 메타세쿼이아, lp 플라타너스)은 그대로 쓰는 색. 없으면 잎이 진 상태
const SEASON={
 spring:{lawn:[1.15,1.12,1],dry:[.75,1.2,.8],bush:[1.25,1.3,1],red:[2.1,1.1,2.6],tree:['#a9cf72','#f3bfd0','#8dbb5c'],lt:'#ffcadb',lm:'#a8d06c',lp:'#b9d97c',hill:[1.06,1.06,1]},
 summer:{lawn:[.72,1,.62],dry:[.5,1.1,.5],bush:[.9,1.12,.8],red:[.55,2.3,.8],tree:['#4d8a3c','#3f7a35','#5c9743'],lt:'#5f9c48',lm:'#4f9040',lp:'#62a048',hill:[.92,1.02,.9]},
 autumn:{lawn:[1.55,.82,.8],dry:[1.1,.92,.8],bush:[1.35,.95,.7],red:[1.7,.9,.7],tree:['#c9772a','#b5452a','#d9a431'],lt:'#d9592b',lm:'#b8672f',lp:'#e9b52c',hill:[1.2,.88,.68]},
 winter:{lawn:[1.5,.86,1.1],dry:[1,.95,1],bush:[.8,.82,.8],red:[.7,.75,.8],tree:['#8b7d6c','#9a8b78','#7d705f'],hill:[1,1,1],fx:[1,1,1,.13,1.5]}};
let seasonNow='',fxLeft=0;const calm=matchMedia('(prefers-reduced-motion:reduce)');
const srcOf=o=>o.userData.src||o.material?.userData?.src||o.material,TINT=new Map;
{const kind=new Map([[M.lawn,'lawn'],[M.dry,'dry'],[M.straw,'dry'],[mBush,'bush'],[mRed,'red'],[M.tree,0],[M.tree2,1],[M.tree3,2],[mLt,'lt'],[mLm,'lm'],[mLp,'lp']]);
 // 눈이 덜 쌓이는 곳: 길은 치웠고, 보도와 운동장은 군데군데
 const thin1=new Map([...[M.yellow,M.pole,M.orw,M.ironb,M.walkb,M.busg,M.busgl,M.sgR,M.sgY,M.sgG,M.pond,M.road,M.road2,M.yard,M.line,M.redp,M.greenp,M.pink2,M.bluep,M.gutter,M.lamp,M.greenLamp,M.black,M.rubber].map(m=>[m,.05]),...[M.chk,M.walk,M.track,M.pave,M.paveY,M.stripe,M.zig,M.stair,M.stand,M.ground,M.granite,M.gray,M.panelS].map(m=>[m,.42])]);
 for(const o of scene.children){if(!o.material||o===sky)continue;const s=srcOf(o),k=kind.get(s);if(k!==undefined){let l=TINT.get(k);if(!l)TINT.set(k,l=new Map);l.set(o.material,{c:o.material.color.clone(),o:[...(l.get(o.material)?.o||[]),o]})}
  o.geometry.boundingSphere||o.geometry.computeBoundingSphere();const flat=o.isMesh&&!o.isInstancedMesh&&o.material.map&&!Object.values(M).includes(s)&&o.geometry.boundingSphere.radius>9;SNOWK.set(o.material,o.material.transparent?0:thin1.get(s)??(flat?.6:1));if(!SNOWK.has(s))SNOWK.set(s,SNOWK.get(o.material))}}
// 움직이지 않는 것들을 재질별로 한 덩어리로 묶어 그리는 횟수를 줄인다. 원래 것은 숨겨 두고 땅 높이·벽 계산에만 쓴다
{const own=new Set(Object.values(M)),G0=new Map;for(const o of scene.children){const m=o.material,s=srcOf(o);if(!o.isMesh||o.isInstancedMesh||!o.visible||!m||Array.isArray(m)||!own.has(s)||m.transparent||o.children.length||!o.geometry.attributes.normal)continue;
  o.updateMatrixWorld();o.geometry.boundingBox||o.geometry.computeBoundingBox();const h=o.geometry.boundingBox,flat=h.max.y-h.min.y<.3,k=[s.uuid,m.side,SNOWK.get(m),m.clippingPlanes?.[0]?.constant!==undefined?Object.values(cutAt).indexOf(m.clippingPlanes[0]):-1,o.castShadow&&!flat,o.receiveShadow,o.renderOrder].join();G0.has(k)?G0.get(k).push(o):G0.set(k,[o])}
 for(const L of G0.values()){if(L.length<2)continue;const P=[],N=[],U=[],n3=new T.Matrix3,v=V();for(const o of L){const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry,{position:p,normal:n,uv:u}=g.attributes;n3.getNormalMatrix(o.matrixWorld);for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);P.push(v.x,v.y,v.z);v.fromBufferAttribute(n,i).applyMatrix3(n3).normalize();N.push(v.x,v.y,v.z);U.push(u?u.getX(i):0,u?u.getY(i):0)}o.visible=false}
  const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));const o=L[0],q=new T.Mesh(g,o.material),b0=o.geometry.boundingBox;q.castShadow=o.castShadow&&b0.max.y-b0.min.y>=.3;q.receiveShadow=o.receiveShadow;q.renderOrder=o.renderOrder;q.userData.src=o.userData.src;scene.add(q)}}
// 카메라 둘레 상자 안에서 끝없이 도는 알갱이
const flakes=(()=>{const n=phone?1000:2800,g=new T.BufferGeometry,p=new Float32Array(n*3),u=new Float32Array(n);for(let i=0;i<n;i++){p[i*3]=R();p[i*3+1]=R();p[i*3+2]=R();u[i]=R()}g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('sd',new T.BufferAttribute(u,1));
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0},c:{value:V()},b:{value:40},h:{value:600},col:{value:new T.Color},sz:{value:.1},v:{value:1}},
  vertexShader:`attribute float sd;uniform float t,b,h,sz,v;uniform vec3 c;varying float a;void main(){vec3 q=position*b;q.y-=t*v*(.7+.6*sd);q.x+=t*.5+sin(t*(.6+sd)+sd*40.)*.7;q.z+=cos(t*(.5+sd)+sd*70.)*.6;q=mod(q-c+b*.5,b)-b*.5;vec4 e=viewMatrix*vec4(q+c,1.);gl_Position=projectionMatrix*e;gl_PointSize=min(26.,sz*(b/40.)*(.7+.7*sd)*h*projectionMatrix[1][1]/max(.5,-e.z));a=smoothstep(b*.5,b*.32,length(q))*smoothstep(1.2,2.5,-e.z);}`,
  fragmentShader:`uniform vec3 col;varying float a;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(col,a*smoothstep(.5,.1,d));
#include <colorspace_fragment>
}`}),o=new T.Points(g,m);o.frustumCulled=false;o.renderOrder=11;o.visible=false;scene.add(o);return o})();
function season(k){const s=SEASON[k];seasonNow=k;for(const[key,l]of TINT)for(const[m,{c,o}]of l){const leaf=typeof key=='string'&&/^l[tmp]$/.test(key),v=typeof key=='number'?s.tree[key]:s[key];if(leaf)for(const q of o)q.visible=!!v;if(!v)continue;typeof v=='string'?m.color.set(v).multiplyScalar(leaf?1.4:1):m.color.copy(c).multiply(new T.Color().setRGB(...v))}
 const f=flakes.material.uniforms;flakes.userData.on=!!s.fx;if(s.fx){f.col.value.setRGB(...s.fx.slice(0,3),T.SRGBColorSpace);f.sz.value=s.fx[3];f.v.value=s.fx[4]}fxLeft=25;
 document.querySelectorAll('[data-season]').forEach(e=>e.setAttribute('aria-pressed',e.dataset.season===k));mood(moodNow)}
// 알갱이는 화면이 움직일 때와 계절을 바꾼 뒤 잠깐만 흘러, 가만히 두면 전기를 쓰지 않는다
const seasonTick=dt=>{const on=flakes.userData.on&&!curF;SNOW.value=seasonNow=='winter'&&!curF?1:0;flakes.visible=on;if(!on)return;const f=flakes.material.uniforms,a=Math.max(0,cam.position.y-12);f.b.value=Math.min(150,40+a*1.1);f.c.value.copy(cam.position).addScaledVector(look(),f.b.value*.36);f.h.value=ren.domElement.height/2;if(fxLeft>0&&!calm.matches){fxLeft-=dt;draw()}if(dirty>0&&!calm.matches)f.t.value+=dt};
// 태극기: 가운데 깃대에서 바람에 흔들린다. 가까이 볼 때만 스스로 움직이고, 화질을 낮춰야 하는 느린 기기에서는 화면을 움직일 때만 흔들린다
const flag=(()=>{const c=canvas(1080,720,g=>{g.fillStyle='#fdfdfb';g.fillRect(0,0,1080,720);g.translate(540,360);g.scale(15,15);const p=(d,f,w)=>{const q=new Path2D(d);if(w){g.lineWidth=w;g.strokeStyle=f;g.stroke(q)}else{g.fillStyle=f;g.fill(q)}},bars=y=>p(`M-6 ${y}H6M-6 ${y+4}H6M-6 ${y+8}H6`,'#111',2);
 g.save();g.rotate(-Math.atan2(3,2));bars(-26);bars(18);p('M0 16.9V27.1','#fdfdfb',1);p('M12 0A12 12 0 1 1 -12 0A12 12 0 1 1 12 0Z','#cd2e3a');p('M0 -12A6 6 0 0 0 0 0A6 6 0 0 1 0 12A12 12 0 0 1 0 -12Z','#0047a0');g.restore();g.rotate(-PI+Math.atan2(3,2));bars(-26);bars(18);p('M0 -23.5V-20.5M0 16.9V20.5M0 23.5V27.1','#fdfdfb',1)});
 const g=new T.PlaneGeometry(2.1,1.4,30,10);g.translate(1.05,-.7,0);const m=new T.Mesh(g,std(0xffffff,.75,0,{map:tex(c),side:T.DoubleSide})),[x,z]=MAPS.m(FLAG.x,FLAG.z);m.position.set(x,FLAG.y,z);scene.add(m);return m})();
// 조회대 전광판: 흘러 들어오기 → 낱말마다 다른 색과 빛줄기 → 낱말 차례로 밝아지기 → 무지개. 움직이지 않을 때는 글씨가 다 보이는 화면으로 둔다
const LEDW=[['모두의 성장','#ffb02e'],['미래동행','#4dff7c'],['충남교육','#ff5a3c']],ledText=canvas(1300,160,()=>{}),ledDots=canvas(1300,160,g=>{g.clearRect(0,0,1300,160);g.fillStyle='rgba(0,0,0,.6)';for(let i=0;i<1300;i+=5)g.fillRect(i,0,1.6,160);for(let i=0;i<160;i+=5)g.fillRect(0,i,1300,1.6)}),ledX=[];
{const g=ledText.getContext('2d');g.clearRect(0,0,1300,160);g.font=`700 104px ${FN}`;const sp=44,w=LEDW.map(([s])=>g.measureText(s).width),k=Math.min(1,1200/(w.reduce((a,c)=>a+c)+sp*2));let x=(1300-k*(w.reduce((a,c)=>a+c)+sp*2))/2;g.fillStyle='#fff';g.textBaseline='middle';LEDW.forEach(([s],i)=>{ledX.push([x,w[i]*k]);g.save();g.translate(x,86);g.scale(k,1);g.fillText(s,0,0);g.restore();x+=(w[i]+sp)*k})}
const ledTmp=canvas(1300,160,()=>{}),ledDraw=s=>{const c=ledTmp.getContext('2d'),g=LED.material.map.image.getContext('2d'),m=s%16,rain=m>=11,ease=Math.min(1,m/3),off=(1-ease)*(1-ease)*1300;
 c.globalCompositeOperation='source-over';c.globalAlpha=1;c.clearRect(0,0,1300,160);
 if(rain){const q=c.createLinearGradient(0,0,1300,0);for(let i=0;i<=12;i++)q.addColorStop(i/12,`hsl(${((i*60-s*110)%360+360)%360} 100% 62%)`);c.fillStyle=q;c.fillRect(0,0,1300,160)}
 else LEDW.forEach(([,col],i)=>{const[x,w]=ledX[i];c.globalAlpha=m>=7&&m<11?.35+.65*Math.max(0,Math.cos((m-7.6)*PI*.75-i*PI*.5)):1;c.fillStyle=col;c.fillRect(x+off-12,0,w+24,160)});
 c.globalAlpha=1;if(m>=3&&m<7){const x=(m-3)/4*1700-200,q=c.createLinearGradient(x-110,0,x+110,0);q.addColorStop(0,'rgba(255,255,255,0)');q.addColorStop(.5,'rgba(255,255,255,.95)');q.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=q;c.fillRect(0,0,1300,160)}
 c.globalCompositeOperation='destination-in';c.drawImage(ledText,rain?0:off,0);
 g.fillStyle='#0b0a09';g.fillRect(0,0,1300,160);
 g.drawImage(ledTmp,0,0);g.drawImage(ledDots,0,0);LED.material.map.needsUpdate=true};
let ledW=-1e9,ledOn=true;const ledTick=t=>{const go=!curF&&!calm.matches&&LED.position.distanceTo(cam.position)<(tour?130:70);if(go&&(dirty>0||t-ledW<1500)){if(dirty>0&&t-ledW>70){ledW=t;ledOn=true;ledDraw(t/1000)}}else if(ledOn){ledOn=false;ledW=t;ledDraw(6.99);dirty=1}};
{const m=flag.clone();m.position.set(78.66,20.6+hsUp(78.66,20.6,-105.3),-105.3);scene.add(m)}   // 고등학교 운동장 조회대의 태극기
let flagT=0,flagW=0;const flagTick=(dt,t)=>{const f=flag.position,d=f.distanceTo(cam.position),near=!curF&&d<(tour?1e3:70)&&f.clone().sub(cam.position).dot(look())>0;flagT+=dt;if(near&&!dirty&&!document.hidden&&quick>1&&!calm.matches&&t-flagW>32)dirty=1;if(dirty<1||calm.matches&&flagW)return;flagW=t;
 const p=flag.geometry.attributes.position,w=flagT*4.2;for(let i=0;i<p.count;i++){const u=(i%31)/30,v=(i/31|0)/10,k=u*(1.25-.25*u),a=u*7.2-w+v*.7;p.setXYZ(i,u*2.1*(1-.05*u),-v*1.4-.16*u*u+Math.sin(a*.6)*.05*k,Math.sin(a)*.17*k+Math.sin(a*1.9+1)*.045*k)}p.needsUpdate=true;flag.geometry.computeVertexNormals()};
document.querySelectorAll('[data-season]').forEach(e=>e.onclick=()=>season(e.dataset.season));
/* ---------- 학교 소개 영상: 멀리서 천천히 움직이는 장면 아홉 개 ---------- */
// k: 계절(봄으로 시작해 장면마다 섞는다), a→b: 눈 위치가 움직이는 구간, t: 바라보는 곳, c: 그림자 가운데
const SHOW=[
{k:'spring',m:'day',h:'송악중학교',d:'충남 당진 송악읍, 산자락 아래 자리한 우리 학교를 소개합니다.',a:[66,44,128],b:[46,39,122],t:[15,6,0],f:43,logo:1},
{k:'summer',m:'day',h:'넓은 운동장과 트랙',d:'축구장과 트랙, 농구장이 나란히 이어져 마음껏 뛰어놀 수 있어요.',a:[-44,26,106],b:[-18,28,112],t:[2,1,38],f:46},
{k:'autumn',m:'day',h:'학교의 중심, 본관',d:'교실과 교무실, 컴퓨터실, 미술실이 모여 있는 4층 건물이에요.',a:[-26,15,40],b:[14,15,42],t:[1,8,-18],f:52},
{k:'spring',m:'day',h:'건물 사이 초록 마당',d:'본관과 뒷동 사이에 나무와 연못, 지붕 있는 연결 복도가 있어요.',a:[47,28,-41],b:[41,27,-43],t:[0,-4,-47],f:56},
{k:'summer',m:'day',h:'체육관과 급식실',d:'비가 와도 운동할 수 있는 체육관과 급식실이 한 건물에 있어요.',a:[28,20,-51],b:[27,18,-41],t:[54,10.5,-44],f:60},
{k:'spring',m:'day',h:'안전한 등굣길',d:'차는 드라이브스루로, 학생은 인도로. 차와 사람의 길을 나누었어요.',a:[-36,22,138],b:[-14,22,146],t:[-3,1,108],f:50},
{k:'autumn',m:'sunset',h:'노을이 내려앉는 교정',d:'하루를 마칠 무렵, 운동장 위로 노을이 물들어요.',a:[60,20,76],b:[38,18,84],t:[4,8,-6],f:48},
{k:'winter',m:'evening',h:'불 켜진 교실',d:'해가 진 뒤에도 배움의 불빛은 이어집니다.',a:[26,12,38],b:[-8,12,40],t:[1,9,-18],f:52},
{k:'spring',m:'evening',h:'송악중학교에서 만나요',d:'함께 배우고 함께 자라는 학교, 여러분을 기다립니다.',a:[20,30,104],b:[32,48,140],t:[9,5,0],f:44,logo:1}];
// 홍보용: 끝나면 처음으로 돌아가 계속 돈다. 주소 끝에 #show 를 붙이면 열자마자 틀고, 멈춘 뒤 2분 동안 아무도 만지지 않으면 다시 튼다
let REEL=SHOW;
// 관리자용에서 고친 문구를 입히고, 학교 소식을 노을 장면 앞에 넣는다
const reel=()=>{const v=[1,3,4,5],n=RD.news.filter(n=>n.h).map((n,i)=>{const s=SHOW[v[i%4]];return{...s,h:n.h,d:n.d,a:s.b,b:s.a,news:1}});const S=SHOW.map((s,i)=>({...s,h:RD.cap[i]?.h||s.h,d:RD.cap[i]?.d||s.d}));return[...S.slice(0,6),...n,...S.slice(6)]};
const SEC=10,KIOSK=location.hash=='#show';let tour=null,showBack='day',showSeason='',idle=0,awake=null;
const stayOn=()=>navigator.wakeLock?.request('screen').then(w=>{if(tour)awake=w;else w.release()}).catch(()=>{});
document.addEventListener('visibilitychange',()=>{if(tour&&!document.hidden)stayOn()});
const full=()=>document.documentElement.requestFullscreen?.().catch(()=>{});document.addEventListener('fullscreenchange',()=>{$('#sfull').textContent=document.fullscreenElement?'창으로 보기':'전체 화면'});
const quiet=on=>{$('#show').classList.toggle('idle',on);document.body.classList.toggle('quiet',on)};
function cutTo(i,first){if(!first){ren.render(scene,cam);const f=$('#fade');f.width=ren.domElement.width;f.height=ren.domElement.height;f.getContext('2d').drawImage(ren.domElement,0,0);f.hidden=false;f.style.transition='none';f.style.opacity=1;f.offsetWidth;f.style.transition='opacity 1.3s';f.style.opacity=0}
 const s=REEL[i];tour={...tour,i,t:0,s:{...s,c:V(...s.t)}};moodNow=s.m;season(s.k);$('#capk').hidden=!s.news;$('#capt').textContent=s.h;$('#capd').textContent=s.d;$('#capmark').hidden=!s.logo;$('#mark').hidden=!!s.logo;$('#cap').className='';$('#cap').offsetWidth;$('#cap').className=s.logo?'in logo':'in';$('#showno').textContent=`${i+1} / ${REEL.length}`}
function showPlay(on){tour.on=on;$('#splay').textContent=on?'멈춤':'재생'}
function showTick(dt){if(!tour){if(KIOSK&&!sim&&(idle+=dt)>120)startShow();return}if(tour.on){tour.t=Math.min(SEC,tour.t+dt);if((idle+=dt)>3)quiet(true);if(tour.t>=SEC){const i=(tour.i+1)%REEL.length;if(!i)REEL=reel();cutTo(i)}}
 const{s,t}=tour,k=t/SEC,tall=innerWidth<VH;cam.position.set(...s.a).lerp(V(...s.b),k);ctl.target.set(...s.t);if(tall)cam.position.sub(ctl.target).multiplyScalar(1.45).add(ctl.target);
 const f=tall?60:s.f;if(fov!==f){fov=f;lens()}cam.setViewOffset(innerWidth,VH,0,VH*(tall?.1:.09),innerWidth,VH);$('#sline').style.transform=`scaleX(${(tour.i+t/SEC)/REEL.length})`;draw()}
function startShow(){endShow();endSim();if(curF)setFloor(0);compare(false);mark('');sheet();go=null;held.clear();ctl.enabled=false;showBack=moodNow;showSeason=seasonNow;idle=0;document.body.classList.add('show');$('#show').hidden=false;$('#sfull').hidden=!document.fullscreenEnabled;REEL=reel();tour={};cutTo(0,true);showPlay(true);stayOn();document.activeElement?.blur()}
function endShow(){if(!tour)return;tour=null;cam.clearViewOffset();ctl.enabled=true;document.body.classList.remove('show');quiet(false);awake?.release();awake=null;idle=0;$('#show').hidden=$('#fade').hidden=true;if(document.fullscreenElement)document.exitFullscreen();moodNow=showBack;season(showSeason);view('all',true)}
$('#showbtn').onclick=()=>{startShow();full()};$('#squit').onclick=()=>{endShow();$('#showbtn').focus()};$('#sprev').onclick=()=>{cutTo(tour.t>2?tour.i:(tour.i+REEL.length-1)%REEL.length);showPlay(tour.on)};$('#snext').onclick=()=>{cutTo((tour.i+1)%REEL.length);showPlay(tour.on)};
$('#splay').onclick=()=>showPlay(!tour.on);$('#sfull').onclick=()=>document.fullscreenElement?document.exitFullscreen():full();
for(const n of['pointermove','pointerdown','keydown'])addEventListener(n,()=>{idle=0;quiet(false)});addEventListener('keydown',e=>{if(tour&&e.key=='Escape')$('#squit').click()});
// 처음에는 지금 계절로 연다
season(['winter','spring','summer','autumn'][Math.floor((new Date().getMonth()+1)%12/3)]);
// 그래픽카드가 멈췄다 돌아오면 하늘빛을 다시 만들어 그린다
ren.domElement.addEventListener('webglcontextrestored',()=>{for(const k in envs)delete envs[k];mood(moodNow)});
window.__show=(i,t=SEC/2)=>{if(!tour)startShow();cutTo(i,true);tour.t=t;showPlay(false)};
// 인터넷에 올린 뒤에만 QR을 보인다
// QR코드: 소개 영상 구석과 첫 화면의 공유 창. 점검용 화면에서도 늘 공개 주소를 담는다
const HERE=/github\.io$/.test(location.hostname)?location.origin+location.pathname:'https://kbg120725-design.github.io/songak-campus/';
import('./qr.js').then(({qrcode})=>{const q=qrcode(0,'M');q.addData(HERE);q.make();$('#qr img').src=q.createDataURL(8,8);$('#qr').hidden=false;$('#sharesave').href=$('#shareqr').src=q.createDataURL(16,64)}).catch(()=>{$('#shareqr').hidden=$('#sharesave').hidden=true});
$('#shareurl').textContent=HERE;$('#sharebtn').onclick=()=>{$('#sharemsg').textContent='';sheet('share');$('#sharecopy').focus()};
// 설치: 브라우저가 설치 창을 내주면 바로 띄우고, 아니면 쓰는 앱에 맞는 순서를 알려 준다
const UA=navigator.userAgent,kakao=/KAKAOTALK/i.test(UA),ios=/iPhone|iPad|iPod/.test(UA)||/Macintosh/.test(UA)&&navigator.maxTouchPoints>1;
const done=()=>{$('#installbtn').hidden=true;if(!$('#install').hidden)sheet('home')};if(matchMedia('(display-mode:standalone)').matches||navigator.standalone)done();
addEventListener('appinstalled',done);
$('#installbtn').onclick=async()=>{if(window.askInstall){const e=window.askInstall;window.askInstall=null;try{return await e.prompt()}catch{}}
 const[t,l]=kakao?['카카오톡 안에서는 설치할 수 없어요. 아래 단추로 삼성 인터넷이나 크롬, 사파리에서 연 다음 다시 눌러 주세요.',[]]:ios?['',['사파리에서 이 화면을 열어요.','공유 단추(네모에서 화살표가 나오는 그림)를 눌러요.','‘홈 화면에 추가’를 눌러요.']]:/SamsungBrowser/.test(UA)?['',['오른쪽 아래 메뉴(줄 세 개)를 눌러요.','‘현재 페이지 추가’를 눌러요.','‘홈 화면’을 눌러요.']]:/Android/.test(UA)?['',['크롬에서 이 화면을 열어요.','오른쪽 위 점 세 개를 눌러요.','‘홈 화면에 추가’를 누르고 ‘설치’를 눌러요.']]:['',['크롬이나 엣지에서 이 화면을 열어요.','주소창 오른쪽 끝의 설치 그림을 눌러요.','‘설치’를 눌러요.']];
 $('#insttext').textContent=t;$('#inststeps').replaceChildren(...l.map(x=>Object.assign(document.createElement('li'),{textContent:x})));$('#instout').hidden=!kakao;sheet('install');$('#install [data-close]').focus()};
$('#instout').onclick=()=>{location.href='kakaotalk://web/openExternal?url='+encodeURIComponent(HERE)};
// 한 번 연 휴대폰은 서버가 막히거나 인터넷이 끊겨도 저장해 둔 것으로 열린다
if(/github\.io$|^localhost$/.test(location.hostname))navigator.serviceWorker?.register('sw.js').catch(()=>{});
$('#sharecopy').onclick=()=>Promise.resolve().then(()=>navigator.clipboard.writeText(HERE)).then(()=>$('#sharemsg').textContent='주소를 복사했어요.',()=>{getSelection().selectAllChildren($('#shareurl'));$('#sharemsg').textContent='위 주소를 길게 눌러 복사해 주세요.'});
// 늦게 도착한 배치도 반영한다
lateRooms?.then(d=>{if(!d)return;applyRooms(d);for(const k in floors){scene.remove(floors[k]);delete floors[k]}pick.length=0;if(curF)setFloor(curF);if(!dlg.hidden)show()});
// 주소 뒤에 붙이는 바로가기: #show 영상, #car 오시는 길, #room=보건실, #place=gate
{const[k,v]=decodeURIComponent(location.hash.slice(1)).split('='),room=k=='room'&&RD.rooms.find(r=>!r.hidden&&r.name==v);if(KIOSK)startShow();else if(k=='car')openGuide(true);else if(room){sheet();goRoom(room)}else if(k=='place'&&VIEW[v]){sheet();view(v)}}
