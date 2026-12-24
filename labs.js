/* Project simulators · Om Shewale
 * Five miniature working models sharing one orthographic geometry pipeline.
 * The same world transforms and projected faces serve WebGL, hit testing
 * and the software painter on browsers without an accelerated context.
 */
(() => {
  'use strict';
  const {cos,sin,PI,sqrt,abs,min,max,hypot}=Math;
  const TAU=PI*2,W=720,H=306,clamp=(x,a=0,b=1)=>max(a,min(b,x));
  const mix=(a,b,t)=>a+(b-a)*t;
  const smooth=t=>(t=clamp(t),t*t*(3-2*t));
  const rgbCache=new Map();
  const rgb=hex=>{
    if(!rgbCache.has(hex))rgbCache.set(hex,[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255));
    return rgbCache.get(hex);
  };
  const ink='#161922',metal='#3a404e',silver='#b4bdc9',ivory='#ffefda',pearl='#fff9f1',
    coal='#0e1018',orange='#ff702c',honey='#ffba52',mint='#52e6b0',red='#ff5144',blue='#73bbff',violet='#b89aff';
  const screen=(M,x=0,y=0,z=0)=>[M[9]+x*M[0]+y*M[3]+z*M[6],
    M[10]+x*M[1]+y*M[4]+z*M[7],M[11]+x*M[2]+y*M[5]+z*M[8]];
  // Column-major rigid frame. Local +Y is up and +Z faces the viewer.
  function at(parent,x=0,y=0,z=0,rx=0,ry=0,rz=0){
    const a=cos(rx),b=sin(rx),c=cos(ry),d=sin(ry),e=cos(rz),f=sin(rz);
    const m=[c*e,c*f,-d,b*d*e-a*f,b*d*f+a*e,b*c,a*d*e+b*f,a*d*f-b*e,a*c,x,y,z];
    if(parent)for(let j=0;j<12;j+=3){
      const X=m[j],Y=m[j+1],Z=m[j+2];
      for(let i=0;i<3;i++)m[j+i]=parent[i]*X+parent[i+3]*Y+parent[i+6]*Z+(j===9?parent[9+i]:0);
    }
    return m;
  }
  const ground=(p,x,y,z,yaw=0)=>at(at(p,x,y,z,0,yaw),0,0,0,-PI/2);
  function shader(gl){
    const pr=gl.createProgram();
    function compile(type,src){
      const s=gl.createShader(type);
      gl.shaderSource(s,'#version 300 es\nprecision highp float;\n'+src);
      gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(pr,s);gl.deleteShader(s);
    }
    compile(gl.VERTEX_SHADER,`
      layout(location=0) in vec3 position;
      layout(location=1) in vec3 tint;
      layout(location=2) in vec2 uv;
      layout(location=3) in float opacity;
      out vec3 hue;
      out vec2 coord;
      out float alpha;
      void main(){
        hue=tint;coord=uv;alpha=opacity;
        gl_Position=vec4(position.x/360.,position.y/153.,-position.z/950.,1.);
      }`);
    compile(gl.FRAGMENT_SHADER,`
      uniform sampler2D artwork;
      in vec3 hue;
      in vec2 coord;
      in float alpha;
      out vec4 outColor;
      void main(){
        if(coord.x<-.5){
          float f=max(0.,1.-length(vec2(coord.x+3.,coord.y)));
          outColor=vec4(hue,alpha*f*f);
        }else if(alpha<0.){
          vec4 a=texture(artwork,coord);
          if(a.a<.02)discard;
          outColor=vec4(a.rgb*a.a,a.a);
        }else{
          float sheen=.5+.5*cos(gl_FragCoord.x*.024+gl_FragCoord.y*.014);
          outColor=vec4(hue*(.97+.045*sheen),1.);
        }
      }`);
    gl.linkProgram(pr);
    if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr));
    gl.useProgram(pr);
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    [3,3,2,1].forEach((n,i)=>{
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,n,gl.FLOAT,false,36,[0,12,24,32][i]);
    });
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    return pr;
  }
  function renderer(canvas){
    let gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true});
    if(gl)try{shader(gl);}catch{gl=null;}
    let ctx=null;
    const surface=document.createElement('canvas'),pen=surface.getContext('2d',{willReadFrequently:!gl});
    surface.width=surface.height=1024;
    const textures=new Map(),n=surface.width;
    let sx=1,sy=1,row=0,dirty=true;
    // Cache the printed faces of miniature documents and instrument panels.
    function texture(key,w,h,draw){
      if(textures.has(key))return textures.get(key);
      const scale=min(3.5,640/max(w,h)),sw=Math.ceil(w*scale),sh=Math.ceil(h*scale);
      if(sx+sw+2>=n){sx=1;sy+=row+3;row=0;}
      if(sy+sh+2>=surface.height){
        // Retain dynamically referenced labels by growing the sheet vertically.
        const copy=document.createElement('canvas');
        copy.width=n;copy.height=surface.height;
        copy.getContext('2d').drawImage(surface,0,0);
        surface.height*=2;pen.drawImage(copy,0,0);
      }
      const stamp={x:sx,y:sy,w:sw,h:sh};
      pen.save();pen.translate(sx,sy);pen.scale(sw/w,sh/h);
      pen.beginPath();pen.rect(0,0,w,h);pen.clip();draw(pen,w,h);pen.restore();
      sx+=sw+3;row=max(row,sh);dirty=true;
      textures.set(key,stamp);
      return stamp;
    }
    let solid=[],printing=[],soft=[],hits=[],data=new Float32Array(100000),index=0;
    function begin(resetInk=false){
      solid=[];printing=[];soft=[];hits=[];
      if(resetInk||textures.size>48){textures.clear();surface.height=n;sx=sy=1;row=0;dirty=true;}
    }
    const shade=(c,nx,ny,nz,brightness,m)=>{
      const v=rgb(c);
      if(m>=1)return v;
      const key=clamp(-.47*nx+.78*ny+.41*nz);
      const bounce=clamp(.8*nx+.42*ny+.28*nz);
      const edge=(1-nz)**3;
      const spec=(clamp(.56*ny-.32*nx+.766*nz)**22+.62*clamp(.78*nx+.30*ny+.548*nz)**24);
      const lift=.31+.70*key+.28*bounce+.38*m*nz;
      const shine=(spec*(.57-m*.38)+edge*.24)*(1-m*.5);
      const hot=.16*clamp(-nx*.84-ny*.26+nz*.21);
      return [(v[0]*lift+shine+hot)*brightness,(v[1]*lift+shine+hot*.4)*brightness,(v[2]*(lift+.063)+shine*1.12+hot*.16)*brightness];
    };
    function poly(points,c,mat=0,br=1){
      const [a,b,d]=points;
      const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=d[0]-a[0],v=d[1]-a[1],w=d[2]-a[2];
      const nz=x*v-y*u;
      if(nz<=.000001)return;
      const nx=y*w-z*v,ny=z*u-x*w,len=hypot(nx,ny,nz);
      solid.push({points,color:shade(c,nx/len,ny/len,nz/len,br,mat)});
    }
    function rect(m,w,h,z=0){
      const x=w*.5,y=h*.5;
      return [screen(m,-x,y,z),screen(m,x,y,z),screen(m,x,-y,z),screen(m,-x,-y,z)];
    }
    function print(m,w,h,key,draw,z=0){
      if(m[8]<.005)return;
      const stamp=texture(key,w,h,draw);
      printing.push({points:rect(m,w,h,z),stamp});
    }
    function text(m,string,w,h,color=ivory,weight=700){
      print(m,w,h,string+':'+w+':'+h+color+weight,(p,w,h)=>{
        p.textAlign='center';p.textBaseline='middle';
        p.fillStyle=color;p.font=weight+' '+(h*.78)+'px Inter,Arial,sans-serif';
        p.fillText(string,w/2,h*.52,w);
      });
    }
    // Convex extrusions have a separate bevel ring on both sides.
    function extrude(m,outline,depth,c,bevel=0,mat=0,side=c){
      const z=depth*.5,k=min(bevel,z*.95);
      const shape=(level,edge)=>outline.map(([x,y,bx,by])=>screen(m,x-edge*bx,y-edge*by,level));
      const front=shape(z,k),back=shape(-z,k);
      poly(front,c,mat);poly(back.slice().reverse(),side,mat,.85);
      function join(a,b,face,br){
        for(let i=0;i<a.length;i++){
          const j=(i+1)%a.length;
          poly([a[i],b[i],b[j],a[j]],face,mat,br);
        }
      }
      if(k){
        const fa=shape(z-k,0),ba=shape(k-z,0);
        join(front,fa,c,1.22);join(fa,ba,side,.94);join(ba,back,side,.87);
      }else join(front,back,side,.96);
    }
    const contours=new Map();
    function box(m,w,h,depth,c,r=0,b=0,mat=0,side=c){
      r=min(r,w*.49,h*.49);
      const key=w+'_'+h+'_'+r;
      let points=contours.get(key);
      if(!points){
        points=[];
        const steps=r>8?5:r>3?3:r>0?2:0;
        for(let i=0;i<4;i++){
          const x=(i===0||i===3?1:-1),y=i<2?1:-1;
          if(!steps)points.push([x*w*.5,y*h*.5,x,y]);
          else for(let j=0;j<=steps;j++){
            const a=(i+j/steps)*PI*.5,dx=cos(a),dy=sin(a);
            points.push([x*(w*.5-r)+r*dx,y*(h*.5-r)+r*dy,dx,dy]);
          }
        }
        if(contours.size<200)contours.set(key,points);
      }
      extrude(m,points,depth,c,min(b,r||b),mat,side);
    }
    function disk(m,r,d,c,b=0,mat=0,count=r>25?44:r>8?26:14){
      const points=[];
      for(let i=0;i<count;i++){
        const x=cos(TAU*i/count),y=sin(TAU*i/count);
        points.push([r*x,r*y,x,y]);
      }
      extrude(m,points,d,c,b,mat);
    }
    function ring(m,r,d,c,thick=2,mat=0,start=0,amount=TAU){
      const steps=Math.ceil(amount*max(5,r*.21));
      let prev;
      for(let i=0;i<=steps;i++){
        const a=start+amount*i/steps,x=cos(a),y=sin(a);
        const vs=[[r,d],[r-thick,d],[r-thick,-d],[r,-d]].map(([l,z])=>screen(m,l*x,l*y,z*.5));
        if(prev)for(let j=0;j<4;j++){
          const k=(j+1)%4;
          poly([prev[j],vs[j],vs[k],prev[k]],c,mat);
        }
        prev=vs;
      }
    }
    function glow(m,w,h,c,intensity=.75){
      soft.push({points:rect(m,w,h),color:rgb(c),alpha:intensity});
    }
    function hit(m,w,h,value){
      hits.push({points:rect(m,w,h),value,z:m[11]});
    }
    // Keep the visible 3D surfaces and text inside the usable stage at every
    // angle. Exclude soft shadows and apply the same transform to picking.
    let zoom=1,shift=0;
    function fit(){
      let low=0,high=0,wide=0;
      for(const layer of [solid,printing])for(const face of layer){
        for(const p of face.points){
          low=min(low,p[1]);high=max(high,p[1]);wide=max(wide,abs(p[0]));
        }
      }
      const half=H/2-7;
      zoom=min(1,(W/2-8)/wide,2*half/(high-low));
      shift=clamp(0,-half-low*zoom,half-high*zoom);
    }
    function pick(X,Y){
      const x=(X-W/2)/zoom,y=(H/2-Y-shift)/zoom;
      const entry=hits.slice().sort((a,b)=>b.z-a.z).find(({points:[a,b,,d]})=>{
        const i=b[0]-a[0],j=b[1]-a[1],k=d[0]-a[0],l=d[1]-a[1];
        const r=i*l-j*k,dx=x-a[0],dy=y-a[1],p=(dx*l-dy*k)/r,q=(i*dy-j*dx)/r;
        return p>=0&&p<=1&&q>=0&&q<=1;
      });
      return entry?.value;
    }
    function batch(records){
      const texH=surface.height;
      index=0;
      for(const {points,color,stamp,alpha} of records){
        const [r,g,b]=color||[1,1,1];
        const count=points.length-2;
        if(index+27*count>data.length){
          const fresh=new Float32Array(max(data.length*2,index+count*27));
          fresh.set(data);data=fresh;
        }
        for(let i=1;i<=count;i++)for(let k=0;k<3;k++){
          const j=k===0?0:i+k-1,p=points[j];
          data[index++]=p[0]*zoom;data[index++]=p[1]*zoom+shift;data[index++]=p[2];
          data[index++]=r;data[index++]=g;data[index++]=b;
          const dx=j===1||j===2?1:0,dy=j>1?1:0;
          data[index++]=stamp?(stamp.x+dx*stamp.w)/n:alpha?dx*2-4:0;
          data[index++]=stamp?(stamp.y+dy*stamp.h)/texH:dy*2-1;
          data[index++]=stamp?-1:alpha||1;
        }
      }
      gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW,0,index);
      gl.drawArrays(gl.TRIANGLES,0,index/9);
    }
    let pixels,depth,atlas;
    // When the browser has no WebGL, rasterize the same faces using scanlines.
    // Per-pixel depth keeps the small legends visible on the tilted keycaps.
    function software(){
      ctx=ctx||canvas.getContext('2d');
      const w=canvas.width,h=canvas.height;
      if(!pixels||pixels.width!==w||pixels.height!==h){
        pixels=ctx.createImageData(w,h);
        depth=new Float32Array(w*h);
      }
      if(dirty&&printing.length){
        atlas=pen.getImageData(0,0,n,surface.height).data;
        dirty=false;
      }
      const out=pixels.data;
      out.fill(0);depth.fill(-999);
      function raster({points,color,stamp,alpha}){
        const pts=points.map(a=>[(a[0]*zoom/W+.5)*w,(.5-(a[1]*zoom+shift)/H)*h,a[2]]);
        const [a,b,c,d]=pts,v=stamp||alpha?d:c;
        const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
        const ex=v[0]-a[0],ey=v[1]-a[1],ez=v[2]-a[2];
        const det=dx*ey-dy*ex;
        if(abs(det)<.00001)return;
        const ux=ey/det,uy=-ex/det,vx=-dy/det,vy=dx/det;
        const zx=ux*dz+vx*ez,zy=uy*dz+vy*ez;
        const cs=color||[1,1,1];
        const r=255*cs[0],g=255*cs[1],bl=255*cs[2];
        let low=h,high=0;
        for(const p of pts){low=min(low,p[1]);high=max(high,p[1]);}
        for(let y=max(0,Math.ceil(low-.5));y<min(h,high-.5);y++){
          let left=w,right=0;
          for(let j=0;j<pts.length;j++){
            const q=pts[j],s=pts[(j+1)%pts.length];
            if((q[1]<=y+.5)===(s[1]<=y+.5))continue;
            const x=q[0]+(y+.5-q[1])*(s[0]-q[0])/(s[1]-q[1]);
            left=min(left,x);right=max(right,x);
          }
          const start=max(0,Math.ceil(left-.5)),end=min(w,right-.5);
          const sy=y+.5-a[1],sx=start+.5-a[0];
          let z=a[2]+zx*sx+zy*sy,u=ux*sx+uy*sy,vv=vx*sx+vy*sy;
          for(let x=start;x<end;x++,z+=zx,u+=ux,vv+=vx){
            const i=y*w+x;
            if(z<depth[i]-.0001)continue;
            const o=i*4;
            if(!stamp&&!alpha){
              depth[i]=z;out[o]=r;out[o+1]=g;out[o+2]=bl;out[o+3]=255;
            }else{
              let f,R=r,G=g,B=bl;
              if(stamp){
                const offset=((stamp.y+Math.floor(vv*stamp.h))*n+stamp.x+Math.floor(u*stamp.w))*4;
                R=atlas[offset];G=atlas[offset+1];B=atlas[offset+2];f=atlas[offset+3]/255;
              }else{
                const l=1-sqrt((2*u-1)**2+(2*vv-1)**2);
                if(l<=0)continue;
                f=l*l*alpha;
              }
              if(f<.003)continue;
              const opacity=f+(1-f)*out[o+3]/255;
              out[o]=mix(out[o],R,f/opacity);out[o+1]=mix(out[o+1],G,f/opacity);
              out[o+2]=mix(out[o+2],B,f/opacity);out[o+3]=255*opacity;
            }
          }
        }
      }
      solid.forEach(raster);printing.forEach(raster);soft.forEach(raster);
      ctx.putImageData(pixels,0,0);
    }
    function paint(){
      fit();
      if(!gl){software();return;}
      if(dirty){
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,surface);
        dirty=false;
      }
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      batch(solid);
      gl.enable(gl.BLEND);gl.depthMask(false);
      gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      batch(printing);
      gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      batch(soft);
      gl.depthMask(true);gl.disable(gl.BLEND);
    }
    return {begin,box,disk,ring,print,text,glow,poly,hit,pick,paint};
  }
  // Each model assembles from its own rigid parts as it enters the viewport.
  // Transforms also drive the projector used for touch picking.
  let reveal=1;
  function assemble(frame,index){
    if(reveal===1)return frame;
    const v=1-smooth((reveal-index*.073)/.78);
    const f=at(frame,0,98*v,132*v,.74*v,(index%2?1:-1)*v*.93,0);
    for(let i=0;i<9;i++)f[i]*=1-.65*v;
    return f;
  }
  function instrument(g,canvas){
    const narrow=()=>canvas && canvas.clientWidth<510;
    const {box,disk,ring,print,text,glow,poly,hit}=g;
    const line=(f,x,y,w,h,c,z=.35)=>box(at(f,x,y,z),w,h,.35,c,0,0,1);
    function shine(f,x,y,z,w,c,alpha=.65,h=w){glow(at(f,x,y,z),w,h,c,alpha);}
    function check(f,size,c,fail=false){
      const s=size/50;
      for(const [x,y,len,r] of fail?[[0,0,48,-.77],[0,0,48,.77]]:[[-13,-4,23,-.79],[7,1,45,.83]]){
        box(at(f,x*s,y*s,0,0,0,r),len*s,7*s,3,c,2,1,1);
      }
    }
    function foot(p,w,h,c){
      const f=ground(p,0,0,0);
      shine(f,0,0,-1,w*1.87,'#010103',.98,h*2);
      shine(f,0,0,0,w*1.93,c,.41,h*2.4);
      box(at(f,0,0,5),w+4,h+4,9,ink,12,3);
      box(at(f,0,0,11),w,h,3,c,11,1,1);
      box(at(f,0,0,16),w-1,h-1,9,metal,10,3);
      box(at(f,0,0,21),w-12,h-12,2,ink,9,.7);
      shine(f,0,0,23,w*1.16,c,.26,h*1.08);
    }
    function plinth(f,r,c){
      shine(f,0,0,-1,r*4,'#000000',1,r*4);
      shine(f,0,0,.2,r*4.35,c,.45,r*4.35);
      disk(at(f,0,0,6),r,12,metal,4);
      disk(at(f,0,0,13),r-2,3,c,1,1);
      disk(at(f,0,0,19),r-2,9,ink,2);
      ring(at(f,0,0,24),r-10,2,c,2,1);
      glow(at(f,0,0,25),r*2,r*2,c,.47);
    }
    function label(f,str,width=146,color=ivory){
      const loc=screen(f);
      const flat=at(null,...loc);
      text(flat,str,narrow()?width+14:width,narrow()?36:30,color,680);
    }
    function laptop(p,title,accent,drawScreen){
      const base=at(p,0,26,6);
      box(base,112,8,72,silver,3,1.5);
      box(at(base,0,4,0),101,2,49,ink,1,.5);
      const keypad=ground(base,0,5.3,0);
      print(keypad,94,43,'keys',(ctx)=>{
        ctx.fillStyle='#737483';
        for(let i=0;i<11;i++)for(let j=0;j<4;j++)ctx.fillRect(i*8.6,1+j*7,7,5);
        ctx.fillRect(25,31,42,5);
      });
      const lcd=at(base,0,40,-36,-.15);
      box(lcd,115,79,7,metal,8,2);
      box(at(lcd,0,0,3.4),108,72,3,coal,5,1);
      if(drawScreen){
        drawScreen(at(lcd,0,0,5.4));
        hit(at(base,0,5,0,-PI/2),112,72,'draft');
        return;
      }
      text(at(lcd,0,-1,5.4),title,96,34,accent);
      for(let j=0;j<3;j++)disk(at(lcd,-45+j*7,27,5.6),1.9,1,[red,honey,mint][j],0,1);
      line(lcd,0,-23,64,1.6,accent,5.5);
      shine(lcd,0,0,7,124,accent,.13,81);
    }
    function arch(p,accent,down,v){
      for(const s of [-1,1]){
        const leg=at(p,s*52,78,0);
        box(leg,24,114,49,metal,5,2.5);
        box(at(leg,0,2,25),16,104,3,ink,3,1);
        box(at(leg,0,0,27),5,81,1.6,accent,2,.8,1);
        shine(leg,0,0,28,28,accent,.43,112);
        box(at(leg,0,-46,0),34,23,58,silver,4,2);
        box(at(leg,0,-48,30),24,9,1,ink);
      }
      const top=at(p,0,135,0);
      box(top,139,31,60,metal,8,3);
      box(at(top,0,0,29.5),119,24,4,coal,5,1);
      text(at(top,0,0,32),v,101,24,ivory,760);
      box(at(top,0,-16,0),85,4,46,accent,1,1,1);
      const boom=at(p,-39,50,15,0,0,(1-down)*1.42);
      box(at(boom,40,0,0),82,10,8,ivory,1,1);
      for(let j=0;j<5;j++)box(at(boom,7+j*16,0,4.3,0,0,.25),8,10,1,accent,0,0,1);
      disk(at(boom,0,0,6),10,4,silver,1);
      disk(at(boom,0,0,9),6,2,accent,0,1);
    }
    function database(p,remaining,mysql,lit){
      for(let j=0;j<3;j++){
        const color=mysql?blue:remaining>j?orange:'#4b4b55';
        const layer=ground(p,0,39+j*30,0);
        disk(layer,50,26,metal,4);
        disk(at(layer,0,0,1),50.4,4,color,0,1);
        disk(at(layer,0,0,13),44,2,ink,.5);
        for(let i=0;i<3;i++)disk(at(p,-11+i*11,46+j*30,51),2.3,1,color,0,1);
      }
      const f=ground(p,0,114,0);
      ring(f,36,2,lit?(mysql?blue:orange):metal,3,1);
      text(at(f,0,0,1),mysql?'SQL':String(remaining),53,32,lit?ivory:silver);
      if(lit)shine(f,0,0,1,100,mysql?blue:orange,.28);
    }
    function signal(f,pass){
      const c=pass?mint:red;
      const head=at(f,0,89,0,0,-.24);
      disk(head,46,19,metal,5);
      disk(at(head,0,0,10),42,3,coal,1);
      ring(at(head,0,0,12),39,3,c,3,1);
      check(at(head,0,0,14),44,c,!pass);
      shine(head,0,0,17,110,c,.26);
      shine(f,0,87,-20,183,c,.31);
    }
    function kafka(f,scale){
      const cell=at(f,0,86,4,0,-.1);
      for(let i=0;i<5;i++){
        const branch=at(cell,0,0,0,0,0,TAU*i/5+.26);
        box(at(branch,22,0,-1),48,6,7,silver,2,1);
        const tip=at(branch,47,0,0);
        disk(tip,12+scale*2,13,ink,2);
        ring(at(tip,0,0,7),11,2,orange,3,1);
      }
      disk(cell,21,17,metal,2);
      ring(at(cell,0,0,9),19,3,orange,4,1);
      shine(cell,0,0,11,98,orange,.43);
    }
    // A mixed burst has two phases. Finish the admitted flights before the
    // barrier moves. A retry with no quota starts with the barrier already down.
    function gatewayFrame({mode,sent,allowed,remaining,route},t){
      const denied=sent-allowed;
      const exhausted=mode==='traffic' && route===0 && remaining===0;
      const split=!allowed?0:denied ? .39+.075*allowed : exhausted ? .86 : 1;
      const closing=denied>0 || exhausted;
      const down=!closing?0:!allowed?1:smooth((t-split)/.13);
      const flights=[];
      for(let j=0;j<sent;j++){
        const pass=j<allowed;
        const start=pass?0:split, end=pass?split:1;
        const index=pass?j:j-allowed, count=pass?allowed:denied;
        const phase=(t-start)/(end-start);
        const u=t>=end?1:clamp((phase-index*.2)/(1-(count-1)*.2));
        // Only admitted packets use the three-hop route. A refusal bounces
        // off the near side of the gate and returns along the client link.
        const hit=!pass && u>=.5;
        const distance=pass?3*u:.7*(hit?1-smooth((u-.62)/.38):smooth(u*2));
        flights.push({pass,u,hit,distance});
      }
      return {flights,down,blocked:t>=split && (denied>0 || (!sent && exhausted))};
    }
    function gateway(root,state,old,t){
      const {flights,down,blocked}=gatewayFrame(state,t);
      const publish=state.mode==='publish',rejected=blocked && state.route>0;
      const nodes=publish?['Manage','MySQL','Kafka','Gateway']:['Client','Gateway','Redis',rejected?'Rejected':blocked?'Blocked':state.sent?'Allowed':'Decision'];
      const x=[-261,-88,88,261],z=[32,-32,-32,32];
      const colors=publish?[ivory,blue,orange,mint]:[blue,blocked?red:orange,down?metal:orange,blocked?red:mint];
      const path=(i,t)=>at(root,mix(x[i],x[i+1],t),-60,mix(z[i],z[i+1],t),0,-Math.atan2(z[i+1]-z[i],x[i+1]-x[i]));
      for(let i=0;i<3;i++){
        const pair=path(i,.5),dim=down>0 && i>0;
        box(pair,73,8,39,ink,3,1);
        for(let j of [-1,1])box(at(pair,0,4,j*15),74,2,3,dim?metal:orange,0,0,1);
        for(let j of [-1,1])box(at(pair,0,5,j*4.3,0,j*.6),13,2,3,dim?metal:ivory,0,0,1);
      }
      for(let i=0;i<4;i++){
        const p=assemble(at(root,x[i],-80,z[i],0,i===0?.2:i===3?-.16:0),i);
        foot(p,142,110,colors[i]);
        if(i===0)laptop(p,publish?'v'+state.version:state.route===1?'POST':'GET',colors[0]);
        if(i===1){
          if(publish)database(p,3,true,true);
          else arch(p,colors[i],down,rejected?state.outcome:state.tenant);
        }
        if(i===2){
          if(publish)kafka(p,sin(t*PI));
          else database(p,state.remaining+flights.filter(f=>f.pass && f.u<2/3).length,false,!down);
        }
        if(i===3){
          if(publish)arch(p,mint,0,'v'+state.version);
          else signal(p,!blocked);
        }
        label(at(p,0,-19,67),nodes[i],138,i===3&&(state.sent||blocked)?colors[i]:ivory);
      }
      if(state.sent>1){
        for(let j=0;j<state.sent;j++){
          const p=at(root,221+j*26,-49,72);
          const f=flights[j],c=f.hit?red:f.u===1?mint:metal;
          disk(p,8,4,c,1,1);
          shine(p,0,0,3,28,c,.5);
        }
      }
      for(const {pass,u,hit,distance} of flights){
        if(!u||u>=1)continue;
        const i=Math.floor(distance),v=distance-i;
        const height=pass?42*sin(v*PI):30*sin(v*PI/.7)-12*v/.7;
        const packet=at(root,mix(x[i],x[i+1],v),-14+height,mix(z[i],z[i+1],v)+(pass?60:32),.39,t*6,.43);
        const c=hit?red:pass&&u>.84?mint:honey;
        box(packet,24,24,24,c,3,2);
        box(at(packet,0,0,12),13,13,1,ivory,1,0,1);
        shine(packet,0,0,17,72,c,.86);
      }
    }
    // Paper models are solids. Their typography and rules are printed onto
    // the front surface so the text stays attached as the camera moves.
    function sheet(f,w,h,color=pearl){
      box(f,w,h,4,color,6,1.5,.75);
    }
    function rule(f,x,y,w,c='#8b92a3',h=3){
      line(f,x+w/2,y,w,h,c,2.34);
    }
    function tri(f,points,c){
      const vs=points.map(v=>screen(f,...v));
      poly(vs,c,.83,1.17);poly(vs.reverse(),c,.83,1.17);
    }
    function plane(f){
      const tip=[44,0,0],tail=[-19,0,0],fold=[-24,0,-15],a=[-34,27,3],b=[-34,-27,2];
      tri(f,[a,tail,tip],pearl);tri(f,[b,tail,tip],orange);
      tri(f,[fold,tip,[-30,-4,5]],ivory);tri(f,[fold,tip,[-34,-16,0]],honey);
    }
    function spark(f,r,c){
      for(let i=0;i<4;i++){
        const a=at(f,0,0,0,0,0,i*PI/2);
        tri(a,[[0,0,8],[r,0,0],[r*.29,r*.29,1]],c);
        tri(a,[[0,0,8],[r*.29,r*.29,1],[0,r,0]],ivory);
      }
      shine(f,0,0,8,r*3,c,.39);
    }
    function mail(root,s,prev,t){
      const c=[orange,blue,honey,violet,red,mint][s.index];
      const open=smooth(t*2.5);
      const env=assemble(at(root,-221,-14,3,-.08,.33,.07),0);
      const tray=ground(root,-216,-101,0,.33);
      plinth(tray,102,orange);
      plinth(ground(root,216,-101,0,-.28),100,c);
      const fold=at(env,0,44,-20,-.55-(1-open)*1.12);
      tri(fold,[[-98,0,0],[0,77,0],[98,0,0]],'#e2591d');
      box(at(env,0,-12,-19),198,114,6,orange,7,2);
      const note=at(env,0,37+19*open,0,-.14,0,-.05);
      sheet(note,167,123);
      text(at(note,0,32,2.5),'Fri, 3 PM?',148,35,'#392139',740);
      rule(note,-62,9,121,'#e77a43',5);rule(note,-62,-5,85);
      rule(note,-62,-18,102);rule(note,-62,-30,92);
      box(at(env,0,-20,6),197,92,8,'#ce481b',5,2);
      tri(env,[[-99,-69,17],[-99,44,15],[26,-48,22]],'#ff9d4e');
      tri(env,[[99,-69,17],[99,44,15],[-26,-48,22]],'#ff8934');
      tri(env,[[-99,-69,24],[0,5,30],[99,-69,24]],'#ff6417');
      disk(at(env,0,-12,31),20,6,ink,2);
      text(at(env,0,-11,34.5),'@',30,28,ivory);
      const engine=assemble(at(root,0,7,-18,.03,-.08,-.18),1);
      for(let i=0;i<3;i++){
        const turn=at(engine,0,0,0,0,(i-1)*.85+(1-t)*1.93,i*1.1+(1-t)*1.8);
        ring(turn,54+i*6,4,i===1?c:silver,i===1?4:1.5,i===1?1:0);
      }
      spark(at(engine,-5,0,16),35,c);
      spark(at(engine,22,25,23),13,orange);
      label(at(engine,0,-93,62),s.tone,167,c);
      for(let j=0;j<2;j++){
        const path=at(root,j===0?-97:99,3,-8);
        for(let k=-2;k<=2;k++)disk(at(path,k*10,5*cos(.6*k),0),2,2,c,0,1);
      }
      const paper=assemble(at(root,218,-2+sin(PI*t)*9,0,-.09,-.37+.30*sin(t*PI),-.1),2);
      box(at(paper,-6,-6,-12),166,179,9,c,12,2);
      box(paper,172,181,15,metal,14,4);
      box(at(paper,0,0,8),160,168,4,ink,10,1);
      const page=at(paper,0,0,10);
      disk(at(page,-53,57,1),14,2,c,0,1);
      text(at(page,-53,57,2.2),'R',18,21,coal);
      text(at(page,20,57,1),'Reply',93,31,pearl);
      line(page,0,32,130,1.5,metal);
      const starts=['Friday at 3','I confirm','Works great!','Sorry for','Let’s confirm','3 PM works.'];
      if(t>.51)text(at(page,0,9,1),starts[s.index],144,29,ivory);
      for(let i=0;i<3;i++){
        const w=[128,118,92][i]*smooth((t-.54-i*.07)*5.6);
        if(w>1)line(page,-63+w*.5,-14-i*13,w,4,silver);
      }
      box(at(page,37,-64,1),55,17,1,c,6,0,1);
      line(page,-52,-64,21,4,silver);
      const travel=smooth(t);
      const small=at(root,mix(-132,113,travel),52+sin(travel*PI)*52,44,0,.35,-.5*cos(travel*PI)+.36);
      plane(small);
      shine(small,0,0,-8,142,c,.44);
    }
    function shield(f,c,mark){
      const pts=[[0,68],[-59,45],[-54,-10],[-38,-40],[0,-68],[38,-40],[54,-10],[59,45]];
      for(let i=0;i<pts.length;i++){
        const a=pts[i],b=pts[(i+1)%pts.length];
        tri(f,[[...a,0],[...b,0],[0,0,20]],i<4?'#393d50':'#292d40');
        const A=screen(f,...a,0),B=screen(f,...b,0),C=screen(f,...b,-17),D=screen(f,...a,-17);
        poly([A,D,C,B],metal);
        const bar=at(f,(a[0]+b[0])*.5,(a[1]+b[1])*.5,1,0,0,Math.atan2(b[1]-a[1],b[0]-a[0]));
        box(bar,hypot(a[0]-b[0],a[1]-b[1])+3,7,7,c,1,1,1);
      }
      if(mark==='check')check(at(f,0,1,23),65,c,false);
      else text(at(f,0,1,23),mark,86,mark==='!'?75:42,c,800);
      shine(f,0,0,30,165,c,.26);
    }
    function legal(root,s,old,t){
      const stage=s.index,pass=smooth(t);
      const face=assemble(at(root,-94,9,-7,-.45,.24,.085),0);
      for(let i=0;i<9;i++)face[i]*=.874;
      foot(at(root,-94,-119,-3,0,.2),281,135,orange);
      box(at(face,0,0,-10),226,249,16,metal,11,3);
      sheet(at(face,2,-3,0,0,0,-.065),207,229,ivory);
      sheet(at(face,0,0,6),202,231);
      const page=at(face,0,0,7);
      text(at(page,0,79,2.6),'Contract',176,38,'#242334',800);
      line(page,0,57,156,2,orange,1.5);
      box(at(page,0,112,3),90,25,12,metal,6,2);
      box(at(page,0,113,9),67,11,3,silver,3,1);
      const c=[orange,blue,honey,red,mint,mint][stage];
      for(let i=0;i<9;i++){
        if(i===3||i===4)continue;
        rule(page,-79,43-15*i,155-[0,18,32,0][i%4],'#868697',4);
      }
      line(page,0,-10,161,33,stage===3?'#ffb28d':'#ffda93',1.6);
      text(at(page,0,-10,2.4),'90 days',stage===2||stage===3?100:145,35,'#472017',800);
      const level=67-140*pass;
      if(t<1||stage===0){
        const beam=at(page,0,t<1?level:40,6);
        box(beam,222,3,3,c,1,0,1);
        shine(beam,0,0,3,337,c,.49,56);
      }
      const h=[53,35,-10,-10,-28,-39],v=mix(h[old.index],h[stage],pass);
      const lens=at(page,mix(128,[128,119,0,0,118,114][stage],pass),v,28,0,.13,.75);
      box(at(lens,0,-89,0),16,88,18,ink,6,2);
      box(at(lens,0,-59,0),17,22,19,silver,4,2);
      box(at(lens,0,-127,0),16,8,18,orange,2,1);
      ring(lens,55,12,metal,9);
      ring(at(lens,0,0,6),52,3,c,3,1);
      ring(at(lens,0,0,8),42,1,silver,2,1,.7,1.08);
      shine(lens,0,0,4,103,blue,.14);
      const pad=ground(root,191,-98,0,-.26);
      plinth(pad,89,c);
      const badge=assemble(at(root,196,18+sin(t*PI)*12,0,0,-.33+(1-t)*1.4,-.085),2);
      shield(badge,c,['PDF','§','90d','!','Aa','check'][stage]);
      shine(badge,0,0,-23,246,c,.39);
      label(at(root,191,-100,102),['Read PDF','Renewal','Notice period','High risk','Summary','Review'][stage],168,c);
    }
    function campus(root,room,c){
      const p=at(root,-232,-95,0,0,.24);
      foot(p,172,149,c);
      // A little lecture hall with a pediment, stone steps and four columns.
      box(at(p,0,74,-14),132,99,83,'#514652',5,2);
      for(let k=0;k<3;k++)box(at(p,0,26+6*k,25-9*k),158-k*8,7,86,silver,2,1);
      for(const i of [-3,-1,1,3]){
        const col=ground(p,i*21,81,39);
        disk(col,8,83,ivory,1);
        for(const side of [-1,1])disk(at(col,0,0,39*side),13,9,silver,1);
      }
      const roof=at(p,0,131,-5);
      box(roof,170,16,124,ivory,4,2);
      box(at(roof,0,-10,0),162,4,118,c,1,1,1);
      tri(roof,[[-83,8,62],[83,8,62],[0,49,62]],metal);
      tri(roof,[[-83,8,62],[0,49,62],[0,49,-60]],'#828ca7');
      tri(roof,[[-83,8,62],[0,49,-60],[-83,8,-60]],'#828ca7');
      tri(roof,[[83,8,62],[0,49,62],[0,49,-60]],ink);
      tri(roof,[[83,8,62],[0,49,-60],[83,8,-60]],ink);
      for(const i of [-1,1])box(at(roof,42*i,29,63,0,0,-.45*i),99,8,8,ivory,2,1);
      disk(at(roof,0,24,64),16,5,ink,1);
      if(c===red)text(at(roof,0,24,67),'!',24,35,red,830);
      else check(at(roof,0,24,68),20,mint);
      box(at(p,0,79,28),31,62,4,ink,2,1);
      box(at(p,0,79,31),22,49,2,c,0,0,1);
      shine(p,0,82,64,92,c,.46);
      if(room)label(at(p,0,1,103),'Room '+room,140);
    }
    function schedule(root,s,prev,t){
      const tone=s.conflict?red:mint;
      campus(root,s.room,tone);
      // Compensate for the timetable's tilted surface and use compact hour labels on phones.
      const slot=i=>['Mon','Tue','Wed'][i%3]+(i>2?' 10':' 9')+(narrow()?'':' AM');
      const board=assemble(at(root,99,-9,0),1);
      const base=ground(board,0,-29,0);
      glow(base,688,550,'#010105',.9);
      box(at(base,0,0,9),467,307,27,metal,19,6);
      box(at(base,0,0,22),454,294,7,ink,13,2);
      const pos=i=>[-143+(i%3)*143,Math.floor(i/3)*133-59];
      for(let i=0;i<6;i++){
        const [x,z]=pos(i),on=i===s.index&&t>.62,lab=s.room==='A'&&!(i%3);
        const tile=ground(board,x,5,z);
        const h=lab?29:15;
        box(at(tile,0,0,3),136,115,5,on?tone:lab?orange:metal,10,1,1);
        box(at(tile,0,0,h/2+5),132,110,h,lab?'#cf602c':'#343b49',10,3);
        const top=at(tile,0,0,h+6);
        text(at(top,0,26,0),slot(i),122,39,lab?ink:pearl);
        if(lab)text(at(top,0,-17,.2),'Lab',96,36,ink);
        else{
          line(top,0,-16,24,4,silver);line(top,0,-16,4,24,silver);
        }
        hit(top,140,118,i);
      }
      const [a,b]=pos(prev.index),[x,z]=pos(s.index),u=smooth(t);
      const shift=sin(t*PI)*58;
      const lecture=ground(board,mix(a,x,u),31+(s.conflict?16:0)+shift,mix(b,z,u));
      box(lecture,129,109,19,tone,10,3);
      text(at(lecture,0,24,10),slot(s.index),121,39,'#19151d');
      text(at(lecture,0,-16,10),s.conflict?'Clash':'Lecture',115,35,'#19151d',800);
      shine(lecture,0,0,-19,220,tone,.35,178);
      if(t>.8)hit(at(lecture,0,0,12),129,109,s.index);
    }
    // ResuMint. The chip, workstation and paper racks are pickable solid objects.
    // Only the ink on their faces is a texture. Camera, light and hit tests share transforms.
    function resume(root,s,prev,t,clock){
      const d=s.draft, layout=s.template, turn=s.index===2, ready=s.index===3;
      const phase=clock*.001, f=smooth(t), pulse=(1+sin(phase*3))*.5;
      const flow=s.action==='generate'?smooth(t):1;
      const teal='#49e2cb', steel='#586075', white='#fffdf7';
      const name=d.name||'Your name';
      const small=(p,k)=>{for(let n=0;n<9;n++)p[n]*=k;return p;};
      const tint=['#24283b','#3264c4','#183144','#155fa5','#db6422'];
      const drawText=(c,v,x,y,size,weight,col,w,align='left',family='Inter')=>{
        c.fillStyle=col;c.textAlign=align;c.textBaseline='middle';
        c.font=weight+' '+size+'px '+family+', sans-serif';
        // Avoid squeezing an entire paragraph onto a miniature screen.
        const limit=w*1.12;
        if(c.measureText(v).width>limit){
          let end=Math.min(v.length,Math.ceil(3*w/size));
          while(end>1&&c.measureText(v.slice(0,end)+'…').width>limit)end--;
          v=v.slice(0,end).trimEnd()+'…';
        }
        c.fillText(v,x,y,w);
      };
      function paperPrint(c,w,h,i){
        const accent=tint[i],dark='#172332';
        const fill=(x,y,width,height,color)=>{c.fillStyle=color;c.fillRect(x,y,width,height);};
        const type=(v,x,y,size,color,width,align)=>drawText(c,v,x,y,size,700,color,width,align,i===0?'Georgia':'Inter');
        fill(0,0,w,h,white);
        const split=i===2,mid=i===0||i===4;
        if(split){
          fill(0,0,58,h,accent);
          c.beginPath();c.arc(29,33,18,0,TAU);c.fillStyle='#65dacb';c.fill();
          type(name.split(' ').map(p=>p[0]).join('').slice(0,2),29,34,14,accent,33,'center');
        }else if(i===1||i===3)fill(0,0,w,5,accent);
        const x=split?67:13;
        type(name,mid?w/2:x,26,split?20:narrow()?29:24,dark,w-x-9,mid?'center':'left');
        if(!narrow())type(d.role,mid?w/2:x,44,14,accent,w-x-9,mid?'center':'left');
        fill(x,56,w-x-10,1.6,i===0?dark:'#bbc4cf');
        const body=(key,value,x,y,width,color,fg=dark)=>{
          if(narrow()){
            if(width>=95)type(key,x,y,23,color,width);
            else fill(x,y,width*.83,6,color);
            fill(x,y+17,width*.94,4,'#97a6ba');
            fill(x,y+26,width*.66,4,'#97a6ba');
            return;
          }
          type(key.toUpperCase(),x,y,14,color,width);
          if(!value)return;
          drawText(c,value,x,y+17,13,600,fg,width);
          for(let j=0;j<2;j++)fill(x,y+28+6*j,width*(j?.63:.96),2.4,fg===white?'#91b4bf':'#adb6c4');
        };
        const info=[['Summary',d.summary],['Experience',d.experience],['Projects',d.project],['Education',d.education],['Skills',d.skills.join(' · ')]].filter(v=>v[1]);
        if(i===4)fill(15,69,1.5,138,'#e7b497');
        if(i===3)fill(101,66,1,132,'#c0d3ea');
        let a=0,b=0;
        for(const [key,value] of info){
          const side=(split||i===3)&&(key==='Education'||key==='Skills');
          if(side){
            body(key,value,split?6:109,72+b++*52,split?46:51,split?'#78e0d5':accent,split?white:dark);
          }else if(a<3){
            const y=73+a++*51;
            if(i===4){c.beginPath();c.arc(16,y,3.8,0,TAU);c.fillStyle=accent;c.fill();}
            body(key,value,i===4?25:x,y,i===3?79:i===4?132:w-x-12,accent);
          }
        }
      }
      function document3D(doc,i,selected=true){
        const margin=selected?orange:metal;
        box(at(doc,0,0,-7),184,235,11,margin,8,2.4);
        for(let j=2;j>=0;j--)box(at(doc,j*1.4,j*1.8,-j*2),177,228,2,j?'#bdc3cf':white,4,.7,1);
        print(at(doc,0,0,1.15),174,225,'cv'+i+narrow(),(c,w,h)=>paperPrint(c,w,h,i));
        if(selected){
          shine(doc,0,0,-14,345,orange,.32,348);
          const seal=at(doc,74,-93,7,0,-.1,.08);
          disk(seal,20,6,ink,2);
          ring(at(seal,0,0,3.4),18,1,ready?teal:orange,2,1);
          check(at(seal,0,0,5),19,ready?teal:orange);
        }
        hit(at(doc,0,0,3),181,230,i);
      }
      function streak(x,y,z,r,color){
        disk(at(root,x,y,z),r,3,ivory,0,1,10);
        shine(root,x,y,z+2,r*11,color,.85);
      }
      function desk(x,r,c){
        const base=ground(root,x,-108,0);
        // Elliptical metal base with inset emitter.
        for(let n=3;n<6;n++)base[n]*=.68;
        plinth(base,r,c);
        ring(at(base,0,0,25),r-17,1,c,1,1,.6,1.45);
      }
      function workstation(){
        const accent=s.index===1?teal:blue;
        const frame=small(assemble(at(root,-213,-89,0,.11,.2),0),1.58);
        foot(frame,142,110,accent);
        laptop(frame,null,accent,lcd=>{
          hit(lcd,115,79,'draft');
          print(small(lcd,.51),198,137,'input'+s.index+narrow(),screenArt);
        });
        function screenArt(c,w,h){
          const shade=c.createLinearGradient(0,0,w,h);
          shade.addColorStop(0,'#253047');shade.addColorStop(1,'#10131e');c.fillStyle=shade;c.fillRect(0,0,w,h);
          for(let j=0;j<3;j++){c.beginPath();c.arc(12+j*10,11,2.7,0,TAU);c.fillStyle=[red,honey,teal][j];c.fill();}
          c.fillStyle='#414959';c.fillRect(0,22,w,1);
          if(s.index===1){
            for(const [j,v] of [name,d.skills.join(', '),d.project||d.experience||d.summary||d.education].entries()){
              const y=30+j*35;
              c.fillStyle='#26394a';c.beginPath();c.roundRect(9,y,w-18,28,5);c.fill();
              drawText(c,v||'—',18,y+14,18,640,white,137);
              if(v)drawText(c,'✓',166,y+14,16,700,teal,17);
            }
          }else{
            c.beginPath();c.arc(30,50,17,0,TAU);c.fillStyle='#84c3ff';c.fill();
            drawText(c,name[0],30,51,19,780,'#102341',24,'center');
            drawText(c,name,56,49,narrow()?28:23,680,white,132);
            drawText(c,narrow()?'Your profile':d.role||'Your story',13,82,narrow()?23:18,600,'#e4efff',171);
            for(let i=0;i<3;i++){c.fillStyle=i===2?accent:'#73819c';c.fillRect(13,98+10*i,[163,141,79][i],3.4);}
          }
        }
      }
      function processor(){
        const a=phase*1.1;
        desk(0,69,orange);
        const q=assemble(at(root,0,8+sin(a*2)*3,7,-.15,-.25+sin(a)*.13+TAU*(flow-1),-.13),1);
        shine(q,0,0,-34,279,orange,.5);
        for(const z of [-14,0,14]){
          box(at(q,0,0,z),98,98,12,steel,15,3);
          box(at(q,0,0,z+6),93,93,3,orange,13,1,1);
        }
        for(let i=0;i<4;i++){
          const edge=at(q,0,0,0,0,0,i*PI/2);
          for(let j=-2;j<=2;j++)box(at(edge,53,j*13,0),11,5,8,honey,1,1);
        }
        box(at(q,0,0,22),87,87,5,coal,11,2);
        spark(at(q,-7,-5,26),27,orange);
        spark(at(q,18,18,26),11,honey);
        shine(q,0,0,28,130,orange,.28+.12*pulse);
        hit(at(q,0,0,27),114,114,'draft');
        const orbit=at(root,0,10,7,-1.13,.23,.53);
        ring(orbit,83,1.5,'#ff924b',1.35,1,a,4.85);
        const bead=at(orbit,83*cos(a),83*sin(a),0);
        disk(bead,4,4,honey,1,1);
        shine(bead,0,0,4,42,orange,.79);
        for(const sign of [-1,1]){
          for(let j=-1;j<=1;j++){
            const y=5+j*15;
            const x=sign*(sign<0?93:106);
            const w=sign<0?62:88;
            line(root,x,y,w,1.5,'#964528',-2);
            const u=(phase*.67+(.5+j)*.26+(sign===1?.5:0))%1;
            streak(x+(u-.5)*w,y,0,2.9,orange);
          }
        }
        if(flow<1){
          const x=mix(-212,225,flow);
          for(let j=-2;j<=2;j++)streak(x-abs(j)*12,16+sin(flow*PI)*32+j*14,57,4,orange);
        }
      }
      if(!turn&&!ready){
        workstation();processor();desk(224,98,orange);
        const lift=sin(flow*PI);
        const q=assemble(at(root,224,17+lift*13+sin(phase*1.5+2)*2,-6,-.17,-.31+.07*sin(phase),-.075+lift*.13),2);
        document3D(small(q,.90),layout);
        if(lift>.01){
          const scan=at(q,0,100-200*flow,17);
          line(scan,0,0,190,3,orange);
          shine(scan,0,0,2,250,orange,.85,80);
        }
        label(at(root,-213,-113,86),s.index===1?'Your edits':'Your story',156,'#b7d8ff');
        label(at(root,0,-113,86),'Spring AI',148,'#ffae77');
        label(at(root,224,-113,86),'Resume',148,white);
      }else if(turn){
        const base=ground(root,0,-99,0);
        shine(base,0,0,3,775,orange,.42,227);
        box(base,628,138,14,metal,23,5);
        box(at(base,0,0,7),611,124,5,ink,16,2);
        line(base,0,-48,173,3.5,orange,10);
        const delta=prev.index===2?(layout-prev.template+7)%5-2:0;
        const opening=prev.index!==2?1-f:0;
        // The five faces travel on an ellipse. The front one rises from the rack.
        for(let i=0;i<5;i++){
          const a=(TAU*(i-layout+delta*(1-f))/5+5*PI)%TAU-PI;
          const front=(cos(a)+1)/2, power=front**5;
          const x=sin(a*.5)*270*smooth((PI-abs(a))/.62);
          const z=front*139-106;
          const y=-4+34*power-24*opening;
          const model=at(root,x*(1-opening*.75),y,z,-.15,-.52*sin(a),-.08*sin(a));
          document3D(small(model,(.64+.30*power)*(1-opening*.31)),i,i===layout);
        }
        const plaque=at(root,0,-106,77,-.22);
        box(plaque,174,32,6,metal,7,1.5);
        box(at(plaque,0,0,3),170,28,3,ink,6,1);
        text(at(plaque,0,0,5),s.layout,155,27,'#ffae77');
      }else{
        desk(0,122,orange);
        const page=at(root,0,18+sin(phase*1.6)*2,8,-.19,.16+.095*sin(phase*1.2)+.6*(1-f),.04);
        document3D(small(page,1.02),layout);
        const left=at(root,-210-27*(1-f),0,-18,-.18,.27);
        for(let i=0;i<3;i++){
          const badge=at(left,0,58-i*57,0);
          box(badge,171,43,9,metal,12,2);
          box(at(badge,0,0,4),166,39,4,ink,10,1);
          disk(at(badge,-63,0,7),11,2,teal,0,1);
          check(at(badge,-63,0,9),12,ink);
          text(at(badge,14,0,7),['Reviewed',s.layout,'PDF ready'][i],117,27,white,680);
        }
        desk(215,73,teal);
        const tile=at(root,216+27*(1-f),5+6*sin(phase*1.8),0,-.14,-.38,-.11);
        box(tile,116,142,20,silver,16,5);
        box(at(tile,0,0,11),112,138,4,white,14,2,1);
        const band=at(tile,-9,-22,16);
        box(band,121,49,10,'#ed472f',8,2,.8);
        text(at(band,0,0,6),'PDF',85,38,white,810);
        const arrow=at(tile,0,32,15);
        line(arrow,0,5,7,33,ink);
        for(const sign of [-1,1])line(at(arrow,sign*8,-6,0,0,0,sign*.78),0,0,28,7,ink);
        hit(at(tile,0,0,17),121,146,'pdf');
      }
    }
    return {foot,plinth,label,arch,laptop,kafka,database,signal,shield,sheet,spark,campus,tri,plane,rule,gatekeeper:gateway,mailcraft:mail,lexguard:legal,'nep-generate':schedule,resumint:resume};
  }
  // Shared three-dimensional component browser. The buttons are also a
  // complete text alternative to picking and rotating the scene.
  function maps(){
    const byId=id=>document.getElementById(id),modal=byId('cutaway'),canvas=byId('map-model');
    const tour={
      gatekeeper:[
        ['Manage','screen','Who may change a route?','The management service checks the user’s role and tenant before accepting a route change.'],
        ['MySQL','sql','Keep a version history','One transaction saves the new route version and an audit record. Earlier versions stay available.'],
        ['Kafka','bus','Tell the gateway','After the commit, Kafka carries a change notification. The small message saves space but requires another read.'],
        ['Gateway','gate','Match the request','The gateway fetches active routes and checks the tenant, path and HTTP method. Full upstream forwarding is still unfinished.'],
        ['Redis','counter','Count each tenant separately','A Lua script increments the counter and sets its expiry. Each tenant, route and client IP gets a separate 60-second window.']
      ],
      mailcraft:[
        ['Gmail','mail','Start inside a thread','The extension reads the latest email. In the simulator, the writer wants to move a review to Friday.'],
        ['Extension','screen','Choose a voice','The Chrome extension pairs the message with one of six tones. A standalone React app can request drafts from the same service.'],
        ['Spring Boot','api','Build the request','A Java service uses WebClient to pass the message and selected tone to Gemini.'],
        ['Gemini','ai','Draft the response','Gemini returns a suggested reply. The backend reads the JSON and handles rate limits and unexpected response formats.'],
        ['Reply','page','Leave the final edit to the writer','The extension inserts the draft into Gmail’s reply box. The user can change it before sending.']
      ],
      lexguard:[
        ['PDF','page','Check the input','The reader looks for usable contract text in the PDF. The example in this portfolio uses an automatic renewal clause.'],
        ['LangGraph','bus','Organize the review','A graph coordinates validation, classification, extraction, assessment, simplification and reporting.'],
        ['Groq','ai','Extract the obligation','The first model identifies conditions such as the 90-day cancellation deadline. A second model evaluates the consequences.'],
        ['Risk','risk','Flag the cost','The assessment assigns one of four risk levels and proposes alternate wording. Uncertain cases need human review.'],
        ['Report','screen','Read the source alongside the advice','Streamlit shows the source language and the assessment. If simplification fails, a coverage warning accompanies the available analysis.']
      ],
      'nep-generate':[
        ['Courses','campus','Describe the week','Course, faculty, room and student group data define which assignments are possible. Practicals require consecutive periods.'],
        ['Candidate','grid','Build a candidate timetable','Every course gets a proposed starting time, lecturer and room. A candidate represents an entire week.'],
        ['Constraints','risk','Find the clashes','The evaluator checks for rooms, lecturers and groups booked twice. It also considers capacity, gaps and faculty expertise.'],
        ['DEAP','bus','Improve successive generations','The Python solver evolves 300 candidates over 80 generations using tournament selection, crossover and mutation.'],
        ['Export','page','Keep the best schedule found','The solver returns its best candidate. The React interface can export a program timetable as PDF or Excel. A perfect schedule is not guaranteed.']
      ],
      resumint:[
        ['Story','screen','Describe your experience','Write about your education, projects and skills in ordinary language. You can also add a job posting to tailor the draft.'],
        ['Spring AI','ai','Turn text into sections','Spring Boot sends the description and a prompt to Groq through Spring AI. The model returns structured resume data.'],
        ['Review','grid','Check the draft','React fills in ten editable sections. Check claims and dates, add skills or remove a project before choosing a design.'],
        ['Template','page','Choose a layout and export','Five templates render the same reviewed data. The browser print dialog can save the selected design as a PDF.'],
        ['MySQL','sql','Keep your work','Saving creates a new resume at v1. Updating it stores a new snapshot. Spring Security and owner-scoped queries keep drafts separate.']
      ],
      pidilite:[
        ['Documents','page','Where does an answer start?','PilTantra+ uses enterprise documents such as HR policies, procedures and SharePoint resources. Follow a sample question about filing an expense.'],
        ['Chunks','grid','Find a useful unit of text','Document processing breaks long files into passages. Keeping related instructions together helps the assistant retrieve the right context.'],
        ['Qdrant','vectors','Search by meaning','Vector search looks for passages similar to the question. Metadata filters narrow the results, for example to the relevant policy.'],
        ['Llama 3','ai','Ground the response','The prompt gives the model the question and the retrieved passages. In this example, the passages describe where to submit a claim.'],
        ['Answer','screen','Return the answer','FastAPI connects retrieval and chat. An illustrative reply might say “Upload your receipt with the claim.” This is a fictional example, not company policy.']
      ]
    };
    const keys=byId('map-keys'),readout=byId('map-readout');
    let g,m,items,chosen=0,turn=0,animation=0,touch=null,buttons=[];
    const scale=(p,n)=>{for(let i=0;i<9;i++)p[i]*=n;return p;};
    function model(p,kind,c){
      const q=at(p,0,88,0,-.15,-.21);
      if(kind==='campus'){
        const a=scale(at(p),.83);m.campus(at(a,232,95,0),'',c);return;
      }
      m.foot(p,140,110,c);
      switch(kind){
        case 'screen':case 'api':
          m.laptop(p,kind==='api'?'API':'</>',c);break;
        case 'bus':m.kafka(p,0);break;
        case 'sql':case 'counter':case 'vectors':
          m.database(p,kind==='vectors'?'V':3,kind==='sql',true);break;
        case 'gate':m.arch(p,c,.28,'v2');break;
        case 'secure':case 'risk':m.shield(scale(q,.88),kind==='risk'?red:mint,kind==='risk'?'!':'check');break;
        case 'ai':
          m.spark(q,60,honey);g.ring(at(q,0,0,0,-1.1,.2,.5),61,3,orange,2,1);break;
        case 'mail':m.plane(scale(at(q,0,-7,1,0,0,.32),1.48));g.glow(q,164,125,c,.39);break;
        case 'grid':
          g.box(q,106,94,10,metal,8,2);
          for(let j=0;j<9;j++)g.box(at(q,-31+j%3*31,27-27*Math.floor(j/3),8),26,21,7,[blue,orange,mint,ink][j%4],3,1);
          break;
        case 'page':
          m.sheet(at(q,5,0,-10,0,0,-.14),86,108,silver);m.sheet(q,86,108);
          for(let j=0;j<7;j++)m.rule(q,-31,37-j*12,j%3===0?39:61,j===0?orange:metal,4);
      }
    }
    function render(){
      g.begin();
      const root=at(null,0,-63,0,.405),step=TAU/items.length;
      const base=ground(root,0,0,0);
      for(const s of [1,.967]){
        const track=at(base);
        for(let k=3;k<6;k++)track[k]*=.68;
        g.ring(track,254*s,2,s===1?'#a24d2a':metal,3,1);
      }
      for(let i=0;i<items.length;i++){
        const a=(i-turn)*step,lift=(cos(a)+1)*.5,focus=lift**5;
        const p=scale(at(root,254*sin(a),3+focus*6,173*cos(a),0,-.38*sin(a)+.14),.63+.45*focus);
        const c=focus>.6?orange:[blue,mint,violet,honey,blue][i];
        model(p,items[i][1],c);
        const hot=at(null,...screen(p,0,64,0));g.hit(hot,151*pScale(focus),158*pScale(focus),i);
        if(focus>.33){
          const pad=ground(p,0,2,0);
          g.glow(pad,385,349,orange,.4*focus);
          g.ring(pad,92,2,orange,2,1);
        }
        m.label(at(p,0,-9,93),items[i][0],125,focus>.6?honey:ivory);
      }
      g.paint();
    }
    function pScale(focus){return .75+.35*focus;}
    function select(next,immediate=false){
      cancelAnimationFrame(animation);
      const n=items.length;
      chosen=(next%n+n)%n;
      buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===chosen)));
      const [, ,heading,explanation]=items[chosen];
      readout.firstElementChild.textContent=heading;
      readout.lastElementChild.textContent=explanation;
      byId('map-position').textContent=(chosen+1)+' / '+n;
      const from=turn,to=chosen+Math.round((turn-chosen)/n)*n,start=performance.now();
      function tick(t){
        const f=immediate||reduced.matches||!document.documentElement.classList.contains('has-companion')?1:clamp((t-start)/480);
        turn=mix(from,to,smooth(f));render();
        if(f<1)animation=requestAnimationFrame(tick);
      }
      tick(start);
    }
    function open(id,start,title){
      items=tour[id];turn=start;
      byId('map-title').textContent=title;
      buttons=items.map(([label],i)=>{
        const b=document.createElement('button');b.textContent=label;b.onclick=()=>select(i);
        return b;
      });
      keys.replaceChildren(...buttons);
      modal.showModal();modal.scrollTop=0;
      if(!g){g=renderer(canvas);m=instrument(g);}
      canvas.width=clamp(Math.round(canvas.clientWidth*1.5),540,1080);canvas.height=Math.round(canvas.width*H/W);
      select(start,true);
    }
    for(const id of Object.keys(tour)){
      const node=byId(id),tag=id==='pidilite';
      const title=tag?'PilTantra+':node.querySelector('h3').textContent;
      mountButton(node.querySelector(tag?'#retrieval':'.fold'),tag?'Explore retrieval in 3D':'Explore architecture in 3D',()=>open(id,0,title+' · Architecture'));
    }
    function mountButton(anchor,label,action){
      const b=document.createElement('button');
      b.type='button';b.className='map-link';b.setAttribute('aria-haspopup','dialog');
      b.innerHTML='<svg class="icon" aria-hidden="true"><use href="#orbit3d"/></svg>';
      b.append(label);b.onclick=action;anchor.before(b);
    }
    byId('map-next').onclick=()=>select(chosen+1);
    byId('map-back').onclick=()=>select(chosen-1);
    modal.onkeydown=e=>{
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.preventDefault();select(chosen+(e.key==='ArrowLeft'?-1:1));
        if(keys.contains(e.target))buttons[chosen].focus();
      }
    };
    modal.querySelector('.hub-exit').onclick=()=>modal.close();
    modal.onclick=e=>{if(e.target===modal)modal.close();};
    modal.onclose=()=>{cancelAnimationFrame(animation);touch=null;};
    canvas.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0)return;
      cancelAnimationFrame(animation);
      canvas.setPointerCapture(e.pointerId);touch={x:e.clientX,angle:turn};
    };
    canvas.onpointermove=e=>{
      if(!touch||!e.isPrimary)return;
      const dx=e.clientX-touch.x;
      if(Math.abs(dx)<5&&!touch.drag)return;
      touch.drag=true;turn=touch.angle-3*dx/canvas.clientWidth;
      cancelAnimationFrame(animation);animation=requestAnimationFrame(render);
    };
    canvas.onpointerup=e=>{
      if(!touch||!e.isPrimary)return;
      const r=canvas.getBoundingClientRect();
      select(touch.drag?Math.round(turn):g.pick((e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height)??chosen);
      touch=null;
    };
    canvas.onpointercancel=()=>{if(touch)select(chosen);touch=null;};
  }
  maps();

  const dialog=document.getElementById('lab-dialog');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const labs=[];
  let expanded;
  function closeLab(){
    if(!expanded)return;
    const {panel,slot,toggle}=expanded;
    slot.replaceWith(panel);
    expanded=null;
    toggle.querySelector('use').setAttribute('href','#fullview');
    toggle.setAttribute('aria-label',toggle.dataset.label);
    toggle.title='Expand simulator';
    document.documentElement.classList.remove('lab-open');
    toggle.focus({preventScroll:true});
  }
  dialog.addEventListener('close',closeLab);
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
  window.addEventListener('hashchange',()=>{if(dialog.open)dialog.close();});
  function full(panel,toggle,name){
    if(dialog.open){dialog.close();return;}
    const slot=document.createElement('div');
    slot.style.height=panel.offsetHeight+'px';
    panel.replaceWith(slot);
    expanded={slot,panel,toggle};
    dialog.append(panel);
    dialog.setAttribute('aria-label',name+' simulator');
    toggle.dataset.label=toggle.getAttribute('aria-label');
    toggle.setAttribute('aria-label','Close '+name+' simulator');
    toggle.title='Close simulator';
    toggle.querySelector('use').setAttribute('href','#x');
    document.documentElement.classList.add('lab-open');
    dialog.showModal();
    dialog.scrollTop=0;
    toggle.focus({preventScroll:true});
  }
  function mount(view){
    const id=view.dataset.lab,article=document.getElementById(id);
    const panel=view.closest('.device-panel'),canvas=view.querySelector('canvas');
    const toggle=panel.querySelector('.enlarge'),reset=panel.querySelector('.reset');
    const query=s=>panel.querySelector(s);
    const isSchedule=id==='nep-generate';
    const pitch0=isSchedule ? .76 : id==='gatekeeper' ? .34 : .23;
    const orbitLimit=id==='gatekeeper' ? .58 : isSchedule ? .65 : .89;
    let progress=1;
    function scrollPose(){
      if(!visible && id!=='resumint')return;
      const r=canvas.getBoundingClientRect();
      if(!visible && r.width && r.top<innerHeight && r.bottom>0){
        visible=true;animate();
      }
      if(!visible)return;
      const p=reduced.matches || !document.documentElement.classList.contains('has-companion') ||
        dialog.open || panel.matches(':focus-within') || pressed ? 1 :
        clamp((innerHeight-r.top)/max(90,min(innerHeight*.32,r.height*.84)));
      if(progress!==p){progress=p;animate();}
    }
    let tilt=pitch0,yaw=0,active=false,requestId=0,state,previous,changeAt=0,last=0;
    let g,draw,pressed,shapeDirty=true,first=true,visible=false,resetInk=false;
    view.hidden=false;
    const animate=()=>{
      if(visible && !document.hidden && state && !requestId)requestId=requestAnimationFrame(render);
    };
    function render(now){
      requestId=0;
      if(!visible||document.hidden)return;
      if(!g){
        g=renderer(canvas);
        draw=instrument(g,canvas)[id];
        if(first&&state.sent&&now-changeAt<3000)changeAt=now;

        first=false;
      }
      if(shapeDirty){
        const w=Math.ceil(canvas.clientWidth*clamp(devicePixelRatio,2,3));
        if(!w)return;
        canvas.width=clamp(w,900,2160);
        canvas.height=Math.round(canvas.width*H/W);
        shapeDirty=false;
      }
      const builder=id==='resumint';
      const moving=builder && !reduced.matches && document.documentElement.classList.contains('has-companion');
      const idle=moving && state.index!==2 && progress===1 && !pressed;
      const duration=builder?(state.action==='generate'?1280:510):id==='gatekeeper'?(state.sent>1?2380:1480):id==='mailcraft'?1150:740;
      const p=reduced.matches||!active||builder&&!moving?1:clamp((now-changeAt)/duration);
      const entering=1-smooth(progress);
      if((p<1||entering>0||idle)&&now-last<(idle&&p===1?55:23)){animate();return;}
      last=now;
      g.begin(resetInk);
      resetInk=false;
      // Rotate all model parts about one world pivot, keeping depth and picks aligned.
      const angle=yaw+entering*.43, pitch=tilt+entering*.115;
      const camera=at(at(null,0,isSchedule?3:id==='gatekeeper'?4:1,0,pitch),0,0,0,0,angle);
      // Keep the whole model inside the frame as the user turns it.
      const scale=1-abs(angle)*.17-abs(pitch-pitch0)*.46;
      for(let i=0;i<9;i++)camera[i]*=scale;
      reveal=progress;draw(camera,state,previous,p,moving?now:0);reveal=1;
      g.paint();
      if(p===1)active=false;
      if(active||idle)animate();
    }
    article.addEventListener('modelchange',e=>{
      progress=1;
      previous=state||e.detail;
      state=e.detail;
      active=Boolean(state.sent||state.animate||(state.action&&state.action!=='reset'));
      changeAt=performance.now();
      if(id==='resumint'){
        // Retire obsolete text before drawing a new draft. Reuse the same
        // texture atlas while animating, rotating and switching layouts.
        if(JSON.stringify(state.draft)!==JSON.stringify(previous.draft))resetInk=true;
        if(['change','save'].includes(state.action))active=false;
        if(!visible)scrollPose();
      }
      if(id==='gatekeeper')view.querySelector('.scene-caption span').textContent=state.mode==='traffic'?'Tap the gateway to send a request':'Tap the gateway to publish a route';
      if(id==='lexguard')view.querySelector('.scene-caption span').textContent=state.index===5?'Tap to restart the review':'Tap for the next step';
      animate();
    });
    function launch(item){
      switch(id){
        case 'gatekeeper':query(state.mode==='traffic'?'#test':'#commit').click();break;
        case 'mailcraft':{
          const tone=query('#tone');
          tone.selectedIndex=(tone.selectedIndex+1)%tone.options.length;
          tone.dispatchEvent(new Event('change',{bubbles:true}));
          break;
        }
        case 'lexguard':query('.lex-steps').children[(state.index+1)%6].click();break;
        case 'nep-generate':
          if(item!=null)panel.querySelectorAll('.timetable button')[item].click();
          else query('#fit-slot').click();
          break;
        case 'resumint':
          panel.dispatchEvent(new CustomEvent('resumepick',{detail:item??'next'}));
          break;
      }
    }
    // Keep the original camera and hit coordinates when inspecting small screens.
    const windowBox=document.createElement('div'),zoomButton=document.createElement('button');
    windowBox.className='scene-window';
    canvas.replaceWith(windowBox);
    windowBox.append(canvas);
    const caption=query('.scene-caption');
    zoomButton.type='button';
    zoomButton.className='scene-zoom';
    caption.append(zoomButton);
    function magnify(on){
      windowBox.classList.toggle('magnified',on);
      zoomButton.textContent=on?'Fit view':'Zoom in';
      caption.classList.toggle('zoomed',on);
      if(on)windowBox.scrollLeft=(windowBox.scrollWidth-windowBox.clientWidth)/2;
    }
    magnify(false);
    zoomButton.onclick=()=>magnify(!windowBox.classList.contains('magnified'));
    function home(){magnify(false);progress=1;tilt=pitch0;yaw=0;animate();}
    reset.addEventListener('click',home);
    toggle.addEventListener('click',()=>full(panel,toggle,article.querySelector('h3').textContent));
    canvas.addEventListener('keydown',e=>{
      if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!e.repeat)launch();return;}
      if(e.key==='Home'){e.preventDefault();home();return;}
      if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
        e.preventDefault();progress=1;yaw=clamp(yaw+(e.key==='ArrowLeft'?-1:1)*.14,-orbitLimit,orbitLimit);animate();
      }
    });
    canvas.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0)return;
      if(windowBox.classList.contains('magnified') && e.pointerType!=='mouse')return;
      pressed={x:e.clientX,y:e.clientY,tilt,yaw,id:e.pointerId,width:canvas.getBoundingClientRect().width};
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove',e=>{
      if(!pressed||pressed.id!==e.pointerId)return;
      const dx=e.clientX-pressed.x,dy=e.clientY-pressed.y;
      if(hypot(dx,dy)<6&&!pressed.drag)return;
      progress=1;
      pressed.drag=true;
      yaw=clamp(pressed.yaw+dx*3/pressed.width,-orbitLimit,orbitLimit);
      tilt=clamp(pressed.tilt+dy*1.3/pressed.width,max(pitch0-.16,.06),pitch0+.19);
      animate();
    });
    let dragged=false;
    canvas.addEventListener('pointerup',e=>{
      if(!pressed||pressed.id!==e.pointerId)return;
      dragged=!!pressed.drag;
      pressed=null;
      if(id==='resumint')animate();
    });
    canvas.addEventListener('lostpointercapture',()=>{
      if(!pressed)return;
      pressed=null;
      if(id==='resumint')animate();
    });
    canvas.addEventListener('click',e=>{
      if(dragged&&e.detail){dragged=false;return;}
      const rect=canvas.getBoundingClientRect();
      const item=e.detail?g?.pick((e.clientX-rect.left)*W/rect.width,(e.clientY-rect.top)*H/rect.height):undefined;
      if(e.detail && (isSchedule||id==='resumint') && item===undefined)return;
      launch(item);
    });
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();});
    canvas.addEventListener('webglcontextrestored',()=>{g=null;animate();});
    addEventListener('scroll',scrollPose,{passive:true});
    new MutationObserver(()=>{scrollPose();if(id==='resumint')animate();}).observe(document.documentElement,{attributeFilter:['class']});
    new ResizeObserver(()=>{shapeDirty=true;scrollPose();animate();}).observe(canvas);
    // A direct project link can queue both the initial and the scrolled position.
    new IntersectionObserver(entries=>{
      visible=entries.at(-1).isIntersecting;
      if(visible){scrollPose();animate();}
      else {cancelAnimationFrame(requestId);requestId=0;}
    },{rootMargin:'70px 0px'}).observe(canvas);
    document.fonts.ready.then(()=>{resetInk=true;animate();});
    labs.push(animate);
  }
  document.querySelectorAll('[data-lab]').forEach(mount);
  document.addEventListener('visibilitychange',()=>labs.forEach(f=>f()));
  reduced.addEventListener('change',()=>labs.forEach(f=>f()));
  document.fonts.ready.then(()=>labs.forEach(f=>f()));
})();
