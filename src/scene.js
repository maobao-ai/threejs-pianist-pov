import * as T from 'three';
import {spin} from './spin.mjs';
import {player} from './player.js';
import {makePhone} from './phone.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const variant=new URLSearchParams(location.search).get('hand')||'C';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {Reflector} from 'three/addons/objects/Reflector.js';
const [score,...bins]=await Promise.all([fetch('assets/scene.json').then(x=>x.json()),...[0,1].map(h=>fetch(`assets/hand${h}.bin`).then(x=>x.arrayBuffer()).then(x=>new Int16Array(x)))]);
const PI=Math.PI,{cos,sin}=Math,vec=(...v)=>new T.Vector3(...v);
let seed=516;const rand=()=>((seed=seed*16807%2147483647)/2147483647);
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
const W=+(new URLSearchParams(location.search).get('w')||1600);
renderer.setSize(W,W*9/16,false);document.body.appendChild(renderer.domElement);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.79;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,16/9,.25,410);camera.up.set(0,0,1);
scene.background=new T.Color(0x100e18);
const pm=new T.PMREMGenerator(renderer);scene.environment=pm.fromScene(new RoomEnvironment(),.048).texture;scene.environmentIntensity=.35;
const surf=(color,roughness=.45,metalness=0,etc={})=>new T.MeshStandardMaterial({color,roughness,metalness,...etc});
const luxe=(color,roughness,metalness,extra={})=>new T.MeshPhysicalMaterial({color,roughness,metalness,clearcoat:.56,clearcoatRoughness:.19,...extra});
const flat=(color,etc={})=>new T.MeshBasicMaterial({color,...etc});
function place(o,p,parent=scene){o.position.set(...p);parent.add(o);return o}
function mesh(geo,m,p,parent,shadow=true){const o=place(new T.Mesh(geo,m),p,parent);o.castShadow=shadow;o.receiveShadow=true;return o}
const box=(p,d,m,r=.06,parent)=>mesh(r?new RoundedBoxGeometry(...d,2,r):new T.BoxGeometry(...d),m,p,parent);
const plane=(p,w,h,m,parent)=>mesh(new T.PlaneGeometry(w,h),m,p,parent,false);
const globe=new T.SphereGeometry(1,20,14);
function orb(p,r,m,parent){let o=mesh(globe,m,p,parent,false);o.scale.setScalar(r);return o}
function ring(p,r,w,m,parent){return mesh(new T.TorusGeometry(r,w,8,72),m,p,parent,false)}
function line(pts,r,m,parent){return mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>vec(...p))),Math.max(18,pts.length*2),r,6,false),m,[0,0,0],parent,false)}
function texture(w,h,draw){let c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);let map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;return map}
const fade=texture(128,128,g=>{let r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'#fff');r.addColorStop(.27,'#ffffff99');r.addColorStop(.62,'#ffffff30');r.addColorStop(1,'#ffffff00');g.fillStyle=r;g.fillRect(0,0,128,128)});
function halo(p,r,opacity,parent,col=0xffac34){const o=place(new T.Sprite(new T.SpriteMaterial({map:fade,color:col,blending:T.AdditiveBlending,depthWrite:false,opacity,toneMapped:false})),p,parent);o.scale.setScalar(r);return o}
const ivory=luxe(0xfff4dd,.26,.02),black=luxe(0x121321,.32,.13),ebony=luxe(0x0d0e1a,.23,.36),wood=surf(0x281918,.3,.21),felt=surf(0xab1733,.84),brass=luxe(0xe3a44b,.245,.91),champagne=luxe(0xffd88d,.19,.8),dark=surf(0x090913,.74),lamp=flat(0xffefbc,{toneMapped:false});
const keyRows={},xs=Object.fromEntries(score.keys.map(([n,x])=>[n,x]));
for(let [n,x,b] of score.keys){
 let k;
 if(b){k=box([x,10.36,.18],[1.295,9.38,2.18],black,.12)}
 else{
  const l=-1.083,r=1.083,L=Math.max(l,(xs[n-1]??x-3)-x+.76),R=Math.min(r,(xs[n+1]??x+3)-x-.76);
  let shape=new T.Shape();shape.moveTo(l,.06);shape.lineTo(r,.06);shape.lineTo(r,5.44);if(R!=r)shape.lineTo(R,5.44);shape.lineTo(R,15.1);shape.lineTo(L,15.1);shape.lineTo(L,5.44);if(L!=l)shape.lineTo(l,5.44);shape.closePath();
  k=mesh(new T.ExtrudeGeometry(shape,{depth:2,bevelThickness:.056,bevelSize:.05,bevelSegments:3}),ivory,[x,0,-2.056]);
 }
 keyRows[n]=[k,k.position.z];
}
box([0,7,-3.74],[144,19,1.6],dark);box([0,-1.82,-4.78],[143,2.72,2.51],ebony,.28);
box([0,-3.19,-4.11],[143,.09,.087],brass,.018);box([0,6,-28],[164,12,44],ebony);
box([0,23,-2],[154,15.58,12.6],ebony,.23);box([0,15.21,1.29],[146,.39,.73],felt);
box([0,15.19,1.96],[146,.21,.105],brass,.02);box([0,22.19,4.21],[156,13.6,.89],ebony,.24);
box([0,15.435,4.094],[153,.12,.082],champagne,.03);
const panel=place(new T.Group(),[0,27.1,4.65]);
panel.rotation.x=-T.MathUtils.degToRad(2);
box([0,2.9,24.35],[169,5.35,52],ebony,.36,panel);
const reflection=new Reflector(new T.PlaneGeometry(153,39),{color:0x202337,textureWidth:1536,textureHeight:864,multisample:2,clipBias:.003});
place(reflection,[0,0,19.5],panel);reflection.rotation.x=PI/2;
// Soften the reflected image in texture space, before the lettering and lights are drawn.
const mirrorSize=reflection.getRenderTarget();
reflection.material.uniforms.mirrorStep={value:new T.Vector2(1.38/mirrorSize.width,1.38/mirrorSize.height)};
reflection.material.fragmentShader=reflection.material.fragmentShader
 .replace('uniform sampler2D tDiffuse;', 'uniform sampler2D tDiffuse; uniform vec2 mirrorStep;')
 .replace('vec4 base = texture2DProj( tDiffuse, vUv );', `
    vec2 uvMirror=vUv.xy/vUv.w;
    vec2 du=vec2(mirrorStep.x,0.), dv=vec2(0.,mirrorStep.y);
    vec4 base=.25*texture2D(tDiffuse,uvMirror)
      +.125*(texture2D(tDiffuse,uvMirror+du)+texture2D(tDiffuse,uvMirror-du)
             +texture2D(tDiffuse,uvMirror+dv)+texture2D(tDiffuse,uvMirror-dv))
      +.0625*(texture2D(tDiffuse,uvMirror+du+dv)+texture2D(tDiffuse,uvMirror-du-dv)
             +texture2D(tDiffuse,uvMirror+du-dv)+texture2D(tDiffuse,uvMirror-du+dv));`)
 .replace('blendOverlay( base.rgb, color )','vec3(.013,.012,.022)+.156*base.rgb/(1.+.58*base.rgb)');
