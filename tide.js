// Reflection pass for the Arabian Sea, projected into rows 528–1024.
// Each pair of channels holds horizontal and longitudinal surface slopes.
// Use whole wave counts so that the derivatives tile across both axes.
async function slopes() {
  const n = 256;
  const spectrum = new Float32Array(n*n*4);
  const cycle = Float32Array.from({length:n}, (_,i) => Math.sin(2*Math.PI*i/n));
  let seed = 41;
  const random = () => (seed = Math.imul(16807, seed) >>> 0) / 4294967296;
  for (const c of [0,2]) {
    for (let j=0;j<32;j++) {
      if (!(j%8)) await yieldTask();
      const angle = (random()-.5)*2.6;
      const k = 9 + 13*random();
      const kx = Math.round(k*Math.sin(angle));
      const ky = Math.round(k*Math.cos(angle));
      const phase = Math.floor(256*random());
      const ax = kx/k * 15.5, ay = ky/k * 12;
      for (let y=0;y<n;y++) {
        let p = phase + y*ky;
        for (let x=0, i=y*n*4+c;x<n;x++,i+=4,p+=kx) {
          const v = cycle[p & 255];
          spectrum[i] += ax*v;
          spectrum[i+1] += ay*v;
        }
      }
    }
  }
  const out = new Uint8ClampedArray(spectrum.length);
  for (let i=0;i<out.length;i++) out[i] = spectrum[i]+127.5;
  return out;
}

// The reflected footprint of each lamp spreads toward the camera. Pack
// sodium lights, pearl-white towers and distant windows into separate bands.
async function illumination() {
  const lights = [
    // x, spread, strength, reach, channel
    [29,18,.94,.72,0],[255,23,1,.85,0],[354,10,.32,.23,0],
    [448,14,.73,.56,0],[519,19,1,.84,0],[677,17,1,.68,0],
    [725,12,.78,.49,0],[753,12,.43,.30,1],[787,21,1,.78,0],
    [808,12,.44,.44,1],[829,15,.82,.48,0],[869,9,.58,.30,0],
    [890,16,1,.62,0],[907,11,.36,.43,1],[943,11,.80,.44,0],
    [977,11,.68,.38,1],[1009,15,.92,.56,0],[1059,6,.49,.20,0],
    [1122,10,.84,.41,1],[1153,13,.78,.51,1],[1244,11,.49,.30,2],
    [1264,7,.63,.25,0],[1298,5,.35,.14,2],[1347,5,.34,.18,1],
    [1405,6,.81,.43,1],[1429,6,.63,.29,2],[1495,7,.29,.17,1]
  ];
  const field = new Uint8ClampedArray(1536*64*4);
  for (let y=0;y<64;y++) {
    if (!(y%16)) await yieldTask();
    const depth = y/63;
    for (const [center,radius,power,reach,channel] of lights) {
      const w = radius*(1+1.75*depth);
      const peak = 255*power*Math.exp(-1.32*(depth/reach)**1.35);
      const start = Math.max(0,Math.floor(center-3*w));
      const end = Math.min(1536,center+3*w);
      for (let x=start;x<end;x++) {
        const i = (y*1536+x)*4+channel;
        const l = peak*Math.exp(-.5*((x-center)/w)**2);
        field[i] += l*(1-field[i]/255);
      }
    }
  }
  return field;
}

const vertex = `#version 300 es
out vec2 uv;
void main() {
  vec2 p = vec2((gl_VertexID<<1)&2, gl_VertexID&2);
  uv = vec2(p.x,1.0-p.y);
  gl_Position = vec4(p*2.0-1.0,0.,1.);
}`;

const fragment = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 color;
uniform sampler2D waves, lights;
uniform float time;

vec4 slope(vec2 p, vec2 velocity) {
  return (texture(waves, p+velocity*time,-1.)-.5)*6.9;
}

