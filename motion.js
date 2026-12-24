/* Scroll drives the reversible transfer. A visible-time clock drives the 3D orbits. */
(()=>{
'use strict';
const layer=document.querySelector('#transit'),ctx=layer.getContext('2d');
const strip=document.querySelector('#relay'),flight=document.querySelector('#orbit-flight');
const robotPoster=flight.querySelector('.pose');
const studio=document.querySelector('.studio'),nav=document.querySelector('header'),lanes=document.querySelector('#lanes');
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
const {sin,cos,PI,min,max,abs}=Math, TAU=2*PI;
const mix=(a,b,t)=>a+(b-a)*t,unit=x=>min(1,max(0,x));
const ease=(a,b,x)=>{const k=unit((x-a)/(b-a));return k*k*(3-2*k)};
let seed=283,raf=0,shown=false;
const random=()=>((seed=seed*16807%2147483647)/2147483647);
const lights=Array.from({length:540},(_,i)=>({angle:TAU*random(),chord:random(),drift:random(),v:random(),i}));
// The artwork comes from the toolkit, including the PNG mark. Keep the
// duplicate marquee runs and repeated Spring icons out of the texture atlas.
const skillImages=new Map();
for(const img of lanes.querySelectorAll('.run:not(.duplicate) .chip img')){
 const name=img.getAttribute('src').split('/').pop().split('.')[0];
 if(!skillImages.has(name))skillImages.set(name,img);
}
const order=['java','react','python','docker','springboot','redis','postgresql','git',
 'fastapi','github','googlegemini','mongodb','vscode','apachekafka','supabase','postman',
 'intellij','mysql','springsecurity','langchain','vercel','meta','streamlit','hibernate',
 'jsonwebtokens','spring','langgraph','maven','render','qdrant','flyway',
 'javascript','kubernetes','junit','githubactions','tailwindcss','numpy','linux',
 'html5','css3','lua','jenkins','swagger','nginx','reactrouter'];
const icons=order.map(name=>skillImages.get(name)).filter(Boolean);
let atlasDirty=true;
for(const img of icons)if(!img.complete)img.addEventListener('load',()=>{atlasDirty=true;schedule();},{once:true});
const rows=Array.from(lanes.querySelectorAll('.belt'),belt=>({belt,marks:[...belt.querySelectorAll('.chip img')]}));
const vertices=[];
for(const z of [-1,1])for(const y of [-1,1])for(const x of [-1,1])vertices.push([x,y,z]);
const sides=[[0,1,3,2],[4,5,7,6],[0,4,6,2],[1,5,7,3],[0,1,5,4],[2,3,7,6]];
const blocks=[];
for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)for(let c=-2;c<=2;c++){
 const i=blocks.length;
 blocks.push({a,b,c,i,spin:random()-.5,r:random(),angle:TAU*random()});
}
function rotate(x,y,z,u,v,w){
 const a=x*cos(u)-z*sin(u),b=z*cos(u)+x*sin(u),d=y*cos(v)+b*sin(v);
 return [a*cos(w)-d*sin(w),d*cos(w)+a*sin(w),b*cos(v)-y*sin(v)];
}
function glow(x,y,r,alpha,tint='255,90,9'){
 if(r<.1||alpha<.002)return;
 const g=ctx.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,'rgba('+tint+','+alpha+')');
 g.addColorStop(.29,'rgba('+tint+','+alpha*.45+')');g.addColorStop(1,'rgba('+tint+',0)');
 ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
}
function path(points){
 ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);
 for(let j=1;j<points.length;j++)ctx.lineTo(points[j][0],points[j][1]);
 ctx.closePath();
}
function crystal(x,y,rad,spin,tilt,roll,detail,hot){
 if(rad<.22)return;
 const pts=vertices.map(([a,b,c])=>{
  const [u,v,d]=rotate(a,b,c,spin,tilt,roll),f=rad*7.4/(7.4-d);
  return [x+f*u,y+f*v,d];
 });
 const faces=sides.map((s,i)=>({s:s.map(k=>pts[k]),i,z:s.reduce((v,n)=>v+pts[n][2],0)})).sort((a,b)=>a.z-b.z);
 ctx.lineJoin='round';
 for(const {s,z,i} of faces){
  const deep=z<0;
  if(!detail&&deep)continue;
  if(gpu&&!deep&&ctx.globalAlpha>.34)depthFace(s);
  path(s);
  if(detail){
   const g=ctx.createLinearGradient(s[0][0],s[0][1],s[2][0],s[2][1]);
   g.addColorStop(0,'#fff2a9');g.addColorStop(.035,'#ff8f17');g.addColorStop(.13,'#f84b00b9');
   g.addColorStop(.43,i<4?'#f35b0068':'#ffac1888');
   g.addColorStop(.8,'#ff580888');g.addColorStop(.96,'#ff9e1b');g.addColorStop(1,'#fff6a6');
   ctx.fillStyle=g;
  }else ctx.fillStyle=['#fa560b','#ff761b','#be3102','#ffad32','#ffdc74','#ed4a02'][i];
  ctx.fill();
  ctx.lineWidth=detail?rad*.031+.7:max(.52,rad*.07);
  ctx.strokeStyle=deep?'#ff9017':i%2?'#fff9bc':'#ffe065';
  ctx.stroke();
  if(detail&&!deep){
   const edge=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
   ctx.lineWidth=.65;ctx.strokeStyle='#ffe67394';
   for(let j=1;j<5;j++){
    const k=j/5;
    for(const m of [0,1]){
     ctx.beginPath();ctx.moveTo(...edge(s[m],s[m+1],k));
     ctx.lineTo(...edge(s[(m+3)%4],s[(m+2)%4],k));ctx.stroke();
    }
   }
  }
 }
 if(detail){
  ctx.save();ctx.globalCompositeOperation='lighter';
  glow(x,y+rad*.17,rad*1.22,.58+hot*.32,'255,137,18');
  for(let i=0;i<8;i++)glow(pts[i][0],pts[i][1],rad*(i===3?.57:.29),.58,'255,163,62');
  ctx.restore();
 }
}
// A camera looks down the Z axis at two inclined orbits. Arc spacing opens up
// near the ends of each ellipse, where perspective would crowd the badges.
function orbits(w,height){
 const inner=w<670, width=min(w*.434,816),heightLimit=min(height*.391,width*.635);
 const total=min(icons.length,w>=1160?36:w>=900?31:w>=670?26:w>=450?22:w>=360?20:17);
 const outer=Math.round(total*.58);
 const radius=min(w*(inner ? .045 : .032),heightLimit*.186,35);
 return [
  {a:width,b:heightLimit,r:radius,bank:-.016,count:outer,from:0,speed:TAU/25},
  {a:width*.667,b:heightLimit*.544,r:radius*.845,bank:.019,count:total-outer,from:outer,speed:-TAU/20}
 ];
}
function project(track,phase,scene){
 const {a,b,bank}=track,{lens,x,y,spread}=scene;
 const angle=phase+.263*sin(phase*2)+.038*sin(phase*4);
 const u=cos(angle),v=sin(angle);
 const length=Math.sqrt(a*a-b*b);
 const k=length/lens;
 // Invert the perspective division for the desired screen-space angle.
 const s=(v+k)/(1+k*v),c=u*Math.sqrt(1-k*k)/(1+k*v);
 const z=length*s,scale=1/(1-z/lens);
 const X=a*Math.sqrt(1-k*k)*c,Y=b*(s-k);
 return {x:x+spread*scale*(X*cos(bank)-Y*sin(bank)),
         y:y+spread*scale*(Y*cos(bank)+X*sin(bank)),z,scale,u,v};
}
function drawTrack(track,phase,scene,alpha){
 if(alpha<.005)return;
 const {a,b,bank}=track;
 ctx.save();ctx.globalAlpha=alpha;
 ctx.translate(scene.x,scene.y);ctx.rotate(bank);
 const rx=a*scene.spread,ry=b*scene.spread;
 for(const d of [0,-.035]){
  ctx.beginPath();ctx.ellipse(0,0,rx*(1+d),ry*(1+d),0,0,TAU);
  ctx.lineWidth=d ? .68 : 1.12;
  ctx.strokeStyle=d?'#f483363b':'#ff8d3996';ctx.stroke();
 }
 ctx.restore();
 const direction=Math.sign(track.speed);
 for(let pass=0;pass<2;pass++){
  const tip=phase*1.63+pass*PI;
  let prev;
  for(let i=0;i<=18;i++){
   const q=project(track,tip-direction*(18-i)*.022,scene);
   if(prev){
    ctx.globalAlpha=alpha*(i/18)**2;
    ctx.strokeStyle='#ffb85c';ctx.lineWidth=1.65;
    ctx.beginPath();ctx.moveTo(prev.x,prev.y);ctx.lineTo(q.x,q.y);ctx.stroke();
   }
   prev=q;
  }
  ctx.globalAlpha=alpha;
  glow(prev.x,prev.y,16,.96);glow(prev.x,prev.y,5,1,'255,234,157');
 }
}
function placeBadges(tracks,scene,clock,progress,land,where){
 const medals=[],count=tracks[0].count+tracks[1].count;
 for(const track of tracks){
  const phase=clock*track.speed+(progress-1)*.86*(track.from?-1:1)+(track.from ? .24 : .06);
  for(let j=0;j<track.count;j++){
   const i=j+track.from;
   const p=project(track,phase+TAU*j/track.count,scene);
   // A double-sided coin can display another skill on its reverse on
   // smaller screens. Turn it at its thinnest edge so the change is hidden.
   const cycle=clock/10.6+(i*.381966)%1;
   const turn=PI*(Math.floor(cycle)+ease(.38,.62,cycle%1));
   const yaw=turn-.49*p.u+.19*sin(clock*.91+i*2.19);
   const face=Math.floor(cycle)+Number(cycle%1>=.5);
   const index=i+count*(face%Math.ceil((icons.length-i)/count));
   const tilt=.19*p.v+.14*cos(clock*.76+2.13*i);
   const roll=.11*sin(i*3.1+clock*.7)-.09*p.u;
   const [tx,ty]=where(i,icons[index]);
   // Preserve the orbit through the split. Stagger the final approach so
   // the marks stay distinct as they shrink into the moving toolkit.
   const travel=ease(.48+.12*(i%4)/3,1,land);
   const alpha=scene.opacity*(1-ease(.10,.78,travel))*(1-ease(.42,.87,land)*.33);
   if(alpha<.002)continue;
   medals.push({x:mix(p.x,tx,travel),y:mix(p.y,ty,travel),
     z:mix(p.z,scene.lens*.29,travel),r:mix(track.r*p.scale*scene.size,7,ease(.30,.88,land)),
     yaw,tilt,roll,alpha,index});
  }
 }
 return medals.sort((a,b)=>a.z-b.z);
}

