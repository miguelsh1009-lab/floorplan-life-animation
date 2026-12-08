import * as T from './vendor/three.module.min.js';
import {detail} from './detail.js';

const canvas=document.querySelector('canvas'),renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;
const scene=new T.Scene();scene.background=new T.Color('#e9eeeb');
const camera=new T.PerspectiveCamera(38,1,.1,300),home=new T.Group(),walls=new T.Group(),furniture=new T.Group();scene.add(home);home.add(walls,furniture);
const ambient=new T.HemisphereLight('#fffaf0','#9aaba1',2);scene.add(ambient);
const sun=new T.DirectionalLight('#fff0cd',3);sun.position.set(-10,18,8);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-14,right:14,top:14,bottom:-14,far:65});sun.shadow.normalBias=.025;scene.add(sun);
const mat=(color,roughness=.7)=>new T.MeshStandardMaterial({color,roughness});
const white=mat('#eeeae1'),wood=mat('#ac9477'),stone=mat('#d5d4c7'),cloth=mat('#e2d9c9'),dark=mat('#596a62');
function box(parent,x,y,z,w,h,d,m){const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
const scale=.018;const p=(x,y)=>[(x-525)*scale,(y-770)*scale];
function slab(points,y,m){const s=new T.Shape();points.forEach(([x,z],i)=>i?s.lineTo(x,z):s.moveTo(x,z));s.closePath();const g=new T.ShapeGeometry(s);g.rotateX(Math.PI/2);const o=new T.Mesh(g,m);o.position.y=y;o.receiveShadow=true;home.add(o);return o;}
// Source-pixel coordinates preserve the stepped private footprint and exclude the shared lift lobby.
const footprint=[[300,623],[370,623],[370,480],[525,480],[525,560],[650,560],[650,700],[807,700],[807,880],[880,880],[880,1055],[335,1055],[335,1080],[178,1080],[178,770],[300,770]];
slab(footprint.map(a=>p(...a)),0,stone);
const roomRects=[[190,810,370,1040],[383,880,520,1015],[730,887,872,990],[380,488,520,620],[535,565,645,700]];
for(const [x1,y1,x2,y2] of roomRects){slab([[x1,y1],[x2,y1],[x2,y2],[x1,y2]].map(a=>p(...a)),.012,wood);for(let x=x1+8;x<x2;x+=12){const [a,b]=p(x,(y1+y2)/2);box(home,a,.022,b,.008,.005,(y2-y1)*scale,mat('#887b67'));}}
const segments=[ [178,770,178,1080],[178,770,215,770],[260,770,335,770],[335,770,335,810],[335,810,460,810],[460,720,460,810],[300,720,460,720],[300,720,300,770],[300,623,300,720],[300,623,420,623],[460,623,525,623],[370,480,370,623],[370,480,525,480],[525,480,525,700],[525,560,650,560],[650,560,650,700],[650,700,720,700],[770,700,807,700],[807,700,807,880],[720,835,807,835],[383,880,435,880],[485,880,520,880],[383,880,383,1055],[520,880,520,1055],[178,1055,210,1055],[335,1055,383,1055],[520,1055,540,1055],[710,1055,745,1055],[870,1055,880,1055],[730,960,730,1055],[730,880,880,880],[880,880,880,1055]];
for(const [x1,y1,x2,y2] of segments){const a=p(x1,y1),b=p(x2,y2),l=Math.hypot(b[0]-a[0],b[1]-a[1]);const o=box(walls,(a[0]+b[0])/2,1.3,(a[1]+b[1])/2,l,2.6,.15,white);o.rotation.y=-Math.atan2(b[1]-a[1],b[0]-a[0]);}
const glass=new T.MeshStandardMaterial({color:'#9dc7c6',transparent:true,opacity:.25,roughness:.15});
for(const [x1,y1,x2,y2] of [[210,1055,335,1055],[540,1055,710,1055],[745,1055,870,1055],[370,480,505,480],[178,810,178,1030]]){const a=p(x1,y1),b=p(x2,y2),l=Math.hypot(b[0]-a[0],b[1]-a[1]);const g=box(home,(a[0]+b[0])/2,.95,(a[1]+b[1])/2,l,1.7,.035,glass);g.rotation.y=-Math.atan2(b[1]-a[1],b[0]-a[0]);}
function at(x,z,w,h,d,m,y=h/2){return box(furniture,x,y,z,w,h,d,m);}
function bed(px,py,w=1.6){const [x,z]=p(px,py);at(x,z,w,.28,2,wood);at(x,.0+z,w-.05,.22,1.95,cloth,.43);at(x,z+.3,w,.035,1.2,mat('#899a94'),.56);at(x,z-.98,w+.05,.9,.1,wood);for(const dx of [-w/4,w/4])at(x+dx,z-.65,w*.4,.12,.4,white,.6);}
bed(275,925,1.7);bed(450,950,1.45);bed(800,938,1.5);
const [sx,sz]=p(590,825);at(sx,sz,2.6,.35,.85,cloth);at(sx,sz-.36,2.6,.75,.15,cloth);for(const dx of [-1.23,1.23])at(sx+dx,sz,.15,.62,.85,cloth);at(sx,sz+1.25,1.1,.35,.6,wood);
const [tx,tz]=p(680,750);at(tx,tz,1.4,.76,.85,wood);for(const dx of [-.5,0,.5])for(const dz of [-.65,.65]){at(tx+dx,tz+dz,.36,.45,.38,dark);at(tx+dx,tz+dz+Math.sign(dz)*.17,.36,.8,.06,dark);}
const [kx,kz]=p(550,620);at(kx,kz,.55,.9,2,white);at(kx,kz,.6,.05,2.05,stone,.94);const [wx,wz]=p(445,550);at(wx,wz,1.2,.75,.55,wood);
const [bx,bz]=p(620,1020);at(bx,bz,2.5,.4,.38,wood);
const lights=[];for(const [x,z] of [[sx,sz],[tx,tz],p(275,925),p(450,950),p(800,938),p(550,620)]){const light=new T.PointLight('#ffc174',0,6,2);light.position.set(x,2,z);home.add(light);lights.push(light);}
const ground=box(scene,0,-.26,0,200,.2,200,mat('#d7dfd9'));ground.receiveShadow=true;
const building=new T.Group();scene.add(building);building.visible=false;
box(building,0,12,0,15,24,12,mat('#d2d4cc'));for(let f=0;f<8;f++){box(building,0,f*3+.2,6.1,15,.16,.5,white);for(let j=0;j<7;j++){box(building,-6+j*2,f*3+1.5,6.02,1.25,1.8,.08,mat(f===2?'#eac38b':'#607d80'));}}
const people=[{name:'妈妈',color:'#ecb055',route:[[760,690],[745,735],[670,735],[620,735],[600,730],[600,650],[600,620],[600,730],[680,750]],start:8},{name:'孩子',color:'#ee789e',route:[[760,690],[745,735],[650,735],[550,735],[480,850],[450,850],[450,885],[450,935],[450,885],[480,850],[550,735],[650,735],[680,775]],start:10},{name:'爸爸',color:'#66bfd7',route:[[760,690],[745,735],[650,735],[550,735],[490,745],[450,745],[420,745],[450,745],[490,745],[550,735],[650,735],[680,725]],start:12}];
for(const a of people){a.points=a.route.map(q=>new T.Vector3(...[p(...q)[0],.03,p(...q)[1]]));a.group=new T.Group();home.add(a.group);const m=mat(a.color);const body=new T.Mesh(new T.CapsuleGeometry(.13,.34,4,8),m);body.position.y=.45;a.group.add(body);const head=new T.Mesh(new T.SphereGeometry(.12,12,8),mat('#d6b89b'));head.position.y=.82;a.group.add(head);a.legs=[-.07,.07].map(x=>box(a.group,x,.15,0,.08,.3,.09,dark));a.trail=new T.Line(new T.BufferGeometry(),new T.LineBasicMaterial({color:a.color}));home.add(a.trail);}
const quality=detail({home,furniture,walls,wood,stone,cloth,white,p,people,building});
scene.background=quality.bg;ground.material.color.set('#767d8d');renderer.toneMappingExposure=.92;
let time=12,playing=true,last=performance.now(),yaw=0,drag=null;
const timeline=document.querySelector('#timeline'),play=document.querySelector('#play');play.onclick=()=>{playing=!playing;play.textContent=playing?'Ⅱ':'▶';play.setAttribute('aria-label',playing?'暂停':'播放');};document.querySelector('#restart').onclick=()=>{time=0;playing=true;play.textContent='Ⅱ';};timeline.oninput=()=>{time=Number(timeline.value);};document.querySelector('#source').onclick=()=>document.querySelector('dialog').showModal();document.querySelector('#close').onclick=()=>document.querySelector('dialog').close();
canvas.onpointerdown=e=>{drag=e.clientX;canvas.setPointerCapture(e.pointerId);};canvas.onpointermove=e=>{if(drag!==null){yaw+=(e.clientX-drag)*.005;drag=e.clientX;}};canvas.onpointerup=canvas.onpointercancel=()=>drag=null;
const smooth=x=>{x=T.MathUtils.clamp(x,0,1);return x*x*(3-2*x);};
function update(t){walls.scale.y=.025+.975*smooth((t-1)/4);furniture.scale.y=.01+.99*smooth((t-3)/3);const night=smooth((t-22)/5);ambient.intensity=1.65-night*1.3;sun.intensity=3.4*(1-night);sun.position.set(-13+t*.25,12,14);lights.forEach((l,i)=>l.intensity=(t>30+i*.4?0:night*22));
for(const a of people){const v=T.MathUtils.clamp((t-a.start)/12,0,1)*(a.points.length-1),i=Math.min(Math.floor(v),a.points.length-2),f=v-i,pos=a.points[i].clone().lerp(a.points[i+1],f);a.group.position.copy(pos);a.group.visible=t>=a.start&&t<30;const delta=a.points[i+1].clone().sub(a.points[i]);a.group.rotation.y=Math.atan2(delta.x,delta.z);a.legs.forEach((l,k)=>l.rotation.x=Math.sin(t*12+k*Math.PI)*(v<a.points.length-1?.4:0));const pts=a.points.slice(0,i+1).concat([pos]);quality.trace(a,pts);a.trail.visible=t>=a.start&&t<30;}
const pull=smooth((t-31)/5);building.visible=pull>.04;home.position.y=pull*6;home.scale.setScalar(1-pull*.22);building.scale.setScalar(pull);building.position.y=-24*(1-pull);building.children.forEach(o=>o.visible=true);if(pull>.04){building.children[0].visible=false;}
const angle=yaw;const fit=innerWidth<600?1.43:1;const r=(9+pull*34)*fit;camera.position.set(Math.sin(angle)*r,(25+pull*10)*fit,Math.cos(angle)*r);camera.lookAt(0,pull*7,0);const phase=t<6?['平面 → 空间','墙体升起，房间逐渐显现']:t<8?['午后 · 15:00','阳光进入家中']:t<22?['傍晚 · 18:30','归家、准备晚餐，一家三口在餐桌相聚']:t<31?['夜晚 · 22:00','灯光依次熄灭，一天渐渐安静']:['从家到楼栋','示意楼栋 · 尚未对应真实外立面'];document.querySelector('#clock').textContent=phase[0];document.querySelector('#caption').textContent=phase[1];timeline.value=String(t);document.querySelector('#time').textContent=`00:${String(Math.floor(t)).padStart(2,'0')} / 00:36`;}
function frame(now){if(playing)time=Math.min(36,time+Math.min((now-last)/1000,.1));last=now;const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w<h?54:38;camera.updateProjectionMatrix();update(time);renderer.render(scene,camera);requestAnimationFrame(frame);}window.demo={seek(t){time=t;playing=false;update(t);renderer.render(scene,camera);},renderer,scene};requestAnimationFrame(frame);
