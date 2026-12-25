import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const {PI,cos,sin}=Math, tau=PI*2;
const polar=(a,r,z)=>[r*cos(a),r*sin(a),z];
const loop=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(tau*i/n));

// Batch the repeated jewellery without baking the moving crown into the plinth.
function batch(parent){
  const groups=new Map();
  for(const o of parent.children){
    if(!o.isMesh || !o.geometry.index || o.geometry.attributes.color)continue;
    if(!groups.has(o.material))groups.set(o.material,[]);
    groups.get(o.material).push(o);
  }
  for(const [mat,parts] of groups){
    if(parts.length<2)continue;
    const shape=mergeGeometries(parts.map(o=>{
      o.updateMatrix();parent.remove(o);
      return o.geometry.clone().applyMatrix4(o.matrix);
    }));
    const obj=new T.Mesh(shape,mat);obj.receiveShadow=true;parent.add(obj);
  }
}

export function buildNoel({place,mesh,ring,orb,line,luxe,halo,champagne,brass,lamp}){
  const base=place(new T.Group(),[-24,20,4.66]),tree=place(new T.Group(),[0,0,2.22],base);
  const pearl=luxe(0xfff3de,.23,.12),ruby=luxe(0xcc0826,.15,.32,{emissive:0x330008});
  const jade=luxe(0x034338,.21,.4),rim=luxe(0xffc764,.24,.68,{emissive:0x371c03});
  const enamel=luxe(0xffffff,.28,.24,{vertexColors:true,clearcoat:.78,clearcoatRoughness:.23});
  function turn(profile,material,parent=base){
    const g=new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),112);
    g.rotateX(PI/2);return mesh(g,material,[0,0,0],parent);
  }
  turn([[.01,.01],[3.62,.01],[3.89,.11],[4,.24],[4,.4],[3.96,.54],[4,.7],[4,1.47],[4.05,1.62],[3.99,1.82],[3.86,1.94],[3.56,2.05],[3.32,2.13],[3.14,2.17],[.01,2.18]],pearl);
  turn([[3.99,.61],[4.022,.7],[4.022,1.38],[4,1.44]],jade);
  for(const [r,z,w,m] of [[3.9,.15,.1,brass],[4,.34,.08,rim],[4.01,.65,.051,rim],[4.012,1.42,.055,rim],[4.01,1.73,.091,brass],[3.77,1.977,.034,rim],[3.29,2.12,.07,brass],[2.87,2.18,.031,champagne],[1.58,2.2,.13,rim]])ring([0,0,z],r,w,m,base);
  for(const sign of [-1,1])line(loop(360,a=>polar(a,4.033,1.035+sign*.30*sin(12*a))),.034,rim,base);
  for(let j=0;j<24;j++){
    const a=tau*(j+.5)/24;
    orb(polar(a,4.043,1.037),.115,champagne,base);
    orb(polar(a,4.115,1.037),.082,j%3?pearl:ruby,base);
  }
  turn([[.01,0],[1.42,0],[1.19,.39],[.64,.68],[.5,2.24],[0,2.28]],brass,tree);

  for(const [k,[z,r,d,count]] of [[1.36,4.26,4.87,14],[3.6,3.61,4.48,12],[5.81,2.99,4.14,10],[7.93,2.12,4.05,8]].entries()){
    const n=count*16, vertices=[],faces=[],colors=[],geo=new T.BufferGeometry();
    const bands=[[.22,-.33],[.79,-.23],[.95,-.12],[.994,.015],[1,.12],[.973,.22],[.935,.32],[.87,.51],[.801,.75],[.745,.99],[.70,1.22],[.65,1.46],[.54,d*.47],[.38,d*.65],[.22,d*.82],[.08,d*.96],[.005,d]];
    function point(a,i){
      const [ratio,h]=bands[i],u=Math.max(0,h/d),v=count*(a+.31*k-.19*u);
      const flute=.5+.5*cos(v),tip=Math.pow(flute,2);
      const depth=(1-u)*(.125*tip-.055+.016*cos(2*v));
      const wave=(.15-.35*flute+.047*cos(5*a+k))*(1-u)**2;
      return polar(a,r*ratio*(1+depth),z+h+wave);
    }
    const shade=new T.Color(0x01382e),lit=new T.Color(0x049975);
    for(let i=0;i<bands.length;i++)for(let j=0;j<n;j++){
      const a=tau*j/n,u=Math.max(0,bands[i][1]/d);
      vertices.push(...point(a,i));
      const relief=cos(count*(a+.31*k-.19*u));
      const tint=shade.clone().lerp(lit,.54+.35*relief+.06*cos(3*a));
      tint.multiplyScalar(i<4?.27:i===4?.53:i<=6?1.24:1-.68*u);
      colors.push(...tint.toArray());
      if(i){const b=i*n+j,c=i*n+(j+1)%n;faces.push(b-n,c-n,c,b-n,c,b)}
    }
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geo.setIndex(faces);geo.computeVertexNormals();mesh(geo,enamel,[0,0,0],tree);
    line(loop(n,a=>point(a,4)),.052,rim,tree);
    garland(k,z,r);
  }
  function garland(k,z,r){
    const path=[];
    for(let j=0;j<=120;j++){
      const a=tau*j/120+k*.36,h=.75+.36*cos(4*a+k);
      const p=polar(a,r*(1.045-h*.195),z+h);path.push(p);
      if(j===120||j%10)continue;
      if(j%20===0){
        orb(p,.138,lamp,tree);halo(p,1.33,.59,tree);
      }else{
        const accent=j===[10,90,50,70][k];
        const size=accent?(k===1?.415:.34):.262-.014*k;
        const mat=accent?ruby:((j-10)/20+k)%2?champagne:pearl;
        orb(p,size,mat,tree);
        orb([p[0],p[1],p[2]+size*.95],size*.36,rim,tree).scale.z*=.62;
        if(accent)ring([p[0],p[1],p[2]+size*.82],size*.57,.023,champagne,tree);
      }
    }
    line(path,.046,rim,tree);
  }

  function topper(){
    const z=13.25;
    turn([[.16,11.47],[.31,11.67],[.3,11.8],[.15,11.97],[.14,12.86]],rim,tree);
    ring([0,0,11.79],.29,.065,champagne,tree);
    const star=luxe(0xffbd40,.21,.62,{emissive:0xaf590a,emissiveIntensity:.6,side:T.DoubleSide});
    const border=luxe(0xffde8a,.2,.56,{emissive:0x9a5710,side:T.DoubleSide});
    function point(i,r,y){
      const a=i*PI/5,dist=(i%2?.87:1.86)*r;
      return [dist*sin(a),y,z+dist*cos(a)];
    }
    const facets=[],edges=[];
    function strip(i,j,r1,r2,y1,y2){
      const a=point(i,r1,y1),b=point(j,r1,y1),c=point(j,r2,y2),d=point(i,r2,y2);
      edges.push(...a,...b,...c,...a,...c,...d);
    }
    for(let i=0;i<10;i++){
      strip(i,i+1,1,1,-.104,.104);
      for(const side of [-1,1]){
        strip(i,i+1,1,.93,.104*side,.195*side);
        strip(i,i+1,.93,.82,.195*side,.178*side);
        facets.push(...point(i,.82,.178*side),...point(i+1,.82,.178*side),0,.627*side,z);
      }
    }
    for(const [v,m] of [[facets,star],[edges,border]]){
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));
      g.computeVertexNormals();mesh(g,m,[0,0,0],tree);
    }
    for(const s of [-1,1]){
      ring([0,.586*s,z],.272,.052,champagne,tree).rotation.x=PI/2;
      orb([0,.61*s,z],.234,lamp,tree).scale.y*=.48;
      halo([0,.76*s,z],2.4,.62,tree);
    }
    halo([0,0,z],5.75,.22,tree);
  }
  topper();batch(base);
  if(!new URLSearchParams(location.search).has('parts'))batch(tree);
  return tree;
}
