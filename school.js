// 단위: 미터. x=동쪽, y=위, z=운동장 쪽. 치수는 사진 한 장에서 추정한 값입니다.
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
const $=s=>document.querySelector(s);
const G=2.6;                 // 본관 마당 높이(농구장 바닥 = 0)
let seed=7;const R=(a=0,b=1)=>{seed=(seed*16807)%2147483647;return a+(b-a)*seed/2147483647};
const phone=Math.min(innerWidth,innerHeight)<700;
const ren=new T.WebGLRenderer({antialias:true});
// 화질: 멈춰 있을 때는 항상 촘촘하게(fine), 움직일 때는 기기가 버티는 만큼(quick) 그린다
const fine=()=>phone?Math.min(devicePixelRatio,2):Math.min(2,Math.max(devicePixelRatio,Math.sqrt(8.3e6/(innerWidth*innerHeight))));
let quick=phone?1.75:Math.max(1.5,Math.min(devicePixelRatio,2)),slow=0,frames=0,rested=false;
const ratio=r=>{if(Math.abs(ren.getPixelRatio()-r)>.01)ren.setPixelRatio(r)};ratio(Math.min(quick,fine()));
ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;
ren.toneMapping=T.NeutralToneMapping;ren.toneMappingExposure=1;
document.body.prepend(ren.domElement);
const RD=await(await fetch('rooms.json')).json(),BN2=RD.buildings;RD.news=[];
// 관리자용에서 저장한 배치를 받아 덮어쓴다. 못 받으면 지난번에 받은 것, 그것도 없으면 rooms.json 그대로
const API=document.querySelector('meta[name=school-api]').content.trim(),text=(v,n)=>String(v??'').slice(0,n);
const applyRooms=d=>{if(!d||typeof d.rooms!='object')return;for(const r of RD.rooms)if(r.id in d.rooms){const v=d.rooms[r.id];r.hidden=v===null;r.name=text(v,20)}RD.news=(Array.isArray(d.news)?d.news:[]).slice(0,10).map(n=>({h:text(n.h,40),d:text(n.d,120)}))};
let lateRooms=null;if(API){let old=null;try{old=JSON.parse(localStorage.schoolRooms)}catch{}
 const got=fetch(API).then(r=>r.json()).then(d=>{if(!d?.rooms)throw 0;try{localStorage.schoolRooms=JSON.stringify(d)}catch{}return d}).catch(()=>null),d=await Promise.race([got,new Promise(r=>setTimeout(r,3000,0))]);
 applyRooms(d||old);if(d===0)lateRooms=got}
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
const world=(m,w,h)=>{for(const t of[m.map,m.bumpMap])if(t)t.repeat.set(1/w,1/h);
 m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <fog_vertex>',`#include <fog_vertex>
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
 // 작은 것은 옮기기만, 긴 것은 양 끝에 맞춰 늘인다
 const fit=(m,geo)=>{geo.boundingBox||geo.computeBoundingBox();const s=geo.boundingBox.getSize(new T.Vector3).multiplyScalar(.5),e=m.elements;geo.boundingBox.getCenter(c).applyMatrix4(m);const hx=Math.abs(e[0])*s.x+Math.abs(e[4])*s.y+Math.abs(e[8])*s.z,hz=Math.abs(e[2])*s.x+Math.abs(e[6])*s.y+Math.abs(e[10])*s.z,x=c.x,z=c.z;
  if(hx+hz<(reg=='gate'?1.7:.5)){const[X,Z]=f(x,z);e[12]+=X-x;e[14]+=Z-z;return m}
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
const BOX=new T.BoxGeometry(1,1,1),CYL=new T.CylinderGeometry(1,1,1,12),UP=new T.Vector3(0,1,0);
const b=(mat,x0,x1,y0,y1,z0,z1,color)=>{O.position.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);O.scale.set(Math.abs(x1-x0),Math.abs(y1-y0),Math.abs(z1-z0));put(BOX,mat,color)};
const rod=(mat,r,p,q)=>{const d=q.clone().sub(p);O.position.copy(p).addScaledVector(d,.5);O.scale.set(r,d.length(),r);O.quaternion.setFromUnitVectors(UP,d.normalize());put(CYL,mat);O.quaternion.identity()};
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
const pipe=(x,y0,y1)=>{rod(M.pipe,.07,V(x,y0,.14),V(x,y1,.14));b(M.pipe,x-.17,x+.17,y1-.05,y1+.35,.02,.32);for(let y=y0+1;y<y1;y+=2.4)b(M.pipe,x-.11,x+.11,y,y+.07,0,.23)};
// 난간: 세로살 울타리
const fence=(x0,x1,y,z,h=1,gap=.16,m=M.rail)=>{rod(m,.03,V(x0,y+h,z),V(x1,y+h,z));rod(m,.02,V(x0,y+.12,z),V(x1,y+.12,z));for(let x=x0;x<=x1;x+=gap)rod(m,.011,V(x,y+.1,z),V(x,y+h,z));for(let x=x0;x<=x1;x+=2)rod(m,.03,V(x,y,z),V(x,y+h,z))};
const slopeRail=(p,q,h=.95)=>{const u=V(0,h,0);rod(M.steel,.032,p.clone().add(u),q.clone().add(u));const n=Math.ceil(p.distanceTo(q)/1.1);for(let i=0;i<=n;i++){const a=p.clone().lerp(q,i/n);rod(M.steel,.022,a,a.clone().add(u))}};

/* ---------- 본관 ---------- */
TAG='main';
const bays=[[-29.8,-26.5],[-25.7,-22.4],[-20.9,-17.6],[-16.8,-13.5],[-12,-8.7],[-8.1,-4.8],[-3.3,-1.35],[.1,2],[3.5,6.8],[7.3,10.4],[12,15.2],[15.7,18.8],[20.3,23.4],[24,27.1]];
const ent=bays.filter(([a,c])=>c<-4||a>3);
at(0,0,Z,0,()=>{
wall(M.cream,-31.5,28.3,G,G+14.1,0,[0,1,2,3].map(i=>[fl(i)+.95,fl(i)+2.45,i?bays:ent]),4);
wall(M.cream,28.3,31.6,G,G+14.1,0,[0,1,2,3].map(i=>[fl(i)+(i?.35:1.3),fl(i)+(i?2.9:2.2),[[28.8,30.9]]]),2,false);
b(M.brown,-31.65,31.75,G+14.1,G+16.2,-11.1,.12);b(M.trim,-31.7,31.8,G+16.2,G+16.28,-11.15,.17);
// 2층 위로 길게 내민 처마와 주황 테두리
b(M.cream,-31.5,28.3,G+6.62,G+6.95,0,.75);
for(const[a,c]of[[-22.6,-11.7],[10.7,20]]){b(M.orange,a,c,G+6.95,G+7.7,0,.14);b(M.orange,a,c,G+6.6,G+6.97,0,.8);for(const x of[a,c-1.3])b(M.orange,x,x+1.3,G,G+6.62,0,.3);b(M.orange,a+1.3,c-1.3,G,G+1.45,0,.12)}
for(const x of[-30.7,-21.7,-12.75,-4.3,2.75,11.2,19.55,27.75])pipe(x,G+(Math.abs(x)<5?7:0),G+14.4)});
b(M.cream,-31.5,31.6,G,G+14.1,MB+.4,Z-.4);
b(M.roof,-31.4,31.5,G+15.5,G+15.7,MB+.2,Z-.2);
b(M.cream,31.6,34.6,G,G+13.4,MB+.5,Z-2.6);b(M.brown,31.6,34.7,G+13.4,G+15.2,MB+.4,Z-2.5);
for(const x of[-9,3.7,11,18.8]){rod(M.steel,.03,V(x,G+16.2,Z-.4),V(x,G+16.6,Z-.4));O.position.set(x,G+16.75,Z-.3);O.scale.set(.2,.2,.2);put(new T.SphereGeometry(1,16,12),M.steel)}
// 본관 뒷면: 왼쪽·오른쪽 벽과 앞으로 나온 계단탑
const back=bays.map(([a,c])=>[-c,-a]).reverse(),TW=[-5.9,8.8],TZ=MB-4.6;   // 뒤에서 보면 좌우가 바뀐다
at(0,0,MB,PI,()=>{
 for(const[x0,x1]of[[-31.6,TW[0]],[TW[1],31.5]])wall(M.cream,x0,x1,G,G+14.1,0,[0,1,2,3].map(i=>[fl(i)+.95,fl(i)+2.45,back.filter(([a,c])=>a>x0&&c<x1)]),4);
 for(const[a,c]of[[-20,-10.7],[11.7,22.6]]){b(M.orange,a,c,G+6.6,G+7.6,0,.16);for(const x of[a,c-1.2])b(M.orange,x,x+1.2,G,G+6.6,0,.16)}
 for(const x of[-27.6,-19.3,-10.2,12.7,21.6,30.6])pipe(x,G,G+14.3)});
at(0,0,TZ,PI,()=>{const t=G+19.2;
 // 계단실의 긴 창 두 줄, 화장실 쪽 작은 창 두 줄
 const col=(x0,x1,ops,n)=>wall(M.cream,x0,x1,C-2.2,t-2,0,ops,n,n>1&&ops.length>3);
 col(TW[0],-2.4,[[C+4.6,t-2,[[-4.7,-3.2]]]],2);col(-2.4,1,[[C+.1,C+2.5,[[-2,-.05]]],[C+4.6,t-2,[[-1.5,0]]]],2);
 const small=[C-1.7,C+1.9,C+5.3,C+8.8,C+12.3];
 col(1,5,small.map(y=>[y,y+1.5,[[2.5,3.55]]]),2);col(5,TW[1],small.map(y=>[y,y+1.5,[[6.4,7.45]]]),2);
 for(const x of[-4.7,-1.5])for(let y=C+5.6;y<t-2.2;y+=1.05)b(M.alu,x,x+1.5,y,y+.06,-.2,-.1);
 b(M.brown,TW[0]-.1,TW[1]+.1,t-2,t,-4.7,.12);b(M.trim,TW[0]-.15,TW[1]+.15,t,t+.08,-4.75,.17);pipe(8.5,G,t-1.6)});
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
// 현관: 파란 차양, 검은 돌기둥, 네 단 돌계단
b(M.cream,-6.4,6.8,G,G+.02,Z,Z+.1);
{const bl=panel('#4f97d2','rgba(215,225,232,.75)',2,1,3.1,1.45,3),z1=Z+5.7,y0=G+3.75,y1=G+5.2,gr=conc('#3a3d42',.1,3,3),st=conc('#777a7d',.08,3,3);
b(bl,-6.2,6.6,y0,y1,Z,z1);b(M.gray,-6,6.4,y0-.03,y0+.01,Z,z1-.15);
for(const x of[-3.9,4.3]){b(gr,x-.38,x+.38,G+.6,y0,z1-1.5,z1-.75);rod(M.steel,.05,V(x+(x<0?-.45:.45),G+.6,z1-1.1),V(x+(x<0?-.45:.45),y0,z1-1.1))}
b(st,-5,5.4,G,G+.6,Z,z1-.2);for(let i=0;i<4;i++)b(st,-4.9,5.3,G,G+.6-i*.15,z1-.2,z1+.15+i*.36);
b(M.rubber,-2.6,3,G+.6,G+.615,z1-1.9,z1-.7);for(const x of[-2.2,-.9,.4,1.7])b(M.cap,x,x+.9,G+.615,G+.62,z1-1.7,z1-.9);
for(const s of[[-5.45,-4.95],[5.35,5.85]])poly([[-1.5,0],[-1.5,1.35],[.1,1.35],[1.5,.55],[1.5,0]],.5,gr,s[1],G,z1+.1,true);
for(const[x0,x1]of[[-3.3,-1.5],[1.9,3.7]])b(bl,x0,x1,G+.6,y0,Z,Z+.55);
b(M.dark,-1.5,1.9,G+.6,y0,Z,Z+.05);for(let i=0;i<3;i++){const x=-1.42+i*1.12;b(M.glass,x,x+1.02,G+.65,G+2.75,Z+.2,Z+.24,new T.Color('#33505a'));b(M.glass,x,x+1.02,G+2.85,y0-.1,Z+.2,Z+.24,new T.Color('#33505a'))}
for(let i=0;i<=3;i++)b(M.steel,-1.5+i*1.12,-1.42+i*1.12,G+.6,y0,Z+.17,Z+.3);b(M.steel,-1.5,1.9,G+2.75,G+2.85,Z+.17,Z+.3);
for(const x of[-1.6,.2,2])b(M.lamp,x-.4,x+.4,y0-.06,y0-.03,Z+3,Z+3.18);
for(const[i,x]of[-1.9,-.6,.7].entries())rod(M.steel,.06,V(x,y1,z1-1.8),V(x,y1+(i==1?9.6:8.8),z1-1.8))}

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
{const y=f3(2)-.35;bank([[X0,BT,NZ],[X0,BT,-14.8],[X1,BT,-14.8],[X1,BT,NZ]],[[X0,G,NZ],[X0,G,-14.8],[X1,G,-14.8],[X1,G,NZ]],M.brick);bank([[X0,y,NZ],[X1,y,NZ]],[[X0,G,NZ],[X1,G,NZ]],M.brick);b(M.roof,X0,X1,BT-.1,BT,NZ,-14.8)}b(M.trim,X0-.06,X1+.06,BT,BT+.12,NZ,-14.3);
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
 bank(P(W,BT),P(W,y),M.brick);bank(P([[X1-.4,NZ],[X1-.4,BZ]],BT),P([[X1-.4,NZ],[X1-.4,BZ]],y),M.brick);b(M.roof,X0,X1,BT-.1,BT,BZ,NZ);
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
TAG='b2';REG='b2';M.roofg=conc('#3f6f5d',.06,8,8);
const g2=i=>B2+3.5*i,T2=g2(3)+1.6,w2=[...Array(14)].map((_,i)=>[-30.6+i*4.45,-27.4+i*4.45]);
at(0,0,BZ,0,()=>{
 wall(M.brick,-24.2,31.6,C,g2(2)+.2,0,[0,1].map(i=>[g2(i)+.95,g2(i)+2.75,w2.filter(([a,c])=>a>-24&&(i||c<-3.4||a>5.4))]),4);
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
 b(m,c-.42,c,y,y+3,0,pz);b(m,a,a+.42,y,y+.95,0,pz);b(m,a,a+.42,y+2.25,y+3,0,pz);b(m,a,a+.42,y+.95,y+2.25,0,.9);b(m,a,a+.42,y+.95,y+2.25,2.4,pz);
 mesh(new T.LatheGeometry([[.02,.3],[.1,.28],[.13,.1],[.2,0]].map(p=>new T.Vector2(...p)),16),std('#3a2b20',.5,.6),a+.2,y+1.65,1.5);rod(M.black,.015,V(a+.2,y+1.95,1.5),V(a+.2,y+2.25,1.5));
 b(M.granite,a,c,C-.1,y,0,pz);b(M.dark,a+.45,c-.45,y,y+2.95,0,.06);for(let i=0;i<6;i++){const x=a+.5+i*1.28;b(M.glass,x,x+1.18,y+.05,y+2.3,.1,.14,new T.Color('#2f4a4e'));b(M.steel,x+1.18,x+1.28,y,y+2.95,.08,.18)}b(M.steel,a+.45,c-.45,y+2.3,y+2.4,.08,.18);
 b(M.rubber,-1.2,3.2,y,y+.02,1,2.8);
 for(let i=0;i<9;i++)b(M.granite,-2.6,4.6,C-.1,y-(i+1)*.15,pz+i*.3,pz+.32+i*.3);
 for(const x of[-2.6,5])poly([[-.1,0],[-.1,2.5],[.4,2.5],[2.8,1],[2.8,0]],.4,M.granite,x,C-.05,pz,true);
 // 경사로
 {const h=(y-C)/2;poly([[0,0],[0,2*h],[9.5,h],[11.2,h],[11.2,0]],1.6,M.pale,5.4,C,.8);poly([[0,0],[0,.04],[8.7,h],[10.4,h],[10.4,0]],1.6,M.pale,6.2,C,2.5);poly([[0,0],[0,.4],[8.7,h+.35],[10.4,h+.35],[10.4,0]],.2,M.pale,6.2,C,4.1);slopeRail(V(5.6,y,2.35),V(14.9,C+h,2.35));slopeRail(V(6.4,C+.4,4.2),V(14.9,C+h+.35,4.2),.7);slopeRail(V(14.9,C+h+.35,4.2),V(16.5,C+h+.35,4.2),.7)}});
{const a=-31.5,e=31.6,s=BZ-.4,n=BN+.4,P=(A,h)=>A.map(([x,z])=>[x,h,z]),full=[[a,s],[e,s],[e,n],[a,n],[a,s]],open=[[-24.4,s],[e,s],[e,n],[a,n],[a,s],[-28.1,s]];bank(P(full,g2(1)-.05),P(full,C),M.brick);bank(P(open,g2(2)-.1),P(open,g2(1)-.05),M.brick)}b(M.brickR,-31.5,31.6,g2(2)-.1,T2,BN+.4,BZ-.4);b(M.roofg,-31.2,31.3,T2+.1,T2+.23,BN+.3,BZ-.3);
const bands=(x0,x1,z0)=>{for(const y of[C+.9,g2(1)-.35,g2(1)+.7,g2(1)+2.85,g2(2)+.7,g2(2)+2.85])b(M.trim,x0,x1,y,y+.2,z0-.1,z0+.1)};
at(-31.5,0,0,-PI/2,()=>bands(BN,BZ,.02));at(31.6,0,0,PI/2,()=>bands(-BZ,-BN,.02));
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
arch(1,-50.4,-41.6,5.2,C+5.2,.85,[-42.4],1);arch(1,-41.9,TZ+.3,2.9,C+2.6,.55,[-41.6,-39.4,-37.2,-35,-33],0);
at(0,0,TZ,PI,()=>{b(M.gray,-2.5,.5,C-.1,C+.1,0,2.4);for(const x of[-2.45,.45])at(x,0,0,-PI/2,()=>fence(0,2.4,C,0,1.05,.14));b(M.rubber,-1.9,-.1,C+.1,C+.12,.2,1.6)});

/* ---------- 경비실, 체육관 ---------- */
TAG='';
REG='raw';at(3,0,4.4,0,()=>{at(0,0,-20,0,()=>{wall(M.brick,34.6,40,G,G+4.1,0,[[G+1.2,G+2.65,[[37,39.75]]]],3);b(M.brick,34.6,40,G,G+4.1,-7.5,-.4);b(M.cap,34.5,40.1,G+4.1,G+4.3,-7.6,.1);b(M.trim,36.7,40.4,G+2.68,G+2.86,-2.7,.4);b(M.trim,36.8,40.2,G+1.02,G+1.18,-2.5,.2);b(M.trim,34.58,40.04,G,G+.38,-7.5,.04)});
at(40,0,0,PI/2,()=>{win(20.25,22.3,G+1.2,G+2.65,.2,3);b(M.trim,20,20.25,G+1.18,G+2.68,-.3,.06);for(const x of[24.6])b(std('#7a4326',.7),x,x+1,G+.1,G+2.2,0,.06);win(24.75,25.45,G+1.2,G+2.05,.24,1,false)});
{const g=[];for(let k=0;k<=6;k++){const t=k/6;g.push([40+t*1.5,G+2.75-t*t*.55])}for(let k=0;k<6;k++)bank([[g[k][0],g[k][1],-27.2],[g[k][0],g[k][1],-23.6]],[[g[k+1][0],g[k+1][1],-27.2],[g[k+1][0],g[k+1][1],-23.6]],k%2?M.gwhite:M.gray)}});REG='gym';
const GX=50,GZ=-17;TAG='gym';
{const t=GY+11.4,ft=i=>GY+.6+3.6*i;
at(0,0,GZ,0,()=>{wall(M.gwhite,GX,80,GY,t,0,[0,1,2].map(i=>[ft(i)+1,ft(i)+2.5,[[51.2,52.3],[55.8,60],[61.2,65.4],[66.6,70.8],[72,76.2]]]),4,false);
 b(M.pale,GX+4,79,t-.2,t+1.6,-1,1.2);pipe(55.5,GY,t-.4)});
b(M.gwhite,GX+.4,80,GY,t,-50,GZ-.4);b(M.gwhite,GX,80,t,t+.4,-50,GZ);b(M.gwhite,GX+7,80,GY,GY+8.2,-62,-50);
{const s=new T.Shape;s.moveTo(56,0);s.lineTo(56,1.4);s.quadraticCurveTo(66,6.6,79,1.4);s.lineTo(79,0);s.closePath();mesh(new T.ExtrudeGeometry(s,{depth:31.4,bevelEnabled:false,curveSegments:24}),M.metal,0,t+.4,-49.4);
 const e=new T.Shape;e.moveTo(55.4,1.3);e.quadraticCurveTo(66,7,79.6,1.3);e.lineTo(79.6,1.8);e.quadraticCurveTo(66,7.6,55.4,1.8);e.closePath();mesh(new T.ExtrudeGeometry(e,{depth:.9,bevelEnabled:false,curveSegments:24}),std('#b99f80',.6),0,t+.4,-17.9)}
// 도로 쪽(서쪽) 면: 흰색·노란색 판, 회색 계단탑
at(GX,0,0,-PI/2,()=>{for(let i=0,x=-42.5;i<3;i++,x+=8.5){wall(M.gyel,x,x+5,GY,t,0,[0,1,2].map(k=>[ft(k)+1,ft(k)+2.5,[[x+.3,x+4.7]]]),3,false);b(M.gwhite,x+5,x+8.5,GY,t,-.4,.05)}pipe(-35.6,GY+4.6,t-.8);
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
{const t=label(5.2,.64,1560,192,(g,w,h)=>{g.fillStyle='#0d0b09';g.fillRect(0,0,w,h);const q=g.createLinearGradient(0,0,w,0);['#ff9a2e','#ffb23a','#59e07a','#ff4b35','#ffb23a','#59e07a','#ffb23a'].forEach((c,i)=>q.addColorStop(i/6,c));g.fillStyle=q;g.font=`700 118px ${FN}`;g.textAlign='center';g.textBaseline='middle';g.fillText('행복한학교 학생중심 충남교육',w/2,h/2+6,w-50);g.fillStyle='rgba(0,0,0,.62)';for(let i=0;i<w;i+=6)g.fillRect(i,0,2,h);for(let i=0;i<h;i+=6)g.fillRect(0,i,w,2)});
 t.material=new T.MeshBasicMaterial({map:t.material.map,toneMapped:false,color:new T.Color(1.6,1.6,1.6)});t.position.set(0,G+2.66,.43);t.applyMatrix4(F)}
{const horn=new T.LatheGeometry([[.03,0],[.05,.12],[.1,.24],[.24,.36],[.25,.37]].map(p=>new T.Vector2(...p)),20);horn.rotateX(Math.PI/2);const hm=std('#a7b0b0',.5,.35,{side:T.DoubleSide}),lm=std('#7fa7a3',.35,.4,{side:T.DoubleSide});
for(const[x,y,m,r]of[[-2.35,3.35,hm,-.25],[-.25,3.35,hm,-.1],[2.4,3.35,hm,.3],[.15,3.2,lm,0],[-2.95,3.1,lm,-.2],[2.9,3.1,lm,.2]]){const h=mesh(horn,m,x,G+y,-.05);h.rotation.y=r;rod(M.dark,.03,V(x,G+2.9,-.1),V(x,G+y,-.05))}}
// 조회대 옆 물건: 분리수거함, 소화기, 고깔
b(M.steel,-2.95,-1.35,.06,1,.25,.85);for(let i=0;i<4;i++){b(M.dark,-2.91+i*.4,-2.59+i*.4,.78,.92,.85,.86);b(M.alu,-2.95+i*.4,-2.93+i*.4,.06,.78,.85,.865)}
for(const x of[1.55,1.72]){rod(M.red,.075,V(x,0,.4),V(x,.42,.4));rod(M.black,.03,V(x,.42,.4),V(x,.52,.4))}
b(M.yellow,-1.25,-.85,0,.32,.3,.7);
// 돌기둥과 붉은 공
b(M.granite,2.2,3.05,G,G+4.2,-6.2,-5.35);b(M.granite,2.05,3.2,G+3.6,G+4.45,-6.35,-5.2);b(M.pink,2.45,2.8,G+4.4,G+5,-5.95,-5.6);mesh(new T.SphereGeometry(.4,24,18),M.red,2.62,G+5.3,-5.78);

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
steps(-35.6,-30.3);steps(23.5,28.3);poly([[.6,0],[.6,.5],[-4.4,G+.5],[-4.7,G+.5],[-4.7,0]],.5,M.block,-35.6,0,0,true);
for(const s of[-1,1]){const x=(a,c)=>s<0?[-c,-a]:[a,c];for(let i=0;i<13;i++)b(M.stair,...x(3.35,4.65),0,(i+1)*G/13,-(i+1)*.32,-i*.32);
 rod(M.steel,.03,V(s*4.5,1.25,.2),V(s*4.5,G+1,-4.1));rod(M.steel,.03,V(s*4.5,1.25,.2),V(s*4.5,.3,.2));rod(M.steel,.03,V(s*4.5,G+1,-4.1),V(s*4.5,G,-4.1))}
{const m=label(.62,1.15,248,460,(g,w,h)=>{g.beginPath();g.moveTo(10,0);g.lineTo(150,60);g.lineTo(200,430);g.lineTo(60,455);g.closePath();g.fillStyle='#f4f4f2';g.fill();g.fillStyle='#c8313e';g.beginPath();g.ellipse(100,200,36,30,.6,0,7);g.fill();g.fillStyle='#24489a';g.beginPath();g.ellipse(112,240,36,26,.6,0,7);g.fill();g.fillStyle='rgba(40,40,60,.13)';g.fillRect(95,30,16,410)},{alphaTest:.4,side:T.DoubleSide});m.position.set(-.28,G+14.6,-12.6)}

M.chk=world(std(0xffffff,.88,0,{map:tex(canvas(512,512,g=>{for(let j=0;j<16;j++)for(let i=0;i<16;i++){const v=(R()<.3?205:R()<.5?128:162)+R(-9,9);g.fillStyle=`rgb(${v},${v-2},${v-6})`;g.fillRect(i*32,j*32,31,31)}noise(g,512,512,9000,.08,3)}))}),4.8,4.8);
M.pole=std('#e2562c',.5);M.lime=std('#9fd23a',.5);M.pink2=std('#ee9db4',.8);M.bluep=std('#2f7fce',.8);M.greenp=std('#3f9478',.85);M.redp=std('#96524e',.95);M.soil=conc('#a9764a',.1,4,4);M.gbrick=brick(12,52,38,'#a89a8c',1.6,1.5,8,20);M.gran=conc('#c2c2bd',.05,2,2);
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
b(M.block,-44.6,41,-.2,G-.02,-29.2,-4.2);b(M.zig,-31.9,41,G-.03,G+.012,-16.5,-4.2);b(M.ground,-44.6,-31.9,G-.03,G+.014,-14.4,-4.2);b(M.ground,31,41,G-.03,G+.01,-29.2,-16.5);b(M.block,-36.6,-35.6,-.2,G,-4.4,-4);
b(M.block,-31.9,41,-.2,C-.03,-72,-32.4);b(M.block,-31.9,36.4,-.2,C-.03,-32.4,-29.2);b(M.block,-52,-42.6,-.2,C-.03,-75,-29.2);b(M.block,-42.6,-31.9,-.2,C-.03,-75,NZ);b(M.block,-42.6,-31.9,-.2,G-.02,NZ,-29.2);b(M.block,-32,-9,-.2,H-.03,-106.4,-75);b(M.block,-52.4,-32,-.2,H-.03,-106.4,-85.5);ramp([[-53,C+.012],[-55,C+.012],[-66,C+1.12],[-71,C+1.14]],-52,-36,M.road,M.block);b(M.road,-36.5,0,C-.1,C+1.12,-75,-58);bank([[0,C+1.12,-75],[14,C+.6,-75],[32.4,C+.6,-75]],[[0,C+1.12,-58],[14,C+.6,-58],[32.4,C+.6,-58]],M.road);b(M.block,-36.5,-32,C-.1,C+1,-86,-75);
b(M.road,-52,32.5,C-.04,C+.01,-75,BZ);b(M.road,-32,-9,H-.04,H+.01,-106.4,-75);b(M.road,-52.4,-32,H-.04,H+.01,-106.4,-85.5);b(M.road,-52,-31.9,C-.04,C+.012,BZ,NZ);
b(M.lawn,-31.9,9,C-.04,C+.02,-32.4,-29.2);b(M.dry,9,36.4,C-.04,C+.02,-32.4,-29.2);b(M.pave,-31.9,41,C-.04,C+.015,-50.2,-32.4);b(M.pave,-31.9,-23.7,C-.04,C+.015,BZ,-50.2);b(M.pave,-42.6,-31.9,C-.03,C+.02,-51,-45.5);for(const[a,e,z]of[[-31.2,-2.7,-49.9],[16.65,33,-48.9]]){b(M.dry,a,e,C-.1,C+.8,BZ,z);const X=[...Array(9)].map((_,i)=>a+(e-a)*i/8);bank(X.map(x=>[x,C+1.02,BZ+.02]),X.map((x,i)=>[x,C+.81+(i%2)*.05,z]),M.dry);const st=std('#b79a5c',.9);for(let i=0;i<(phone?30:(e-a)*5);i++){const x=R(a+.2,e-.2),t=R(.05,1),q=BZ+(z-BZ)*t,y=C+1.02-.2*t;for(let n=0;n<3;n++)rod(st,.01,V(x,y,q),V(x+R(-.16,.16),y+R(.12,.34),q+R(-.16,.16)))}}
b(M.lawn,-27.5,-.6,C,C+.14,-42.6,-35.2);b(M.lawn,2.6,30.5,C,C+.14,-42.6,-35.2);for(const[a,c]of[[-27.5,-.6],[2.6,30.5]])for(const z of[-42.7,-35.2])b(M.granite,a-.1,c+.1,C,C+.17,z,z+.12);
b(M.dark,-31,31,C+.012,C+.022,-43.1,-42.75);
const eastR=[[70,0],[30,.9],[-2,G-.02],[-14,G+.015],[-32,C],[-46,C+1.4],[-73.5,H+2.9],[-92,H+4.6],[-112,H+5.4],[-150,H+5.6]],westR=[[61.5,.15],[34,.5],[10,1.7],[-4.2,G+.01]];
ramp([[70,.14],[30,1.02],[-2,G+.06],[-4.6,G+.1]],39.2,41,M.chk,M.block);
// 두 꺾은선 사이를 잇는 면(옹벽, 비탈)
function bank(A,B,mat){const p=[],u=[];let l=0;for(let i=0;i<A.length-1;i++){const n=l+Math.hypot(A[i+1][0]-A[i][0],A[i+1][2]-A[i][2]);p.push(...B[i],...B[i+1],...A[i+1],...B[i],...A[i+1],...A[i]);u.push(l,0,n,0,n,1,l,0,n,1,l,1);l=n}
 // 바닥으로 쓰는 면은 점 순서와 상관없이 늘 위를 보게 한다
 let up=0;for(let i=0;i<p.length;i+=9)up+=(p[i+5]-p[i+2])*(p[i+6]-p[i])-(p[i+3]-p[i])*(p[i+8]-p[i+2]);if(up<0&&mat!==M.blueroof)for(let i=0,j=0;i<p.length;i+=9,j+=6){for(let k=0;k<3;k++)[p[i+3+k],p[i+6+k]]=[p[i+6+k],p[i+3+k]];for(let k=0;k<2;k++)[u[j+2+k],u[j+4+k]]=[u[j+4+k],u[j+2+k]]}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.computeVertexNormals();const k=mat.clone();k.onBeforeCompile=mat.onBeforeCompile;k.side=T.DoubleSide;const o=mesh(g,k);o.userData.src=mat;return o}
// 물결 난간(검은 기둥 + 휘어진 은색 관)
function wave(x,z0,z1,Y){for(let z=z0;z>z1;z-=2.1){const y=Y(z),n=Y(z-2.1);b(M.black,x-.08,x+.08,y,y+1.05,z-.08,z+.08);b(M.yellow,x-.09,x+.09,y+.92,y+1.02,z-.09,z+.09);if(z-2.1<z1)break;for(const h of[.3,.58,.82]){let a=null;for(let k=0;k<=6;k++){const t=k/6,q=V(x,y+(n-y)*t+h+Math.sin(PI*t)*.2-.06,z-2.1*t);if(a)rod(M.steel,.026,a,q);a=q}}}}
wave(39.3,70,-3.9,z=>lerpY(eastR,z)+.1);wave(40.2,-38.5,-47,()=>C);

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
const decal=(w,h,cw,ch,fn,x,y,z,ry=0)=>{const g=new T.PlaneGeometry(w,h);g.rotateX(-PI/2);g.rotateY(ry);const m=new T.Mesh(g,new T.MeshStandardMaterial({map:tex(canvas(cw,ch,fn)),transparent:true,roughness:.85,polygonOffset:true,polygonOffsetFactor:-3}));m.position.set(x,y,z);m.applyMatrix4(F);m.receiveShadow=true;m.userData.reg=REG;scene.add(m)};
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
along(106.4,109,M.gran,.0,-1.4,20.3);along(107,108.7,M.greenp,.03,-2.6,20.2);along(106.4,109.1,M.gran,.0,28.2,66);along(106.8,108.6,M.greenp,.03,28.4,66);
// 버스정류장
road(.8,()=>{const d=std('#3b444d',.45,.3);b(d,-2.3,2.3,-.1,2.1,-3.3,-1.7);b(d,-2.5,2.5,2.1,2.4,-3.5,-1.4);for(let i=0;i<4;i++)b(M.glass,-2+i*1.02,-1.08+i*1.02,.25,1.95,-1.72,-1.67,new T.Color('#53707f'));sign(1.3,.26,'SMART BUS STATION','#3b444d','#eef1f3',-2.31,1.6,-2.5,-PI/2,.42);sign(3.2,.26,'송악중학교 정류장','#1f5fb4','#fff',.3,2.25,-1.38,0,.7)});
// 신호등 두 개, 보도 난간
const signal=(x,w,d,A)=>road(x,()=>{const z=w-109;rod(M.steel,.14,V(0,-.2,z),V(0,6.6,z));rod(M.steel,.07,V(0,5.9,z),V(0,6.1,A));for(const q of d>0?[A-.9]:[3.2,4.7,6.6,8.2]){b(M.black,-.17,.17,5.55,5.92,q-.55,q+.55);O.position.set(d*.18,5.73,q+.36);O.scale.set(.05,.14,.14);put(BOX,M.greenLamp)}if(d<0)sign(.8,1.1,'비보호','#1d5fc0','#fff',-.1,6.75,5.7,-PI/2,.26,'#fff')});
signal(16.7,106.5,1,5.5);signal(28.2,106.6,-1,8.9);
{const RW=(x,w)=>{const[a,y,c]=RP(x,w),q=GF(a,c);return[q[0],y,q[1]]},F=(a,e)=>{REG='raw';for(let x=a;x<=e+.01;x+=2.1){const[X,y,z]=RW(x,108.8);b(M.black,X-.08,X+.08,y-.1,y+1.05,z-.08,z+.08);b(M.lime,X-.1,X+.1,y+.96,y+1.07,z-.1,z+.1);if(x+2.1>e+.01)break;const n=RW(x+2.1,108.8);for(const h of[.3,.58,.82]){let q=null;for(let k=0;k<=6;k++){const t=k/6,v=V(X+(n[0]-X)*t,y+(n[1]-y)*t+h+Math.sin(PI*t)*.2-.06,z+(n[2]-z)*t);if(q)rod(M.steel,.026,q,v);q=v}}}REG='gate'};F(7.6,20.3);F(29.6,80)}
{const[x,y,z]=RP(50,123.4);rod(M.steel,.05,V(x,y,z),V(x,y+2.6,z));sign(.9,1.4,'30','#f3c21d','#1b1b1b',x-.06,y+2.4,z,-PI/2,.4)}
// 현수막 게시대
at(7.8,0,96.75,.4,()=>{for(const x of[-1.5,1.5])rod(M.steel,.07,V(x,-.6,0),V(x,3.7,0));for(const y of[.9,2.1,3.4])rod(M.steel,.04,V(-1.5,y,0),V(1.5,y,0));sign(2.8,1,'송악중학교','#fff','#1d5fc0',0,2.75,.08,0,.5);sign(2.8,1,'어서 오세요','#2f7fce','#fff',0,1.5,.08,0,.5)});
// 광장 → 차단기 → 북쪽으로 꺾여 동쪽 길
const lift=(A,y)=>A.map(([x,z])=>[x,y,z]),NC=[[10.6,77.2],[13,77.2],[17,77.2],[20,77.5],[24,78.1],[28,79.5],[31.2,81],[33.6,81.9],[36,81.4],[38.1,80.1],[40.1,78.6],[41.6,77.2],[41.7,73.5],[41,69.6]],SC=[[10.6,95.3],[13,92],[16,91.2],[20.8,89.9],[23.4,89.8],[24.8,87.4],[27,86.8],[31,86.6],[36.2,86.3],[39.4,85.5],[42.3,83.9],[45,81],[46.4,77],[46.2,69.6]];
// 상자 하나로 깔면 옮길 때 네모로만 늘어나 틈이 나고 모서리가 튀어나온다. 점마다 옮겨지는 촘촘한 면으로 깐다
for(let z=77.2;z<97.5;z+=2){const q=Math.min(z+2,97.6),X=[-14.1,-12,-10,-8,-5,-2,1,4,6,...(q>95.6?[]:[8,9,10.6,11.4])];bank(X.map(x=>[x,.011,z]),X.map(x=>[x,.011,q]),M.road)}
bank(lift(NC,.012),lift(SC,.012),M.road);
{const X=[-21,-20,-18,-14,-10,-6,-3.5];bank([[-28,.012,101],[-22,.012,99.5],[-17,.012,97],[-14,.012,97],[-10,.012,97],[-6,.012,97],[-3.5,.0,98.6]],X.map(x=>RP(x,109.1,.012)),M.road)}
ribbon(lift(SC.slice(5),.16),.22,M.gran,M.gran);ribbon(lift([[-8,77.2],[3,77.2],...NC.slice(1)],.13),.26,M.gran,M.gran);
bank(lift([[-8,74.9],[4,74.9],[17,74.9],[20.4,75.2],[24.7,75.9],[28.9,77.4],[32.1,78.9],[33.7,79.5],[35.2,79.2],[36.7,78.2],[38.6,76.8],[39.6,75.6],[39.6,73]],.13),lift([[-8,77.2],[4,77.2],...NC.slice(2,13)],.13),M.chk);
b(M.chk,-15.2,-8,-.1,.13,74.9,82.2);b(M.gran,-15.2,-7.8,-.1,.14,82.1,82.35);b(M.gran,-8.1,-7.85,-.1,.14,77.2,82.3);
// 드라이브스루 오르막: 송악로 x=21~26에서 서쪽으로 약 9m. DE=북쪽 벽 선, LS=남쪽 가장자리
const DE=[[13,.014,92],[16,-.02,91.2],[18.4,-.34,90.5],[20.8,-.74,89.9],[23.4,-1.06,89.8],[27.2,-1.2,91.4]],LS=[[10.6,.014,95.3],[13.2,-.02,94.9],[15.4,-.27,94.1],[17.4,-.62,93.7],[19.1,-.95,94.1],RP(20.3,109,.02)],mix=(t,h=0)=>DE.map((q,i)=>q.map((v,k)=>v+(LS[i][k]-v)*t+(k==1?h:0)));
bank(LS,DE,M.road);bank([LS[5],RP(20.4,109.3,.02)],[DE[5],RP(28.1,109.2,.02)],M.road);
{const T0=DE.slice(1).map(([x,y,z])=>[x,.16,z]),I=DE.slice(1).map(([x,y,z])=>[x+.03,.16,z-.3]);bank(T0,I,M.block);bank(I,I.map(([x,y,z])=>[x,0,z]),M.block);
 const seg=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t),haz=(n,w,c1,c2)=>{const t=tex(canvas(256,256,g=>{g.fillStyle=c1;g.fillRect(0,0,256,256);g.fillStyle=c2;const s=256/n;for(let i=-n;i<n;i++){g.beginPath();g.moveTo(i*s,256);g.lineTo(i*s+s*.5,256);g.lineTo(i*s+s*.5+256,0);g.lineTo(i*s+256,0);g.fill()}}));t.wrapS=T.RepeatWrapping;t.repeat.set(1/w,1);return std(0xffffff,.5,0,{map:t})};
 const face=(A,m)=>bank(A,A.map(([x,y,z])=>{const e=DE.findIndex(q=>q[0]>=x-.001),p=DE[Math.max(0,e-1)],q=DE[e],k=(x-p[0])/(q[0]-p[0]||1);return[x,p[1]+(q[1]-p[1])*k-.05,z]}),m),mv=A=>A.map(([x,y,z])=>[x,y-.01,z+.06]),h=seg(T0[1],T0[2],.8);
 M.wst=panel('#dcd9cf','rgba(96,90,76,.75)',3,3,5.4,2.1,14);
 face(mv([T0[0],T0[1],h]),haz(6,1,'#f0932f','#2a2422'));face(mv([h,T0[2],T0[3]]),haz(2,1.4,'#ffe11c','#141414'));face(T0,M.wst);bank([T0[4],[27.9,-.7,92.6]],[[27.2,-1.7,91.4],[27.9,-1.8,92.6]],M.wst);
 for(const L of[mix(.06,.03),[...mix(.93,.03),RP(19.6,109.4,.05)]])ribbon(L,.13,M.line);
 bank([[27.2,.12,91.4],[25,.14,87.6],[27,.14,87],[31,.14,86.8],[36.2,.14,86.5],[39.5,.14,85.7],[42.5,.14,84.1],[45.2,.14,81.1],[52,.02,76]],[[27.9,-.7,92.6],RP(28.6,106.5,.03),RP(31,106.5,.03),RP(34,106.5,.03),RP(38,106.5,.03),RP(42,106.5,.03),RP(46,106.5,.03),RP(51,106.5,.03),RP(60,106.5,.03)],M.lawn);
 // 정문과 오르막 사이 화단
 const N=[[-4.2,.13,97.1],[-.7,.13,95.9],[3,.13,95],[7,.12,95.2],[10,.1,95.6],[12.8,-.01,95.05],[15.2,-.26,94.25]],S=N.map(([x,y])=>{const q=RP(x+.4,106.4);return[q[0],Math.max(y-.12,q[1]+.05),q[2]]});bank(N,S,M.lawn);bank(S,S.map(([x,y,z])=>[x,-1.6,z]),M.wst);bank(N,N.map(([x,y,z])=>[x,-1,z]),M.gran);ribbon(N.map(([x,y,z])=>[x,y+.03,z]),.2,M.gran,M.gran);bank([N[0],S[0]],[[-4.2,-.3,97.1],[S[0][0],-.4,S[0][2]]],M.stone);
 const curb=mix(.1);for(const t of[.1,.55,1]){const q=t<1?seg(curb[4],curb[5],t*.9):curb[5];rod(M.pole,.055,V(...q),V(q[0],q[1]+.78,q[2]));for(const h of[.45,.62])rod(M.trim,.058,V(q[0],q[1]+h,q[2]),V(q[0],q[1]+h+.07,q[2]))}}
const PK=[[24.6,-1.09,93.6],...mix(.5,.07).slice(0,5).reverse(),[8.8,.04,92.2],[6.2,.04,90.2],[4.7,.04,87.6],[2.9,.04,86],[0,.04,85.3],[-3,.04,85],[-5.7,.04,85.3],[-7.6,.04,86.4],[-8.7,.04,88.1],[-9.1,.04,90.4],[-9.2,.04,94],[-9.3,.05,99]];ribbon(PK,.6,M.pink2);
{const cv=new T.CatmullRomCurve3(PK.map(q=>V(...q)),false,'centripetal');for(const t of[.1,.2,.3,.4,.5,.62,.74,.88]){const q=cv.getPointAt(t),d=cv.getTangentAt(t).setY(0).normalize(),n=V(-d.z,0,d.x),P=(a,c)=>{const v=q.clone().addScaledVector(d,a).addScaledVector(n,c);return[v.x,v.y+.02,v.z]};bank([P(-.05,-.4),P(.35,0),P(-.05,.4)],[P(-.4,-.4),P(0,0),P(-.4,.4)],M.line)}}
// 벽을 따라 나란히 대는 주차칸, 광장 흰 선
for(const L of[[[18.9,90.2],[18.5,88.1]],[[18.5,88.1],[30,84.7]],[[30,84.7],[30.1,86.5]]])ribbon(L.map(([x,z])=>[x,.034,z]),.12,M.line);
for(const q of[[[13,.034,82.5],[6,.034,82.7],[1,.034,82.8],[-4,.034,82.8],[-7,.034,83.3],[-9.4,.034,84.6],[-10.8,.034,87],[-11.2,.034,90],[-11.3,.034,95.4]],[[9.4,.034,89.6],[5.4,.034,87.8],[1,.034,87.1],[-2.5,.034,87],[-4.9,.034,87.5],[-6.1,.034,88.6],[-6.7,.034,90.4],[-7.2,.034,94]]])ribbon(q,.14,M.line);
REG='raw';decal(17,2.7,1788,284,paintText('승 하 차 구 역','#2f7fce','#f6f6f2',.72,'#f6f6f2'),-3.2,.036,98.6,.057);REG='gate';decal(1.45,14.4,256,2542,(g,w,h)=>{g.fillStyle='#2f7fce';g.fillRect(0,0,w,h);g.strokeStyle='#f6f6f2';g.lineWidth=26;g.strokeRect(13,13,w-26,h-26);g.fillStyle='#f6f6f2';g.textAlign='center';g.textBaseline='middle';g.font=`700 170px ${FN}`;[...'승하차구역'].forEach((t,i)=>{g.save();g.translate(w/2,h-640-i*410);g.scale(.92,1.95);g.fillText(t,0,8);g.restore()})},-13,.036,89.7);
// 횡단보도
for(let i=0;i<15;i++){const x=-14.9+i*.78,y=.045,z0=101.1+i*.02;bank([[x-.22,y,z0],[x+.22,y,z0]],[[x-.22,y,z0+1.9],[x+.22,y,z0+1.9]],M.line)}
// 교문 기둥: 사진에서 잰 크기 약 1.45×2.1m. 안쪽에 접이문 칸이 있다
const pillar=(x,z,w=1.45)=>{const d=.55;b(M.gran,x-w/2,x+w/2,-.2,1.75,z-d,z+d);for(const y of[.55,1.22])b(M.black,x-w/2-.01,x+w/2+.01,y,y+.13,z-d-.01,z+d+.01);b(M.gran,x-w/2-.08,x+w/2+.08,1.75,1.9,z-d-.08,z+d+.08);b(M.gran,x-w/2+.16,x+w/2-.16,1.9,2.15,z-d+.16,z+d-.16)};
pillar(-23.9,102.2,1.95);pillar(-16.4,101);pillar(-13.8,100.2);pillar(-5,97.7,1.35);
{const x=-5.69;b(M.dark,x-.012,x,.1,1.45,97.4,98);for(let z=97.48;z<98;z+=.11)b(M.steel,x-.03,x-.012,.12,1.3,z,z+.03)}
sign(.55,.38,'165','#1d5fc0','#fff',-16.35,1.53,101.57,0,.62,'#fff');sign(1.1,.28,'송악중학교','#1b1b1b','#f3f3f0',-13.8,1.53,100.77,0,.66);sign(1.1,.28,'송악고등학교','#1b1b1b','#f3f3f0',-5,1.53,98.27,0,.62);
// 승하차 안내판
rod(M.steel,.05,V(-14.7,0,94.4),V(-14.7,2.1,94.4));{const m=label(1.15,1.15,512,512,(g,w)=>{g.fillStyle='#1d55b8';g.beginPath();g.arc(w/2,w/2,w*.49,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(w/2,w/2,w*.42,0,7);g.fill();g.textAlign='center';g.textBaseline='middle';g.font=`700 100px ${FN}`;for(const[t,c,y]of[['학생','#222',150],['승·하차','#d42a2a',262],['구역','#222',374]]){g.fillStyle=c;g.fillText(t,256,y)}},{side:T.DoubleSide});m.position.set(-14.7,2.2,94.47);m.scale.setScalar(.66);m.rotation.y=.35}
// 학교지킴이실
b(M.gwhite,-14.2,-11.7,.35,2.75,77.2,79.2);for(const x of[-14.25,-11.85])b(M.red,x,x+.2,.35,2.75,79.1,79.27);b(M.trim,-14.4,-11.5,2.75,3.15,77,79.4);sign(1.9,.3,'학교지킴이실','#efefec','#26365c',-12.95,2.95,79.42,0,.8);b(M.gray,-13.8,-12.85,.4,2.45,79.2,79.25);at(0,0,79.26,0,()=>win(-12.6,-12.05,1.35,2.35,0,1,false));
ribbon([[-20.4,.45,79],[-19.2,.45,80.1],[-17.4,.45,80.7]],.5,M.wood,M.stone);b(M.lawn,-19,-11.2,0,.36,76.4,79.4);
// 기와 정자
{const x=-20.2,z=86,w=std('#5a3a26',.8);b(w,x-2.4,x+2.4,.4,.6,z-2.4,z+2.4);for(const a of[-2.1,2.1])for(const c of[-2.1,2.1])rod(w,.17,V(x+a,0,z+c),V(x+a,3,z+c));for(const s of[-2.1,2.1]){b(w,x-2.1,x+2.1,1.15,1.27,z+s-.06,z+s+.06);b(w,x+s-.06,x+s+.06,1.15,1.27,z-2.1,z+2.1)}b(w,x-2.5,x+2.5,2.9,3.12,z-2.5,z+2.5);
 const tile=canvas(256,256,g=>{for(let i=0;i<8;i++){const q=g.createLinearGradient(i*32,0,i*32+32,0);q.addColorStop(0,'#23272b');q.addColorStop(.45,'#6d757c');q.addColorStop(1,'#23272b');g.fillStyle=q;g.fillRect(i*32,0,32,256)}g.fillStyle='rgba(0,0,0,.3)';for(let j=0;j<8;j++)g.fillRect(0,j*32,256,4)}),p=[],u=[];
 const ring=(r,y,lift)=>[[-r,y+lift,-r],[0,y,-r*.96],[r,y+lift,-r],[r*.96,y,0],[r,y+lift,r],[0,y,r*.96],[-r,y+lift,r],[-r*.96,y,0]],A=ring(3.7,2.95,.32),B=ring(1.9,3.75,.06),D=ring(.25,4.75,0);
 for(const[a,c]of[[A,B],[B,D]])for(let i=0;i<8;i++){const j=(i+1)%8;p.push(...a[i],...c[i],...a[j],...a[j],...c[i],...c[j]);u.push(i*.5,0,i*.5,1,i*.5+.5,0,i*.5+.5,0,i*.5,1,i*.5+.5,1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.computeVertexNormals();const tm=tex(tile);tm.repeat.set(2,2);mesh(g,std(0xffffff,.7,.05,{map:tm,side:T.DoubleSide}),x,0,z);rod(M.dark,.2,V(x,4.7,z),V(x,5.1,z))}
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
{const y1=H+2.3,W1=[[XW,-75.7],[XW,-93],[27,-99.3],[-9,-99.3]],W2=[[38.2,-75.7],[38.2,-97],[33,-103.6],[-9,-103.6]],y2=[roadY(-75.7),roadY(-97),roadY(-103.6),roadY(-103.6)],P=(W,Y)=>W.map(([x,z],i)=>[x,Y(i),z]);
 bank(P(W1,()=>y1),P(W1,()=>H-.1),M.pat);bank(P(W1,()=>y1),P(W2,i=>y2[i]-.9),M.lawn);bank(P(W2,i=>y2[i]+.1),P(W2,i=>y2[i]-.95),M.pat);
 for(let i=0;i<3;i++){const p=W1[i],q=W1[i+1];rod(M.block,.14,V(p[0],y1,p[1]),V(q[0],y1,q[1]))}
 bank([[38.2,y2[0]+.1,-75.7],[38.2,y2[1]+.1,-97],[33,y2[2]+.1,-103.6]],[[41,y2[0]+.02,-75.7],[41,y2[1]+.02,-97],[41,y2[2]+.02,-103.6]],M.block);
 b(M.lawn,-9,41,0,y2[3]+.05,-150,-103.6);
 wave(38.35,-76.2,-96.8,z=>roadY(z)+.1);wave(38.7,-46.5,-71,roadY);
 at(0,0,-103.7,PI/2,()=>wave(0,33,-8.5,()=>y2[3]+.05));net(V(33,0,-106),V(-9,0,-106),()=>y2[3],1.5)}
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
/* ---------- 중정 연못 ---------- */
{const x=35,z=-38.6,r=2.3,y=C+.01;const ring=new T.RingGeometry(r,r+.42,48);ring.rotateX(-PI/2);mesh(ring,M.gran,x,y+.4,z);for(const[q,m]of[[r+.42,M.gran],[r,M.granite]])mesh(new T.CylinderGeometry(q,q,.4,48,1,true),q>r?m:Object.assign(m.clone(),{side:T.BackSide}),x,y+.2,z);
 const w=new T.CircleGeometry(r,48);w.rotateX(-PI/2);mesh(w,std('#3c8f9c',.06,.35,{envMapIntensity:1.5}),x,y+.28,z).castShadow=false;
 for(const[a,d,s]of[[.4,1.2,.3],[1.1,1.6,.24],[2.8,1.4,.34],[3.3,1.75,.22],[4.9,.9,.26]]){const g=new T.CircleGeometry(s,20,.3,5.7);g.rotateX(-PI/2);mesh(g,M.hedge,x+Math.cos(a)*d,y+.3,z+Math.sin(a)*d).material=std('#5b9a4a',.6)}}
REG='raw';
// 먼 산
const HILLS=[];for(const[r,h,c]of[[260,30,'#7fae86'],[340,48,'#9cc0d8']]){const g=new T.CylinderGeometry(r,r,1,140,1,true),p=g.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)>0){const a=Math.atan2(p.getX(i),p.getZ(i));p.setY(i,h*(.45+.3*Math.sin(a*3+r)+.17*Math.sin(a*8+1)+.08*Math.sin(a*19)))}else p.setY(i,-3);g.computeVertexNormals();const m=mesh(g,new T.MeshBasicMaterial({color:c,side:T.DoubleSide,fog:false}));m.castShadow=m.receiveShadow=false;m.material.userData.day=m.material.color.clone();HILLS.push(m.material)}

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
// 교훈석
{const g=new T.IcosahedronGeometry(1,5),p=g.attributes.position,q=V();for(let i=0;i<p.count;i++){q.fromBufferAttribute(p,i);const f=1+.13*Math.sin(q.x*3+q.y*2)+.08*Math.sin(q.y*6+q.z*4)+.04*Math.sin(q.x*13+q.z*9);p.setXYZ(i,q.x*2.5*f,Math.max(-.9,q.y)*1.12*f*(1+.13*q.x),q.z*.65*f)}g.computeVertexNormals();mesh(g,M.rock,-8.9,G+1.35,-6.2);b(M.granite,-11.4,-6.6,G,G+.45,-7.1,-5.3)}

// 겨울 나뭇가지
const THIN=new T.CylinderGeometry(1,1,1,4,1,true),thin=(r,p,q)=>{const d=q.clone().sub(p);O.position.copy(p).addScaledVector(d,.5);O.scale.set(r,d.length(),r);O.quaternion.setFromUnitVectors(UP,d.normalize());put(THIN,M.bark);O.quaternion.identity()};
const twig=(p,d,l,r,n)=>{const q=p.clone().addScaledVector(d,l);r<.045?thin(Math.max(r,.009),p,q):rod(M.bark,r,p,q);if(n)for(let i=0;i<3;i++)twig(q,d.clone().add(V(R(-.8,.8),R(-.15,.45),R(-.8,.8))).normalize(),l*R(.6,.85),r*.55,n-1)};
/* ---------- 본관 앞 화단 ---------- */
const cards=(map,at2)=>new T.MeshStandardMaterial({map,alphaTest:.4,side:T.DoubleSide,roughness:.95,envMapIntensity:.7});
const leafTex=(hue,sat,l,n,r)=>tex(canvas(128,128,g=>{for(let i=0;i<n;i++){g.fillStyle=`hsl(${R(...hue)},${R(...sat)}%,${R(...l)}%)`;g.save();g.translate(R(18,110),R(18,110));g.rotate(R(0,6.3));g.beginPath();g.ellipse(0,0,R(r,r*1.5),R(r*.35,r*.5),0,0,7);g.fill();g.restore()}}));
const quad=new T.PlaneGeometry(1,1),mBush=cards(leafTex([78,115],[32,48],[24,42],22,11)),mMag=cards(leafTex([92,120],[30,46],[19,40],16,17)),mYew=cards(leafTex([62,88],[34,50],[26,44],26,7)),mPine=cards(tex(canvas(128,128,g=>{for(let i=0;i<150;i++){g.strokeStyle=`hsl(${R(95,130)},${R(30,45)}%,${R(20,40)}%)`;g.lineWidth=2.4;const a=R(0,6.3);g.beginPath();g.moveTo(64+Math.cos(a)*10,64+Math.sin(a)*10);g.lineTo(64+Math.cos(a)*R(34,60),64+Math.sin(a)*R(34,60));g.stroke()}})));
const K=phone?.5:1;
const blob=(m,x,y,z,rx,ry,rz,n,s)=>{for(let i=0;i<n*K;i++){const a=R(0,6.28),u=R(-1,1),q=Math.sqrt(1-u*u),k=R(.62,1)**.6;O.position.set(x+Math.cos(a)*q*rx*k,y+u*ry*k,z+Math.sin(a)*q*rz*k);O.rotation.set(R(0,3),R(0,3),R(0,3));O.scale.setScalar(s*R(.75,1.25)*(phone?1.25:1));const v=.55+.45*(u*.5+.5)*k;put(quad,m,new T.Color(v,v,v))}};
const hedge=(a,c,y,z,h=1.05,w=.62)=>{b(M.hedge,a+.2,c-.2,y,y+h*.75,z-w*.65,z+w*.65);for(let i=0;i<(c-a)*110*K;i++){const x=R(a,c),e=Math.min(1,(x-a)/.6,(c-x)/.6);O.position.set(x,y+R(.05,h)*Math.sqrt(Math.max(.1,e)),z+R(-w,w));O.rotation.set(R(0,3),R(0,3),R(0,3));O.scale.setScalar(R(.3,.48)*(phone?1.3:1));put(quad,mBush)}};
for(const[a,c]of[[-29.5,-20.5],[-19.5,-15.6],[-6.3,-5.2],[7.4,12.6],[14.4,20.5],[29,36]])hedge(a,c,G,-5.35);
TAG='tree';
/* ---------- 나무 ---------- */
for(const x of[-27.6,-18,13.4,21.3,31.5])twig(V(x,G,-5.4),V(R(-.1,.1),1,0).normalize(),1.15,.07,4);
// 배롱나무: 여러 줄기가 낮게 벌어진다
const myrtle=(x,z,s,n=5)=>{for(let i=0;i<n;i++){const a=i*6.28/n+R(-.3,.3);twig(V(x,C+.1,z),V(Math.cos(a)*.8,R(.7,1.1),Math.sin(a)*.8).normalize(),1.2*s,.085*s,phone?4:5)}};
myrtle(-3.6,-38.6,1.15,6);myrtle(6.6,-38.4,1.2,6);myrtle(-10.5,-38,1);myrtle(12.4,-37.4,.9);
twig(V(-22.5,C,-33.6),V(0,1,0),2.1,.24,5);twig(V(-14,C,-39.6),V(.1,1,0).normalize(),1.7,.17,5);
// 태산목(잎이 넓은 상록수)
rod(M.bark,.32,V(18,C,-38.6),V(18.1,C+3,-38.6));rod(M.bark,.2,V(18.1,C+3,-38.6),V(18.2,C+8,-38.7));
for(const[dx,y,dz,r,h,n]of[[0,4,0,3.3,1.7,700],[1.2,5.2,.6,2.7,1.8,560],[-1.4,5.6,-.4,2.7,1.8,560],[.3,7.2,.2,2.6,1.8,560],[-.5,9,0,1.9,1.5,380],[.5,10.4,.1,1.2,1.4,220],[2.4,3.6,-1,1.8,1.2,260],[-2.6,3.5,1,1.8,1.2,260]])blob(mMag,18+dx,C+y,-38.6+dz,r,h,r,n,.62);
// 모양 소나무
function bonsai(x,z,s,y=C,tilt=.5){let p=V(x,y,z);const pts=[[.35,.8],[-.25,1.6],[.3,2.4],[0,3.2]].map(([a,h])=>V(x+a*s*tilt*2,y+h*s,z+a*s*.4));for(const q of pts){rod(M.bark,.13*s,p,q);p=q}
 for(const[a,h,d,r]of[[0,3.5,0,1.15],[1.5,2.7,.3,.85],[-1.5,2.5,-.3,.9],[.9,1.8,-1,.75],[-1.1,1.6,.9,.7],[2,1.75,.5,.6]]){const q=V(x+a*s,y+h*s,z+d*s);rod(M.bark,.05*s,pts[h>2.6?2:1],q);O.position.copy(q);O.scale.set(r*s*.85,r*s*.36,r*s*.85);put(new T.IcosahedronGeometry(1,2),M.hedge);blob(mPine,q.x,q.y+.05,q.z,r*s,r*s*.42,r*s,130*r,.46*s)}}
bonsai(-20,-39.4,1.05);bonsai(24.6,-38.6,1.25,C,.8);bonsai(28.4,-37,.95);
hedge(26.5,30,C+.1,-41.6,.7);
// 정자
{const x=-25,z=-33.9,m=std('#6a3526',.8);for(const a of[-1.9,1.9])for(const c of[-1.2,1.2])rod(m,.2,V(x+a,C,z+c),V(x+a*.96,C+2.4,z+c));b(m,x-2.1,x+2.1,C+.45,C+.6,z-1.45,z+1.45);for(const c of[-1.35,1.35])b(m,x-1.9,x+1.9,C+.95,C+1.05,z+c-.06,z+c+.06);
 const g=new T.ConeGeometry(1,1,4,1);g.rotateY(PI/4);const q=mesh(g,std('#6d3a35',.9),x,C+3,z);q.scale.set(4.1,1.25,3);b(M.wood,x-2.7,x+2.7,C+2.38,C+2.48,z-1.9,z+1.9)}
TAG='';
// 자연석과 화분
{const geos=[0,1,2].map(k=>{const g=new T.IcosahedronGeometry(1,2),p=g.attributes.position,q=V();for(let i=0;i<p.count;i++){q.fromBufferAttribute(p,i);const f=1+.2*Math.sin(q.x*4+k*2)+.16*Math.sin(q.y*5+q.z*3+k);p.setXYZ(i,q.x*f,q.y*f*.75,q.z*f*.85)}g.computeVertexNormals();return g}),m=conc('#8d9296',.22,1.6,1.6);
 const rock=(x,y,z,s)=>{O.position.set(x,y+s*.25,z);O.rotation.set(R(-.3,.3),R(0,6),R(-.3,.3));O.scale.setScalar(s);const v=R(.72,1.1);put(geos[R(0,3)|0],m,new T.Color(v,v,v))};
 for(const[a,e,z]of[[-30.8,-3.2,-49.35],[17,32.9,-48.4]])for(let x=a;x<e;x+=.8){rock(x,C,z+R(-.15,.15),R(.5,.7));rock(x+.35,C+.42,z-.5+R(-.12,.12),R(.42,.58))}for(let z=-48.5;z>-52.8;z-=.7)rock(33,C+.2,z,R(.58,.7));for(let x=26.8;x<30;x+=.8)rock(x,C+.1,-42.4,R(.25,.45));}
for(let i=0;i<14;i++){const x=9.8+i*.95;O.position.set(x,C+.3,-43.45);O.scale.set(.33,.34,.33);put(new T.CylinderGeometry(1,.75,1,16),M.rubber);blob(mBush,x,C+.55,-43.45,.28,.14,.28,12,.26)}
for(const[i,c]of['#e06a4a','#4c9ad8','#76b852','#f0b43c'].entries()){const x=3.4+i*1.6;b(M.wood,x,x+1.45,C,C+.42,-43.7,-43.2);b(std(c,.7),x+.08,x+1.37,C+.06,C+.36,-43.19-.52,-43.7+.0);b(std(c,.7),x+.08,x+1.37,C+.06,C+.36,-43.73,-43.7);blob(mBush,x+.7,C+.5,-43.45,.6,.14,.2,26,.26)}
for(let x=12;x<31;x+=3.7)at(x,C,-30.3,0,()=>{for(let k=0;k<4;k++)b(M.wood,-.9,.9,.42,.46,.02+k*.12,.12+k*.12);for(let k=0;k<4;k++)b(M.wood,-.9,.9,.52+k*.11,.61+k*.11,-.06-k*.02,-.02-k*.02);for(const q of[-.95,.87]){b(M.pale,q,q+.08,0,.42,0,.08);b(M.pale,q,q+.08,0,.42,.42,.5);b(M.pale,q,q+.08,.36,.42,0,.5);b(M.pale,q,q+.08,.42,.95,-.1,-.02)}});
{const m=std('#4a3a30',.8);for(const x of[-30.6,-28.4])for(const z of[-32.2,-30.4])b(m,x-.09,x+.09,C,C+2.5,z-.09,z+.09);b(m,-31.1,-27.9,C+2.5,C+2.62,-32.6,-30);for(let x=-31;x<-27.9;x+=.3)b(m,x,x+.1,C+2.62,C+2.74,-32.8,-29.8);b(M.wood,-30.4,-28.6,C+.42,C+.48,-31.9,-31.5);b(M.wood,-30.4,-28.6,C+.42,C+.48,-31,-30.6)}
// 채광정(지하처럼 낮은 창) 난간
fence(-31.8,-9,C,-29.3,1.1);fence(6.1,31.6,C,-29.3,1.1);b(M.block,-31.8,31.6,G,C,-29.35,-29.2);
const TREE=(()=>{const g=new T.IcosahedronGeometry(1,2),p=g.attributes.position,q=V();for(let i=0;i<p.count;i++){q.fromBufferAttribute(p,i);const f=1+.16*Math.sin(q.x*7+q.y*4)+.13*Math.sin(q.z*8+q.y*6);p.setXYZ(i,q.x*f,q.y*f,q.z*f)}g.setAttribute('normal',new T.Float32BufferAttribute(Array.from({length:p.count},(_,i)=>q.fromBufferAttribute(p,i).normalize().toArray()).flat(),3));return g})();
// 전봇대와 언덕의 나무
for(const[x,z,y]of[[-54,-70,C],[-54,-94,H],[40.4,4,2]]){rod(M.gray,.15,V(x,y,z),V(x,y+10.5,z));rod(M.gray,.06,V(x-1,y+9.6,z),V(x+1,y+9.6,z));rod(M.gray,.06,V(x-.8,y+8.9,z),V(x+.8,y+8.9,z))}
REG='raw';
{const g=new T.SphereGeometry(1,40,20,0,PI*2,0,PI/2);for(const[x,z,rx,h,rz]of[[-124,-60,52,17,70],[-30,-160,95,22,46],[70,-150,75,20,50],[130,-60,40,12,80]]){const m=mesh(g,M.lawn,x,-.5,z);m.scale.set(rx,h,rz);
  for(let i=0;i<(phone?70:150);i++){const a=R(0,6.28),q=Math.sqrt(R(0,.93)),px=x+Math.cos(a)*q*rx,pz=z+Math.sin(a)*q*rz;if(px>-58&&px<96&&pz>-122)continue;const y=h*Math.sqrt(1-q*q)-.5,s=R(1.8,3.6);O.position.set(px,y+s*.8,pz);O.rotation.set(0,R(0,6),0);O.scale.set(s,s*R(.9,1.4),s);const v=R(.7,1.2);put(TREE,M.tree,new T.Color(v*R(.85,1.1),v,v*.9))}}}
REG='m';
REG='gate';
TAG='tree';
/* ---------- 정문 쪽 나무 ---------- */
// 나무는 모양을 지키고 통째로 옮긴다
const plant=(x,z,fn)=>{const[X,Z]=GF(x,z),o=REG;REG='raw';at(X-x,0,Z-z,0,fn);REG=o};
// 메타세쿼이아: 곧은 줄기에 가는 가지가 원뿔 모양으로 퍼진다
const meta=(x,z,h,y=0)=>{rod(M.bark,.2,V(x,y,z),V(x,y+h*.45,z));rod(M.bark,.13,V(x,y+h*.45,z),V(x,y+h*.8,z));rod(M.bark,.07,V(x,y+h*.8,z),V(x,y+h,z));const n=phone?90:190;for(let i=0;i<n;i++){const t=.24+.75*i/n,a=i*2.4,L=(1-t)*h*.24+.3,p=V(x,y+h*t,z),q=V(x+Math.cos(a)*L*.7,y+h*t+L*.12,z+Math.sin(a)*L*.7),e=V(x+Math.cos(a)*L,y+h*t+L*.42,z+Math.sin(a)*L);thin(.03*(1.2-t),p,q);thin(.018,q,e);for(let k=0;k<(phone?2:5);k++){const m=p.clone().lerp(k%2?q:e,R(.4,1));thin(.01,m,V(m.x+R(-.5,.5),m.y+R(.1,.6),m.z+R(-.5,.5)))}}};
for(const[x,z,h]of[[.9,97,19],[5.4,96.3,20],[28.2,88.4,17],[31.9,88.1,18],[35.1,87.9,17],[40,87.2,17.5]])plant(x,z,()=>meta(x,z,h));
const mRed=cards(leafTex([5,28],[26,40],[24,36],24,8));
// 가지를 짧게 친 은행나무
const pollard=(x,z,s=1)=>{rod(M.bark,.29*s,V(x,0,z),V(x,2.6*s,z));rod(M.bark,.26*s,V(x,2.6*s,z),V(x+.1,4*s,z));const kn=[[0,4,0]];for(let i=0;i<4;i++){const a=i*1.6+x,k=[Math.cos(a)*.9,2.6+i*.35,Math.sin(a)*.9];rod(M.bark,.17*s,V(x,(k[1]-.45)*s,z),V(x+k[0]*s,k[1]*s,z+k[2]*s));kn.push(k)}for(const k of kn)for(let i=0;i<(phone?10:24);i++){const a=R(0,6.28),l=R(1.2,2.3)*s,p=V(x+k[0]*s,k[1]*s,z+k[2]*s),q=V(p.x+Math.cos(a)*l*.45,p.y+l*.35,p.z+Math.sin(a)*l*.45);thin(.022,p,q);thin(.013,q,V(q.x+Math.cos(a)*l*.2,q.y+l*.7,q.z+Math.sin(a)*l*.2))}};
for(const[x,z]of[[-7.5,73.2],[-.8,73.2],[5,73.2],[17.9,73.4],[23.9,74.4],[29.5,76],[35.2,77]])plant(x,z,()=>pollard(x,z,R(.95,1.1)));plant(43.2,86.6,()=>twig(V(43.2,.1,86.6),V(0,1,0),1.9,.16,phone?4:6));plant(-2.6,97.6,()=>twig(V(-2.6,0,97.6),V(.1,1,0).normalize(),1.1,.07,phone?3:5));
// 소나무
const pine=(x,z,h,lean=0)=>{const red=M.pinebark;let p=V(x,0,z);const top=V(x+lean,h*.92,z);for(let i=1;i<=6;i++){const q=V(x,0,z).lerp(top,i/6).add(V(Math.sin(i*2+x)*.16,0,Math.cos(i*1.7+z)*.16));rod(red,.24*(1.1-i/7),p,q);p=q}
 for(let i=0;i<16;i++){const t=.4+.6*i/15,a=i*2.4+x,r=(1.12-t)*h*.3+.25,c=V(x+lean*t+Math.cos(a)*r*.9,h*t+.15+(i%3)*.12,z+Math.sin(a)*r*.9);rod(red,.045,V(x+lean*t,h*t-.3,z),c);blob(mPine,c.x,c.y,c.z,r*.62,r*.12+.08,r*.62,70*Math.min(1.4,r),.42)}};
plant(-16.1,93.2,()=>pine(-16.1,93.2,9.4,.5));plant(-17.9,94.3,()=>pine(-17.9,94.3,7.6,.5));plant(-19.6,92.4,()=>pine(-19.6,92.4,6.8,-.3));plant(-22.8,89.6,()=>pine(-22.8,89.6,5.6,-.4));plant(-24.2,84.6,()=>pine(-24.2,84.6,5.6,.3));plant(-21,79.6,()=>pine(-21,79.6,5,.2));
hedge(-7.4,17.8,0,74.2,1.1,.75);at(18.2,0,74.4,-.31,()=>hedge(0,15,0,0,1.1,.75));hedge(27.6,32,.12,87.5,.9,.55);hedge(32.2,37,.12,87.2,.9,.55);hedge(39,42,.12,86.2,.9,.55);at(42.2,.0,86,.85,()=>hedge(0,4.6,.1,0,.9,.55));
at(-3.8,0,97.5,.33,()=>hedge(0,6.6,.12,.2,.85,.6));hedge(3,9.4,.12,95.9,.85,.6);for(const[x,z]of[[-4.1,99.6],[-3.1,98.9],[-2.6,99.6]])blob(mRed,x,.42,z,.6,.45,.5,110,.24);blob(mBush,-4.3,.45,98.7,.5,.45,.45,120,.3);
REG='raw';
/* ---------- 위성사진 좌표로 바로 만든 것(단위 m) ---------- */
TAG='';
const eY=z=>z>83?.05:lerpY(eastR,unZ(z)),eX=(x,z)=>wx(x,unZ(z)),poly3=(P,y)=>P.map(([x,z])=>[x,typeof y=='function'?y(x,z):y,z]);
M.road2=conc('#a3a09a',.05,8,8);M.cstone=panel('#dccba4','rgba(120,96,60,.75)',4,3,3.2,1.6,20);
// 물결 난간을 꺾은선 따라 세운다
const rail=(pts,cap=M.yellow)=>{const c=new T.CatmullRomCurve3(pts.map(p=>V(...p)),false,'centripetal'),n=Math.round(c.getLength()/2.1),P=[...Array(n+1)].map((_,i)=>c.getPointAt(i/n));P.forEach((p,i)=>{b(M.black,p.x-.08,p.x+.08,p.y-.1,p.y+1.05,p.z-.08,p.z+.08);b(cap,p.x-.09,p.x+.09,p.y+.92,p.y+1.02,p.z-.09,p.z+.09);const q=P[i+1];if(q)for(const h of[.3,.58,.82]){let a=null;for(let k=0;k<=6;k++){const t=k/6,v=p.clone().lerp(q,t);v.y+=h+Math.sin(PI*t)*.2-.06;if(a)rod(M.steel,.026,a,v);a=v}}})};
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
 lane(Cc,Rn,M.redp,.02,-1,56);lane(Cc,Rn,M.redp,.02,61.4,120);ln(mid,M.greenp,-19,56,.55,.028);
 ln(Rn,M.line,-1,21.6,.2);ln(Rn,M.line,29.8,56,.2);ln(Rn,M.line,61.4,330,.16);ribbon([rp(21.5,10.9,.035),rp(22.6,11.1,.035),rp(23.2,11.9,.035),rp(23.1,13.4,.035)],.2,M.line);
 ln(Cc,M.yellow,-1,21.8,.18);ln(Cc,M.yellow,29.8,56,.18);ln(Cc,M.yellow,61.4,330);ln(Cc.map(([x,d])=>[x,d-.32]),M.yellow,61.4,330);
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
 // 횡단보도 두 곳
 for(let d=.7;d<8.8;d+=.95)lane(d,d+.5,M.line,.036,-23.4,-20);for(let d=.7;d<12.4;d+=.95)lane(d,d+.5,M.line,.036,57,60.4);
 // 노란 빗금 안전지대와 탄력봉
 const Hs=[[27,7.2],[32,4.7],[62,4.7],[76,4.6]];ln(Hs,M.yellow,27.5,56);for(let x=30.5;x<54;x+=1.9){const a=dd(Hs,x)+.1,e=dd(Cc,x)-.1;bank([rp(x,a,.03),rp(x+1.5,e,.03)],[rp(x+.32,a,.03),rp(x+1.82,e,.03)],M.yellow)}for(let x=31;x<56;x+=3.4){const[X,y,z]=rp(x,dd(Hs,x)+.15);rod(M.pole,.05,V(X,y,z),V(X,y+.75,z));for(const h of[.42,.58])rod(M.trim,.053,V(X,y+h,z),V(X,y+h+.07,z))}
 // 교문 서쪽: 남쪽이 붉은 차로, 북쪽이 회색 차로
 lane(.5,4.2,M.redp,.02,-110,-25);ln(4.2,M.yellow,-330,-25);ln(4.52,M.yellow,-330,-25);ln(8.35,M.line,-330,-27);lane(9.4,11,M.greenp,.03,-40,-23.5);for(let x=-38;x<-25;x+=3){const[X,y,z]=rp(x,9.3);rod(M.pole,.05,V(X,y,z),V(X,y+.75,z))}
 lane(-2.6,0,M.chk,.13,-58,-22);lane(-.02,.2,M.gran,.14,-58,-22);bank(rng(-51,-24).map(x=>rp(x,-.3,2.75)),rng(-51,-24).map(x=>rp(x,-2.5,2.6)),M.gwhite);for(let x=-51;x<=-24;x+=3){const a=rp(x,-.4),e=rp(x,-2.4);for(const v of[a,e])rod(M.steel,.05,V(v[0],v[1],v[2]),V(v[0],v[1]+2.65,v[2]))}rail(rng(-50,-25,5).map(x=>rp(x,-.3,.12)),M.black);
 // 분홍 유도선: 좌회전 차로에서 돌아 오르막으로
 ribbon([rp(4,5.6,.045),rp(8,5.6,.045),rp(13,5.6,.045)],.6,M.pink2);
 const K=[rp(23.2,5.7,.045),rp(26,6,.05),rp(28.8,7.2,.06),rp(30.1,9.4,.09),[26.9,yW(27)+.13,112.5],...[0,1].map(i=>{const[X,Z]=GF(PK[i][0],PK[i][2]);return[X,PK[i][1]+.05,Z]})];ribbon(K,.6,M.pink2);
 for(const x of[4.2,8.4,12.6])chev(x,5.6,1,.55,.055);
 // 남쪽 길가 덤불과 전봇대
 for(let x=-14;x<(phone?40:72);x+=2.6){const[X,y,Z]=rp(x,-2.6-R(0,.8));blob(mBush,X,y+.95,Z,1.7,R(.8,1.25),1.1,phone?26:60,.62)}
 for(const x of[-8,22,52,84]){const[X,y,Z]=rp(x,-1.7);rod(M.gray,.16,V(X,y,Z),V(X,y+11,Z));for(const h of[9.4,10.3])rod(M.dark,.06,V(X-.3,y+h,Z-1),V(X+.3,y+h,Z+1))}}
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
 // 농구대
 for(const[x,s]of[[-33.4,1],[-17.8,-1],[-17.8,1],[10.4,-1],[10.4,1],[39,-1]]){rod(M.dark,.09,V(x-s*.3,0,14.6),V(x-s*.3,3,14.6));rod(M.dark,.06,V(x-s*.3,3,14.6),V(x+s*.9,3.1,14.6));b(M.gwhite,x+s*.9-.03,x+s*.9+.03,2.85,3.9,13.7,15.5);const t=mesh(new T.TorusGeometry(.23,.02,6,20),M.pole,x+s*1.2,3.05,14.6);t.rotation.x=PI/2}}
/* 운동장과 트랙 */
{const X=81.4,D=61,x0=-38.7,z0=23.7,c=canvas(phone?1600:2600,(phone?1600:2600)*D/X|0,(g,w,h)=>{const k=w/X,P=(x,z)=>[(x-x0)*k,(z-z0)*k],rr=(a,b0,e,d,r)=>{g.beginPath();g.roundRect(...P(a,b0),(e-a)*k,(d-b0)*k,r*k)};g.fillStyle='#c65f4c';g.fillRect(0,0,w,h);noise(g,w,h,30000,.08,3);g.strokeStyle='rgba(255,255,255,.95)';g.lineWidth=.11*k;for(let i=0;i<=6;i++){g.beginPath();g.moveTo(...P(x0+.6,24.3+i*.95));g.lineTo(...P(x0+X-.6,24.3+i*.95));g.stroke()}
 // 양옆과 정문 쪽은 2레인: 잔디를 따라 도는 선 세 줄
 for(const o of[.3,1.55,2.8]){const a=-35.2-o,e=39.6+o,d=81+o,q=4+o;g.beginPath();g.moveTo(...P(a,30));g.lineTo(...P(a,d-q));g.arcTo(...P(a,d),...P(a+q,d),q*k);g.lineTo(...P(e-q,d));g.arcTo(...P(e,d),...P(e,d-q),q*k);g.lineTo(...P(e,30));g.stroke()}
 g.save();rr(-35.2,30.6,39.6,81,4);g.clip();for(let i=0;i<13;i++){g.fillStyle=i%2?'#3f9a45':'#4bab50';g.fillRect(...P(-35.2+i*5.77,30.6),5.8*k,51*k)}noise(g,w,h,20000,.06,3);g.restore();
 g.strokeStyle='#fff';g.lineWidth=.12*k;const B=(a,b0,e,d)=>g.strokeRect(...P(a,b0),(e-a)*k,(d-b0)*k);B(-32.8,32.2,37.6,79.4);g.beginPath();g.moveTo(...P(2.4,32.2));g.lineTo(...P(2.4,79.4));g.stroke();g.beginPath();g.arc(...P(2.4,55.8),6.7*k,0,7);g.stroke();
 for(const s of[-1,1]){const e=s<0?-32.8:37.6;B(Math.min(e,e-s*12.4),43,Math.max(e,e-s*12.4),68.6);B(Math.min(e,e-s*4),49,Math.max(e,e-s*4),62.6);g.beginPath();g.arc(...P(e-s*9.6,55.8),5*k,...(s<0?[-.95,.95]:[PI-.95,PI+.95]));g.stroke()}});
 const g=new T.PlaneGeometry(X,D);g.rotateX(-PI/2);mesh(g,std(0xffffff,.95,0,{map:tex(c)}),x0+X/2,.012,z0+D/2).castShadow=false;
 for(const[x,s]of[[-32.8,-1],[37.6,1]]){for(const z of[52.4,59.2])rod(M.trim,.06,V(x,0,z),V(x,2.3,z));rod(M.trim,.06,V(x,2.3,52.4),V(x,2.3,59.2));for(const z of[52.4,59.2])rod(M.trim,.03,V(x,2.3,z),V(x+s*1.6,0,z))}}
// 방구망(동·서)과 남쪽 흰 철망
{const c=canvas(64,64,g=>{g.strokeStyle='#17191b';g.lineWidth=5;g.beginPath();g.moveTo(0,0);g.lineTo(64,64);g.moveTo(64,0);g.lineTo(0,64);g.stroke()}),t=tex(c);t.repeat.set(300,45);const mt=new T.MeshBasicMaterial({map:t,transparent:true,opacity:.6,side:T.DoubleSide,depthWrite:false});for(const X of[43.3,-39.5]){const m=mesh(new T.PlaneGeometry(54,8),mt,X,4.3,57);m.rotation.y=PI/2;m.castShadow=false;for(let z=30;z<=84;z+=4.5)rod(M.dark,.07,V(X,0,z),V(X,8.3,z));for(const y of[.3,8.3])rod(M.dark,.03,V(X,y,30),V(X,y,84))}}
nets([[-36,0,89.6],[-26.8,0,89.4]],1.35);nets([[-23.4,0,89.35],[40.2,0,88]],1.35);for(const z of[12,33,55,77])lamp(44.1,eY(z)+.1,z,1);
/* 서쪽 길: 정문에서 신설주차장을 지나 본관 앞마당으로 오른다 */
const WL=[[-28.6,.02,120],[-31.6,.03,112],[-35.6,.05,104],[-39.4,.08,96],[-42.8,.1,88],[-43.7,.12,78],[-44.1,.17,62],[-44.5,.3,49],[-44.8,.52,38],[-45,.78,29],[-44.2,1.2,19],[-41.2,1.85,9],[-38.8,2.45,1.4],[-38.2,G+.02,-4]];
ribbon(WL,5.8,M.road,M.block);const wy=z=>lerpY([...WL].map(([,y,z])=>[z,y]),z),sideW=d=>{const c=offL(WL,d);return c[7][0]>WL[7][0]?c:offL(WL,-d)},IE=sideW(3.05),OE=sideW(-2.9),lift4=(A,h)=>A.map(([x,y,z])=>[x,y+h,z]);
ribbon(lift4(sideW(2.65).slice(1),.025),.14,M.line);{const o=lift4(sideW(-2.65),.025);ribbon(o.slice(1,6),.14,M.line);const q=[[-48.8,18.8],[-46.4,13.4],[-44.6,9],[-41.9,1.4],[-41.4,-2.4]];ribbon(q.map(([x,z])=>[x,wy(z)+.03,z]),.14,M.line);const zz=[-2.4,1.4,5,9,13.4,18.6];bank([-42.1,-42.5,-43.8,-45.3,-47.2,-49.5].map((x,i)=>[x,wy(zz[i])-.006,zz[i]]),zz.map((z,i)=>[[-38,-38.6,-39.6,-41,-42.6,-44][i],wy(z)-.006,z]),M.road)}
// 운동장 쪽: 물결 난간이 선 화강석 턱, 넓은 콘크리트 갓돌, 돌담, 회색 보도블록
rail(lift4(IE.slice(4,13),.12));{const I=IE.slice(4,13),W=I.map(([x,y,z])=>[x+(z>70?.45:z>45?.7:z<12?.6:.95),y+.1,z]);ribbon(lift4(I,.12),.34,M.gran,M.gran);bank(lift4(I,.1),W,M.pale);bank(W,W.map(([x,,z])=>[x,-.05,z]),M.cstone);
 const N=W.map(([x,,z])=>[x,.045,z]),E=N.map(([x,,z])=>[z>23?-38.6:Math.max(x+.1,-33.2),.045,z]);bank(N,E,M.chk)}
for(const[x,z,y]of[[-39.2,82,.05],[-40,58,.05],[-40.3,37,.05],[-39.6,17,.05]])lamp(x,y,z,-1);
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
{const La=[[-44.8,-3],[-45.2,.4],[-46.6,5.6],[-50.6,12],[-54,17]],Fa=[[-41.9,-3],[-42.3,1.4],[-43.8,5.6],[-46.6,12],[-49.2,18.2]],h=o=>(x,z)=>wy(z)+o;bank(poly3(La,h(-.01)),poly3(Fa,h(-.01)),M.road2);bank(poly3(Fa.map(([x,z])=>[x-.75,z]),h(.01)),poly3(Fa,h(.03)),M.dry)}
for(let i=0;i<9;i++)for(const o of[0,1.15]){const t=i/9,a=[-50.4-t*7-o*.9,20.4+t*15-o*.5],k=[a[0]-.62,a[1]+1.35],y=wy(a[1])+.035;bank([[a[0]-.07,y,a[1]-.05],[k[0]-.07,wy(k[1])+.035,k[1]-.05]],[[a[0]+.09,y,a[1]+.05],[k[0]+.09,wy(k[1])+.035,k[1]+.05]],M.line)}
// 신설주차장: 바깥만 울타리, 앞길 쪽은 가운데가 트여 있다
{const A=[-51,5.2],B=[-65,-5.4],Q=[-76.4,8.4],D=[-62.4,22.6],at2=(u,v,h=0)=>{const m=i=>(A[i]*(1-u)+D[i]*u)*(1-v)+(B[i]*(1-u)+Q[i]*u)*v,x=m(0),z=m(1);return[x,wy(A[1]*(1-u)+D[1]*u)+h,z]},U=[0,.25,.5,.75,1],row=(v,h)=>U.map(u=>at2(u,v,h));
 bank(row(0,.006),row(1,.006),M.road);bank(row(0,.004).map(([x,y,z])=>[x+2.4,wy(z+1.7)+.001,z+1.7]),row(0,.004),M.road);const out=(P,dx,dz)=>bank(P,P.map(([x,y,z])=>[x+dx,-.1,z+dz]),M.lawn),rev=P=>[...P].reverse();out(rev(row(1,0)),-11,-7);out([at2(0,1),at2(0,0)].map((v,i)=>v),6,-9);out([at2(1,0),at2(1,1)],-6,9);
 const L=(u0,v0,u1,v1)=>{const a=at2(u0,v0,.03),e=at2(u1,v1,.03),l=Math.hypot(e[0]-a[0],e[2]-a[2]),nx=-(e[2]-a[2])/l*.06,nz=(e[0]-a[0])/l*.06;bank([[a[0]-nx,a[1],a[2]-nz],[e[0]-nx,e[1],e[2]-nz]],[[a[0]+nx,a[1],a[2]+nz],[e[0]+nx,e[1],e[2]+nz]],M.line)};
 for(let i=0;i<=8;i++)L(.03+i*.112,.7,.03+i*.112,.98);L(.03,.7,.926,.7);for(let i=0;i<=4;i++)L(.76,.03+i*.145,.98,.03+i*.145);L(.76,.03,.76,.61);
 nets([at2(0,.02),B,Q].map((v,i)=>i==1?at2(0,1):i==2?at2(1,1):v));nets([at2(1,1),at2(1,0)]);nets([at2(1,.01),at2(.86,.01)]);nets([at2(.5,.01),at2(0,.01)])}
// 서쪽 길 옆 턱 위 흰 울타리
{const c=offL(WL,-3.05).slice(9),P=c[0][0]<WL[9][0]?c:offL(WL,3.05).slice(9),W=P.slice(1).concat();const T=[[-49.4,wy(18.6),18.6],[-45.2,wy(9),9],[-42.4,wy(1.4),1.4],[-41.9,wy(-2.4),-2.4]];ribbon(T.map(([x,y,z])=>[x,y+.35,z]),.32,M.gran,M.gran);nets(T.map(([x,y,z])=>[x,y+.34,z]),1.35);rod(M.pole,.06,V(-49.8,wy(20),20),V(-49.8,wy(20)+.8,20))}
{const E=[[-66,38.6],[-61.4,41.6],[-57,45.9],[-53.4,50],[-50.8,54],[-49,58],[-47.7,64],[-47.3,75],[-46.6,86],[-42.8,97],[-38.8,105.5],[-35.4,112]].map(([x,z])=>[x,wy(z)+.1,z]),W=[[-82,44],[-80,49],[-79,54],[-77,58],[-75,62],[-73,66],[-70,71],[-66,78],[-60,88],[-54,98],[-49,106],[-44,113]].map(([x,z])=>[x,.12,z]);bank(E,W,M.soil);ribbon(lift4(E,.06),.3,M.gran,M.gran);ribbon(E.slice(1,11).map(([x,y,z])=>[x-2.2,y+.06,z+.6]),.24,M.gran,M.gran);ribbon(E.slice(3).map(([x,y,z])=>[x+.45,y-.07,z]),.12,M.line);
 for(const[x,z]of[[-62.6,43],[-60.9,43.9],[-59.4,45]])b(M.cstone,x-.75,x+.75,.3,1,z-.3,z+.3)}
for(const[x,z]of[[-62.4,41.4]])for(const o of[-.5,.05,.6])rod(M.gwhite,.2,V(x+o,7.3,z+.35),V(x+o,8.2,z+.35));for(const[x,y,z]of[[-49.9,G+.6,-6.4],[-47.4,5,-41]])for(let k=0;k<6;k++)rod(k%2?M.black:M.yellow,.175,V(x,y+.5+k*.22,z),V(x,y+.72+k*.22,z));
for(const[x,z,y]of[[-62.4,41.4,.2],[-49.9,-6.4,G],[-47.4,-41,C],[-48.6,-72,C+1],[42.8,8,2]]){rod(M.gray,.15,V(x,y,z),V(x,y+10.5,z));for(const h of[8.9,9.6])rod(M.gray,.06,V(x-.9,y+h,z),V(x+.9,y+h,z))}
// 정자 옆 흙과 벽돌 바닥
bank([[-23.6,.05,116.2],[-28,.05,111],[-32,.05,103],[-35.8,.05,95],[-38.2,.05,88.6]],[[-17.4,.05,115.4],[-17.4,.05,111],[-17.4,.05,103],[-17.4,.05,95],[-17.4,.05,88.6]],M.soil);ribbon([[-31.4,.075,91],[-28.6,.075,97.4],[-24,.075,102.4],[-17.6,.075,105.6]],5.4,M.pave);
b(M.chk,-22,-17.8,-.1,.07,106.8,115.4);ribbon([[-24.7,.15,118.6],[-28.1,.15,111],[-32.1,.15,103],[-35.9,.15,95]],.2,M.gran,M.gran);
/* 체육관 터: 길가 옹벽 위에 앉아 있다 */
{const W=[[46.8,-63],[47.7,-50],[48.4,-42],[49.4,-29.5]],Ew=[[98,-52],[98,-50],[98,-42],[93,-19.3]],lo=(x,z)=>eY(z)-.4;bank(poly3(W,GY),poly3(Ew,GY),M.road);bank(poly3(W,GY+.02),poly3(W,lo),M.wallp);bank(poly3([W[3],Ew[3]],GY+.02),[[W[3][0],eY(-30)-.5,W[3][1]],[Ew[3][0],G-.4,Ew[3][1]]],M.wallp);nets(poly3([W[3],[72,-24.2],Ew[3]],GY),1.1);
 // 현관 앞: 줄무늬 보도블록, 길가 콘크리트 턱과 흰 난간, 빗금 칠한 턱 끝
 M.stripe=world(std(0xffffff,.88,0,{map:tex(canvas(512,512,g=>{for(let j=0;j<16;j++)for(let i=0;i<16;i++){const v=(j<8?92:176)+R(-10,10);g.fillStyle=`rgb(${v},${v},${v+3})`;g.fillRect(i*32,j*32,31,31)}noise(g,512,512,9000,.08,3)}))}),3,3);
 const zz=[-61.6,-58,-54,-50.6],e1=zz.map(z=>[46.3,Math.max(GY,eY(z))+.03,z]),e2=zz.map(z=>[50,GY+.03,z]);bank(e1,e2,M.stripe);bank(e2,[[63.5,GY+.03,-58.6],[62.8,GY+.03,-55],[55.4,GY+.03,-54],[54.6,GY+.03,-50.6]],M.stripe);bank(poly3([[47.8,-50.6],[48.5,-42],[49.2,-33]],GY+.03),poly3([[54.8,-50.6],[52.9,-42],[51,-33]],GY+.03),M.stripe);
 const Q=poly3([[47.75,-49.4],[48.1,-45.6],[48.5,-41.4],[49.5,-29.6]],GY+.5);ribbon(Q,.34,M.gran,M.block);for(let k=0;k<Q.length-1;k++){const p=V(...Q[k]),q=V(...Q[k+1]),n=Math.round(p.distanceTo(q)/.22);for(const h of[.12,.95])rod(M.trim,.03,p.clone().add(V(0,h,0)),q.clone().add(V(0,h,0)));for(let i=0;i<=n;i++){const v=p.clone().lerp(q,i/n);rod(M.trim,i%9?.014:.045,v,v.clone().add(V(0,i%9?.98:1.1,0)))}}
 for(let i=0;i<6;i++)b(i%2?M.dark:M.pale,47.2,48.3,GY-.3+i*.17,GY-.13+i*.17,-50.2,-49.4);
 // 체육관 북쪽 길: 나무 계단으로 올라서는 벽돌길, 초록 울타리, 옹벽
 M.gfence=std('#6fc04a',.5);M.timber=std('#5b4436',.9);const y0=eY(-64),Y=x=>y0+.95+.03*x;
 at(46.4,0,-64.4,-.2213,()=>{for(let i=0;i<6;i++)b(M.timber,-.5+i*.42,.02+i*.42,y0-.4,y0+(i+1)*.16,-2.1,1.9);bank([[2,Y(2),-2.1],[26,Y(26),-2.1],[52,Y(52),-2.1]],[[2,Y(2),1.9],[26,Y(26),1.9],[52,Y(52),1.9]],M.pave);
  const X=[-.6,3,14,30,52];bank(X.map(x=>[x,Y(x)+2.2,-2.15]),X.map(x=>[x,y0-.5,-2.15]),M.pat);for(let i=0;i<4;i++)rod(M.block,.13,V(X[i],Y(X[i])+2.2,-2.2),V(X[i+1],Y(X[i+1])+2.2,-2.2));
  bank(X.map(x=>[x,Y(x)+.12,1.9]),X.map(x=>[x,GY-.3,1.9]),M.block);bank(X.map(x=>[x,Y(x)+.12,1.9]),X.map(x=>[x,Y(x)+.12,2.2]),M.block);bank(X.map(x=>[x,Y(x)+.12,2.2]),X.map(x=>[x,GY-.3,2.2]),M.block);
  for(let x=0;x<36;x+=2){const p=V(x,Y(x)+.12,2.05),q=V(x+2,Y(x+2)+.12,2.05);rod(M.gfence,.05,p,p.clone().add(V(0,1.6,0)));for(let k=0;k<9;k++){const u=V(0,.1+k*.17,0);rod(M.gfence,.014,p.clone().add(u),q.clone().add(u))}for(let k=1;k<9;k++){const v=p.clone().lerp(q,k/9);rod(M.gfence,.012,v,v.clone().add(V(0,1.5,0)))}}});
 // 언덕: 길가는 막돌 옹벽, 위는 풀밭과 가지 친 나무
 {const w=(x,dy)=>{const l=x-46.4;return[x+.47,Y(l)+2.2,-66.5+.225*l]},zs=[-66.4,-73,-80,-92,-104,-120],ux=[46.2,46,45.6,43.8,42.6,41.6],top=(x,z)=>eY(z)+1.45,rows=[[[46.2,Y(0)+2.2,-66.5],w(58),w(75),w(98)],...[[-73,13.4,14.2,14.6],[-80,14.3,15,15],[-92,14.8,15.3,15.4],[-104,14.8,15.3,15.4],[-120,14.8,15.3,15.4]].map(([z,...h],i)=>[[ux[i+1],top(0,z),z],[56,h[0],z+1],[75,h[1],z+2],[98,h[2],z+4]])];
  for(let i=0;i<5;i++)bank(rows[i],rows[i+1],M.lawn);const U=zs.map((z,i)=>[ux[i],z]);bank(rows.map(q=>q[0]),poly3(U,(x,z)=>eY(z)-1),M.rubble);for(const[x,z]of[[49.6,-76],[50.4,-83],[49,-91],[56,-79],[57,-88]])at(x,[14,14.4,14.5,14.4,14.8][[49.6,50.4,49,56,57].indexOf(x)]-.6,z,x,()=>pollard(0,0,.9))}
 // 분리수거장
 bank([[50,eY(-29)+.02,-29],[66,G+.6,-25.6]],[[50.6,eY(-18)+.02,-18],[66,G+.4,-17]],M.road);['#1f9d55','#2563eb','#f2b51c','#ee6a1f','#5b6670'].forEach((c,i)=>at(53.6+i*.85,G+.7,-28.2+i*.19,-.22,()=>b(std(c,.6),0,.7,0,1,0,.7)));at(59,G+.6,-25.4,-.22,()=>{b(M.gwhite,0,4,0,2.5,0,3);b(M.blueroof,-.2,4.2,2.5,2.65,-.2,3.4)})}
// 동쪽 담장과 바깥
{const post=(x,y,z)=>{b(M.gbrick,x-.32,x+.32,y-.4,y+1.65,z-.32,z+.32);b(M.gray,x-.36,x+.36,y+1.65,y+1.73,z-.36,z+.36)},P=[[51.8,-16.6]];for(let z=-13.8;z<=91;z+=2.8)P.push([51.9-Math.max(0,z-86)*.12,z]);P.forEach(([x,z],i)=>{const y=Math.max(0,eY(z)),n=P[i+1];post(x,y,z);if(!n)return;const Y=Math.max(0,eY(n[1]));bank([[x-.14,y+.55,z],[n[0]-.14,Y+.55,n[1]]],[[x-.14,y-.5,z],[n[0]-.14,Y-.5,n[1]]],M.gbrick);bank([[x-.14,y+.55,z],[n[0]-.14,Y+.55,n[1]]],[[x+.14,y+.55,z],[n[0]+.14,Y+.55,n[1]]],M.gray);for(let k=1;k<10;k++){const t=.1+k*.08,q=[x+(n[0]-x)*t,y+(Y-y)*t,z+(n[1]-z)*t];rod(M.pipe,.032,V(q[0],q[1]+.55,q[2]),V(q[0],q[1]+1.45,q[2]))}for(const h of[.75,1.3])rod(M.pipe,.02,V(x,y+h,z),V(n[0],Y+h,n[1]))});
 bank([[52,G+.1,-17],[52,2,8],[52,1.4,21]],[[96,G-.4,-17],[96,1.4,8],[96,.8,21]],M.lawn);for(const z of[-12,-5,3,11,18])bonsai(54.4,z,1.15,eY(z)-.1,.5);
 for(let i=0;i<(phone?24:70);i++){const x=R(53.6,84),z=R(24,88);twig(V(x,0,z),V(R(-.2,.2),1,R(-.2,.2)).normalize(),R(1,1.6),.08,phone?3:4)}}
/* 뒤편 윗마당: 급식실 서쪽 단층 건물, 창고, 북쪽 옹벽 */
at(-14,0,0,-PI/2,()=>{wall(M.brickR,-100.3,-82.2,H,H+3.7,0,[[H+1.1,H+2.5,[[-96,-92.4],[-90.8,-89.2]]]],4,false);b(M.trim,-88.6,-83.6,H+2.7,H+3.6,0,1);b(M.trim,-99.6,-96.8,H+2.7,H+3.6,0,1);b(M.gray,-98.9,-97.8,H,H+2.2,0,.06);
 // 급식실 서쪽 흰 유리문
 b(M.trim,-87.2,-85.1,H,H+2.7,0,.08);for(const z of[-87.1,-86.1])b(M.glass,z,z+.9,H+.12,H+2.05,.08,.11);b(M.glass,-87.1,-85.2,H+2.15,H+2.6,.08,.11);b(M.granite,-87.8,-84.5,H,H+.13,0,1)});
b(M.brickR,-13.6,-1.4,H,H+3.6,-100.2,-82.4);b(M.brickR,-14,-1.4,H,H+3.7,-82.5,-82.2);b(M.brickR,-14,-1.4,H,H+3.7,-100.4,-100.1);b(M.gray,-13.9,-1.5,H+3.6,H+3.66,-100.2,-82.4);for(const[x,z]of[[-11,-97],[-8,-90],[-11,-86]])b(M.gwhite,x,x+1.6,H+3.6,H+4.5,z,z+1.2);
{b(M.gwhite,-44.2,-34.6,H,H+2.9,-106.6,-98.4);bank([[-44.6,H+5.4,-107],[-34.2,H+5.4,-107]],[[-44.6,H+2.9,-97.8],[-34.2,H+2.9,-97.8]],M.blueroof);b(M.gwhite,-44.2,-34.6,H+2.9,H+4.6,-106.6,-106.4);for(const x of[-42.8,-37.4])b(M.pale,x,x+2.4,H,H+2.3,-98.38,-98.32);
 for(const x of[-33.6,-28.6])for(const z of[-103,-99.6,-96.4])b(M.pipe,x-.09,x+.09,H,H+3.4,z-.09,z+.09);for(const s of[-1,1]){const z=[-103.6,-95.8];if(s>0)z.reverse();bank(z.map(z=>[-31.1,H+4.8,z]),z.map(z=>[-31.1+s*3.1,H+3.4,z]),M.blueroof)}b(M.wst,-32.6,-29.6,H,H+2.2,-102.6,-99.8);for(const z of[-97])for(let x=-33.5;x<-28.6;x+=.4)rod(M.greenp,.02,V(x,H,z),V(x,H+1.5,z));
 b(M.gwhite,-27.8,-24.8,H,H+2.1,-103,-99.6);poly([[-1.9,0],[0,.9],[1.9,0]],3.8,M.cap,-26.3,H+2.1,-103.2);
 const N=[[-1.6,-104],[-16,-106.4],[-30,-108.6],[-47,-109.6]];bank(poly3(N,H+2.2),poly3(N,H-.1),M.pat);const N2=N.map(([x,z])=>[x,z-7]);bank(poly3(N,H+2.2),poly3(N2,H+4.9),M.lawn);bank(poly3(N2,H+4.9),poly3(N2.map(([x])=>[x,-165]),H+4.9),M.lawn);nets(poly3(N2,H+4.9));bank([[-47,H-.05,-104],[-47,H+2.2,-109.6],[-47,H+4.9,-116.6],[-47,H+4.9,-165]],[[-66,.5,-104],[-70,.5,-109.6],[-74,.5,-116.6],[-74,.5,-165]],M.lawn)}
M.straw=std('#b79a5c',.9);
// 뒷길에서 전기시설 앞 윗마당으로 오르는 언덕
{const zz=[-75.5,-79,-83,-86.4,-89.5,-97],yy=[C+1.13,C+1.2,C+1.62,C+2.25,H+.016,H+.016],xe=[-36.4,-37.2,-37.2,-37,-36.4,-36.4];for(let i=0;i<5;i++){const n=4;for(let k=0;k<n;k++){const f=j=>-46.5+(xe[j]+46.5),X=(j,t)=>-46.5+(xe[j]+46.5)*t;bank([[X(i+1,k/n),yy[i+1],zz[i+1]],[X(i+1,(k+1)/n),yy[i+1],zz[i+1]]],[[X(i,k/n),yy[i],zz[i]],[X(i,(k+1)/n),yy[i],zz[i]]],M.road)}}
 bank([[-37.4,H+.015,-97],[-30.4,H+.015,-97]],[[-37.4,H+.015,-90.4],[-30.4,H+.015,-90.4]],M.road);bank([[-37.4,H+.04,-90.9],[-30.6,H+.18,-90.5]],[[-37.6,C+2.1,-87],[-30.6,H+.2,-86.5]],M.dry);b(M.block,-46.7,-46.4,C-.2,C+1.1,-91,-75.5)}
// 윗마당 끝 옹벽 난간과 돌 화단
{const y=H+.02,z=-80.6,x0=-31;b(M.block,x0,-9,C-.1,y,z-.35,z);const E=[[-31,-80.6],[-14,-77.35],[-2.1,-77.35]],hi=E.map(([x,z])=>[x,y,z]);bank(hi,[[-31,y,-80.9],[-14,y,-81],[-2.1,y,-81]],M.road);bank(hi,E.map(([x,z])=>[x,C,z]),M.pat);for(let i=0;i<2;i++)petal(V(E[i][0],y,E[i][1]-.1),V(E[i+1][0],y,E[i+1][1]-.1));}{const y=H+.02;
 bank([[-31,H+.15,-80.7],[-31,H+.2,-86.5],[-33,H+.15,-90]],[[-37.4,C+1.2,-79.8],[-38.4,C+1.75,-85],[-37.4,H+.05,-90.6]],M.dry);bank([[-31,H+.15,-80.7],[-31,H+.15,-80.7]],[[-37.4,C+1.2,-79.8],[-31,C+1.1,-79.8]],M.dry);
 for(let i=0;i<22;i++){const t=i/21,x=-37.2+t*5.6;O.position.set(x,C+1.3+R(0,.8)*t,-79.9-R(0,1.6));O.rotation.set(R(0,3),R(0,3),R(0,3));O.scale.setScalar(R(.3,.6));put(new T.IcosahedronGeometry(1,1),M.granite)}
 for(let i=0;i<(phone?25:60);i++){const t=R(0,1),x=-31.4-t*5.6,z=R(-87.5,-80.2),y=H-.15-t*1.15;for(let k=0;k<4;k++)rod(M.straw,.012,V(x,y,z),V(x+R(-.35,.35),y+R(.4,.9),z+R(-.35,.35)))}
 for(const[x,z,r]of[[-34.4,-82.4,1.4],[-33,-84.6,1.6],[-35.6,-85.4,1.3],[-32.4,-87.6,1.2]])blob(mBush,x,H-.1-(-x-31)*.18,z,r,.55,r,150,.36);for(const z of[-79.8])b(M.gran,-38,-32,C+1.1,C+1.35,z,z+.2)}
/* 연못을 둘러싼 나무 */
{const cx=26.1,cz=-44,E=(a,r)=>[cx+Math.cos(a)*r*1.15,cz+Math.sin(a)*r];for(let i=0;i<13;i++){const a=i*.483,[x,z]=E(a,3.9);blob(i%3==1?mBush:mRed,x,C+.55,z,.95,.62,.85,phone?90:260,.3);const[u,w]=E(a+.2,3.15);O.position.set(u,C+.15,w);O.rotation.set(R(0,3),R(0,3),0);O.scale.setScalar(R(.18,.32));put(new T.IcosahedronGeometry(1,1),M.granite)}
 // 향나무
 rod(M.bark,.3,V(21,C,-44.4),V(21.2,C+2.2,-44.3));for(const[a,y,c,r,k]of[[0,3.3,0,2.8,1.4],[1.7,2.9,.6,1.9,1],[-1.8,3,-.4,1.9,1],[.2,4.7,0,2,1.2]])blob(mYew,21.2+a,C+y,-44.3+c,r,k,r,phone?260:620,.42);
 for(const[x,z]of[[28.4,-48.2],[31,-46.4]])twig(V(x,C,z),V(.05,1,0).normalize(),1.1,.08,phone?3:5)}
nets([[-46.4,H,-110],[-46.4,H,-90],[-46.3,C+1.6,-82.6]],1.4);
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
 {const Z=[-34,-38,-43,-48,-53,-58,-63,-68,-73,-77.2],wx2=z=>eX(41,z)-2.95,top=Z.map(z=>[wx2(z),Math.max(C+.35,eY(z)+.06),z]),fl2=z=>z>-56?C+.02:Math.min(C+.61,C+.02+(-56-z)*.06);bank(top,Z.map(z=>[wx2(z),C-.1,z]),M.wst);ribbon(top.map(([x,y,z])=>[x+.12,y+.06,z]),.28,M.gran);bank(top,Z.map(z=>[eX(41,z)-2.1,eY(z)+.06,z]),M.dry);b(M.block,top[0][0]-.05,eX(41,-34)-2,C-.1,top[0][1]+.05,-34.1,-33.85);
  const Q=Z.slice(4);bank(Q.map(z=>[z>-58?31:34.2,fl2(z)+.012,z]),Q.map(z=>[wx2(z),fl2(z)+.012,z]),M.pave);bank([[29.6,C+.622,-69.3],[29.6,C+.622,-77.2]],[[34.4,C+.622,-69.3],[34.4,C+.622,-77.2]],M.pave);ribbon(Z.slice(0,9).map(z=>[wx2(z)-.4,(z>-56?C+.02:fl2(z))+.03,z]),.45,M.gray);
  rail(top.map(([x,y,z])=>[x+.12,y+.08,z]));
  // 뒷동 북동쪽 현관: 주황 차양과 초록 유리문
  at(0,0,-69.25,PI,()=>{const y=C+.95,g=new T.Color('#2f5a50');b(M.brick,-34.4,-33.5,C,C+4.2,0,1.2);b(M.granite,-34.3,-29.9,C,y,0,4.2);b(M.granite,-34.3,-29.9,C,y-.17,4.2,4.6);b(M.dark,-33.5,-29.9,y,y+2.9,0,.04);for(const[a,c]of[[-33.45,-32.2],[-32.1,-31.3],[-31.25,-30.5],[-30.4,-29.95]]){b(M.glass,a,c,y+.08,y+2.2,.06,.1,g);b(M.glass,a,c,y+2.32,y+2.85,.06,.1,g);b(M.steel,c,c+.08,y,y+2.9,.05,.16)}b(M.steel,-33.5,-29.9,y+2.2,y+2.32,.05,.16);b(M.steel,-33.5,-29.9,y,y+.09,.05,.16);b(M.orange,-34.4,-29.8,y+2.95,y+4.2,0,3.6);b(M.pale,-34.3,-29.9,y+2.92,y+2.95,.05,3.5);b(M.rubber,-32.6,-30.6,y,y+.02,1.2,2.6)})}
 const S=[];for(let z=-38.5;z>=-75;z-=4)S.push([eX(41,z)-1.15,eY(z)+.09,z]);ribbon(S,2,M.chk);ribbon(S.map(([x,y,z])=>[x+1.05,y+.03,z]),.2,M.gran,M.gran);b(M.block,eX(41,-37.6)-2.5,eX(41,-37.6)-2,C-.2,C+1.2,-38.6,-37.4);
 for(let i=0;i<S.length-1;i++)for(const t of[0,.35,.7]){const x=S[i][0]-1.8,z=S[i][2]-4*t,y=S[i][1]+(S[i+1][1]-S[i][1])*t;blob(mBush,x,y+.22,z,.65,.42,.75,phone?26:60,.34)}}
// 앞마당 벽돌과 동쪽 길 사이를 턱 없이 잇는다
{const Z=[.9,-2,-5,-8,-11,-14,-17];bank(Z.map(z=>[43,G+.013,z]),Z.map(z=>[eX(41,z)+.25,eY(z)+.006,z]),M.road);b(M.block,42.6,43.1,G-.6,G+.005,-17,.9);bank([[43,G+.013,.9],[eX(41,.9)+.25,eY(.9)+.006,.9]],[[43,0,.9],[eX(41,.9)+.25,0,.9]],M.block)}
/* 동쪽 길: 서쪽·동쪽 가장자리를 이어진 선으로 잡고, 담과 옹벽까지 빈틈 없이 메운다 */
{const Er=[[-156,41.5],[-104,42.2],[-92,43.4],[-80,45.2],[-62,46.8],[-44,47.6],[-28,48.6],[-17,49.9],[4,51],[84,51]],rx=z=>lin(Er,z),Z=[];for(let z=84;z>-156;z-=2)Z.push(z);Z.push(-156);
 const ry=z=>z>82?.02:eY(z),We=Z.map(z=>[eX(41,z)-.03,ry(z),z]),Ea=Z.map(z=>[rx(z),ry(z),z]),low=A=>A.map(([x,y,z])=>[x,Math.min(y-.05,-.2),z]);bank(We,Ea,M.road);bank(We,low(We),M.block);bank(Ea,low(Ea),M.block);
 // 벽돌담 아래까지: 연석과 좁은 흙길
 const bw=z=>51.95-Math.max(0,z-86)*.12,A=Ea.filter(p=>p[2]>=-17);ribbon(A.map(([x,y,z])=>[x+.08,y+.1,z]),.18,M.gran,M.gran);bank(A.map(([x,y,z])=>[x+.1,y+.05,z]),A.map(([x,y,z])=>[bw(z),y+.05,z]),M.dry);bank(A.map(([,y,z])=>[bw(z),y+.05,z]),A.map(([,y,z])=>[bw(z)+3,Math.min(y-.1,.02+Math.max(0,y-.4)*.8),z]),M.lawn);
 // 분리수거장 들어가는 곳
 const G2=Ea.filter(p=>p[2]<=-16&&p[2]>=-30);bank(G2,G2.map(([x,y,z])=>[53.4,y+(G+.62-y)*.35,z+.7]),M.road);
 // 체육관 옹벽 아래 배수로
 const wl=z=>lin([[-73,46.6],[-56,47.2],[-42,48.4],[-29.5,49.4]],z),Q=Ea.filter(p=>p[2]<=-30&&p[2]>=-56);bank(Q.map(([x,y,z])=>[x-.02,y+.012,z]),Q.map(([x,y,z])=>[Math.max(x,wl(z))+.05,y+.012,z]),M.gran);
 // 길이 체육관 마당보다 높아지는 구간은 풀비탈로 내려간다
 const top=eY(-80)+.6,S=Ea.filter(p=>p[2]<=-64&&p[2]>=-81),In=Ea.filter(p=>p[2]<=-56&&p[2]>=-64),dn=A=>A.map(([x,y,z])=>[x+4.6,(z<-73?GY+(top-GY)*Math.min(1,(-73-z)/7):GY)+.03,z]);bank(S,dn(S),M.lawn);bank(In,dn(In),M.road)}
REG='m';
TAG='';
function flush(to){for(const{geo,mat,m,c,reg}of batches.values()){const im=new T.InstancedMesh(geo,mat,m.length);m.forEach((q,i)=>{im.setMatrixAt(i,q);if(c[i])im.setColorAt(i,c[i])});im.castShadow=!NOSHADOW.has(mat);im.receiveShadow=true;im.frustumCulled=false;im.userData.reg=reg;to.add(im)}batches.clear()}
flush(scene);

for(const o of[...scene.children])if(o.userData.reg)place(o,o.userData.reg);
/* ---------- 층별 교실 배치 ---------- */
const base={main:f=>fl(f-1),b2:f=>g2(f-1),b3:f=>f3(f-1),gym:f=>f==1?GY+.4:GY+4.4,hs:f=>f==1?H+.3:H+4.1},maxF={main:4,b2:3,b3:3,gym:2,hs:2};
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
busstop:{raw:1,p:[-19.4,1.6,124.6],t:[-9.4,2.4,123.9],f:74.3},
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
const GM=new Set([M.pave,M.road,M.road2,M.chk,M.block,M.ground,M.zig,M.stair,M.stand,M.granite,M.gran,M.lawn,M.soil,M.dry,M.gray]),GND=scene.children.filter(o=>GM.has(o.userData.src||o.material?.userData.src||o.material)),gray=new T.Raycaster,DOWN=V(0,-1,0);
const ground=(x,y,z)=>{gray.set(V(x,y,z),DOWN);for(const h of gray.intersectObjects(GND,false))if(!h.face||Math.abs(h.face.normal.y)>.45)return h.point.y;return 0};
const look=()=>ctl.target.clone().sub(cam.position).normalize(),alt=()=>cam.position.y-ground(cam.position.x,cam.position.y+.2,cam.position.z),eye=()=>!curF&&alt()<3.6;
// 화면은 그대로 두고 회전 중심만 옮긴다
const anchor=()=>{const L=look(),e=eye(),d=ctl.target.distanceTo(cam.position),h=Math.max(6,alt()),k=e?.5:d<h*.6?h:d;ctl.target.copy(cam.position).addScaledVector(L,k);ctl.panSpeed=e?18:1;ctl.rotateSpeed=e?.34:.65;ctl.enableZoom=!e;return e};
const held=new Set,KEY={KeyW:'f',ArrowUp:'f',KeyS:'b',ArrowDown:'b',KeyA:'l',KeyD:'r',ArrowLeft:'tl',ArrowRight:'tr',KeyE:'u',PageUp:'u',KeyQ:'d',PageDown:'d'};let fast=1,gy=null;
const free=()=>{simOff();go=null;compare(false);mark('');$('#tip').hidden=true;if(!$('#home').hidden)sheet()};
// 걷다가 벽에 닿으면 벽을 따라 미끄러진다
const wallM=new Set([M.brick,M.brickR,M.cream,M.gwhite,M.wallp,M.metal,M.gyel,M.gbrick]),WALLS=scene.children.filter(o=>wallM.has(o.userData.src||o.material?.userData.src||o.material)),wray=new T.Raycaster;
const bump=(o,m)=>{const l=Math.hypot(m.x,m.z);if(l<1e-4)return;wray.set(V(o.x,o.y-.5,o.z),V(m.x/l,0,m.z/l));wray.far=l+.6;const h=wray.intersectObjects(WALLS,false)[0];if(!h)return;const n=h.face.normal.clone().transformDirection(h.object.matrixWorld).setY(0).normalize(),s=m.x*n.x+m.z*n.z;if(s<0){m.x-=n.x*s;m.z-=n.z*s}};
function step(dt,keys=held){const e=anchor(),a=alt(),v=(e?5.5:Math.max(7,a*.9))*fast*dt,L=look(),f=V(L.x,0,L.z);if(f.lengthSq()<1e-4)f.set(0,0,-1).applyQuaternion(cam.quaternion).setY(0);f.normalize();const s=V(-f.z,0,f.x),m=V(),n=k=>keys.has(k)?1:0;
 m.addScaledVector(f,n('f')-n('b')).addScaledVector(s,n('r')-n('l'));if(m.lengthSq())m.normalize().multiplyScalar(v);const up=(n('u')-n('d'))*Math.max(4,a*.8)*dt*fast;m.y=up;
 const p=cam.position,o=p.clone();if(e)bump(p,m);p.add(m);p.x=Math.min(260,Math.max(-260,p.x));p.z=Math.min(300,Math.max(-240,p.z));p.y=Math.min(330,p.y);
 // 걷는 동안에는 계단과 언덕을 따라 오르내린다
 const g=ground(p.x,p.y+(e?.15:1),p.z);if(e&&!up)p.y+=(g+1.6-p.y)*Math.min(1,dt*9);if(p.y<g+1.2)p.y=g+1.2;
 ctl.target.add(p.clone().sub(o));const t=(n('tl')-n('tr'))*1.5*dt;if(t){const[a1,b1]=e?[ctl.target,p]:[p,ctl.target];a1.sub(b1).applyAxisAngle(V(0,1,0),t).add(b1)}draw()}
addEventListener('keydown',e=>{if(tour||/^(INPUT|BUTTON)$/.test(e.target.tagName)&&e.code.startsWith('Arrow')&&e.target.id==='s'||e.target.id==='find'||e.ctrlKey||e.metaKey||e.altKey)return;fast=e.shiftKey?2.5:1;const k=KEY[e.code];if(k){e.preventDefault();if(!held.size)free();held.add(k)}});
addEventListener('keyup',e=>{fast=e.shiftKey?2.5:1;held.delete(KEY[e.code])});addEventListener('blur',()=>held.clear());
document.querySelectorAll('[data-m]').forEach(e=>{const k=e.dataset.m,off2=()=>held.delete(k);e.addEventListener('pointerdown',v=>{v.preventDefault();e.setPointerCapture(v.pointerId);free();held.add(k)});for(const n of['pointerup','pointercancel','lostpointercapture'])e.addEventListener(n,off2);e.addEventListener('contextmenu',v=>v.preventDefault());e.addEventListener('click',v=>{if(!v.detail){free();for(let i=0;i<10;i++)step(.04,new Set([k]))}})});
ren.domElement.addEventListener('wheel',e=>{free();if(!anchor())return;e.preventDefault();e.stopImmediatePropagation();const s=new Set([e.deltaY<0?'f':'b']);for(let i=0;i<4;i++)step(.09,s)},{passive:false,capture:true});
let fov=75.9,go=null,dirty=2,cur='all';function draw(){dirty=2}
ren.shadowMap.autoUpdate=false;const off=sun.position.clone().sub(sun.target.position),lit=V(1e9);let litWide=false;
const lens=()=>{const a=innerWidth/innerHeight,t=Math.tan(fov*PI/360);cam.aspect=a;cam.fov=a>16/9?Math.atan(t*16/9/a)*360/PI:fov;cam.updateProjectionMatrix()};
const compare=on=>{for(const s of['#photo','#s','#bar'])$(s).hidden=!on;$('#cmp').setAttribute('aria-pressed',on)};
const mark=v=>{document.querySelectorAll('[data-v]').forEach(e=>e.setAttribute('aria-pressed',e.dataset.v===v));$('#cmp').hidden=!(v&&VIEW[v].img)};
function view(v,now){const q=VIEW[v];cur=v;if(curF)setFloor(0);compare(false);mark(v);if(q.img)$('#photo').src=q.img;fly(q,now)}
const gentle=matchMedia('(prefers-reduced-motion:reduce)');
function fly(q,now){go={k:now?1:0,s:q.s||1.1,hop:q.s||gentle.matches?0:1,p0:cam.position.clone(),t0:ctl.target.clone(),f0:fov,p:V(...q.p),t:V(...q.t),f:q.f};draw()}
document.querySelectorAll('[data-v]').forEach(e=>e.onclick=()=>{view(e.dataset.v);$('#tip').hidden=false;if(e.dataset.v=='all'||innerWidth<=700)sheet()});
$('#cmp').onclick=()=>{const on=$('#photo').hidden;if(on)view(cur,true);compare(on)};
$('#s').oninput=e=>document.body.style.setProperty('--p',e.target.value+'%');
// 층 버튼과 교실 목록
document.querySelectorAll('[data-f]').forEach(e=>e.onclick=()=>{const f=+e.dataset.f;compare(false);if(!f)return view('all');if(moodNow!='day')mood('day');setFloor(f);mark('');const tall=innerWidth<innerHeight;fly(tall?{p:[-4,146,20],t:[-4,G+f*2,-50],f:62}:{p:[14,100,10],t:[14,G+f*2,-51],f:46})});
const list=$('#list'),find=$('#find'),dlg=$('#rooms');
function show(){const q=find.value.trim().replace(/\s/g,'');list.textContent='';let n=0;for(const k in BN2)for(let f=1;f<=maxF[k];f++){const rs=RD.rooms.filter(r=>r.b==k&&r.f==f&&!r.hidden&&(q?(r.name+BN2[k]).replace(/\s/g,'').includes(q):!/^홀$|계단|엘리베이터/.test(r.name)));if(!rs.length)continue;const h=document.createElement('h3');h.textContent=`${BN2[k]} ${f}층`;const d=document.createElement('div');d.className='g3';for(const r of rs){n++;const e=document.createElement('button');e.textContent=r.name;e.onclick=()=>{if(innerWidth<=700)sheet();compare(false);if(moodNow!='day')mood('day');goRoom(r)};d.append(e)}list.append(h,d)}if(!n){const p=document.createElement('p');p.textContent='찾는 교실이 없어요. 이름을 짧게 넣어 보세요.';list.append(p)}}
// 왼쪽(휴대폰은 아래) 창은 한 번에 하나만 연다
const sheet=id=>{for(const s of['home','places','rooms','guide'])$('#'+s).hidden=s!==id;document.querySelectorAll('[aria-controls]').forEach(e=>e.setAttribute('aria-expanded',e.getAttribute('aria-controls')===id));document.body.classList.toggle('rooms',id=='rooms')};
find.oninput=show;const toggle=o=>{sheet(o?'rooms':null);if(o){show();if(innerWidth>700)find.focus()}};$('#open').onclick=()=>toggle(dlg.hidden);
$('#placebtn').onclick=()=>{const o=$('#places').hidden;sheet(o?'places':null);if(o)$('#mainrooms').replaceChildren(...RD.rooms.filter(r=>!r.hidden&&!/^\d-\d+$|화장실|계단|^홀$|엘리베이터|준비실|휴게실|탈의실|실장실/.test(r.name)).map(r=>{const e=document.createElement('button');e.textContent=r.name;e.onclick=()=>{if(innerWidth<=700)sheet();compare(false);if(moodNow!='day')mood('day');goRoom(r)};return e}))};$('#brand').onclick=()=>sheet($('#home').hidden?'home':null);
document.querySelectorAll('[data-go]').forEach(e=>e.onclick=()=>$('#'+e.dataset.go).click());document.querySelectorAll('[data-close]').forEach(e=>e.onclick=()=>{const b=document.querySelector(`[aria-controls=${e.closest('.sheet').id}]`);sheet();b.focus()});
addEventListener('keydown',e=>{const s=document.querySelector('.sheet:not([hidden])');if(e.key=='Escape'&&s)s.querySelector('[data-close]').click()});
// 누르기: 층 보기에서는 교실 이름, 밖에서는 그 자리로 걸어가기(건물을 누르면 가까이 가기)
const spot=mesh(new T.RingGeometry(.42,.6,40).rotateX(-PI/2),new T.MeshBasicMaterial({color:'#ffd23f',transparent:true,opacity:.95,depthWrite:false,side:T.DoubleSide,toneMapped:false}),0,0,0);spot.castShadow=spot.receiveShadow=spot.visible=false;
const seen=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true};
function goTo(ray){const near=eye(),h=ray.intersectObjects(scene.children,true).find(h=>h.object!==spot&&h.object!==sky&&!h.object.isSprite&&!h.object.isPoints&&seen(h.object));if(!h||Math.hypot(h.point.x,h.point.z)>230)return;
 const P=h.point,L=look(),flat=(!h.face||Math.abs(h.face.normal.y)>.45)&&P.y-ground(P.x,P.y+.3,P.z)<.5,out=P.x<-95||P.x>105||P.z<-125||P.z>185;free();
 if(near||flat&&!out){const D=P.clone().sub(cam.position).setY(0),l=D.length();D.normalize();if(!flat)P.addScaledVector(D,-Math.min(2.5,l));if(near&&l>45)P.copy(cam.position).addScaledVector(D,45);
  const y=ground(P.x,(near&&!flat?cam.position.y:P.y)+.6,P.z);if(!near)L.setY(0).normalize();spot.position.set(P.x,y+.05,P.z);spot.visible=true;fly({p:[P.x,y+1.6,P.z],t:[P.x+L.x*25,y+1.6+L.y*25,P.z+L.z*25],f:near?fov:72,s:near?Math.min(2.2,Math.max(.7,l/11)):2})}
 else{const d=cam.position.distanceTo(P),n=Math.max(26,d*.5),C=P.clone().addScaledVector(L,-n);C.y=Math.max(C.y,ground(C.x,200,C.z)+8);fly({p:C.toArray(),t:P.toArray(),f:fov,s:1.3})}}
{const ray=new T.Raycaster,m=new T.Vector2;let sx,sy,st,fingers=0;ren.domElement.addEventListener('pointerdown',e=>{sx=e.clientX;sy=e.clientY;st=e.timeStamp;fingers=e.isPrimary?1:2});ren.domElement.addEventListener('pointerup',e=>{if(e.button||fingers>1||e.timeStamp-st>450||Math.hypot(e.clientX-sx,e.clientY-sy)>8||sim||tour)return;m.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);ray.setFromCamera(m,cam);if(!curF)return goTo(ray);const h=ray.intersectObjects(pick.filter(p=>p.userData.f==curF))[0];if(h)goRoom(h.object.userData)})}
ctl.addEventListener('start',()=>{free();anchor()});ctl.addEventListener('change',draw);
const size=()=>{ren.setSize(innerWidth,innerHeight);lens();draw()};addEventListener('resize',size);
let last=0,px,py,pz;
ren.setAnimationLoop(t=>{const gap=t-last,dt=Math.min(.12,gap/1000);last=t;
 if(go){go.k=Math.min(1,go.k+dt/go.s);const e=go.k*go.k*(3-2*go.k);cam.position.lerpVectors(go.p0,go.p,e);cam.position.y+=go.hop*Math.sin(PI*e)*Math.min(18,go.p0.distanceTo(go.p)*.25);ctl.target.lerpVectors(go.t0,go.t,e);fov=go.f0+(go.f-go.f0)*e;lens();if(go.k===1){go=null;spot.visible=false}draw()}else spot.visible=false;
 simTick(dt);showTick(dt);if(held.size)step(dt);ctl.update();
 const p=cam.position;if(!go&&p.y<14&&(p.x!==px||p.y!==py||p.z!==pz)){const g=ground(p.x,p.y+1.5,p.z);if(p.y<g+.35){const d=g+.35-p.y;p.y+=d;ctl.target.y+=d}px=p.x;py=p.y;pz=p.z}
 const nr=Math.min(2,Math.max(.1,p.y/50));if(Math.abs(nr-cam.near)>.02){cam.near=nr;cam.updateProjectionMatrix()}   // 멀리서 볼 때 바닥이 겹쳐 깜빡이지 않게
 if(dirty>0){dirty--;if(rested){rested=false;frames=slow=0}else if(++frames>5){slow+=Math.min(gap,500);if(frames>=30){if(slow/25>45&&quick>1)quick=Math.max(1,quick*.8);frames=slow=0}}ratio(Math.min(quick,fine()));sky.position.copy(p);
  const f=ctl.target.clone().lerp(p,.25);f.y=4;if(tour)f.copy(tour.s.c);const wide=p.y>45||!!tour;if(!go&&(f.distanceTo(lit)>10||wide!==litWide)){litWide=wide;const q=sun.shadow.camera,k=wide?1.75:1;q.left=-62*k;q.right=62*k;q.top=55*k;q.bottom=-55*k;q.updateProjectionMatrix();lit.copy(f);sun.target.position.copy(f);sun.position.copy(f).add(off);sun.target.updateMatrixWorld();ren.shadowMap.needsUpdate=true}
  ren.render(scene,cam)}else if(!rested){rested=true;if(ren.getPixelRatio()<fine()-.01){ratio(fine());ren.render(scene,cam)}}});
