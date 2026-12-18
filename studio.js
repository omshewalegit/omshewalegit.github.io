/* Orbit · Procedural 3D hero for Om Shewale. Orthographic camera in design units. */
(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const studio = document.querySelector('.studio');
  const canvas = studio.querySelector('canvas');
  const companion = studio.querySelector('.buddy');
  const motion = el('motion'), trace = el('trace');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const {sin, cos, PI, exp, pow, abs, max, min} = Math;
  const clamp = (x, lo=-1, hi=1) => min(hi,max(lo,x));
  const ease = v => (v=clamp(v,0,1),v*v*(3-2*v));
  const W=1000,H=880;
  const gl = canvas.getContext('webgl2', {
    alpha:true, antialias:true, powerPreference:'default', premultipliedAlpha:true
  });
  function program(vertex, fragment) {
    const p = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh,'#version 300 es\nprecision highp float;\n'+code);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh));
      gl.attachShader(p,sh);
      gl.deleteShader(sh);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    const u={};
    for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){
      const name=gl.getActiveUniform(p,i).name;
      u[name]=gl.getUniformLocation(p,name);
    }
    return {p,u};
  }
  function mesh(values, indices, sizes) {
    const vao=gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(values),gl.STATIC_DRAW);
    const stride=sizes.reduce((a,b)=>a+b)*4;
    let offset=0;
    sizes.forEach((n,i)=>{
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,n,gl.FLOAT,false,stride,offset);
      offset+=n*4;
    });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
    return () => {gl.bindVertexArray(vao);gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0)};
  }
  // Rigid transforms. Positive Y points down, Z points towards the viewer.
  function frame(parent,x,y,z,rx=0,ry=0,rz=0) {
    const a=cos(rx),b=sin(rx),c=cos(ry),d=sin(ry),e=cos(rz),f=sin(rz);
    const m=[c*e,c*f,-d,0,b*d*e-a*f,b*d*f+a*e,b*c,0,a*d*e+b*f,a*d*f-b*e,a*c,0,x,y,z,1];
    if (!parent) return m;
    for(let j=0;j<16;j+=4){
      const X=m[j],Y=m[j+1],Z=m[j+2];
      for(let i=0;i<3;i++)m[j+i]=X*parent[i]+Y*parent[i+4]+Z*parent[i+8]+(j===12?parent[12+i]:0);
    }
    return m;
  }
  // Parametric superellipsoids with analytical normals for ceramic shells,
  // pliable joints, short cylindrical ear pieces and the convex face glass.
  function shell(k, rings=24, slices=40) {
    const v=[],ix=[], power=(n,j)=>Math.sign(n)*pow(abs(n),j);
    for(let r=0;r<=rings;r++)for(let s=0;s<=slices;s++) {
      const lat=PI*(r/rings-.5),lon=2*PI*s/slices;
      for(const j of [k,2-k])v.push(power(cos(lat)*sin(lon),j),power(sin(lat),j),power(cos(lat)*cos(lon),j));
      if(s<slices && r<rings){
        const a=r*(slices+1)+s,b=a+slices+1;
        ix.push(a,a+1,b,a+1,b+1,b);
      }
    }
    return mesh(v,ix,[3,3]);
  }
  // Build a machined profile along local Z. Each row is a full
  // superelliptical cross section. Follow the profile with the normals.
  function turn(rows,k=1,count=64){
    const v=[],ix=[],powS=(a,b)=>Math.sign(a)*pow(abs(a),b);
    rows.forEach(([z,w,h=w],i)=>{
      const [z1,w1,h1=w1]=rows[max(i-1,0)],[z2,w2,h2=w2]=rows[min(i+1,rows.length-1)];
      for(let j=0;j<count;j++){
        const a=2*PI*j/count,c=cos(a),s=sin(a);
        const x=powS(c,k),y=powS(s,k),nx=powS(c,2-k)/w,ny=powS(s,2-k)/h;
        const Z=-(nx*x*(w2-w1)+ny*y*(h2-h1))/max(.00001,z2-z1);
        const len=Math.hypot(nx,ny,Z);
        v.push(w*x,h*y,z,nx/len,ny/len,Z/len);
        const l=i*count+j,r=i*count+(j+1)%count;
        if(i)ix.push(l-count,r-count,l,l,r-count,r);
      }
    });
    return mesh(v,ix,[3,3]);
  }
  const point=(f,x=0,y=0,z=0)=>[0,1,2].map(i=>f[12+i]+x*f[i]+y*f[4+i]+z*f[8+i]);
  function between(a,b){
    const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],length=Math.hypot(x,y,z);
    return [frame(null,...a,-Math.asin(y/length),Math.atan2(x,z)),length];
  }
  // Light the assembled parts in a shared studio. Positions and normals are
  // independent of screen resolution. The visor LEDs are on the curved glass.
  function materials(){
    return program(`
      layout(location=0) in vec3 pos;
      layout(location=1) in vec3 normal;
      uniform mat4 model;
      uniform vec3 size;
      out vec3 normalWS,local,P,view;
      void main(){
        P=(model*vec4(pos*size,1.)).xyz;
        normalWS=mat3(model)*(normal/size);
        view=vec3(model[0].z,model[1].z,model[2].z);
        local=pos;
        gl_Position=vec4(P.x/500.-1.,1.-P.y/440.,-P.z/1200.,1.);
      }`,`
      in vec3 normalWS,local,P,view;
      uniform int mat;
      uniform vec4 mood;
      uniform vec4 expression; // sleepy, curious, wink, affection
      uniform vec3 head,body,cube,jet;
      out vec4 color;
      const vec3 orange=vec3(1.,.265,.016);
      const vec3 fire=vec3(1.,.49,.095);
      float sat(float x){return clamp(x,0.,1.);}
      float sq(float a){return a*a;}
      float hash(vec3 p){
        p=fract(p*.1031);
        p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
      float stroke(vec2 p,vec2 a,vec2 b){
        vec2 v=b-a;
        return length(p-a-v*sat(dot(p-a,v)/dot(v,v)));
      }
      float stripe(float d,float width){
        float aa=max(fwidth(d)*.55,.28);
        return 1.-smoothstep(width-aa,width+aa,abs(d));
      }
      float glint(vec3 dir,vec3 a,float gloss){return pow(sat(dot(dir,normalize(a))),gloss);}
      float panel(vec2 p,vec2 size,float blur){
        vec2 d=abs(p)-size;
        return 1.-smoothstep(-blur,blur,max(d.x,d.y));
      }
      vec3 studioLight(vec3 R, float sharp){
        // The edges of a gridded window, a cool bounce and a strip softbox.
        vec3 spec=vec3(.46,.4,.49)*glint(R,vec3(-.6,-.9,.2),7.);
        vec2 q=vec2(.86*R.x+.5*R.y+.87,.86*R.y-.5*R.x+.043);
        float tile=panel(q,vec2(.094,.148),.009*sharp)
          *(1.-.97*stripe(q.x*130.,.85))*(1.-.94*stripe(130.*q.y,1.1))
          *(1.-.9*stripe((q.x+.079)*130.,.68))*(1.-.85*stripe((q.x-.08)*130.,.7));
        spec+=vec3(.78,.7,.93)*tile*smoothstep(-.15,.4,R.z);
        spec+=vec3(.29,.27,.35)*panel(vec2(R.x-.86,R.y+.28),vec2(.065,.22),.022*sharp)*smoothstep(.02,.25,R.z);
        spec+=vec3(1.,.9,.78)*glint(R,vec3(-.38,-1.,-.26),32.);
        spec+=vec3(.92,.91,1.)*glint(R,vec3(.72,-.95,-.28),27.);
        spec+=vec3(.52,.39,.26)*glint(R,vec3(.2,-.95,-.65),120.);
        spec+=vec3(1.,.48,.16)*glint(R,vec3(-1.,.05,-.28),19.);
        spec+=vec3(.36,.17,.06)*glint(R,vec3(-.6,.73,.14),24.);
        return spec;
      }
      vec3 face(vec3 N,vec3 R,vec3 spec){
        float edge=pow(1.-sat(N.z),2.);
        vec3 c=vec3(.044,.029,.036)+vec3(.095,.052,.025)*max(N.y,0.);
        c+=spec*vec3(.181,.171,.19)+edge*vec3(.27,.17,.105);
        c+=vec3(.39,.134,.022)*glint(R,normalize(cube-P),12.);
        c+=vec3(.35,.18,.073)*glint(R,vec3(-1.,.4,-.3),25.);
        c+=vec3(.14,.081,.058)*stripe(local.z-142.,1.);
        vec2 q=local.xy-vec2(mood.x*28.,mood.y*21.);
        vec2 e=vec2(abs(q.x)-88.,q.y+17.);
        e.y+=(1.-abs(q.x)*.01)*2.;
        float blink=mood.z;
        float eye=(length(vec2(e.x,e.y*.84))-32.);
        float arc=(e.y-17.-.015*e.x*e.x)*inversesqrt(1.+.0009*e.x*e.x);
        float d=max(eye,arc);
        if(arc>0.&&eye>0.)d=length(vec2(eye,arc));
        // The visor is curved. Draw the LED shapes on the glass, in head space.
        float sleepiness=expression.x;
        float surprise=expression.y;
        float wink=expression.z*smoothstep(-8.,8.,q.x);
        float heart=expression.w;
        d=mix(d,length(vec2(e.x*1.18,e.y*.89))-31.,surprise);
        vec2 h=e*.95;
        h.y-=5.;
        h.x=abs(h.x);
        float lobe=length(h-vec2(14.,-10.))-19.;
        float wedge=max(abs(h.x-1.)*.82+h.y*.79-25.,-h.y-6.);
        d=mix(d,min(lobe,wedge),heart);
        d=mix(d,stroke(e,vec2(-24.,3.),vec2(24.,3.))-4.,blink);
        d=mix(d,stroke(vec2(e.x,abs(e.y)),vec2(-22.,2.),vec2(22.,17.))-5.6,wink);
        vec2 rest=vec2(e.x,e.y+.012*e.x*e.x-7.);
        d=mix(d,stroke(rest,vec2(-24.,0.),vec2(24.,0.))-4.6,sleepiness);
        float y=q.y-37.;
        float open=1.+mood.w*.42;
        float mouth=max(-y-.006*q.x*q.x,(length(vec2(q.x,(y+3.)/open))-25.));
        float tongue=1.-smoothstep(-1.,1.,length(vec2(q.x,(y/open-22.)*1.1))-15.);
        mouth=mix(mouth,length(vec2(q.x*1.22,(q.y-46.)*.92))-17.,surprise);
        mouth=mix(mouth,stroke(vec2(q.x,q.y+.018*q.x*q.x),vec2(-12.,47.),vec2(12.,47.))-3.5,sleepiness);
        float aa=max(.7,fwidth(d)*.58);
        float led=1.-smoothstep(-aa,aa,d);
        float smile=1.-smoothstep(-1.,1.,mouth);
        c+=orange*(.72*exp(-.21*max(0.,d))+.34*exp(-.050*max(0.,d)));
        c+=vec3(.46,.091,.012)*exp(-.094*max(0.,mouth));
        c=mix(c,vec3(1.,.59+.16*sat((e.y+37.)/59.),.13+.17*sat((e.y+25.)/60.)),led);
        c=mix(c,mix(vec3(1.,.115,.018),vec3(1.,.53,.115),tongue),smile);
        c+=vec3(.42,.06,.005)*heart*exp(-length(vec2(e.x*.7,(e.y-46.)*2.))*.08);
        return c*(1.-sleepiness*.16);
      }
      vec3 amber(vec3 N,vec3 R,vec3 V){
        // Trace a view ray to the opposite pane and a second refracted
        // ray through the amber. Both contribute a different set of edges.
        vec3 a=abs(local);
        float d=1.-max(min(a.x,a.y),min(a.z,max(a.x,a.y)));
        vec3 D=-normalize(V)+vec3(.00001);
        vec3 t=(sign(D)-local)/D;
        float depth=min(t.x,min(t.y,t.z));
        vec3 b=abs(local+D*depth);
        float farD=1.-max(min(b.x,b.y),min(b.z,max(b.x,b.y)));
        vec3 n=normalize(sign(local)*pow(a,vec3(16.)));
        vec3 ray=refract(D,n,.72);
        vec3 u=(sign(ray)-local)/(ray+vec3(.00001));
        vec3 f=abs(local+ray*min(u.x,min(u.y,u.z)));
        float facet=1.-max(min(f.x,f.y),min(f.z,max(f.x,f.y)));
        vec3 c=vec3(.25,.043,.005)+vec3(.41,.09,.014)*sat(1.1-N.z*.83-N.y*.4);
        c+=orange*(.15+.72*max(0.,N.y))*(.2+.22*depth);
        c+=fire*exp(-5.*length(b.xy-vec2(.7,.38)));
        c+=vec3(.9,.49,.04)*pow(sat(.3+.48*local.y+.24*local.x+.24*local.z),3.);
        c+=vec3(.92,.39,.109)*exp(-44.*abs(farD))+.27*fire*exp(-62.*abs(facet));
        c+=vec3(.26,.073,.016)*sq(sin(3.*f.x+4.*f.z))*sq(f.y);
        c+=vec3(.078,.029,.013)*hash(floor(local*40.))*pow(max(a.x,max(a.y,a.z)),3.);
        c+=vec3(1.,.62,.23)*(exp(-15.*abs(d))+.9*exp(-56.*abs(d)));
        c+=vec3(1.,.85,.3)*glint(R,vec3(-.4,-.8,.3),7.);
        return c;
      }
      void main(){
        vec3 N=normalize(normalWS);
        vec3 R=reflect(vec3(0.,0.,-1.),N);
        if(mat==9){color=vec4(amber(N,R,view),1.);return;}
        if(mat==6){color=vec4(1.,.33+.4*sat(N.z),.018+.09*sat(N.z),1.);return;}
        vec3 spec=studioLight(R,mat==3?1.:3.);
        if(mat==3){color=vec4(face(N,R,spec),1.);return;}
        float edge=pow(1.-sat(N.z),2.5);
        float grain=hash(floor(local*(mat<=1?1.3:91.)));
        float noise=(grain-.5)*.024;
        vec3 L=normalize(vec3(-.36,-.95,.45));
        vec3 G=normalize(vec3(.86,-.58,.3));
        float key=sat(dot(N,L)*.92+.08);
        float fill=sat(dot(N,G));
        float rim=glint(N,vec3(-.88,-.6,-.1),6.);
        float contour=glint(N,vec3(.54,-.93,-.18),8.);
        vec3 toCube=cube-P;
        float cq=dot(toCube,toCube);
        float bounce=sat(dot(N,normalize(toCube))+.17)*min(2.7,38000./cq);
        float occ=1.;
        if(mat!=0 && mat!=7 && mat!=4){
          occ*=mix(.24,1.,smoothstep(224.,319.,length(P-head)));
        }
        if(mat!=1 && mat!=8)occ*=mix(.35,1.,smoothstep(124.,209.,length(P-body)));
        vec3 light=vec3(.214,.153,.129)+key*vec3(.583,.525,.475)
            +fill*vec3(.248,.234,.255)+max(N.y,0.)*vec3(.175,.079,.025);
        light+=vec3(.36,.215,.098)*rim+.16*contour;
        vec3 warm=fire*(bounce*.72+glint(N,vec3(-1.,.2,-.36),6.)*.77);
        vec3 base=vec3(.958,.912,.88);
        float reflectance=.21;
        if(mat==2||mat==7||mat==8){
          base=mat==2?vec3(.098,.087,.097):vec3(.236,.216,.243);
          reflectance=mat==2?.23:.33;
        }
        if(mat==4){base=vec3(.89,.236,.025);reflectance=.34;}
        if(mat==5){base=vec3(.45,.389,.37);reflectance=.59;}
        vec3 c=base*(light+warm);
        c+=spec*reflectance;
        if(mat==0||mat==10)c+=vec3(.22,.17,.154)*glint(R,vec3(.24,-.83,-.36),19.);
        c+=edge*(vec3(.24,.2,.19)+vec3(.62,.58,.6)*contour+vec3(1.,.53,.21)*rim);
        c+=orange*glint(R,toCube,13.)*min(2.8,50000./cq);
        c+=orange*glint(R,jet-P,12.)*min(1.1,17000./max(1.,dot(jet-P,jet-P)));
        c+=vec3(1.,.38,.025)*pow(sat(1.-N.z),4.)*max(0.,-N.x);
        c+=noise+grain*.007;
        if(mat==0||mat==1){
          // Recessed panel lines wrapped around the casings.
          float gap=abs(local.z+(mat==0?35.:23.));
          float part=abs(abs(local.x)-94.+.084*local.z);
          if(mat==0 && local.y<0.)gap=min(gap,part);
          if(mat==1)gap=min(gap,abs(abs(local.x)-118.+.24*local.z));
          float cut=stripe(gap,1.18);
          c*=1.-.58*cut;
          c+=vec3(.113,.086,.055)*stripe(gap-2.1,.8);
          c*=1.-.13*exp(-.16*gap);
          float fleck=hash(floor(local*vec3(.74,.72,.9)));
          c*=1.-smoothstep(.991,1.,fleck)*.16;
          c+=.02*(hash(floor(local*.18))-.5);
          if(mat==0){
            float bolt=length(vec2(abs(local.x)-132.,local.y-92.));
            if(local.z<0.)c*=1.-.75*stripe(bolt-3.,1.1);
          }
        }
        c*=occ;
        if(mat==8&&local.z>0.){
          vec2 a=local.xy;
          vec2 b=vec2(abs(a.x),a.y);
          float d=min(stroke(b,vec2(18.,-12.),vec2(31.,0.)),stroke(b,vec2(31.,0.),vec2(18.,12.)));
          d=min(d,stroke(a,vec2(-5.,21.),vec2(5.,-21.)))-3.45;
          c+=vec3(.93,.14,.002)*exp(-max(0.,d)*.21)+vec3(.99,.45,.025)*(1.-smoothstep(-1.,1.,d));
        }
        color=vec4(c,1.);
      }`);
  }
  function makeRobot(){
    const {p,u}=materials();
    const ball=shell(1,12,20),cap=shell(.77,16,24),pad=shell(.605,10,16);
    const block=shell(.16,18,28);
    const rim=[[-1,.001],[-1,.86],[-.97,.93],[-.83,.978],[-.65,1.],[.65,1.],[.85,.982],[.96,.95],[1,.88],[1,.002]];
    const ring=turn(rim,1,44),joint=turn(rim,1,20);
    const helmet=turn([[-212,.001],[-211,24,19],[-206,61,49],[-195,98,81],[-177,138,114],[-153,173,144],[-126,201,168],[-90,224,186],[-53,239,198],[-22,245,203],[7,246,205],[38,243,202],[66,236,196],[88,228,188],[108,218,179],[125,208,169],[138,199,160],[146,192,153],[148,189,150],[148.5,187,148],[149,185,146]],.88,88);
    const visor=turn([[143,187,148],[148,187,148],[154,185,146],[159,181.5,142],[165,175,136],[172,165,127],[179,152,115],[185,137,102],[190,118,87],[195,94,68],[199,65,45],[201,39,28],[202,.001,.001]],.785,88);
    const seal=turn([[141,194,154],[146,193,153],[149,191,151],[151.5,188,148],[152,185,144],[152.5,182,141]],.817,88);
    const chest=turn([[-134,.001],[-131,41,35],[-120,80,64],[-95,118,96],[-64,140,114],[-25,152,123],[9,153,122],[48,145,114],[79,131,105],[98,116,92],[110,101,81],[114,92,75],[115,88,72]],.814,88);
    const badge=turn([[110,96,80],[114,95,79],[118,92,76],[122,86,70],[129,72,58],[135,53,42],[139,27,24],[140,.002,.002]],.825,72);
    function part(geo,id,F,x=1,y=1,z=1){
      gl.uniformMatrix4fv(u.model,false,F);
      gl.uniform3f(u.size,x,y,z);
      gl.uniform1i(u.mat,id);
      geo();
    }
    const disk=(f,id,r,length,z)=>part(r>48?ring:joint,id,frame(f,0,0,z),r,r,length*.5);
    function arm(a,b,r,fore){
      const [ax,len]=between(a,b);
      disk(ax,2,r*.74,len,len*.5);
      disk(ax,5,r*.81,len*.47,len*.53);
      disk(ax,2,r*.88,len*.35,len*.49);
      disk(ax,4,r*.88,3,len*.34);
      if(fore){
        disk(ax,2,r*1.05,len*.59,len*.5);
        part(cap,10,frame(ax,0,0,len*.47),r*1.125,r*1.14,len*.417);
        disk(ax,5,r*.939,3,len*.764);
        disk(ax,2,r*.92,9,len*.79);
      }else{
        disk(ax,7,r*.8,len*.24,len*.6);
        disk(ax,2,r*.88,len*.18,len*.5);
        disk(ax,5,r*.825,len*.06,len*.615);
      }
    }
    function finger(base,bend,tip,s){
      const [f,h]=between(base,bend);
      part(ball,2,f,s*1.06,s*1.06,s*1.06);
      part(pad,7,frame(f,0,0,h*.52),s,s,h*.42);
      disk(f,2,s*.89,h*.18,h*.84);
      const [g,l]=between(bend,tip);
      part(ball,2,g,s*.89,s*.89,s*.89);
      part(pad,7,frame(g,0,0,l*.55),s*.96,s*.93,l*.54);
      disk(g,2,s*.956,2,l*.21);
    }
    return (time,dx,dy,roll,wave,blink,active,pose)=>{
      const {sleep,curious,wink,love,thumb,compact,travel}=pose;
      const joy=max(wave,thumb,love);
      const bob=(10-5*sleep)*sin(time*1.65)-joy*8+sleep*33-curious*6;
      const sway=5*sin(time*1.14);
      const pivot=frame(null,515+sway,381+bob,0,0,roll,0);
      const root=frame(pivot,-515,-381,0);
      // Keep the gaze independent of the weight and inertia of the helmet.
      const front=clamp(joy+compact,0,1)*(1-sleep);
      const head=frame(root,582+dx*14-12*curious-15*front,240+dy*6+12*sleep,8,
        -.043-dy*.31+.025*sin(time*1.73)+joy*.083-sleep*.25-curious*.095,
        -.426+dx*.423+.035*sin(time*1.3)+.247*front-.108*curious,
        .311+.02*cos(time*1.57)-front*.216+dx*.113+.094*sleep-.18*curious+.16*wink-.16*travel);
      const body=frame(root,491,550,1,.20,-.24+dx*.082,.355+.023*sin(time*1.7)-compact*.15);
      const engine=frame(body,0,113,-5,-PI/2);
      const jet=point(engine,0,0,40);
      const lift=active*26+joy*15+curious*18-sleep*32+6*sin(time*1.91);
      const cube=point(root,182+dx*9,183+dy*5-lift,225);
      gl.enable(gl.CULL_FACE);
      gl.frontFace(gl.CW);
      gl.useProgram(p);
      gl.uniform3fv(u.head,point(head));
      gl.uniform3fv(u.body,point(body));
      gl.uniform3fv(u.cube,cube);
      gl.uniform3fv(u.jet,jet);
      gl.uniform4f(u.mood,dx,dy,blink,joy);
      gl.uniform4f(u.expression,sleep,curious,wink,love);
      part(helmet,0,head);
      part(seal,4,head);
      part(visor,3,head);
      // Stepped metal cups and illuminated annular ear drivers.
      for(const side of [-1,1]){
        const ear=frame(head,side*224,21,-12,0,side*PI/2);
        disk(ear,2,79,26,2);
        disk(ear,7,76,36,20);
        disk(ear,2,78,9,37);
        disk(ear,4,72,8,42);
        disk(ear,6,63,6,47);
        disk(ear,4,58,7,50);
        disk(ear,5,53,6,54);
        disk(ear,7,51,7,56);
      }
      const neck=frame(body,0,-121,-8,PI/2);
      disk(neck,2,71,48,0);
      disk(neck,5,64,25,21);
      part(chest,1,body);
      part(badge,8,body);
      disk(engine,2,92,27,-4);
      disk(engine,7,85,21,14);
      disk(engine,2,77,10,26);
      disk(engine,4,70,5,31);
      disk(engine,6,62,5,34);
      part(ball,6,frame(engine,0,0,36),56,56,5);
      const left=point(body,-145,-11,0);
      const elbow=point(root,288,448,82);
      const wrist=point(root,235,399-lift*.39,176);
      part(ball,2,frame(null,...left),58,55,56);
      part(ball,10,frame(body,-145,-12,0),37,57,60);
      arm(left,elbow,44,false);
      part(ball,2,frame(null,...elbow),43,43,43);
      arm(elbow,wrist,48,true);
      part(ball,2,frame(null,...wrist),36,36,36);
      const palm=frame(root,192,372-lift*.39,205,.25,.15,.42+dy*.06);
      part(cap,2,palm,58,37,53);
      part(cap,5,frame(palm,0,-7,1),55,31,52);
      part(cap,7,frame(palm,0,-15,0),47,25,43);
      const paw=frame(root,0,-lift*.39,0);
      finger(point(paw,185,353,162),point(paw,193,321,160),point(paw,181,288+active*6,169),16);
      finger(point(paw,147,358,191),point(paw,130,324,194),point(paw,141+active*5,290,202),17);
      finger(point(paw,181,384,246),point(paw,192,356,270),point(paw,211,332+active*6,273),16);
      const right=point(body,149,-24,1);
      // Raise the wrist out from behind the helmet when waving or giving a thumbs up.
      const swing=sin(12*time);
      const re=point(root,709+wave*9+thumb*18-sleep*19,549-wave*40-28*thumb+sin(time*2)*6+sleep*36,15+wave*103+thumb*81);
      const rw=point(root,776+wave*(21+21*swing)+thumb*24-sleep*72,
        567-wave*134+sin(time*2)*10-98*thumb+sleep*110,71+wave*159+thumb*187);
      part(ball,2,frame(null,...right),44,42,43);
      disk(frame(body,146,-23,0,0,PI/2),5,42,10,0);
      arm(right,re,33,false);
      part(ball,2,frame(null,...re),29,29,29);
      arm(re,rw,36,true);
      const hand=frame(null,...rw,0,roll,.28+sin(time*2)*.07-wave*(1.82+.39*cos(time*12))-.39*thumb+.61*sleep);
      part(ball,2,hand,26,26,25);
      part(cap,7,frame(hand,31,0,0),35+thumb*4,26+thumb*8,27);
      part(cap,10,frame(hand,29,-11,-4),29,19+thumb*9,24);
      // Two fingers curl back into the palm. The opposing digit extends upward.
      finger(point(hand,42+thumb*9,-5-thumb*11,-14+thumb*28),
        point(hand,69+thumb*7,-8-8*wave-thumb*7,-18+thumb*40),
        point(hand,88-thumb*25,4-20*wave-thumb*6,-14+thumb*50),12+thumb*2);
      finger(point(hand,47+thumb*6,7+thumb*8,9),point(hand,71+thumb*4,13+thumb*2,13+thumb*8),
        point(hand,83+wave*9-thumb*21,35-wave*17-thumb*9,14+thumb*20),12+thumb*2);
      finger(point(hand,18,14-34*thumb,15+thumb*4),point(hand,26-thumb*12,36-88*thumb,20+thumb*4),
        point(hand,39+wave*9-thumb*17,51-133*thumb,22),11+thumb*3);
      // The cube spins independently of the body about its local Y axis.
      const remaining=visiting?1:1-(flight.transfer||0);
      if(remaining>.02)part(block,9,frame(null,...cube,.43+sin(time*1.14)*.11,-.58+time*.39+active*.96+roll,-.41+.11*sin(time*.9)),56*remaining,56*remaining,56*remaining);
      gl.disable(gl.CULL_FACE);
      return {cube,jet,head:point(head),roll};
    };
  }
  function atmosphere(){
    // Each orbit is one 3D ribbon with a hot core, two feathered edges
    // and a moving pulse. The depth buffer hides its rear arc behind the cube.
    const strip=program(`
      layout(location=0) in vec2 vertex;
      uniform vec3 center;
      uniform float seconds,focus;
      out vec2 ribbon;
      out float fade;
      void main(){
        float a=vertex.x;
        float tilt=-.58+.105*sin(seconds*.9);
        vec2 d=vec2(cos(tilt),sin(tilt));
        vec2 f=vec2(-d.y,d.x);
        vec2 r=d*188.+f*8.;
        vec2 s=f*(69.+sin(seconds*.6)*10.);
        vec2 perp=normalize(d*cos(a)*.36+f*sin(a));
        vec2 pos=center.xy+(1.+.09*focus)*(cos(a)*r+sin(a)*s)+perp*vertex.y;
        float depth=center.z+sin(a)*171.;
        gl_Position=vec4(pos.x/500.-1.,1.-pos.y/440.,-depth/1200.,1.);
        ribbon=vertex;fade=smoothstep(0.,28.,pos.x);
      }`,`
      in vec2 ribbon;
      in float fade;
      uniform float seconds,focus;
      out vec4 color;
      void main(){
        float d=abs(ribbon.y);
        float peak=pow(.5+.5*cos(2.*ribbon.x+seconds*2.26+.52),5.);
        float intensity=(.24+.94*peak+.22*focus)*fade;
        float aa=clamp(fwidth(ribbon.y),.6,3.);
        float edge=1.-smoothstep(.45-aa*.44,1.2+aa*.45,d);
        vec3 c=vec3(1.,.38,.058)*(.7*exp(-d*.61)+.18*exp(-d*.13));
        c+=vec3(1.,.63,.3)*edge;
        color=vec4(c*intensity,min(1.,c.r*intensity));
      }`);
    const ribbon=[],idx=[];
    for(let i=0;i<=180;i++){
      ribbon.push(PI*i/90,-21,PI*i/90,21);
      let a=i*2;
      if(i)idx.push(a-2,a-1,a,a,a-1,a+1);
    }
    const ring=mesh(ribbon,idx,[2]);
    const glow=program(`
      layout(location=0) in vec2 point;
      uniform vec3 center;
      uniform vec2 extent;
      out vec2 q;
      void main(){
        vec2 p=center.xy+point*extent;
        gl_Position=vec4(p.x/500.-1.,1.-p.y/440.,-center.z/1200.,1.);
        q=point;
      }`,`
      uniform vec3 tint;
      uniform int style;
      in vec2 q;
      out vec4 color;
      void main(){
        float r=length(q),f;
        if(style==1){
          // A diffuse pool on the ground, with a narrow specular footprint.
          float u=length(q*vec2(1.,1.48));
          f=(.102*exp(-4.*r)+.32*exp(-9.*u)+.71*exp(-29.*u));
        }else if(style==2){
          vec2 a=vec2(q.x-.28*q.y,q.y);
          float u=length(a);
          f=.45*exp(-u*4.)+exp(-u*11.)+.24*exp(-abs(a.x)*22.-max(0.,a.y)*3.);
          f*=smoothstep(-.23,.15,a.y);
        }else{
          f=pow(max(0.,1.-r),3.)*.64+.26*exp(-r*6.);
        }
        f*=1.-smoothstep(.76,.996,r);
        color=vec4(f*tint,f*max(tint.x,tint.y));
      }`);
    const quad=mesh([-1,-1,1,-1,-1,1,1,1],[0,1,2,2,1,3],[2]);
    function flare(at,w,h,style,r,g,b){
      gl.useProgram(glow.p);
      gl.uniform3fv(glow.u.center,at);
      gl.uniform2f(glow.u.extent,w,h);
      gl.uniform3f(glow.u.tint,r,g,b);
      gl.uniform1i(glow.u.style,style);
      quad();
    }
    const sparks=program(`
      uniform float seconds,focus,res;
      uniform vec3 center;
      out float brightness;
      float noise(float k){return fract(sin(k*71.41)*4181.64);}
      void main(){
        float i=float(gl_VertexID)+.5;
        float a=noise(i)*6.28+seconds*.19;
        float t=fract(seconds*(.09+.17*noise(i+23.))+noise(i+43.));
        float s=(.2+noise(i+93.))*sin(t*3.141593);
        float rad=65.+(40.+94.*noise(i+74.))*t+focus*28.;
        vec3 p=center+vec3(cos(a)*rad,rad*.82*sin(a)-t*45.,sin(a*4.)*rad);
        brightness=s*(.63+.26*sin(seconds*4.+i))*(.8+focus)*smoothstep(5.,33.,min(p.y,p.x));
        gl_Position=vec4(p.x/500.-1.,1.-p.y/440.,-p.z/1200.,1.);
        gl_PointSize=max(1.,(1.+2.45*s)*res);
      }`,`
      in float brightness;
      out vec4 color;
      void main(){
        float f=brightness*(1.-smoothstep(0.,.5,length(gl_PointCoord-.5)));
        color=vec4(vec3(1.,.43,.08)*f,f);
      }`);
    return (t,{jet,cube,roll},focus)=>{
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE,gl.ONE);
      gl.depthMask(false);
      const x=jet[0],y=jet[1],z=jet[2];
      flare([x,773,-690],413,84,1,1.36,.59,.26);
      flare([x+4,y+5,z+13],122,125,2,1.5,.52,.066);
      flare([x,y,z+86],121,93,0,.68,.213,.025);
      if(visiting||(flight.transfer||0)<.5){
      flare([cube[0],cube[1],cube[2]-5],258,254,0,.7+.22*focus,.22,.024);
      flare([cube[0],cube[1]+51,cube[2]+110],121,109,0,.56,.224,.027);
      for(const pass of [strip,sparks]){
        gl.useProgram(pass.p);
        gl.uniform3fv(pass.u.center,cube);
        gl.uniform1f(pass.u.seconds,t);
        gl.uniform1f(pass.u.focus,focus);
        if(pass===strip)ring();
        else{
          gl.uniform1f(pass.u.res,canvas.width/W);
          gl.bindVertexArray(null);
          gl.drawArrays(gl.POINTS,0,177);
        }
      }
      }
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    };
  }
  // One renderer travels from the hero to an empty space in the nav, then
  // lands above Contact. All page links keep their normal HTML behaviour.
  const flight=el('orbit-flight'),actor=flight.querySelector('.actor');
  const hub=el('om-hub'), dock=el('orbit-dock');
  let visiting=false,chatLite=false,chatLag=0;
  const perch=el('perch'),farewell=el('farewell');
  const brand=document.querySelector('.brand'),contact=document.querySelector('.contact-link');
  const nav=el('mainnav'),bar=document.querySelector('.bar');
  const poster=studio.querySelector('.studio-art').cloneNode();
  poster.className='pose';
  poster.alt='';
  actor.prepend(canvas,poster);
  canvas.hidden=true;
  const art=new Map([['rest',poster.src]]);
  let requestedArt='rest';
  function keyframe(name){
    if(requestedArt===name)return;
    requestedArt=name;
    // On machines without WebGL, use key poses rendered from this same rig.
    // Only fetch a pose if a visitor actually triggers it.
    if(art.has(name)){poster.src=art.get(name);return;}
    const im=new Image();
    im.onload=()=>{
      art.set(name,im.src);
      if(requestedArt===name)poster.src=im.src;
    };
    im.src='assets/orbit-'+name+'.webp';
  }
  let drawRobot,drawLights,ready=false,paused=reduce.matches,visible=false;
  let frameId=0,timer=0,placementId=0,pending=null,previous=0,t=0;
  let dx=0,dy=0,targetX=0,targetY=0,focus=0,turnY=0,angle=0;
  let dragging=false,dragId,startX,startAngle,moved=false,wait=0;
  let blinkAt=3.2,quality=1,lag=0,resize=true,band='';
  let place='',compact=0,travel=0,drawWidth=0,centerX=0,centerY=0;
  let message='',age=10,firstPaint=true,lastInput=performance.now(),lastTap=-1e5,taps=0;
  let sleep=0,curious=0,canGreet=true;
  const lerp=(a,b,k)=>a+(b-a)*k;
  const stop=()=>{
    clearTimeout(timer);cancelAnimationFrame(frameId);
    frameId=timer=previous=0;
  };
  function request(delay=0){
    if(!visible||document.hidden||frameId)return;
    if(delay){
      if(!timer)timer=setTimeout(()=>{timer=0;request();},delay);
      return;
    }
    clearTimeout(timer);
    timer=0;
    frameId=requestAnimationFrame(tick);
  }
  function wake(){
    lastInput=performance.now();
    if(!paused&&visible)request();
  }
  function react(name){
    if(paused)return;
    wake();
    message=name;
    age=0;
    turnY=Math.round(angle/(2*PI))*2*PI;
    wait=0;
  }
  function hello(){
    const now=performance.now();
    taps=now-lastTap<2300?(taps+1)%3:0;
    lastTap=now;
    react(['wave','wink','love'][taps]);
  }
  function tracking(on){
    companion.hidden=!on;
    if(!on){
      targetX=targetY=0;dragging=false;
      trace.style.removeProperty('left');
      trace.style.removeProperty('top');
      trace.style.removeProperty('pointer-events');
    }
  }
  function toggleButtons(){
    const label=paused?'Play robot':'Pause robot';
    motion.setAttribute('aria-label',label);
    motion.title=label;
    motion.querySelector('use').setAttribute('href',paused?'#play':'#pause');
    document.documentElement.classList.toggle('has-companion',!paused);
    tracking(!paused&&place==='home');
  }
  function scheduleLayout(){
    if(!placementId)placementId=requestAnimationFrame(layout);
  }
  function layout(){
    placementId=0;
    const home=studio.getBoundingClientRect(),top=bar.getBoundingClientRect();
    const logo=brand.getBoundingClientRect(),links=nav.getBoundingClientRect();
    const action=contact.getBoundingClientRect();
    const spacious=links.width>0 && innerWidth>940 && action.left-links.right>118;
    const room=(links.width&&innerWidth>940?links.left:action.left)-logo.right;
    const w=min(top.height*1.16,spacious?104:max(44,room-12));
    const left=spacious?action.left-w-17:logo.right+clamp((room-w)*.38,5,28);
    const end=el('contact').getBoundingClientRect();
    const returning=end.top>innerHeight*.84;
    if(returning)canGreet=true;
    const nearContact=!paused&&end.top<innerHeight*.61&&end.top+parseFloat(getComputedStyle(el('contact')).paddingTop)>top.bottom+24;
    const k=paused?0:ease((top.bottom-home.top)/(home.height*.72));
    const next=nearContact?'contact':k===1?'header':k>0?'flight':'home';
    const changed=next!==place;
    if(changed){
      place=next;
      flight.dataset.place=place;
      perch.hidden=place!=='header';
      farewell.hidden=place!=='contact';
      tracking(!paused&&place==='home');
      if(place!=='contact'&&message==='goodbye'){message='';age=10;}
      if(place==='contact'&&canGreet){canGreet=false;react('goodbye');}
      if(place==='header'||place==='contact')angle=turnY=0;
      targetX=targetY=0;
    }
    if(place==='header'){
      perch.style.left=left+'px';
      perch.style.width=w+'px';
    }
    const landing=place==='contact'?farewell.getBoundingClientRect():null;
    compact=k;
    travel=sin(k*PI);
    // Shrink first so the robot doesn't travel across the hero typography.
    const shrink=1-pow(1-min(1,k/.82),1.6);
    const across=spacious?ease(k/.82):ease((k-.34)/.48);
    drawWidth=landing?landing.width:lerp(home.width,w,shrink);
    centerX=landing?landing.left+landing.width/2:lerp(home.left+home.width/2,left+w/2,across);
    // Cross above the sticky header only when the whole silhouette fits
    // between the links. Hold the top edge below it during the approach.
    const dockY=top.top+(top.height-w*.88)/2+3;
    const x=centerX-drawWidth*.5;
    const y=landing?landing.top:k===0?home.top:
      lerp(top.bottom+sin(k*PI)*min(28,home.height*.05),dockY,ease((k-.82)/.18));
    centerY=y+drawWidth*.44;
    flight.classList.toggle('above-nav',k>=.82&&!landing);
    if(place==='flight'){
      trace.style.left=(x-home.left+drawWidth*.092)+'px';
      trace.style.top=(y-home.top+drawWidth*.095)+'px';
      trace.style.width=(drawWidth*.18)+'px';
      trace.style.height=(drawWidth*.2)+'px';
    }else if(changed){
      trace.style.removeProperty('width');
      trace.style.removeProperty('height');
      trace.style.removeProperty('left');
      trace.style.removeProperty('top');
    }
    // Once docked, remove the invisible in-page hotspot from pointer navigation.
    if(place!=='home')trace.style.pointerEvents=place==='flight'&&k>.54?'none':'';
    const scaleBand=place==='header'?'small':landing?'medium':'full';
    if(scaleBand!==band){resize=true;band=scaleBand;}
    flight.style.width=drawWidth+'px';
    flight.style.transform='translate3d('+x+'px,'+y+'px,0)';
    visible=drawWidth>0&&y<innerHeight&&y+drawWidth*.88>0;
    flight.hidden=!visible;
    studio.classList.add('rendered');
    if(!visible||document.hidden){stop();return;}
    if(changed||resize||!paused)request();
  }
  function fallback(){
    ready=false;pending=null;
    canvas.hidden=true;
    poster.hidden=false;
    keyframe('rest');
    companion.title='Tap to wave';
    companion.removeAttribute('aria-describedby');
    request();
  }
  function boot(){
    if(!gl||gl.isContextLost()){fallback();return;}
    try{
      drawRobot=makeRobot();
      drawLights=atmosphere();
      gl.enable(gl.DEPTH_TEST);
      gl.disable(gl.DITHER);
      gl.clearColor(0,0,0,0);
      ready=resize=true;
      companion.setAttribute('aria-describedby','turn-help');
      companion.title='Tap to wave · Drag to turn';
      request();
    }catch{fallback();}
  }
  function setPaused(value){
    paused=value;
    stop();
    lastInput=performance.now();
    t=dx=dy=angle=turnY=wait=focus=curious=sleep=0;
    message='';age=10;blinkAt=3.2;
    toggleButtons();
    layout();
    request();
  }
  // Expressions have separate attack and release times so eyes, hands and
  // shoulders can move at different speeds for a single gesture.
  const envelope=(age,attack,hold,release)=>ease(age/attack)*(1-ease((age-hold)/release));
  function tick(now){
    frameId=0;
    if(!visible||document.hidden)return;
    if(document.querySelector('dialog[open]')&&(!visiting||document.querySelector('dialog[open]:not(#om-hub)'))){previous=0;return;}
    if(pending){
      const status=gl.clientWaitSync(pending,0,0);
      if(status===gl.TIMEOUT_EXPIRED){request();return;}
      gl.deleteSync(pending);
      pending=null;
    }
    const elapsed=previous?max(0,now-previous):0;
    const idle=paused?0:max(0,(now-lastInput)/1000);
    const active=dragging||age<2.4||abs(turnY-angle)>.001||abs(targetX-dx)+abs(targetY-dy)>.01;
    if(visiting&&ready&&!chatLite&&elapsed>130&&idle<6&&++chatLag>=4)chatLite=true;
    const rate=visiting?(chatLite?8:active?30:18):ready?(active?60:place==='header'?12:idle>17?8:30):10;
    if(!paused&&elapsed&&elapsed<1000/rate-1&&!resize){
      request(max(0,1000/rate-elapsed-15));
      return;
    }
    const dt=min(.17,elapsed/1000);
    previous=now;
    // Slow GPUs must still draw the intermediate poses of a gesture.
    if(firstPaint){lastInput=now;firstPaint=false;}
    if(!paused){
      age+=dt;
      if(band==='full'&&ready&&idle<15){
        if(elapsed>50)lag+=elapsed>120?4:1;
        else lag=max(0,lag-1);
        if(lag>9&&quality>.65){quality*=.8;resize=true;lag=0;}
      }
      t+=dt;
      const inspecting=message==='curious'?envelope(age,.18,1.12,.36):0;
      const pondering=idle>7&&idle<10&&place!=='header';
      const drift=idle>14&&!dragging;
      sleep+=((drift?1:0)-sleep)*(1-exp(-dt*(drift?2.6:13)));
      curious+=(max(inspecting,pondering?1:0)-curious)*(1-exp(-dt*6));
      const gaze=clamp(max(curious,sleep),0,1);
      dx+=(lerp(targetX,-curious*.28,gaze)-dx)*(1-exp(-dt*7.9));
      dy+=(lerp(targetY,-curious*.08,gaze)-dy)*(1-exp(-dt*7.9));
      const hot=place==='home'&&trace.matches(':hover,:focus-visible');
      focus+=((hot?1:0)-focus)*(1-exp(-dt*6));
      if(!dragging&&t>wait)turnY=2*PI*Math.round(angle/(2*PI));
      angle+=(turnY-angle)*(1-exp(-dt*(dragging?18:5.6)));
      if(t>blinkAt+.22)blinkAt=t+2.7+Math.random()*3.2;
    }
    const bye=message==='goodbye';
    const wave=(message==='wave'||bye)?envelope(age,.29,bye?1.91:1.1,.47):0;
    const thumb=message==='thumb'?envelope(age,.3,1.65,.46):0;
    const love=message==='love'?envelope(age,.18,1.45,.44):0;
    const wink=message==='wink'||message==='thumb'?envelope(age-.17,.14,.85,.24):0;
    const blink=ease(1-abs(t-blinkAt-.085)/.09)*(1-max(love,thumb,wink,wave));
    const pose={sleep,curious,wink,love,thumb,compact:visiting?0:compact,travel:visiting?0:travel};
    const mood=sleep>.55?'sleep':curious>.5?'curious':wave>.3?(bye?'goodbye':'wave'):
      thumb>.35?'thumb':love>.5?'love':wink>.5?'wink':'rest';
    if(flight.dataset.mood!==mood)flight.dataset.mood=mood;
    if(ready&&(!visiting||!chatLite)){
      if(resize){
        const width=visiting?464:band==='small'?232:band==='medium'?464:
          Math.round(clamp(studio.getBoundingClientRect().width*max(.82,min(2,devicePixelRatio)*quality),380,1560));
        if(canvas.width!==width){
          canvas.width=width;canvas.height=Math.round(width*H/W);
          gl.viewport(0,0,width,canvas.height);
        }
        resize=false;
      }
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      const state=drawRobot(t,dx,dy,angle,wave,blink,focus,pose);
      drawLights(t,state,focus);
      if(gl.isContextLost())return;
      pending=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
      gl.flush();
      if(canvas.hidden){canvas.hidden=false;poster.hidden=true;}
      if(place==='home'&&!visiting){
        const shifted=abs(sin(angle*.5))>.011;
        const sx=shifted?state.cube[0]:182,sy=shifted?state.cube[1]:183;
        if(shifted||trace.style.left){
          trace.style.left=shifted?(sx/W*100-9)+'%':'';
          trace.style.top=shifted?(sy/H*100-10)+'%':'';
        }
        trace.style.pointerEvents=state.cube[2]<-65&&abs(sx-state.head[0])<260?'none':'';
      }
    }else{
      resize=false;
      if(visiting&&chatLite){canvas.hidden=true;poster.hidden=false;}
      keyframe(wave>.3?(Math.floor(age*5)%2?'hello':'wave'):mood==='wink'?'thumb':mood);
    }
    if(!paused){
      if((!ready&&idle>16)||(place==='header'&&idle>17))return;
      request(ready?(active?0:place==='header'?65:idle>17?104:16):82);
    }
  }
  reduce.addEventListener('change',e=>setPaused(e.matches));
  motion.addEventListener('click',()=>setPaused(!paused));
  document.querySelectorAll('a.download').forEach(link=>link.addEventListener('click',()=>react('thumb')));
  el('copy-email').addEventListener('copied',()=>react('love'));
  perch.addEventListener('click',hello);
  farewell.addEventListener('click',hello);
  for(const article of document.querySelectorAll('.project')){
    article.addEventListener('modelchange',e=>{
      if(place!=='header'||document.querySelector('dialog[open]'))return;
      const result=e.detail;
      if(result.outcome==='429'||result.outcome==='405'||result.outcome==='404'||result.conflict&&result.animate)react('curious');
      else if(result.outcome==='published'||result.action==='restore'||result.index===5&&article.id==='lexguard'||result.room&&result.animate&&!result.conflict)react('thumb');
    });
  }
  window.addEventListener('pointermove',e=>{
    if(paused||!visible||visiting)return;
    wake();
    if(dragging&&e.pointerId===dragId){
      const delta=e.clientX-startX;
      if(abs(delta)>5)moved=true;
      if(moved){turnY=startAngle+delta*9.6/drawWidth;targetX=targetY=0;return;}
    }
    const home=place==='home',span=home?drawWidth:max(380,innerWidth*.51);
    targetX=clamp(((e.clientX-centerX)/span+.03)*(home?1.64:1.04),-.68,.91);
    targetY=clamp(((e.clientY-centerY)/span+(home ? .185 : 0))*(home?2.23:.78),-.68,.82);
  },{passive:true});
  const leave=()=>{targetX=targetY=0;};
  document.documentElement.addEventListener('pointerleave',leave);
  window.addEventListener('blur',leave);
  window.addEventListener('pointerdown',wake,{passive:true});
  document.addEventListener('keydown',wake);
  companion.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    dragId=e.pointerId;startAngle=angle;startX=e.clientX;moved=false;
    if(!ready)return;
    dragging=true;
    companion.setPointerCapture(dragId);
  });
  companion.addEventListener('lostpointercapture',()=>{
    dragging=false;
    if(moved)wait=t+.29;
    leave();
  });
  companion.addEventListener('click',e=>{
    if(moved&&e.detail){moved=false;return;}
    hello();
  });
  companion.addEventListener('keydown',e=>{
    if(!ready||!['ArrowLeft','ArrowRight','Home'].includes(e.key))return;
    e.preventDefault();
    turnY=e.key==='Home'?Math.round(angle/(2*PI))*2*PI:turnY+(e.key==='ArrowLeft'?-1:1)*PI/4;
    wait=t+1.2;
  });
  const observer=new ResizeObserver(entries=>{
    if(entries.some(entry=>entry.target===studio))resize=true;
    scheduleLayout();
  });
  [studio,bar,document.body].forEach(n=>observer.observe(n));
  new ResizeObserver(([entry])=>{
    const height=entry.borderBoxSize?.[0]?.blockSize||entry.target.offsetHeight;
    studio.style.setProperty('--intro-h',Math.ceil(height)+'px');
  }).observe(document.querySelector('.lead'));
  window.addEventListener('scroll',()=>{wake();scheduleLayout();},{passive:true});
  window.addEventListener('resize',scheduleLayout);
  window.addEventListener('pageshow',scheduleLayout);
  document.addEventListener('close',()=>{wake();scheduleLayout();},true);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)stop();else{wake();scheduleLayout();}
  });
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback();});
  canvas.addEventListener('webglcontextrestored',boot);
  // Share the rig and graphics context with Orbit. The page keeps its layout
  // while the actor is inside the dialog, even if it came from the nav.
  hub.addEventListener('orbit-stage',e=>{
    const on=!!e.detail;
    if(on===visiting)return;
    visiting=on;
    (on?dock:flight).append(actor);
    targetX=targetY=angle=turnY=focus=sleep=curious=0;
    resize=true;
    if(on){wake();react('wave');}
    else scheduleLayout();
    request();
  });
  hub.addEventListener('pointermove',e=>{
    if(!visiting||paused||e.pointerType==='touch')return;
    const r=dock.getBoundingClientRect();
    targetX=clamp((e.clientX-r.left-r.width/2)/270,-1,1);
    targetY=clamp((e.clientY-r.top-r.height/2)/225,-1,1);
    wake();
  });
  document.addEventListener('robot-gesture',e=>react(e.detail));
  document.addEventListener('robot-frame',()=>request());
  motion.hidden=false;
  toggleButtons();
  layout();
  boot();
})();
