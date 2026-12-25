// Original C3 illustration, with its own copy of C3's random sequence.
function cover(g){
 let seed=516;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 g.save();g.translate(210,327);g.scale(1.065,1.065);g.translate(-210,-263.5);
 g.beginPath();g.roundRect(46,111,328,305,17);g.clip();
 g.fillStyle='#263458';g.fillRect(46,111,328,305);
 g.fillStyle='#fcd79c';g.beginPath();g.arc(237,224,69,0,2*Math.PI);g.fill();
 g.fillStyle='#fef7e5';
 for(let i=0;i<75;i++)g.fillRect(rand()*420,rand()*360,rand()*4+1,2);
 for(let i=0;i<36;i++){
  g.fillStyle=i<18?'#54547c':'#11152b';
  const x=(i%18)*20+30,y=rand()*95+267+Math.floor(i/18)*41;
  g.fillRect(x,y,22,175);g.fillStyle='#ffca79';
  for(let j=0;j<7;j++)if(rand()<.64)g.fillRect(x+5,y+9*j+5,3,4);
 }
 g.restore();
}

export function player(texture){
 const ivory='#fff2d8',ink='#101321',white='#fcfbf7';
 const map=texture(840,1818,()=>{}),g=map.image.getContext('2d');
 g.scale(2,2);
 function pill(x,y,w,h,r,c){g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
 function label(text,x,y,font,c){g.font=font;g.textAlign='center';g.fillStyle=c;g.fillText(text,x,y)}
 function triangle(){g.fill(new Path2D('M-11 -19 Q-11 -22 -7 -20 L22 -2 Q25 0 22 2 L-7 20 Q-11 22 -11 19 Z'))}
 const top=g.createLinearGradient(0,0,0,175);
 top.addColorStop(0,'#32394c');top.addColorStop(1,ink);
 g.fillStyle=top;g.fillRect(0,0,420,909);
 label('20:24',78,45,'bold 22px Arial',white);
 for(let j=0;j<4;j++)pill(288+7*j,45-5-j*4,5,5+j*4,2,white);
 g.strokeStyle=white;g.lineWidth=3.7;g.lineCap='round';
 g.stroke(new Path2D('M324 32 Q335 23 346 32 M328 37 Q335 31 342 37'));
 pill(332,39,6,6,3,white);
 pill(354,28,31,16,4,'#acacaf');pill(356,30,27,12,3,ink);pill(357,31,22,10,2,white);pill(387,33,2,6,1,white);
 label('N O Ë L',210,120,'500 21px Arial','#efd8b3');
 cover(g);
 label('La La Land',210,550,'bold 35px Georgia',ivory);
 label('P I A N O',210,592,'19px Arial',ivory);
 for(const dir of [-1,1]){
  g.save();g.translate(210+dir*125,783);g.scale(dir*.69,.69);g.fillStyle=ivory;
  g.translate(-21,0);triangle();g.translate(32,0);triangle();g.restore();
 }
 pill(143,881,134,6,3,ivory);
 function draw(f){
  const progress=Math.min(1,Math.max(0,(f/30-2.08)/37.72));
  g.fillStyle=ink;g.fillRect(25,630,370,51);g.fillRect(135,707,150,152);
  pill(43,652,334,4,2,'#9b9289');
  if(progress>0)pill(43,652,334*progress,4,2,ivory);
  pill(36+334*progress,647,14,14,7,'#ffe5ab');
  const press=f<63?0:Math.max(0,1-(f-63)/5);
  g.save();g.translate(210,783);
  if(f>=63&&f<73){
   const t=(f-63)/10;
   g.beginPath();g.arc(0,0,42+27*t,0,2*Math.PI);g.lineWidth=4;
   g.strokeStyle=`rgba(255,213,151,${.82*(1-t)})`;g.stroke();
  }
  g.scale(1-.12*press,1-.12*press);
  pill(-48,-48,96,96,48,`rgb(255,${242-46*press},${216-97*press})`);
  g.fillStyle=ink;
  if(f<63)triangle();else{pill(-14,-18,10,36,3,ink);pill(4,-18,10,36,3,ink)}
  g.restore();map.needsUpdate=true;
  return progress;
 }
 return {map,draw};
}