size();view('all',true);tick();setInterval(tick,20000);$('#load').remove();sheet('home');
window.__cam=()=>[...cam.position.toArray(),...look().toArray()].map(v=>+v.toFixed(2));window.__info=()=>({calls:ren.info.render.calls,tris:ren.info.render.triangles});
window.__view=v=>{sheet();if(v.startsWith('c:')){const a=v.slice(2).split(',').map(Number);VIEW.c={raw:1,p:a.slice(0,3),t:a.slice(3,6),f:a[6]};v='c'}if(v=='top'){VIEW.top={raw:1,p:[6,224,8.5],t:[6,0,8.4],f:57};v='top'}if(v[0]=='f'){document.querySelector(`[data-f="${v[1]}"]`).click()}else if(v.startsWith('room:'))goRoom(RD.rooms.find(r=>r.name==v.slice(5)));else return view(v,true);if(go)go.k=.999};
const wheel=new T.CylinderGeometry(.33,.33,.2,24);wheel.rotateX(Math.PI/2);const hub=new T.CylinderGeometry(.2,.2,.21,16);hub.rotateX(Math.PI/2);
function car(x,color,suv,flip){const g=new T.Group,h=suv?.18:0,ex=(p,d,m,z,bev=.07)=>{const s=new T.Shape;p.forEach((q,i)=>s[i?(q.length>2?'quadraticCurveTo':'lineTo'):'moveTo'](...q));const e=new T.ExtrudeGeometry(s,{depth:d,bevelSize:bev,bevelThickness:bev,bevelSegments:3,curveSegments:8});const o=new T.Mesh(e,m);o.position.z=z;o.castShadow=o.receiveShadow=true;g.add(o)};
 const paint=new T.MeshPhysicalMaterial({color,roughness:.35,metalness:.3,clearcoat:1,clearcoatRoughness:.06}),gl=std('#11181d',.05,.6);
 ex([[-2.2,.35],[-2.28,.72],[-2.1,.92+h],[-1.3,.98+h],[1.1,.98+h],[1.75,.88+h,2.12,.75+h],[2.25,.62],[2.2,.32]],1.6,paint,-.8);
 ex([[-1.95+h,.98+h],[-1.45,1.4+h,-1,1.44+h],[0,1.47+h],[.45,1.44+h,1.25,.98+h]],1.3,gl,-.65,.05);ex([[-1.3,1.45+h],[-.9,1.48+h],[0,1.5+h],[.3,1.47+h],[.3,1.42+h],[-1.3,1.4+h]],1.24,paint,-.62,.04);
 for(const X of[-1.35,1.4])for(const zz of[-.8,.8]){for(const[q,m]of[[wheel,M.rubber],[hub,M.alu]]){const o=new T.Mesh(q,m);o.position.set(X,.33,zz);g.add(o)}}
 for(const zz of[-.6,.6]){const a=new T.Mesh(BOX,M.lamp);a.scale.set(.06,.13,.34);a.position.set(2.2,.72+h*.5,zz);g.add(a);const r=new T.Mesh(BOX,M.red);r.scale.set(.06,.14,.34);r.position.set(-2.3,.8+h*.5,zz);g.add(r)}
 return g}