// A lathed metal body, inset logo on both sides and a copper light strip.
// The two faces share the same artwork with opposite horizontal UVs.
function badgeRenderer(){
 const surface=document.createElement('canvas');
 const gl=surface.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true});
 if(!gl)return null;
 const pipeline=gl.createProgram();
 function compile(type,src){
  const shader=gl.createShader(type);
  gl.shaderSource(shader,'#version 300 es\nprecision highp float;\n'+src);
  gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
  gl.attachShader(pipeline,shader);gl.deleteShader(shader);
 }
 compile(gl.VERTEX_SHADER,`
  layout(location=0) in vec3 position;
  layout(location=1) in vec3 normal;
  layout(location=2) in float material;
  layout(location=3) in vec4 centerRadius;
  layout(location=4) in vec4 pose;
  layout(location=5) in float opacity;
  layout(location=6) in vec2 cover;
  uniform vec3 camera;
  uniform bool depthOnly;
  uniform float offsetY;
  out vec3 N;
  out vec2 uv;
  out vec2 local;
  flat out float kind;
  flat out float alpha;
  void main(){
   if(depthOnly){
    gl_Position=vec4(((cover-vec2(0.,offsetY))/camera.xy-.5)*vec2(2.,-2.),0.,1.);
    return;
   }
   float a=cos(pose.x),b=sin(pose.x),c=cos(pose.y),d=sin(pose.y),e=cos(pose.z),f=sin(pose.z);
   mat3 rotation=mat3(a*e-d*b*f,a*f+d*b*e,c*b, -c*f,c*e,-d, -b*e-d*a*f,-b*f+d*a*e,c*a);
   vec3 v=rotation*position*centerRadius.w;
   vec2 clip=centerRadius.xy-vec2(0.,offsetY)+v.xy/(1.0-v.z/(camera.z-centerRadius.z));
   gl_Position=vec4((clip/camera.xy-.5)*vec2(2.,-2.),-(centerRadius.z+v.z)/camera.z,1.);
   N=rotation*normal;
   local=position.xy*vec2(sign(position.z),1.);
   uv=(vec2(mod(pose.w,8.),floor(pose.w/8.))+.5+local*.69)/8.;
   kind=material;
   alpha=opacity;
  }`);
 compile(gl.FRAGMENT_SHADER,`
  uniform sampler2D marks;
  uniform bool depthOnly;
  in vec3 N;
  in vec2 uv;
  in vec2 local;
  flat in float kind;
  flat in float alpha;
  out vec4 color;
  void main(){
   if(depthOnly){color=vec4(0.);return;}
   vec3 n=normalize(N);
   vec3 light=normalize(vec3(-.5,-.78,.53));
   vec3 view=vec3(0.,0.,1.);
   vec3 R=reflect(-view,n);
   float high=pow(max(0.,dot(n,normalize(view+light))),24.);
   float low=pow(max(0.,dot(n,normalize(vec3(.24,.81,.52)))),10.);
   float stripe=pow(max(0.,1.-abs(R.y+.32*R.x+.31)),6.);
   vec3 copper=vec3(1.,.39,.085);
   vec3 c;
   if(kind<.5){
    c=mix(vec3(.061,.067,.086),vec3(.19,.19,.216),clamp(.42-.37*local.y-.18*local.x,0.,1.));
    c+=.08*high+.032*stripe;
    c+=copper*.09*pow(min(1.,length(local)),3.);
    vec4 ink=texture(marks,uv);
    if(max(abs(local.x),abs(local.y))<.715)c=c*(1.-ink.a)+ink.rgb;
   }else if(kind<1.5){
    c=vec3(.22,.19,.165)+vec3(.85,.84,.80)*(.69*high+.52*stripe+.28*max(0.,dot(n,light)))+copper*low;
   }else if(kind<2.5){
    c=vec3(.088,.069,.063)+copper*(.39*stripe+.72*low)+.26*high;
   }else{
    c=copper*(.81+.19*n.y)+vec3(.81,.64,.36)*(stripe+.56*high);
   }
   color=vec4(min(vec3(1.),c)*alpha,alpha);
  }`);
 gl.linkProgram(pipeline);
 if(!gl.getProgramParameter(pipeline,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pipeline));
 gl.useProgram(pipeline);
 const vertices=[],indices=[],segments=56;
 // Each pair is a separate strip, keeping hard edges between materials.
 const profile=[[0,.126],[.873,.126],[.895,.144],[.928,.154],[.973,.132],[1,.082],[1,.027],[1,0]];
 const materials=[0,2,3,1,1,2,3];
 for(const side of [-1,1])for(let k=0;k<profile.length-1;k++){
  const [r,z]=profile[k],[r2,z2]=profile[k+1],first=vertices.length/7;
  for(let j=0;j<segments;j++){
   const x=cos(TAU*j/segments),y=sin(TAU*j/segments);
   for(const [u,v] of [profile[k],profile[k+1]]){
    vertices.push(x*u,y*u,v*side,x*(z-z2),y*(z-z2),(r2-r)*side,materials[k]);
   }
   const a=first+2*j,b=first+2*((j+1)%segments);
   indices.push(a,a+1,b,b,a+1,b+1);
  }
 }
 function group(array,fields,start,perItem){
  const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,array,perItem?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);
  let offset=0;
  for(const [j,n] of fields.entries()){
   gl.enableVertexAttribArray(start+j);
   gl.vertexAttribPointer(start+j,n,gl.FLOAT,false,fields.reduce((a,b)=>a+b)*4,offset);
   gl.vertexAttribDivisor(start+j,perItem?1:0);offset+=n*4;
  }
  return buffer;
 }
 const bodies=gl.createVertexArray();gl.bindVertexArray(bodies);
 group(new Float32Array(vertices),[3,3,1],0,false);
 const rows=new Float32Array(9*icons.length);
 const instances=group(rows,[4,4,1],3,true);
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
 const camera=gl.getUniformLocation(pipeline,'camera');
 const offsetY=gl.getUniformLocation(pipeline,'offsetY');
 const depthOnly=gl.getUniformLocation(pipeline,'depthOnly');
 const mask=gl.createVertexArray();gl.bindVertexArray(mask);
 const blocker=gl.createBuffer();
 gl.bindBuffer(gl.ARRAY_BUFFER,blocker);
 gl.bufferData(gl.ARRAY_BUFFER,occlusion.byteLength,gl.DYNAMIC_DRAW);
 gl.enableVertexAttribArray(6);gl.vertexAttribPointer(6,2,gl.FLOAT,false,0,0);
 gl.bindVertexArray(null);
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
 const texture=document.createElement('canvas'),pen=texture.getContext('2d');
 texture.width=texture.height=8*128;
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
 gl.clearColor(0,0,0,0);
 // A transparent WebGL layer avoids reading the GPU back into a 2D canvas.
 // Bound the drawing buffer to the badges rather than the whole screen.
 surface.id='skill-orbits';surface.setAttribute('aria-hidden','true');
 surface.hidden=true;
 surface.style.cssText='position:fixed;left:0;top:0;width:100%;height:auto;z-index:4;pointer-events:none';
 surface.addEventListener('webglcontextlost',e=>{e.preventDefault();surface.hidden=true;gpu=null;schedule();});
 surface.addEventListener('webglcontextrestored',()=>{surface.remove();tried=false;atlasDirty=true;schedule();});
 layer.after(surface);
 function draw(medals,lens,dpr,w,h,top){
  if(atlasDirty){
   pen.clearRect(0,0,texture.width,texture.height);
   icons.forEach((img,i)=>{
    if(img.complete&&img.naturalWidth)pen.drawImage(img,i%8*128+5,Math.floor(i/8)*128+5,118,118);
   });
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,texture);
   gl.generateMipmap(gl.TEXTURE_2D);atlasDirty=false;
  }
  let low=h,high=top;
  for(const m of medals){low=min(low,m.y-m.r*1.1);high=max(high,m.y+m.r*1.1);}
  const start=max(top,Math.floor(low)-3);
  const span=min(h-top,max(128,128*Math.ceil((high-start+4)/128)));
  const width=Math.round(w*dpr),height=Math.round(span*dpr);
  if(surface.width!==width)surface.width=width;
  if(surface.height!==height)surface.height=height;
  surface.style.transform='translate3d(0,'+start+'px,0)';
  if(surface.hidden)surface.hidden=false;
  gl.viewport(0,0,width,height);
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.uniform3f(camera,w,span,lens);
  gl.uniform1f(offsetY,start);
  // Use the exact projected faces of the crystal and its fragments as a
  // depth prepass. Only coins in front of the crystal cover its surface.
  if(occlusionLength){
   gl.bindVertexArray(mask);
   gl.uniform1i(depthOnly,1);
   gl.bindBuffer(gl.ARRAY_BUFFER,blocker);
   gl.bufferSubData(gl.ARRAY_BUFFER,0,occlusion,0,occlusionLength);
   gl.drawArrays(gl.TRIANGLES,0,occlusionLength/2);
  }
  gl.bindVertexArray(bodies);
  gl.uniform1i(depthOnly,0);
  let ptr=0;
  medals.forEach(({x,y,z,r,yaw,tilt,roll,index,alpha})=>{
   rows[ptr++]=x;rows[ptr++]=y;
   rows[ptr++]=z;rows[ptr++]=r;
   rows[ptr++]=yaw;rows[ptr++]=tilt;rows[ptr++]=roll;rows[ptr++]=index;rows[ptr++]=alpha;
  });
  gl.bindBuffer(gl.ARRAY_BUFFER,instances);gl.bufferSubData(gl.ARRAY_BUFFER,0,rows);
  gl.drawElementsInstanced(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0,medals.length);
 }
 return {draw,hide:()=>{surface.hidden=true;}};
}
let gpu,tried=false,slow=0;
const occlusion=new Float32Array(126*6*6*2);
let occlusionLength=0;
function depthFace(points){
 for(const j of [0,1,2,0,2,3]){
  occlusion[occlusionLength++]=points[j][0];
  occlusion[occlusionLength++]=points[j][1];
 }
}
// Project the same body axes on browsers without an accelerated context.
function paintCoin({x,y,r,yaw,tilt,roll,index,alpha}){
 const img=icons[index];
 if(!img?.naturalWidth)return;
 const a=cos(yaw),b=sin(yaw),c=cos(tilt),d=sin(tilt),e=cos(roll),f=sin(roll);
 const side=a<0?-1:1;
 const U=(a*e-d*b*f)*side,V=(a*f+d*b*e)*side,X=-c*f,Y=c*e;
 const dx=(-b*e-d*a*f)*side*r,dy=(-b*f+d*a*e)*side*r;
 ctx.save();ctx.translate(x,y);ctx.globalAlpha=alpha;
 // The tangent plane can be edge-on, so draw the cylindrical wall first.
 const angle=Math.atan2(dy,dx),width=Math.hypot(dx,dy)*.28;
 ctx.save();ctx.rotate(angle);
 const metal=ctx.createLinearGradient(0,-r,0,r);
 for(const [t,col] of [[0,'#dda372'],[.18,'#563825'],[.46,'#231c18'],[.74,'#9c6c42'],[1,'#381b10']])metal.addColorStop(t,col);
 ctx.fillStyle=metal;ctx.fillRect(-width/2,-r,width,2*r);
 ctx.fillStyle='#ff762c';ctx.fillRect(-width*.09,-r,width*.18,2*r);
 ctx.restore();
 if(abs(a)>.009){
  ctx.save();ctx.translate(-dx*.14,-dy*.14);ctx.transform(U,V,X,Y,0,0);
  ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.fillStyle='#46281c';ctx.fill();ctx.restore();
  ctx.translate(dx*.14,dy*.14);ctx.transform(U,V,X,Y,0,0);
  const disk=(size,color)=>{ctx.beginPath();ctx.arc(0,0,size*r,0,TAU);ctx.fillStyle=color;ctx.fill();};
  const rim=ctx.createLinearGradient(-r,-r,r,r);
  for(const [t,color] of [[0,'#ff9857'],[.18,'#e7c7ae'],[.42,'#4e4542'],[.82,'#ac744d'],[1,'#ff742e']])rim.addColorStop(t,color);
  disk(1,rim);disk(.93,'#f17431');
  const face=ctx.createLinearGradient(-.55*r,-r,.7*r,r);
  face.addColorStop(0,'#424147');face.addColorStop(.47,'#24242a');face.addColorStop(1,'#141216');
  disk(.895,face);ctx.drawImage(img,-.655*r,-.655*r,1.31*r,1.31*r);
 }
 ctx.restore();
}
function prepare(medals){
 occlusionLength=0;
 if(!medals.length){gpu?.hide();return false;}
 if(!tried){
  tried=true;
  try{gpu=badgeRenderer();}catch{gpu=null;}
 }
 return !!gpu;
}
function transfer(value){
 if((flight.transfer||0)===value)return;
 flight.transfer=value;
 robotPoster.style.maskImage=value>.45?
  'radial-gradient(ellipse 21% 20% at 17% 18%,transparent 58%,#000 99%)':'';
 document.dispatchEvent(new Event('robot-frame'));
}
let clock=0,previous=0;
function schedule(){if(!raf&&!document.hidden)raf=requestAnimationFrame(render);}
function hide(){
 previous=0;transfer(0);gpu?.hide();
 if(shown){layer.hidden=true;shown=false;}
}
function render(now){
 raf=0;
 if(document.hidden){previous=0;return;}
 const rect=strip.getBoundingClientRect(),h=innerHeight,w=document.documentElement.clientWidth;
 const center=rect.top+rect.height/2,short=w<670,top=nav.offsetHeight;
 const destinations=[];
 const enabled=!reduced.matches&&document.documentElement.classList.contains('has-companion');
 if(!enabled||rect.top>h+8||rect.bottom<top-h*.85){
  hide();return;
 }
 const start=min(h,rect.top+scrollY)+rect.height*.5;
 const end=min(start-175,h*.56,rect.height*.51+top+max(25,h*.15)),rise=ease(start,end,center);
 const burst=ease(end-min(42,rect.height*.1),top-rect.height*.39,center);
 const land=ease(.2,1,burst);
 if(rise<.002||land>=1){
  hide();return;
 }
 const playing=!lanes.classList.contains('paused')&&!document.querySelector('dialog[open]');
 if(playing){
  if(previous){
   const elapsed=now-previous;
   clock+=min(.25,elapsed/1000);
   // On a software WebGL driver the second context can be slower than
   // projecting the same poses directly. Continue on the same clock.
   if(gpu){
    slow=elapsed>68?slow+1:max(0,slow-1);
    if(slow>=6){gpu.hide();gpu=null;slow=0;}
   }
  }
  previous=now;
  schedule();
 }else previous=0;
 transfer(ease(.01,.18,rise)*(1-ease(.22,.71,burst)));
 const dpr=min(1.55,devicePixelRatio,2048/w);
 if(layer.width!==Math.round(w*dpr)||layer.height!==Math.round(h*dpr)){
  layer.width=Math.round(w*dpr);layer.height=Math.round(h*dpr);
 }
 const home=flight.getBoundingClientRect();
 const reach=ease(.0,.78,rise);
 const x=mix(home.left+home.width*.182,w*.5,ease(.13,.81,reach));
 const y=mix(home.top+home.height*.21,center,reach);
 const r=min(short?w*.116:w*.066,rect.height*.215,96);
 const zoom=ease(.03,.98,rise),radius=mix(home.width*.055,r,zoom);
 const tracks=orbits(w,rect.height),A=tracks[0].a,B=tracks[0].b*.82;
 const visible=ease(0,.12,rise),progress=rise+burst;
 const targets=new Map();
 if(land>0){
  for(const {belt,marks} of rows){
   const bounds=belt.getBoundingClientRect();
   if(bounds.top>h||bounds.bottom<top)continue;
   for(const img of marks){
    const dest=img.getBoundingClientRect(),px=dest.left+dest.width*.5,py=dest.top+dest.height*.5;
    if(px<18||px>w-18||py<top||py>h||dest.width<=0)continue;
    if(px<bounds.left||px>bounds.right)continue;
    const point=[px,py];
    targets.set(img.src,point);destinations.push(point);
   }
  }
 }
 const where=(i,icon)=>(icon&&targets.get(icon.src))||destinations[i%destinations.length]||[w*(i%8+1)/9,rect.bottom+h*.35];
 if(!shown){layer.hidden=false;shown=true;}
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
 ctx.save();ctx.beginPath();ctx.rect(0,top,w,h-top);ctx.clip();
 ctx.globalAlpha=visible;
 const orbit=ease(.40,.96,rise),full=orbit*(1-ease(.52,.97,land));
 const scene={x,y,lens:A*4.95,spread:orbit,opacity:orbit,size:.22+.78*orbit};
 const medals=orbit>0?placeBadges(tracks,scene,clock,progress,land,where):[];
 const accelerated=prepare(medals);
 glow(x,y,radius*3.2,.4*(1-land));
 if(full>.005){
  for(const t of tracks)drawTrack(t,clock*t.speed+progress*.63,scene,full);
 }
 const spin=.55+progress*1.83+clock*.42,tilt=.54+sin(progress*4.5+clock*.62)*.12,roll=-.19+.77*burst+.075*sin(clock*.78);
 ctx.globalCompositeOperation='lighter';
 for(const s of lights){
  if(short&&s.i>245)break;
  const a=s.angle+progress*.95+clock*(.08+s.drift*.082),k=(.28+s.chord*.94)*mix(.26,1,zoom);
  const [tx,ty]=where(s.i),v=ease(s.v*.28,1,land);
  const px=mix(x+A*cos(a)*k,tx,v),py=mix(y+B*sin(a)*k*1.47,ty,v);
  const alpha=unit(zoom*1.8)*(1-v)*(.32+.53*s.v)*(.7+.3*cos(s.angle*3+progress*16+clock*(.86+s.v)));
  ctx.globalAlpha=alpha;
  const size=.52+s.drift*1.72;
  ctx.fillStyle=s.v>.7?'#fff0af':'#ff7c1e';
  ctx.fillRect(px,py,size,size);
  if(s.i%9===0)glow(px,py,size*6,.62);
 }
 ctx.globalCompositeOperation='source-over';
 function coins(front){
  ctx.globalAlpha=1;
  for(let i=0;i<medals.length;i++){
   const m=medals[i];
   if((m.z>=0)!==front)continue;
   glow(m.x,m.y,m.r*1.55,.72*m.alpha,'3,3,5');
   if(!accelerated)paintCoin(m);
  }
  ctx.globalAlpha=1;
 }
 coins(false);
 const split=ease(.035,.84,burst);
 if(split<.24){
  ctx.globalAlpha=visible*(1-ease(.02,.24,split));
  crystal(x,y,radius,spin,tilt,roll,true,burst*4);
 }
 if(split>0){
  const bits=[];
  for(const p of blocks){
   const [u,v,d]=rotate(p.a,p.b,p.c,spin,tilt,roll),f=radius*.4*7.4/(7.4-d*.4);
   const a=p.angle+split*p.spin*3+clock*.33,u1=u*f+A*(.31+p.r*.6)*cos(a)*split;
   const v1=v*f+B*1.07*sin(a)*split;
   const [tx,ty]=where(p.i),m=ease(.1+p.r*.18,1,land);
   bits.push({x:mix(x+u1,tx,m),y:mix(y+v1,ty,m),d,r:f*.5*(1-.66*split)*(1-.65*m),a:p.spin*(9+clock*.19)*split,m});
  }
  for(const bit of bits.sort((a,b)=>a.d-b.d)){
   ctx.globalAlpha=ease(.02,.18,split)*(1-ease(.3,1,bit.m))*(1-split*.28);
   crystal(bit.x,bit.y,bit.r,spin+bit.a,tilt-bit.a,roll+bit.a,false,0);
  }
 }
 coins(true);
 if(accelerated){
  // Do not let the WebGL layer cover the toolkit as the badges land.
  if(land>.48){
   const cutoff=rect.bottom+12;
   for(const m of medals)m.alpha*=1-ease(cutoff-m.r,cutoff+10,m.y);
  }
  try{gpu.draw(medals,scene.lens,dpr,w,h,top);}
  catch{gpu.hide();gpu=null;schedule();}
 }
 if(land>.55)for(const [px,py] of destinations)glow(px,py,37,.65*sin(ease(.55,1,land)*PI));
 // Let moving fragments pass behind the heading, captions and controls.
 if(land>0){
  ctx.globalCompositeOperation='destination-out';ctx.globalAlpha=1;
  ctx.fillStyle='#000c';
  for(const el of document.querySelectorAll('#toolkit .heading,#toolkit .caption,.lane h3')){
   const q=el.getBoundingClientRect();
   ctx.fillRect(q.left-5,q.top-3,q.width+10,q.height+6);
  }
 }
 ctx.restore();
}
addEventListener('scroll',schedule,{passive:true});
addEventListener('resize',schedule);
document.addEventListener('visibilitychange',()=>{
 previous=0;
 if(document.hidden){cancelAnimationFrame(raf);raf=0;}
 else schedule();
});
new MutationObserver(schedule).observe(lanes,{attributeFilter:['class']});
const watchDialogs=new MutationObserver(schedule);
for(const el of document.querySelectorAll('dialog'))watchDialogs.observe(el,{attributeFilter:['open']});
reduced.addEventListener('change',schedule);
new MutationObserver(schedule).observe(document.documentElement,{attributeFilter:['class']});
new ResizeObserver(schedule).observe(studio);
schedule();
})();