void main() {
  float d = uv.y;
  // Intersect the view ray with the water. The same wavelength projects
  // onto fewer pixels beside the distant piers than it does in front.
  float z = .80 + .52*d;
  vec2 p = vec2((uv.x-.5)*1536./(.902+d*.26), 496.*d*6.4/z) / 256.;
  // Cross swells and progressively shorter waves. Short gravity waves
  // travel more slowly through the water, but pass a fixed point faster.
  vec4 longWave = slope(p*.156,vec2(-.004,-.012));
  p.y += .006*longWave.b;
  vec4 wind = slope(p*.415+longWave.rg*.005,vec2(.003,-.008));
  vec4 chop = slope(p*.97+wind.ba*.004,vec2(-.004,-.005));
  vec4 ripple = slope(p*2.06+chop.rg*.004,vec2(.003,-.0025));
  vec4 fine = slope(p*4.73+chop.ba*.006,vec2(-.0015,.002));
  vec2 n = .49*longWave.rg + .62*wind.ba + .48*chop.rg
         + .39*ripple.ba + .40*fine.rg;

  float x = uv.x + n.x*(.007+.014*d);
  vec3 bulb = texture(lights,vec2(x,d)).rgb;
  vec3 halo = texture(lights,uv).rgb;
  vec3 light = mix(halo,bulb,.70);
  vec3 lit = light.r*vec3(.98,.622,.22) + light.g*vec3(.48,.52,.58)
            + light.b*vec3(1.,.805,.58);
  // The crest facing each light carries a tight specular lobe. Integrate
  // the sub-pixel part of that lobe into the softer reflected glow.
  float facing = n.y - .21 - .72*d;
  float width = .27+.155*min(1.,fwidth(facing));
  float spec = exp(-.5*facing*facing/(width*width))*.33/width;
  float wash = exp(-.67*facing*facing);
  float sky = clamp(.50 + n.y*.195 + longWave.a*.054,0.,1.);
  vec3 deep = mix(vec3(.012,.047,.108),vec3(.082,.194,.325),sky)*(1.-.47*d);
  vec3 sea = deep + lit*(.15+.62*wash+.76*spec) + halo.g*vec3(.086,.09,.11);
  sea += vec3(.18,.145,.10)*spec*spec*dot(bulb,vec3(1.));
  float glint = smoothstep(.35,1.6, fine.a+.6*ripple.g);
  sea += vec3(.63,.49,.31)*glint*glint*spec*dot(bulb,vec3(1.));
  vec3 excess = max(sea-.75,vec3(0.));
  sea = min(sea,vec3(.75)) + excess / (1.+3.1*excess);
  color = vec4(sea,1.);
}`;

// Resolve the texture data in small batches so scrolling remains responsive.
const yieldTask = () => new Promise(resolve => setTimeout(resolve, 0));

// With no GPU the static WebP provides fine detail. Simulate the slower
// changes in exposure above it using the same slope and illumination maps.
// Two neighbouring rows interpolate the passage of a wave without jumps.
async function createLightPass(canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const w = canvas.width = 480, h = canvas.height = 155;
  const overlay = ctx.createImageData(w,h);
  const rgba = overlay.data;
  const pixels = new Uint32Array(rgba.buffer);
  const offsets = period => Uint16Array.from({length:w},(_,x) =>
    (Math.floor(x*period*1536/w)%256)*4);
  const large = offsets(.27), small = offsets(.45);
  const normals = await slopes();
  const lamps = await illumination();
  const exposure = new Uint8ClampedArray(w*h);
  const phase = new Float32Array(h);
  for (let y=0;y<h;y++) {
    const d = y/h;
    phase[y] = 496*d*4.1/(.80+.44*d);
    for (let x=0;x<w;x++) {
      const k = (Math.round(d*63)*1536+Math.floor(x*1536/w))*4;
      const warm = lamps[k]+lamps[k+2]*.65;
      const cool = lamps[k+1];
      const i = y*w+x;
      exposure[i] = 25 + 133*Math.sqrt((warm+cool)/255);
      const gold = warm/(warm+cool+12);
      rgba[i*4] = 138+117*gold;
      rgba[i*4+1] = 190+21*gold;
      rgba[i*4+2] = 250-115*gold;
    }
  }
  // Keep static colours separate so each frame can switch between a
  // lit facet and its shaded back without reading back the canvas.
  const tint = pixels.slice();
  let last = -1;
  function paint(seconds) {
    if (seconds-last<.06) return;
    last = seconds;
    for (let y=0;y<h;y++) {
      const a = phase[y]*.24 - seconds*3.6;
      const b = phase[y]*.425 - seconds*2.1;
      const a0 = Math.floor(a), b0 = Math.floor(b);
      const fa = a-a0, fb = b-b0;
      const r0 = ((a0&255)<<10)+1, r1 = (((a0+1)&255)<<10)+1;
      const s0 = ((b0&255)<<10)+3, s1 = (((b0+1)&255)<<10)+3;
      for (let x=0,i=y*w;x<w;x++,i++) {
        const u = large[x], v = small[x];
        const slope = (normals[r0+u]*(1-fa)+normals[r1+u]*fa)*.70
                    + (normals[s0+v]*(1-fb)+normals[s1+v]*fb)*.72;
        const face = (slope-188-y*.14)*.041;
        const gain = 1/(1+face*face)-.48;
        pixels[i] = gain>0 ? tint[i] : 0;
        rgba[i*4+3] = Math.abs(gain)*exposure[i];
      }
    }
    ctx.putImageData(overlay,0,0);
  }
  paint.needsPoster = true;
  return paint;
}

export async function createSurface(canvas) {
  const gl = canvas.getContext('webgl2', {
    alpha:false, depth:false, stencil:false, antialias:false,
    powerPreference:'low-power', failIfMajorPerformanceCaveat:true
  });
  if (!gl) return createLightPass(canvas);
  const program = gl.createProgram();
  for (const [kind, source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  const normals = await slopes();
  const lamps = await illumination();
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  function texture(name,unit,w,h,data,tile) {
    const target = gl.TEXTURE_2D;
    gl.activeTexture(gl.TEXTURE0+unit);
    gl.bindTexture(target,gl.createTexture());
    gl.texImage2D(target,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(data.buffer));
    gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,tile ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(target,gl.TEXTURE_WRAP_S,tile ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(target,gl.TEXTURE_WRAP_T,tile ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    if (tile) gl.generateMipmap(target);
    gl.uniform1i(gl.getUniformLocation(program,name),unit);
  }
  texture('waves',0,256,256,normals,true);
  texture('lights',1,1536,64,lamps,false);
  const time = gl.getUniformLocation(program,'time');
  if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR) return null;

  return function paint(seconds,pixels) {
    // Multiples of 96 give integer dimensions for this 1536:496 strip.
    const width = Math.min(3840,Math.max(768,Math.ceil(pixels/96)*96));
    if (canvas.width !== width) {
      canvas.width = width;
      canvas.height = width*31/96;
      gl.viewport(0,0,width,canvas.height);
    }
    gl.uniform1f(time,seconds);
    gl.drawArrays(gl.TRIANGLES,0,3);
  };
}