/* ---------- 차량·주차 안내: 모든 장면이 시각 t의 함수라서 앞뒤로 자유롭게 넘길 수 있다 ---------- */
const basic=(c,o={})=>new T.MeshBasicMaterial({color:c,toneMapped:false,...o}),SG=new T.Group;SG.visible=false;scene.add(SG);
// 길: 지나는 점들을 잇고 1m마다 땅 높이를 잰다
function track(pts){const c=new T.CatmullRomCurve3(pts.map(([x,z])=>V(x,0,z)),false,'centripetal');c.arcLengthDivisions=1500;const L=c.getLength(),n=Math.ceil(L),P=[...Array(n+1)].map((_,i)=>c.getPointAt(i/n));let y=null;for(const p of P){y=p.y=ground(p.x,y===null?7.5:y+1.6,p.z)}const raw=P.map(p=>p.y);
 const Y=P.map((_,i)=>{let s=0,k=0;for(let j=Math.max(0,i-2);j<=Math.min(n,i+2);j++){s+=P[j].y;k++}return s/k});P.forEach((p,i)=>p.y=Y[i]);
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
// 모형 자동차 두 대
const cars=[['#f0842a',1,'1번 차','#c25a0a'],['#2f80d8',0,'2번 차','#1a5fae']].map(([c,suv,name,bg])=>{const g=new T.Group,m=car(0,c,suv);m.traverse(o=>{o.castShadow=o.receiveShadow=false});g.add(m,shade(3,6));g.rotation.order='YXZ';g.userData.tag=null;const w=m.children.filter(o=>o.geometry===wheel||o.geometry===hub),amb=basic('#ffab1a'),dimm=basic('#ff3524'),lamps=[-1,1].map(s=>{const q=new T.Group;for(const x of[2.24,-2.36]){const b2=new T.Mesh(BOX,amb);b2.scale.set(.1,.2,.32);b2.position.set(x,.88,s*.78);q.add(b2)}m.add(q);return q}),br=new T.Mesh(BOX,dimm);br.scale.set(.08,.1,1.1);br.position.set(-2.37,1.12,0);m.add(br);const b=board(name,bg,.95);b.position.y=3;g.add(b);g.userData.tag=b;SG.add(g);return{g,m,w,lamps,br}});
// 사람
const people=[['#ffd23f','#2f4a7a',1],['#ef5b5b','#39424e',1],['#7ed0ff','#2f4a7a',1],['#a5dd6b','#39424e',1],['#ff9f43','#2f4a7a',1],['#c79bff','#39424e',1],['#ffffff','#2f4a7a',1]].map(([top,pants])=>{const g=new T.Group,add=(geo,c,x,y,z)=>{const m=new T.Mesh(geo,std(c,.8));m.position.set(x,y,z);g.add(m);return m},leg=new T.CapsuleGeometry(.085,.5,4,8);leg.translate(0,-.34,0);const arm=new T.CapsuleGeometry(.06,.42,4,8);arm.translate(0,-.25,0);
 add(new T.CapsuleGeometry(.2,.38,6,12),top,0,1.12,0);add(new T.SphereGeometry(.185,18,14),'#f2c39c',0,1.66,0);const hair=add(new T.SphereGeometry(.2,18,12,0,PI*2,0,PI*.55),'#2a211d',-.02,1.69,0);hair.rotation.z=.25;const bag=add(new T.BoxGeometry(.2,.42,.34),'#8a3f7a',-.27,1.16,0),L=[-.1,.1].map(z=>add(leg,pants,0,.82,z)),A=[-.27,.27].map(z=>add(arm,top,0,1.36,z));g.add(shade(1.1,1.1));g.scale.setScalar(1.12);SG.add(g);return{g,L,A,bag}});
// 차단기 봉: 평소에는 내려와 있고 안내 중에 올라간다
// 승하차 구역과 지나가는 차로 사이의 큰 안전 고깔
{const O=[1,.33,.05],Wt=[.95,.95,.93],K=[.08,.08,.09],pr=[[.36,0,K],[.36,.07,K],[.27,.07,K],[.27,.07,O],[.2,.36,O],[.2,.36,Wt],[.155,.55,Wt],[.155,.55,O],[.11,.74,O],[.11,.74,Wt],[.08,.87,Wt],[.08,.87,O],[.045,1.02,O],[0,1.02,O]],g=new T.LatheGeometry(pr.map(p=>new T.Vector2(p[0],p[1])),20);
 g.setAttribute('color',new T.Float32BufferAttribute(Array.from({length:21},()=>pr.flatMap(p=>p[2])).flat(),3));
 const at=[[1,100.8],[-2.6,100.8],[-6.2,100.9],[-9.8,101.4],[-14.1,105],[-14.5,108],[-14.4,110.8]],m=new T.InstancedMesh(g,std(0xffffff,.55,0,{vertexColors:true}),at.length),q=new T.Matrix4;at.forEach(([x,z],i)=>m.setMatrixAt(i,q.makeTranslation(x,ground(x,9,z),z)));m.castShadow=m.receiveShadow=true;scene.add(m)}
const barArm=(()=>{const o=new T.Group,arm=new T.Group,add=(g,m,x,y,z,ry=0)=>{const k=new T.Mesh(g,m);k.position.set(x,y,z);k.rotation.y=ry;arm.add(k);return k};add(BOX,std('#f2f2ee',.5),2.15,0,0).scale.set(4.4,.11,.09);for(let i=0;i<4;i++)add(BOX,std('#d8402e',.5),.75+i*1.05,0,0).scale.set(.5,.115,.095);const t=tex(canvas(1184,102,paintText('천천히 서행하세요','#ffd51f','#b3221c',.72)));for(const s of[1,-1])add(new T.PlaneGeometry(3.7,.32),new T.MeshStandardMaterial({map:t,roughness:.6}),2.25,-.24,s*.05,s>0?0:PI);o.add(arm);o.position.set(33.45,1.18,95.15);o.rotation.y=Math.atan2(-4.15,-.75);scene.add(o);return arm})();
// 등교 시간에 닫히는 서쪽 교문
const westGate=(()=>{const o=new T.Group,m=std('#aeb6bd',.35,.6),r1=(p,q2,r)=>{const d=q2.clone().sub(p),k=new T.Mesh(CYL,m);k.position.copy(p).addScaledVector(d,.5);k.scale.set(r,d.length(),r);k.quaternion.setFromUnitVectors(UP,d.normalize());o.add(k)},A=V(-30.5,.04,120.4),B=V(-21.9,.04,117.7),n=9,P=(i,y)=>A.clone().lerp(B,i/n).add(V(0,y,0));for(let i=0;i<=n;i++){r1(P(i,0),P(i,1.45),.04);if(i<n){r1(P(i,.2),P(i+1,1.35),.025);r1(P(i,1.35),P(i+1,.2),.025)}}r1(P(0,1.4),P(n,1.4),.035);SG.add(o);return o})();
/* 길 좌표 (m) */
const R2=(x,d)=>{const p=rp(x,d);return[p[0],p[2]]},INg=[R2(-66,2.3),R2(-46,2.3),R2(-28,2.3),R2(-18,3.6),R2(-8,5.4),R2(4,5.6),R2(16,5.6)],INj=[R2(104,6.6),R2(88,6.6),R2(76,6.7),R2(62,9.2),R2(48,9.35)],
 RAMP={g:[R2(23.2,5.7),R2(26,6),R2(28.8,7.2),R2(30,9.4),[26.9,112.5],[24.8,109.6]],j:[R2(38,9.6),[29.4,112.9],[25.3,109.6]]},TOP=[[21.5,107.6],[17.5,107.4],[13,108.2]],
 ZONE=[[10,106.6],[8.2,103.2],[5.8,100.2],[2.4,98.8],[-3,98.6],[-8.5,99],[-13,99.9],[-16.2,102.6],[-17.1,106.6],[-16.7,110.4],[-14.9,113.4],[-14.3,115.6]],
 OUT={g:[[-14.6,121],[-15.3,128.5],[-17.8,135.8],[-21.4,141.2],R2(-27.5,6.35),R2(-38,6.35),R2(-54,6.35),R2(-84,6.35)],j:[[-14,121],[-12.8,127.4],[-9.6,132.8],R2(-3,2.6),R2(6,1.85),R2(20,1.75),R2(44,2.2),R2(90,2.3)]},
 DOOR=[[-2.4,-8.2],[-2.6,-10.6]],EASTIN=[[7,-7.2],[.6,-6.7],...DOOR],WESTIN=[[-20,-7.6],[-14,-7.3],[-9.4,-6.5],[-5.2,-6.2],...DOOR],
 WAYS={side:[[-3,95.2],[6,94.8],[14,94.2],[24,94],[31,93.95],[36,93.6],[40,91.9],[43.4,89.6],[45.4,87],[45.3,83],[45.1,60],[45.1,30],[45,10],[44.6,2],[42.4,-3.4],[36,-6.8],[20,-7.8],...EASTIN],
  corner:[[-3,95.2],[6,94.8],[14,94.2],[24,94],[31,93.95],[36,93.4],[39.4,91.7],[41.6,89.4],[42,86.2],[41.5,81],[41.5,60],[41.5,30],[41,12],[39.6,6.6],[34.4,5.4],[31.4,5],[31.3,.4],[29.4,-4.6],[20,-7.4],...EASTIN],
  gap:[[-18.5,106.6],[-19.9,105.4],[-20.7,101.6],[-21.1,98],[-22.2,94.4],[-24.4,91.4],[-25.2,89.4],[-27.4,87.2],[-33,85.6],[-37,83],[-37.9,77],[-37.9,40],[-37.7,20],[-36.4,10],[-33.6,6.4],[-33.3,5],[-33.3,.3],[-30.6,-5],...WESTIN]},
 WLo=offL(WL,-1.2)[3][0]>WL[3][0]?offL(WL,-1.2):offL(WL,1.2),WUP=WLo.slice(0,9).map(p=>[p[0],p[2]]);
{const c=offL(WL,1.4),E=c[3][0]>WL[3][0]?c:offL(WL,-1.4);WAYS.west=[[-18.5,106.6],[-20.2,106],[-23.4,106.1],[-27.6,105.6],[-30.2,103.6],[-32,102.3],[-34.6,101],...E.slice(3).map(p=>[p[0],p[2]]),[-35.4,-5.8],[-28,-7.6],...WESTIN]}
// 건물로 바로 이어지는 길: 제3관 현관 / 경비실 뒤 계단을 올라 뒷동 / 동쪽 길로 뒷동
const WEND=WAYS.west.findIndex(p=>p[0]==-35.4&&p[1]==-5.8),SEND=WAYS.side.findIndex(p=>p[0]==44.6),CEND=WAYS.corner.findIndex(p=>p[0]==29.4);
WAYS.b3=[...WAYS.west.slice(0,WEND),[-36,-5.6],[-34.6,-8.4],[-34.3,-13.4]];
WAYS.road=[...WAYS.side.slice(0,SEND+1),[45.6,-4],[46,-10],[45.8,-18],[45.4,-25],[44.4,-29.4],[41,-31.8],[36.6,-33.2]];
WAYS.back=[...WAYS.corner.slice(0,CEND),[31.6,-4.4],[34.6,-8.6],[36.4,-13],[36.9,-19.6],[36.8,-24.6],[37.2,-26.6],[39.9,-27.2],[40.4,-29.8],[38.6,-33.2],[37,-38.6],[36.6,-46]];
const EASTGO=[[9.6,107.2],[6.9,105.2],[5.8,101.8],[7.8,98.9],[12,97.9],[21,97.9],[30,97.4],[36,96.2],[41.5,93.8],[46,91],[48.8,87.4],[49.3,82],[49.3,60],[49.3,30],[49.1,8],[48.2,0],[45.4,-5.4],[40.6,-7.6]],WDN=(()=>{const c=offL(WL,1.3),E=c[3][0]<WL[3][0]?c:offL(WL,-1.3);return[E[12],E[11],E[10]].map(p=>[p[0],p[2]])})();
const NAME={g:'기지시',j:'중흥리'},other=k=>k=='g'?'j':'g';
/* 카메라 */
const chase=(o,back=15,up=9,side=0,ahead=5)=>t=>{const{s}=o.at(t),p=o.tr.at(s),d=o.tr.dir(s,9).setY(0).normalize(),r=V(-d.z,0,d.x);return[p.clone().addScaledVector(d,-back).addScaledVector(r,side).add(V(0,up,0)),p.clone().addScaledVector(d,ahead).add(V(0,1,0))]},fixed=(p,q,wide)=>Object.assign(()=>[V(...p),V(...q)],{wide});
// 두 시점 사이를 천천히 앞으로 나아간다
const glide=(a,b,t0,t1,wide)=>Object.assign(t=>{const k=Math.min(1,Math.max(0,(t-t0)/(t1-t0))),e=k*k*(3-2*k);return[V(...a[0]).lerp(V(...b[0]),e),V(...a[1]).lerp(V(...b[1]),e)]},{wide});
/* 장면 만들기 */
function plan(from,goal){const sim={T:0,steps:[],show:[],cars:[],walk:[],blink:[],from,goal},step=(title,text,cam,until)=>{sim.steps.push({t:sim.T,title,text,cam});sim.T=until},vis=(o,a,z)=>{SG.add(o);sim.show.push({o,a,z});return o},put3=(o,x,y,z)=>{o.position.set(x,y,z);return o},left=from=='g';
 const walkers=(paths,t0,first)=>paths.map((p,i)=>{const w=mover(track(p),0);sim.walk.push({w,from:t0+(i%2)*.9});w.go(t0+(i%2)*.9,first+(i%2?-.9:0),1.5,2);return w});
 if(goal!='front')vis(put3(board('등교 시간 닫힘','#d11f1f',1.7),-26.2,3.4,119.2),0,1e9);vis(put3(board('기지시 방향','#4e3933',2.4),...((p)=>[p[0],6.4,p[1]])(R2(-74,4))),0,1e9);vis(put3(board('중흥리 방향','#4e3933',2.4),...((p)=>[p[0],5.4,p[1]])(R2(112,5))),0,1e9);
 // 공통: 송악로에서 오르막으로
 const enter=(A,B,note)=>{const a=A.tr.mark(left?R2(17,5.6):R2(44,9.4)),e=A.go(0,a,9);B.go(.2,a-9.5,9);sim.blink.push([0,left?0:1,e-4,e+7],[1,left?0:1,e-3,e+9]);
  step(`${NAME[from]} 방향에서 와요`,note||(left?'분홍색 유도선이 있는 왼쪽 차로로 미리 들어오세요.':'붉은색 차로를 따라 천천히 오세요. 학교는 오른쪽에 있어요.'),chase(A,17,10,left?3:-3),e);return e};
 const viaBar=(A,B,e,why)=>{const w=left?1.8:0,g=A.tr.mark([28.2,97.5]),d1=A.go(e+w,g,6.5),r=A.when(A.tr.mark([13,108.2])),b1=B.go(e+w+1.9,g-9.5,6.2);
  step(left?'비보호 좌회전으로 들어가요':'우회전으로 들어가요',left?'맞은편에서 오는 차를 먼저 보낸 뒤, 드라이브스루 오르막으로 올라가세요.':'오른쪽 깜빡이를 켜고 드라이브스루 오르막으로 올라가세요.',chase(A,14,9,left?-4:5),r);sim.blink.push([0,1,r-1,r+6],[1,1,r+1,r+8]);
  step('오른쪽으로 돌아 차단기로',why,fixed([6,18,120],[15,0,100]),d1-.6);const up=d1+.7,go1=up+1.9;
  step('차단기가 올라가면 지나가요','차단기 앞에 멈춰 기다리세요. 봉이 끝까지 올라간 다음 천천히 지나가세요.',fixed([17.5,7.2,98.6],[32,1.4,97]),0);return{go1,go2:Math.max(go1+1.8,b1+.4),gate(A2,B2){sim.gate=[up,B2.when(B2.tr.mark([39.5,95]))+.4];const s=A2.when(A2.tr.mark([44,92.2]));sim.steps.at(-1).end=s;sim.T=s}}};
 if(goal=='g'){
  // 나갈 때는 1번 차가 기지시로, 2번 차가 중흥리로 한 대씩 나뉜다(멈춤 위치까지는 같은 길)
  const[tr,tj]=['g','j'].map(k=>track([...(left?INg:INj),...RAMP[from],...TOP,...ZONE,...OUT[k]])),A=mover(tr,11),B=mover(tj,0);sim.cars=[A,B];const e=enter(A,B),w=left?1.8:0,z1=tr.mark([-17.1,107]),z2=tj.mark([-3,98.6]),r=tr.mark([13,108.2]),a1=A.go(e+w,z1,6.5),a2=B.go(e+w+1.9,z2,6.2),tm=A.when(r);
  step(left?'비보호 좌회전으로 들어가요':'우회전으로 들어가요',left?'맞은편에서 오는 차를 먼저 보낸 뒤, 분홍 유도선을 따라 드라이브스루 오르막으로 올라가세요.':'오른쪽 깜빡이를 켜고 드라이브스루 오르막으로 올라가세요. 보행자를 꼭 확인하세요.',fixed([8,50,140],[7,0,115],1.7),tm);const ZC=fixed([-5,41,122.5],[-6,0,108.6],1.8);
  const tD=Math.max(a1,a2)+.8;step('앞차는 파란 구역 끝까지','1번 차는 꺾어진 앞쪽 구역까지, 2번 차는 바로 뒤 구역에 서세요. 앞이 비면 뒤차도 막히지 않아요.',ZC,tD);
  // 내리기
  const near=[[-3.6,97.1],[-3.4,95.9]],K=walkers([WAYS.west,WAYS.gap,[...near,...WAYS.side],[...near,...WAYS.corner]],tD+.3,2.6),
   // 뒤따라가는 세 명: 앞사람과 같은 길로 가다가 건물 앞에서 갈라진다
   N=[WAYS.b3,[...near,...WAYS.road],[...near,...WAYS.back]].map((p,i)=>{const w=mover(track(p),0);sim.walk.push({w,from:tD+1.5});w.go(tD+1.5,[1.1,.9,.2][i],1.5,2);return w});
  step('오른쪽 문으로, 인도에 내려요','차가 완전히 멈춘 다음 내려요. 두 구역 모두 오른쪽이 인도라서 차도를 밟지 않아요.',ZC,tD+3.7);
  // 먼저 차가 한 대씩 빠져나간다. 학생은 인도를 천천히 걷기 시작한다
  const t6=sim.T,X=[-14.3,115.2],x=tr.mark(X),xj=tj.mark(X),far=38,EX=fixed([-11,40,164],[-10,0,129],1.9),sign=(t,x,y,z,c='#0f7a42',h=1.9,a=t9,e=1e9)=>vis(put3(board(t,c,h),x,y,z),a,e),up=(p,h)=>[p[0],h,p[1]];
  const g1=A.go(t6,x,7)+.6;A.go(g1,tr.L-6,9);const tA=A.when(x+far);B.go(t6+1.6,tj.mark([-17.1,107]),6);const g2=B.go(Math.max(tA-1.2,t6+8),xj,6)+.6;B.go(g2,tj.L-6,9);const t9=B.when(xj+far);sim.blink.push([0,1,t6,g1+4],[1,0,tA-1.2,g2+4]);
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
  const lot=(u,v)=>[(-51-11.4*u)*(1-v)+(-65-11.4*u)*v,(5.2+17.4*u)*(1-v)+(-5.4+13.8*u)*v],mk=u=>track([...(left?INg:INj),...RAMP[from],...TOP,...EASTGO,[30,-6.6],[14,-5],[4,-4.4],[-3,-4.6],[-8.4,-5.2],[-14,-7.7],[-22,-8.2],[-31,-7.2],[-36.6,-5],...WDN,[-49.6,23.2],[-52.6,26],[-56.2,25],[-58.8,20.8],lot(.71,.12),lot(u,.36),lot(u,.62),lot(u,.84)]),A=mover(mk(.758),11),B=mover(mk(.646),0);sim.cars=[A,B];
  vis(put3(board('P 신설주차장','#1d5fc0',2.1),-64,8.6,8),0,1e9);
  const e=enter(A,B,'등교 시간에는 신설주차장 쪽 교문이 닫혀 있어요. 어느 방향에서 오든 드라이브스루로 들어오세요.'),G=viaBar(A,B,e,'승하차 구역으로 내려가지 말고, 다 올라와서 오른쪽으로 돌아 차단기 앞에 멈추세요.'),p1=A.go(G.go1,A.tr.L,9.5),p2=B.go(G.go2,B.tr.L,9.2);G.gate(A,B);const at4=z=>A.when(A.tr.mark(z)),u=at4([48.2,0]),v=at4([-31,-7.2]),x=at4(WDN[2]);
  step('동쪽 길로 천천히 올라가요','왼쪽 인도로 학생들이 걸어가요. 인도에 바짝 붙지 말고 천천히 운전하세요.',chase(A,15,9,3),u);sim.blink.push([0,0,u-2.5,u+3],[1,0,u-1,u+5]);
  step('앞동과 스탠드 사이로 지나가요','왼쪽 앞마당으로 들어가 본관 현관 앞을 지나 끝까지 직진하세요. 걸어가는 학생이 많으니 아주 천천히 가세요.',chase(A,15,12,-2,4),v);
  step('서쪽 길로 조금 내려가요','앞마당 끝에서 왼쪽 내리막으로 내려가면 오른쪽에 흰 울타리와 신설주차장이 보여요.',chase(A,14,9,2),x);sim.blink.push([0,1,x-1.5,x+4],[1,1,x+.5,x+7]);
  step('신설주차장 빈 칸에 세워요','흰 울타리가 끝나는 곳에서 오른쪽으로 돌아 들어가 흰 선 안에 반듯하게 세우세요.',fixed([-40,17,34],[-61,1,12]),Math.max(p1,p2)+1.2);
  const t0=sim.parked=sim.T,end=[[-48.2,20.4],[-46.4,16],[-43.2,9],[-41,3],[-39.6,-3],[-34,-7],...WESTIN],K=walkers([[lot(.70,.7),lot(.66,.4),lot(.64,-.06),[-52.4,21.4],...end],[lot(.60,.7),lot(.62,.4),lot(.63,-.06),[-52.4,21.6],...end]],t0,2);K.forEach((w,i)=>w.go(t0+2.6+i*.3,w.tr.L-i*1.4,7.5,3));const m=K[0];vis(trail(m.tr,1.5,m.tr.L,1.3,'#12924f'),t0,1e9);
  step('흰 울타리를 따라 걸어요','주차장에서 나와 흰 울타리 옆 길 가장자리로 올라가요. 차가 다니는 길이니 가운데로 걷지 마세요.',chase(m,10,6.5,3,4),m.when(m.tr.mark([-39.6,-3])));step('앞마당을 지나 본관 현관으로','학교 앞마당에 도착하면 가운데 파란 지붕이 본관 현관이에요. 도착했어요!',fixed([8.5,8.5,1.5],[-5,2.6,-9]),m.when(m.tr.L-.4)+2.5)
 }else{
  const mk=x=>track([...(left?INg:INj),...RAMP[from],...TOP,...EASTGO,[x+7,-8.8],[x+2.2,-8.6],[x,-6.6],[x,-4.3]]),A=mover(mk(18.4),11),B=mover(mk(22.2),0);sim.cars=[A,B];vis(put3(board('P 앞동 주차공간','#1d5fc0',2.1),20,9.4,-6),0,1e9);
  const e=enter(A,B),G=viaBar(A,B,e,'승하차 구역으로 내려가지 말고, 다 올라와서 오른쪽으로 돌아 차단기 앞에 멈추세요.'),f1=A.go(G.go1,A.tr.L,9.5),f2=B.go(G.go2,B.tr.L,9.2);G.gate(A,B);const u=A.when(A.tr.mark([48.2,0]));
  step('동쪽 길로 천천히 올라가요','왼쪽 인도로 학생들이 걸어가요. 인도에 바짝 붙지 말고 천천히 운전하세요.',chase(A,15,9,3),u);sim.blink.push([0,0,u-2.5,u+3],[1,0,u-1,u+5]);
  step('앞마당에 들어와 세워요','스탠드를 지나 왼쪽 앞마당으로 들어가세요. 화단 쪽 주차공간에 나란히 세우면 돼요.',fixed([40,14,7],[23,2.6,-6.5]),Math.max(f1,f2)+1.2);
  const t0=sim.parked=sim.T,K=walkers([[[17.1,-5.2],[17,-7.6],[12,-8],[6,-7],[.6,-6.8],[-2.4,-8.2],[-2.6,-10.6]],[[20.9,-5.2],[20.6,-7.8],[14,-8.2],[6,-7.2],[.6,-7],[-2.3,-8.4],[-2.5,-10.8]]],t0,1.6);K.forEach((w,i)=>w.go(t0+2.2+i*.3,w.tr.L-i*1.2,4.5,2.5));const m=K[0];vis(trail(m.tr,1,m.tr.L,1.3,'#12924f'),t0,1e9);step('본관 현관으로 걸어가요','차에서 내려 건물 쪽으로 걸으면 파란 지붕이 본관 현관이에요. 도착했어요!',fixed([15,9,2.5],[4,2.6,-8.5]),m.when(m.tr.L-.4)+2.5)}
 return sim}
/* 재생 */
let sim=null,playing=false,simT=0,rate=2,auto=true,cam0=null,camK=1,stepNo=-1;
const simOff=()=>{if(sim&&auto){auto=false;$('#follow').setAttribute('aria-pressed',false)}};
function camAt(t){const S=sim.steps,i=Math.max(0,S.findLastIndex(s=>s.t<=t+1e-6)),c=S[i].cam(t);let wide=S[i].cam.wide||1.32;if(i&&t-S[i].t<2){const k=(t-S[i].t)/2,e=k*k*(3-2*k),q=S[i-1].cam(t);c[0]=q[0].lerp(c[0],e);c[1]=q[1].lerp(c[1],e);const w0=S[i-1].cam.wide||1.32;wide=w0+(wide-w0)*e}if(innerWidth<innerHeight)c[0].sub(c[1]).multiplyScalar(wide).add(c[1]);return c}
function pose(t){if(sim.gate){const f=x=>Math.min(1,Math.max(0,x)),k=f((t-sim.gate[0])/1.7)-f((t-sim.gate[1])/1.7);barArm.rotation.z=k*k*(3-2*k)*1.45}else barArm.rotation.z=0;westGate.visible=sim.goal!='front';const S=sim.steps,i=Math.max(0,S.findLastIndex(s=>s.t<=t+1e-6));
 sim.cars.forEach((c,k)=>{const{s,v}=c.at(t),o=cars[k],p=c.tr.at(s),d=c.tr.dir(s,1.5);o.g.position.copy(p);o.g.position.y+=.03;o.g.rotation.set(0,Math.atan2(-d.z,d.x),0);o.m.rotation.z=Math.asin(d.y);for(const w of o.w)w.rotation.z=-s/.33;o.g.visible=!(t>1&&s>c.tr.L-16&&sim.goal=='g');const on=(t*2.6%1)<.55;[0,1].forEach(q=>o.lamps[q].visible=on&&sim.blink.some(b=>b[0]==k&&b[1]==q&&t>b[2]&&t<b[3]));o.g.userData.tag.visible=!(sim.parked&&t>sim.parked);o.br.visible=v<.2||c.at(t+.15).v<v-.2});
 people.forEach((o,k)=>{const c=sim.walk[k];o.g.visible=!!c&&t>=c.from;if(!o.g.visible)return;o.g.scale.setScalar(sim.far?1.35+1.25*Math.min(1,Math.max(0,(t-sim.far)/2)):1);const{s,v}=c.w.at(t),p=c.w.tr.at(s),d=c.w.tr.dir(s,.7),a=v>.05?Math.sin(s*(v>4?1.3:3.6))*.6:0;o.g.position.copy(p);o.g.position.y+=.02+Math.abs(a)*.04;o.g.rotation.y=Math.atan2(-d.z,d.x);o.L[0].rotation.z=a;o.L[1].rotation.z=-a;o.A[0].rotation.z=-a;o.A[1].rotation.z=a;o.bag.visible=sim.goal=='g'});
 for(const{o,a,z}of sim.show){o.visible=t>=a&&t<z;if(o.userData.flow)o.material.map.offset.y=-t*.7%1}
 if(i!==stepNo){stepNo=i;$('#stepno').textContent=`${i+1} / ${S.length}`;$('#steptitle').textContent=S[i].title;$('#steptext').textContent=S[i].text}}
function simTick(dt){if(!sim)return;if(playing){simT=Math.min(sim.T,simT+dt*rate);if(simT>=sim.T)play(false);$('#seek').value=simT/sim.T*1000}if(!playing&&camK>=1&&!simTick.once)return;simTick.once=false;pose(simT);
 if(auto){const c=camAt(simT);if(camK<1){camK=Math.min(1,camK+dt/1.4);const e=camK*camK*(3-2*camK);c[0]=cam0[0].clone().lerp(c[0],e);c[1]=cam0[1].clone().lerp(c[1],e)}cam.position.copy(c[0]);ctl.target.copy(c[1]);const f=innerWidth<innerHeight?62:50;if(fov!==f){fov=f;lens()}}draw()}
const play=on=>{playing=on;$('#play').textContent=on?'멈춤':simT>=(sim?.T??1)-.01?'다시 보기':'재생'},seek=t=>{simT=Math.min(sim.T,Math.max(0,t));$('#seek').value=simT/sim.T*1000;simTick.once=true;if(!playing)play(false)},fromHere=()=>{cam0=[cam.position.clone(),cam.position.clone().addScaledVector(look(),25)];camK=0;auto=true;simTick.once=true;$('#follow').setAttribute('aria-pressed',true)};
const inset=()=>{if(sim)cam.setViewOffset(innerWidth,innerHeight,0,$('#player').offsetHeight*.42,innerWidth,innerHeight);else cam.clearViewOffset()};
function endSim(){if(!sim)return;for(const{o}of sim.show){SG.remove(o);o.geometry?.dispose();o.material.map?.dispose();o.material.dispose()}sim=null;SG.visible=false;barArm.rotation.z=0;document.body.classList.remove('sim');$('#player').hidden=true;inset();draw()}
function startSim(from,goal){endShow();endSim();if(curF)setFloor(0);compare(false);mark('');go=null;held.clear();sim=plan(from,goal);SG.visible=true;stepNo=-1;simT=0;document.body.classList.add('sim');sheet();$('#player').hidden=false;$('#route').textContent={g:`${NAME[from]} 방향 → 내려주고 나가기`,new:`${NAME[from]} 방향 → 신설주차장`,front:`${NAME[from]} 방향 → 앞동 주차공간`}[goal];fromHere();seek(0);play(true);inset();$('#play').focus({preventScroll:true})}
const openGuide=o=>{sheet(o?'guide':null);if(o){endSim();$('#guide button[aria-pressed=true]').focus()}};let fromSide='g';
$('#carbtn').onclick=()=>openGuide($('#guide').hidden);
document.querySelectorAll('[data-from]').forEach(e=>e.onclick=()=>{fromSide=e.dataset.from;document.querySelectorAll('[data-from]').forEach(q=>q.setAttribute('aria-pressed',q===e))});document.querySelectorAll('[data-goal]').forEach(e=>e.onclick=()=>startSim(fromSide,e.dataset.goal));
$('#play').onclick=()=>{if(simT>=sim.T-.01)seek(0);play(!playing)};$('#seek').oninput=e=>{play(false);seek(e.target.value/1000*sim.T)};$('#prev').onclick=()=>seek(sim.steps[Math.max(0,simT-sim.steps[stepNo].t>1.5?stepNo:stepNo-1)].t);$('#next').onclick=()=>seek(sim.steps[stepNo+1]?.t??sim.T);
$('#speed').onclick=()=>{rate=rate%6+2;$('#speed').textContent=rate/2+'배속'};$('#follow').onclick=()=>auto?simOff():fromHere();$('#again').onclick=()=>openGuide(true);$('#quit').onclick=()=>{endSim();view('all');$('#carbtn').focus()};
addEventListener('keydown',e=>{if(e.key!='Escape')return;if(sim)$('#quit').click()});addEventListener('resize',inset);
window.__sim=(a,g,t)=>{startSim(a,g);play(false);camK=1;seek(t<0?sim.steps[-t-1].t+1.7:t);return sim.steps.map(s=>[+s.t.toFixed(1),s.title]).concat([[+sim.T.toFixed(1),'끝']])};
// 자체 점검: 두 차가 겹치지 않고, 급하게 튀지 않는지
window.__simcheck=()=>{const out=[];for(const a of['g','j'])for(const g of['g','new','front']){const S=plan(a,g);let gap=99,jump=0,gt=0,turn=0;for(let t=0;t<S.T;t+=.1){const[p,q]=S.cars.map(c=>c.tr.at(c.at(t).s)),n=S.cars[0].tr.at(S.cars[0].at(t+.1).s);const gone=S.cars[0].at(t).s>S.cars[0].tr.L-16;if(!gone&&p.distanceTo(q)<gap){gap=p.distanceTo(q);gt=t}jump=Math.max(jump,p.distanceTo(n))}for(const c of S.cars)for(let s=4;s<c.tr.L-4;s+=1)turn=Math.max(turn,c.tr.dir(s-1).angleTo(c.tr.dir(s+1)));let slope=0;for(const w of[...S.cars.map(c=>c.tr),...S.walk.map(w=>w.w.tr)])for(let s=1;s<w.L;s++)slope=Math.max(slope,Math.abs(w.at(s).y-w.at(s-1).y));for(const{o}of S.show)SG.remove(o);out.push([a+'→'+g,'길이',+S.T.toFixed(0)+'초','최소간격',+gap.toFixed(1),'@'+gt.toFixed(1),'0.1초이동',+jump.toFixed(2),'회전반경',+(2/turn).toFixed(1),'높이차',+slope.toFixed(2)].join(' '))}return out};
// 교차로 밖(서쪽 x<-24.5, 동쪽 x>-1)에서 가는 방향의 차로를 벗어나는지
window.__lanes=()=>{const bad=[];for(const a of['g','j'])for(const g of['g','new','front']){const S=plan(a,g);for(const c of S.cars)for(let s=2;s<c.tr.L-2;s++){const p=c.tr.at(s),d=c.tr.dir(s);for(let x=-90;x<110;x+=1){if(x>-24.5&&x<-1||x>21&&x<31)continue;const o=rp(x,0),k=Sr(x),n=Math.hypot(1,k),u=(p.x-o[0])*k/n-(p.z-o[2])/n,l=(p.x-o[0])/n+(p.z-o[2])*k/n;if(Math.abs(l)<.6&&u>-1&&u<11){const mid=x<0?4.35:x<62?7.4:4.9,east=d.x>0;if(east&&u>mid-.8||!east&&u<mid+.8)bad.push([a+g,x,+u.toFixed(1)].join(' '))}}}for(const{o}of S.show)SG.remove(o)}return bad.slice(0,20)};

/* ---------- 하늘 테마: 기본 / 노을 / 저녁 ---------- */
const MOOD={day:{top:[.30,.56,.90],hor:[.80,.90,.98],cl:[.985,.99,1],glow:[0,0,0],sd:[0,1,0],star:0,gray:.72,sun:0xfff4e2,si:2.5,at:off.toArray(),env:1.3,fog:0xcfe4f7,near:190,far:720,lit:0,lamp:0,hill:[1,1,1]},
sunset:{top:[.33,.40,.66],hor:[.99,.72,.50],cl:[.98,.66,.56],glow:[.26,.09,0],sd:[-.92,.16,-.36],star:0,gray:.45,sun:0xffa45c,si:3.1,at:[-78,27,38],env:1.75,fog:0xf3bd97,near:190,far:720,lit:.35,lamp:.35,hill:[1,.74,.62]},
evening:{top:[.07,.11,.30],hor:[.42,.36,.56],cl:[.32,.29,.47],glow:[.34,.14,.02],sd:[-.92,.1,-.36],star:.85,gray:.2,sun:0x9db4ff,si:1.7,at:[46,62,50],env:3.6,fog:0x6a639a,near:190,far:720,lit:1.7,lamp:1,hill:[.36,.36,.60]}};
let moodNow='day';const envs={day:scene.environment};
// 가로등 불빛: 등 주위의 번짐과 바닥에 떨어지는 빛
const lampLight=(()=>{const t=new T.CanvasTexture(canvas(128,128,g=>{const q=g.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,'rgba(255,226,168,1)');q.addColorStop(.25,'rgba(255,200,120,.42)');q.addColorStop(1,'rgba(255,180,90,0)');g.fillStyle=q;g.fillRect(0,0,128,128)}));t.colorSpace=T.SRGBColorSpace;
 const o={map:t,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false},p=new T.BufferGeometry;p.setAttribute('position',new T.Float32BufferAttribute(LAMPS.flatMap(([x,y,z])=>[x,y+3.95,z]),3));
 const halo=new T.Points(p,new T.PointsMaterial({...o,size:6})),disc=new T.PlaneGeometry(13,13);disc.rotateX(-PI/2);const pool=new T.InstancedMesh(disc,new T.MeshBasicMaterial({...o,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),LAMPS.length),m=new T.Matrix4;LAMPS.forEach(([x,,z],i)=>pool.setMatrixAt(i,m.makeTranslation(x,ground(x,9,z)+.12,z)));
 const g=new T.Group;halo.frustumCulled=pool.frustumCulled=false;g.add(halo,pool);g.visible=false;scene.add(g);return{g,halo,pool}})();
function mood(k){const m=MOOD[k];moodNow=k;for(const n of['top','hor','cl','glow'])SKY[n].value.set(...m[n]);SKY.sd.value.set(...m.sd).normalize();SKY.star.value=m.star;SKY.gray.value=m.gray;
 scene.environment=envs[k]??=envMake();scene.environmentIntensity=m.env;sun.color.set(m.sun);sun.intensity=m.si;off.set(...m.at);scene.fog.color.set(m.fog);scene.fog.near=m.near;scene.fog.far=m.far;LIT.value=m.lit;for(const h of HILLS)h.color.copy(h.userData.day).multiply(new T.Color().setRGB(...m.hill));
 lampLight.g.visible=m.lamp>0;lampLight.halo.material.opacity=m.lamp;lampLight.pool.material.opacity=m.lamp*.75;
 lit.set(1e9,0,0);document.querySelectorAll('[data-mood]').forEach(e=>e.setAttribute('aria-pressed',e.dataset.mood===k));draw()}
document.querySelectorAll('[data-mood]').forEach(e=>e.onclick=()=>{if(curF&&e.dataset.mood!='day')view('all');mood(e.dataset.mood)});
/* ---------- 학교 소개 영상: 멀리서 천천히 움직이는 장면 아홉 개 ---------- */
// a→b: 눈 위치가 움직이는 구간, t: 바라보는 곳, c: 그림자 가운데
const SHOW=[
{m:'day',h:'송악중학교',d:'충남 당진 송악읍, 산자락 아래 자리한 우리 학교를 소개합니다.',a:[92,84,176],b:[58,78,184],t:[4,0,14],f:44,logo:1},
{m:'day',h:'넓은 운동장과 트랙',d:'축구장과 트랙, 농구장이 나란히 이어져 마음껏 뛰어놀 수 있어요.',a:[-30,56,136],b:[14,56,140],t:[2,0,34],f:48},
{m:'day',h:'학교의 중심, 본관',d:'교실과 교무실, 컴퓨터실, 미술실이 모여 있는 4층 건물이에요.',a:[-40,34,88],b:[12,34,94],t:[2,6,-8],f:46},
{m:'day',h:'건물 사이 초록 마당',d:'본관과 뒷동 사이에 나무와 연못, 지붕 있는 연결 복도가 있어요.',a:[60,78,18],b:[24,82,24],t:[4,2,-42],f:48},
{m:'day',h:'체육관과 급식실',d:'비가 와도 운동할 수 있는 체육관과 급식실이 한 건물에 있어요.',a:[-6,54,66],b:[30,56,74],t:[48,5,-34],f:48},
{m:'day',h:'안전한 등굣길',d:'차는 드라이브스루로, 학생은 인도로. 차와 사람의 길을 나누었어요.',a:[-34,60,186],b:[24,60,184],t:[4,0,96],f:46},
{m:'sunset',h:'노을이 내려앉는 교정',d:'하루를 마칠 무렵, 운동장 위로 노을이 물들어요.',a:[104,44,118],b:[92,40,134],t:[0,6,6],f:46},
{m:'evening',h:'불 켜진 교실',d:'해가 진 뒤에도 배움의 불빛은 이어집니다.',a:[-40,34,92],b:[8,34,98],t:[2,6,-8],f:46},
{m:'evening',h:'송악중학교에서 만나요',d:'함께 배우고 함께 자라는 학교, 여러분을 기다립니다.',a:[56,76,176],b:[86,88,190],t:[4,0,12],f:44,logo:1}];
// 홍보용: 끝나면 처음으로 돌아가 계속 돈다. 주소 끝에 #show 를 붙이면 열자마자 틀고, 멈춘 뒤 2분 동안 아무도 만지지 않으면 다시 튼다
let REEL=SHOW;
// 관리자용에서 적은 학교 소식을 노을 장면 앞에 넣는다
const reel=()=>{const v=[1,3,4,5],n=RD.news.filter(n=>n.h).map((n,i)=>{const s=SHOW[v[i%4]];return{...s,h:n.h,d:n.d,a:s.b,b:s.a,news:1}});return[...SHOW.slice(0,6),...n,...SHOW.slice(6)]};
const SEC=10,KIOSK=location.hash=='#show';let tour=null,showBack='day',idle=0,awake=null;
const stayOn=()=>navigator.wakeLock?.request('screen').then(w=>{if(tour)awake=w;else w.release()}).catch(()=>{});
document.addEventListener('visibilitychange',()=>{if(tour&&!document.hidden)stayOn()});
const full=()=>document.documentElement.requestFullscreen?.().catch(()=>{});document.addEventListener('fullscreenchange',()=>{$('#sfull').textContent=document.fullscreenElement?'창으로 보기':'전체 화면'});
const quiet=on=>{$('#show').classList.toggle('idle',on);document.body.classList.toggle('quiet',on)};
function cutTo(i,first){if(!first){ren.render(scene,cam);const f=$('#fade');f.width=ren.domElement.width;f.height=ren.domElement.height;f.getContext('2d').drawImage(ren.domElement,0,0);f.hidden=false;f.style.transition='none';f.style.opacity=1;f.offsetWidth;f.style.transition='opacity 1.3s';f.style.opacity=0}
 const s=REEL[i];tour={...tour,i,t:0,s:{...s,c:V(...s.t)}};mood(s.m);$('#capk').hidden=!s.news;$('#capt').textContent=s.h;$('#capd').textContent=s.d;$('#capmark').hidden=!s.logo;$('#mark').hidden=!!s.logo;$('#cap').className='';$('#cap').offsetWidth;$('#cap').className='in';$('#showno').textContent=`${i+1} / ${REEL.length}`}
function showPlay(on){tour.on=on;$('#splay').textContent=on?'멈춤':'재생'}
function showTick(dt){if(!tour){if(KIOSK&&!sim&&(idle+=dt)>120)startShow();return}if(tour.on){tour.t=Math.min(SEC,tour.t+dt);if((idle+=dt)>3)quiet(true);if(tour.t>=SEC)cutTo((tour.i+1)%REEL.length)}
 const{s,t}=tour,k=t/SEC,tall=innerWidth<innerHeight;cam.position.set(...s.a).lerp(V(...s.b),k);ctl.target.set(...s.t);if(tall)cam.position.sub(ctl.target).multiplyScalar(1.45).add(ctl.target);
 const f=tall?60:s.f;if(fov!==f){fov=f;lens()}cam.setViewOffset(innerWidth,innerHeight,0,innerHeight*(tall?.1:.09),innerWidth,innerHeight);$('#sline').style.transform=`scaleX(${(tour.i+t/SEC)/REEL.length})`;draw()}
function startShow(){endShow();endSim();if(curF)setFloor(0);compare(false);mark('');sheet();go=null;held.clear();ctl.enabled=false;showBack=moodNow;idle=0;document.body.classList.add('show');$('#show').hidden=false;$('#sfull').hidden=!document.fullscreenEnabled;REEL=reel();tour={};cutTo(0,true);showPlay(true);stayOn();document.activeElement?.blur()}
function endShow(){if(!tour)return;tour=null;cam.clearViewOffset();ctl.enabled=true;document.body.classList.remove('show');quiet(false);awake?.release();awake=null;idle=0;$('#show').hidden=$('#fade').hidden=true;if(document.fullscreenElement)document.exitFullscreen();mood(showBack);view('all',true)}
$('#showbtn').onclick=()=>{startShow();full()};$('#squit').onclick=()=>{endShow();$('#showbtn').focus()};$('#sprev').onclick=()=>{cutTo(tour.t>2?tour.i:(tour.i+REEL.length-1)%REEL.length);showPlay(tour.on)};$('#snext').onclick=()=>{cutTo((tour.i+1)%REEL.length);showPlay(tour.on)};
$('#splay').onclick=()=>showPlay(!tour.on);$('#sfull').onclick=()=>document.fullscreenElement?document.exitFullscreen():full();
for(const n of['pointermove','pointerdown','keydown'])addEventListener(n,()=>{idle=0;quiet(false)});addEventListener('keydown',e=>{if(tour&&e.key=='Escape')$('#squit').click()});
mood('day');
// 그래픽카드가 멈췄다 돌아오면 하늘빛을 다시 만들어 그린다
ren.domElement.addEventListener('webglcontextrestored',()=>{for(const k in envs)delete envs[k];mood(moodNow)});
window.__show=(i,t=SEC/2)=>{if(!tour)startShow();cutTo(i,true);tour.t=t;showPlay(false)};
// 인터넷에 올린 뒤에만 QR을 보인다
if(API||/github\.io$/.test(location.hostname))import('./qr.js').then(({qrcode})=>{const q=qrcode(0,'M');q.addData(location.href.split('#')[0]);q.make();$('#qr img').src=q.createDataURL(8,8);$('#qr').hidden=false}).catch(()=>{});
// 늦게 도착한 배치도 반영한다
lateRooms?.then(d=>{if(!d)return;applyRooms(d);for(const k in floors){scene.remove(floors[k]);delete floors[k]}pick.length=0;if(curF)setFloor(curF);if(!dlg.hidden)show()});
// 주소 뒤에 붙이는 바로가기: #show 영상, #car 오시는 길, #room=보건실, #place=gate
{const[k,v]=decodeURIComponent(location.hash.slice(1)).split('='),room=k=='room'&&RD.rooms.find(r=>!r.hidden&&r.name==v);if(KIOSK)startShow();else if(k=='car')openGuide(true);else if(room){sheet();goRoom(room)}else if(k=='place'&&VIEW[v]){sheet();view(v)}}
