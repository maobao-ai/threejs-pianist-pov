import * as T from 'three';

function outline(w,h,r){
 const s=new T.Shape(),x=w/2-r,y=h/2-r;
 s.moveTo(x,-h/2);
 for(const [i,a,b] of [[0,x,-y],[1,x,y],[2,-x,y],[3,-x,-y]]){
  s.absarc(a,b,r,(i-1)*Math.PI/2,i*Math.PI/2,false);
 }
 s.closePath();return s;
}

export function makePhone(map,{place,mesh,box,plane,orb,luxe,surf,flat,fade}){
 // Anchor the glass to the measured fingertip at F63. Local +Y goes up the screen.
 const sw=7.29,sh=15.83;
 const tilt=.184,aim=-.085,button=sh*(.5-783/909);
 const base=place(new T.Group(),[14.053,22.6624,7.608]);base.rotation.z=aim;
 const frame=place(new T.Group(),[0,-button*Math.sin(tilt),-button*Math.cos(tilt)],base);
 frame.rotation.x=Math.PI/2-tilt;
 const aluminum=luxe(0xcdd0d3,.32,.77),edge=luxe(0xf6f8fa,.18,.82),seal=surf(0x090a0e,.55);
 const glass=luxe(0x06080d,.095,.23,{clearcoat:1,clearcoatRoughness:.055});
 const graphite=surf(0x242428,.37,.57),rubber=surf(0x131316,.9);
 function layer(w,h,r,back,front,bevel,mat,parent=frame){
  const geo=new T.ExtrudeGeometry(outline(w-2*bevel,h-2*bevel,r-bevel),{
   depth:front-back-2*bevel,bevelThickness:bevel,bevelSize:bevel,bevelSegments:4,curveSegments:9
  });
  return mesh(geo,mat,[0,0,back+bevel],parent);
 }
 layer(7.58,16.11,1.22,-.875,-.7,.073,graphite);
 layer(7.8,16.34,1.34,-.84,-.104,.148,aluminum);
 layer(7.76,16.30,1.32,-.205,-.098,.042,edge);
 layer(7.67,16.21,1.275,-.13,-.065,.029,seal);
 layer(7.62,16.16,1.25,-.121,-.006,.053,glass);
 for(const [side,y,len] of [[-1,4.74,.76],[-1,3.15,1.42],[-1,1.36,1.42],[1,2.15,2.46]]){
  box([side*3.899,y,-.46],[.049,len+.11,.38],seal,.023,frame);
  box([side*3.935,y,-.46],[.102,len,.293],aluminum,.05,frame);
 }
 box([3.902,-4.24,-.46],[.025,2.02,.47],seal,.012,frame);
 box([3.916,-4.24,-.46],[.018,1.93,.38],glass,.008,frame);
 for(const s of [-1,1])for(const y of [-6.17,6.17])box([s*3.894,y,-.47],[.022,.093,.49],graphite,.01,frame);
 box([0,8.003,-.012],[1.66,.058,.04],seal,.019,frame);
 const panel=new T.ShapeGeometry(outline(sw,sh,1.085),24);
 const {position,uv}=panel.attributes;
 for(let i=0;i<position.count;i++)uv.setXY(i,.5+position.getX(i)/sw,.5+position.getY(i)/sh);
 const display=flat(0xffffff,{map,toneMapped:false});
 // A narrow softbox and a wider cool window in the cover glass travel with the sightline.
 display.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 eye;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
    eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz-position;`);
  shader.fragmentShader='varying vec3 eye;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 v=normalize(eye);
    float s=vMapUv.x-.58*vMapUv.y-2.0*v.x+.75*v.y;
    float band=smoothstep(-.04,.04,s)*(1.-smoothstep(.04,.48,s));
    float glow=pow(1.-abs(v.z),3.);
    outgoingLight=outgoingLight*vec3(.97,.98,.995)+vec3(.84,.91,1.)*(.0007+.013*band+.11*glow);
    #include <opaque_fragment>`);
 };
 const screen=mesh(panel,display,[0,0,0],frame,false);
 screen.receiveShadow=false;
 const iy=sh/2-.617;
 const island=layer(1.64,.51,.254,.002,.012,.003,flat(0x010103));island.position.y=iy;
 const lens=orb([.563,iy,.013],.15,luxe(0x141622,.18,.5),frame);lens.scale.z=.007;
 const optic=orb([.563,iy,.021],.096,luxe(0x0c1331,.09,.68),frame);optic.scale.z=.005;
 orb([.53,iy+.04,.026],.022,flat(0x567296),frame);

 // Low weighted fold-out cradle, lined with silicone where it meets the glass.
 const floor=4.655-7.608;
 const foot=place(new T.Group(),[0,.56,floor],base);
 layer(7.18,3.96,.63,.008,.16,.055,rubber,foot);
 layer(7.38,4.08,.65,.13,.395,.093,graphite,foot);
 layer(7.18,3.88,.61,.386,.432,.016,surf(0x343439,.48,.46),foot);
 box([0,.77,2.78],[4.4,.48,4.98],graphite,.22,foot).rotation.x=-tilt;
 box([0,.69,2.86],[4.3,.42,4.98],rubber,.18,foot).rotation.x=-tilt;
 for(const side of [-1,1]){
  const x=side*2.25;
  box([x,-.035,floor+.529],[.82,1.28,.23],graphite,.11,base);
  box([x,-.614,floor+.944],[.84,.33,1.09],graphite,.15,base).rotation.x=-tilt;
  box([x,-.494,floor+.99],[.745,.16,1.01],rubber,.079,base).rotation.x=-tilt;
  box([x,-.65,floor+1.32],[.795,.228,.244],aluminum,.103,base).rotation.x=-tilt;
 }
 for(const [w,h,opacity,y] of [[14,8,.62,.5],[10,5.7,.94,0],[12,8,.4,1.65]]){
  plane([0,y,.006],w,h,flat(0x0c0807,{transparent:true,map:fade,depthWrite:false,opacity}),foot);
 }
 return {frame,screen,button,sw,sh};
}