for(let z of [5.05,20.8,21.09])box([0,-.14,z-4.65],[152,.09,.072],brass,.02,panel);
const decal=texture(1536,512,(g,w,h)=>{
 g.fillStyle='#f5cb81';g.textAlign='center';g.font='98px Georgia';g.fillText('N O C T U R N E',w/2,348);g.font='italic 48px Georgia';g.fillText('Maison de musique',w/2,427);
 g.lineWidth=6;g.strokeStyle='#f7d492';g.translate(w/2,163);
 for(let j=0;j<5;j++){g.rotate(PI*2/5);g.beginPath();g.moveTo(0,19);g.bezierCurveTo(-80,-52,0,-116,0,-116);g.bezierCurveTo(0,-116,80,-52,0,19);g.stroke()}
 for(let d of [-1,1]){g.beginPath();g.moveTo(d*125,0);g.lineTo(d*390,0);g.stroke()}
});
plane([0,-.41,8.05],21,7,flat(0xffffff,{map:decal,transparent:true,depthWrite:false}),panel).rotation.x=PI/2;
for(let x of [-11.1,11.1])box([x,-22,-18],[18,36,14],surf(0x1e2033,.94),6);
box([0,0,-54],[330,250,1],dark);
const key=place(new T.DirectionalLight(0xffdcad,2.42),[-25,-18,57]);key.castShadow=true;key.shadow.mapSize.set(4096,4096);
Object.assign(key.shadow.camera,{top:55,bottom:-55,left:-60,right:60,near:.5,far:165});key.shadow.bias=-.00011;key.shadow.normalBias=.019;
scene.add(new T.HemisphereLight(0xffe8d8,0x8d8ba1,.32));place(new T.DirectionalLight(0xaccbff,.72),[48,0,36]);place(new T.DirectionalLight(0xffbc76,.65),[4,26,22]);
place(new T.PointLight(0xffac47,96,27,2),[-26,17,18]);
seed=1797699429; // Keep the C3 string light layout independent of the screen artwork.
const reader=player(texture);
const phone=makePhone(reader.map,{place,mesh,box,plane,orb,luxe,surf,flat,fade});
if(location.search.includes('audit'))Object.assign(window,{reader,phone,camera});
import {buildNoel} from './tree.js';
const tree=buildNoel({place,mesh,ring,orb,line,luxe,halo,champagne,brass,lamp});
for(let k=0;k<2;k++){
 let path=[];for(let i=0;i<=164;i++){let x=i*.8-66,z=22.9+2.7*k+2.03*sin(x*.177+k*1.24);let p=[x,25.2-k*.18,z];path.push(p);if(i%5===1){orb(p,.18+rand()*.08,lamp);halo(p,2.6+rand(),.58)}}line(path,.041,brass);
}
const skin=surf(0xedaa91,.51,0,{vertexColors:true}),nails=luxe(0xffbaa2,.33,0);
skin.onBeforeCompile=s=>{
 s.vertexShader='attribute vec2 nailCoord;varying vec2 nailUV;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nnailUV=nailCoord;');
 s.fragmentShader='varying vec2 nailUV;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 float edge=length(nailUV);
 float dorsal=1.-smoothstep(.35,1.85,abs(nailUV.x));
 float joint=exp(-pow(abs((nailUV.y+3.95)*1.52),2.))*dorsal;
 float crease=exp(-pow(abs((nailUV.y+1.24)*7.),2.))*dorsal;
 diffuseColor.rgb*=1.-joint*vec3(.028,.126,.088)-crease*vec3(.048,.122,.095);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.544,.471),.72*(1.-smoothstep(.79,1.,edge)));`);
};
const fabrics=[0xffead4,0x1b253d,0xbd2636,0x91b8ca].map(c=>surf(c,.84,0));
for(const m of fabrics)m.onBeforeCompile=shader=>{
 shader.vertexShader='varying vec3 cloth;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncloth=position;');
 shader.fragmentShader='varying vec3 cloth;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 float weave = sin(cloth.x*32.+cloth.z*21.+sin(cloth.y*31.)*1.2)*cos(cloth.y*33.);
 diffuseColor.rgb *= .95+.14*weave;`);
};
const bin=name=>fetch('assets/'+name).then(r=>r.arrayBuffer());
async function articulated(){
 const [model,weights,...poses]=await Promise.all([new GLTFLoader().loadAsync('assets/Pianist_Soft.glb'),bin('weights.bin'),bin('pose0.bin'),bin('pose1.bin')]);
 const {geometry:g,material:m}=model.scene.children[0],size=g.attributes.position.count*4;
 g.setAttribute('skinIndex',new T.BufferAttribute(new Uint8Array(weights,0,size),4));
 g.setAttribute('skinWeight',new T.BufferAttribute(new Float32Array(weights,size,size),4));
 if(variant==='C'){
  const blush=new Float32Array(size/4);
  const joints=[[-205,387],[-263,524],[-100,535],[-126,783],[12,550],[3,802],[123,526],[122,758],[215,483],[238,669]];
  for(let i=0;i<blush.length;i++){
   const x=g.attributes.position.getX(i)*1000,y=g.attributes.position.getY(i)*1000;
   for(const [a,b] of joints)blush[i]+=Math.exp(-(((x-a)/55)**2+((y-b)/49)**2));
  }
  g.setAttribute('warmth',new T.BufferAttribute(blush,1));
  m.onBeforeCompile=s=>{
   s.vertexShader='attribute float warmth; varying float vWarmth;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWarmth=warmth;');
   s.fragmentShader='varying float vWarmth;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    diffuseColor.rgb*=vec3(1.,.985,.986)+vWarmth*vec3(.025,-.079,-.065);`).replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    roughnessFactor=clamp(roughnessFactor+.065-.04*vWarmth,.32,.86);`).replace('#include <opaque_fragment>',`
    float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.);
    outgoingLight+=diffuseColor.rgb*vec3(.15,.055,.036)*(.27+rim);
    #include <opaque_fragment>`)};
 }
 const audit=new URLSearchParams(location.search).has('audit');
 if(audit){window.checkHands=[];window.checkTree=tree}
 return poses.map((buf,h)=>{
  const bones=Array.from({length:17},()=>new T.Bone()),pose=new Float32Array(buf);
  const o=new T.SkinnedMesh(g,m);o.bindMode=T.DetachedBindMode;o.bind(new T.Skeleton(bones),new T.Matrix4());
  o.frustumCulled=false;o.scale.x=h?1:-1;o.castShadow=o.receiveShadow=true;scene.add(o);
  if(audit)window.checkHands.push(o);
  return (f,offset)=>{
   o.position.copy(offset);
   bones.forEach((b,j)=>{const k=(f*17+j)*12;b.matrixWorld.set(...pose.subarray(k,k+12),0,0,0,1)});
  };
 });
}
const rigs=await articulated();
const motionBins=name=>Promise.all([0,1].map(async h=>new Float32Array(await bin(`${name}${h}.bin`))));
const [wrists,pads]=await Promise.all(['wrist','pad'].map(motionBins));
// Evaluate soft occlusion on the actual moving key surfaces, including the front bevel.
const fingerPads=Array.from({length:10},()=>new T.Vector4());
for(const m of [ivory,black])m.onBeforeCompile=shader=>{
 shader.uniforms.fingerPads={value:fingerPads};
 shader.vertexShader='varying vec3 keyPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
   #include <project_vertex>
   keyPoint=(modelMatrix*vec4(transformed,1.)).xyz;`);
 shader.fragmentShader='uniform vec4 fingerPads[10]; varying vec3 keyPoint;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   float occlusion=0.;
   for(int i=0;i<10;i++){
     vec4 pad=fingerPads[i];
     float dz=pad.z-keyPoint.z;
     float height=max(0.,dz);
     vec2 d=(keyPoint.xy-pad.xy-vec2(.15,.19)*height)*vec2(1.,.84);
     float radius=pad.w+.37*height;
     float weight=exp(-dot(d,d)/(radius*radius)) * smoothstep(-1.55,-.05,dz);
     occlusion+=weight/(1.+.7*height+.19*height*height);
   }
   outgoingLight*=exp(-vec3(.65,.71,.76)*occlusion);
   #include <opaque_fragment>`);
};
const hands=score.hands.map((d,h)=>{
 const geo=new T.BufferGeometry(),pos=new Float32Array((d.ptr.length-1)*3),clr=pos.slice();clr.fill(1);
 geo.setAttribute('nailCoord',new T.Float32BufferAttribute(d.nail,2));
 let idx=[];d.indices.forEach((ids,i)=>{if(rigs&&i<2)return;geo.addGroup(idx.length,ids.length,i);idx.push(...ids)});geo.setIndex(idx);
 geo.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));geo.setAttribute('color',new T.BufferAttribute(clr,3));
 const hand=mesh(geo,[skin,nails,...fabrics],[0,0,0]);hand.frustumCulled=false;
 const src=bins[h],ptr=new Int32Array(d.ptr),id=new Int32Array(d.src),weight=new Float32Array(d.w);
 return f=>{
  for(let i=0;i<ptr.length-1;i++){
   let x=0,y=0,z=0;for(let j=ptr[i];j<ptr[i+1];j++){let offset=(d.count*f+id[j])*3,w=weight[j]/300;x+=src[offset]*w;y+=src[offset+1]*w;z+=src[offset+2]*w}
   pos[3*i]=x;pos[3*i+1]=y;pos[3*i+2]=z;
   if(f===0){let l=0;for(let j=0;j<5;j++){const q=d.ctrl[0][j];l=Math.max(l,Math.max(0,1-Math.hypot(q[0]-x,q[1]-y,q[2]-z)/3))}clr[3*i+1]=1-.25*l;clr[3*i+2]=1-.12*l}
  }
  geo.attributes.position.needsUpdate=true;geo.computeVertexNormals();
  hand.position.x=h?interp(f/30,[[0,0],[6.65,0],[7.04,4],[7.41,4],[8.31,0]])[0]:0;
  hand.position.y=0;
  if(h&&f>=12&&f<30){
   const [dx,dy]=interp(f,[[12,-.45,-.29],[13,-1.09,-.48],[14,-.61,-1.54],[15,1.44,-2.71],[16,4,-3.39],[17,6.12,-3.69],[18,7.49,-3.72],[19,8.05,-3.52],[20,8.02,-3.14],[22,6.65,-2.48],[24,4.58,-1.5],[26,2.29,-.72],[28,.58,-.18],[30,0,0]]);
   hand.position.x+=dx;hand.position.y=dy;
  }
  if(rigs){
   const tap=h?interp(f,[[0,0],[43,0],[60,1],[66,1],[85,0]])[0]:0;
   hand.position.x+=.024*tap;hand.position.y+=.578*tap;
   if(f>1204){
    const [dx,dz]=interp(f,h?[[1204,0,0],[1213,1.15,2.9],[1225,1.9,5.15],[1231,1.75,4.95]]:[[1204,0,0],[1211,0,.25],[1227,-.45,-1.87],[1231,-.45,-1.9]]);
    hand.position.x+=dx;hand.position.z=dz;
   }else hand.position.z=h&&f>=13&&f<25?interp(f,[[12,0],[13,.53],[14,1.1],[16,1.57],[19,1.03],[25,0]])[0]:0;
   hand.position.z-=.722*tap;
   rigs[h](f,hand.position);
  }
  const offset=hand.position;
  for(let j=0;j<5;j++){
   const k=(5*f+j)*3,p=pads[h],r=j===0?.81:j===4?.56:.65;
   const [x,y,z]=p.subarray(k,k+3);
   fingerPads[h*5+j].set(x+offset.x,y+offset.y,z+offset.z-(j===0?.69:.35),r);
  }
  if(rigs){
   const v=wrists[h],k=f*3;hand.position.x+=v[k];hand.position.y+=v[k+1];hand.position.z+=v[k+2];
  }
 }
});
function interp(t,a){for(let j=1;j<a.length;j++){let b=a[j-1],c=a[j];if(t<=c[0]){let u=Math.max(0,(t-b[0])/(c[0]-b[0]));u=u*u*(3-2*u);return b.slice(1).map((v,k)=>v+(c[k+1]-v)*u)}}return a.at(-1).slice(1)}
const view=[[0,-21,14,8.2,33],[.58,-22,14,8.3,33],[2,3,12,7.7,30],[2.9,1.7,8,8.12,30],[6.3,2,7.8,8.42,30],[7.45,.8,9.4,7.2,29],[9,1.1,7.2,7.42,29],[10.45,-2,6,5,25],[16,-2,6.5,5.3,25],[20,-5,6.7,5.4,24],[22,-4,6.2,5.4,23],[26,-9,6.2,5.7,26],[30,-10,6.2,5.6,26],[33,-6.5,6.6,5.7,24],[38,-6.8,6.3,5.4,24],[39.15,-4,6.8,6.1,25],[39.95,-4,6.8,6.1,25],[40.83,-8,8,9.6,24]];
const film=new URLSearchParams(location.search).has('film');
const src=renderer.domElement, exposure=document.createElement('canvas');
exposure.width=W;exposure.height=src.height;
const image=exposure.getContext('2d',{alpha:false});
function shutter(t){
 const shutterTime=.012, {angle,speed}=spin(t), span=speed*shutterTime;
 const count=1+2*Math.round(span*10);
 if(count===1)return src;
 const H=src.height, bounds=new T.Box3();
 for(const x of [-5,5])for(const y of [-5,5])for(const z of [6.7,23.6]){
  const pt=vec(x-24,y+20,z).project(camera);
  bounds.expandByPoint(vec((1+pt.x)*W/2,(1-pt.y)*H/2,0));
 }
 const l=Math.max(0,Math.floor(bounds.min.x)),r=Math.min(W,Math.ceil(bounds.max.x));
 const top=Math.max(0,Math.floor(bounds.min.y)),bottom=Math.min(H,Math.ceil(bounds.max.y));
 if(l>=r||top>=bottom)return src;
 image.drawImage(src,0,0);
 const before=reflection.onBeforeRender;
 reflection.onBeforeRender=()=>{};renderer.shadowMap.autoUpdate=false;
 renderer.setScissor(l,H-bottom,r-l,bottom-top);renderer.setScissorTest(true);
 // Hold the hands, camera, mirror texture and shadows at centre exposure. Only rotate the crown.
 for(let i=1;i<count;i++){
  const dt=shutterTime*Math.ceil(i/2)*(i%2?1:-1)/count;
  tree.rotation.z=spin(t+dt).angle;renderer.render(scene,camera);
  image.globalAlpha=1/(i+1);image.drawImage(src,l,top,r-l,bottom-top,l,top,r-l,bottom-top);
 }
 image.globalAlpha=1;tree.rotation.z=angle;renderer.setScissorTest(false);
 reflection.onBeforeRender=before;renderer.shadowMap.autoUpdate=true;
 return exposure;
}
window.draw=(f,poseOnly=false)=>{
 let t=f/30,[x,y,z,lens]=interp(t,view);
 const headroom=interp(t,[[0,0],[2,0],[3.3,.64],[12,.64],[16,0]])[0];
 // Settle the gaze just before the last chord; leave a small amount of head motion.
 const hold=interp(t,[[0,0],[38.45,0],[39.16,.92],[39.97,.92],[40.9,0]])[0];
 const s=t+hold*(39.65-t);
 const lean=interp(t,[[0,0],[8.55,0],[10.10,1],[39.95,1],[41.06,0]])[0];
 camera.position.set(x*.49+.36*sin(2.7*s),-38+12*lean+.76*sin(s*1.3),50+6.5*lean+.47*sin(1.64*s));camera.lookAt(x+.32*sin(2*s),y+.32*sin(2.1*s)+2.65*lean,z+headroom);camera.setFocalLength((lens-1.9*lean)*35/36);
 for(let [o,orig] of Object.values(keyRows))o.position.z=orig;
 for(let [n,d] of score.motion[f])keyRows[n][0].position.z-=d;
 for(let hand of hands)hand(f);
 if(poseOnly){scene.updateMatrixWorld(true);return}
 reader.draw(f);
 tree.rotation.z=spin(t).angle;
 key.intensity=interp(t,[[0,2.25],[4.7,2.25],[7,1.16],[27,1.16],[30,2.4]])[0];
 renderer.render(scene,camera);
 return film?shutter(t):src;
};
window.draw(0);
if (!film) {
 let elapsed=0, started=0, request=0, last=0;
 function tick(now){
  const f=Math.min(1231,Math.floor(Math.max(0,now-started)*.03));
  if(f!==last)window.draw(f);
  last=f;
  request=f===1231?0:requestAnimationFrame(tick);
  if(!request)elapsed=0;
 }
 function toggle(){
  if(request){
   cancelAnimationFrame(request);request=0;elapsed=performance.now()-started;
  }else{
   started=performance.now()-elapsed;request=requestAnimationFrame(tick);
  }
 }
 src.onclick=toggle;
 window.onkeydown=e=>{if(e.code==='Space'&&!e.repeat){e.preventDefault();toggle()}};
 toggle();
}
window.ready=true;
