// Align both photos and all lighting to the same 1536 × 1024 scene coordinates.
(() => {
  'use strict';
  const view = document.querySelector('#about .bridge');
  if (!view || !window.IntersectionObserver || !CSS.supports('width:1cqh')) return;
  const plane = view.querySelector('.seascape');
  const image = plane.querySelector('img');
  const landmark = plane.querySelector('.sea-link');
  if (landmark) {
    const photo = landmark.querySelector('img');
    const showPhoto = () => { landmark.hidden = !photo.naturalWidth; };
    photo.addEventListener('load', showPhoto);
    photo.addEventListener('error', showPhoto);
    if (photo.complete) showPhoto();
  }
  const water = plane.querySelector('.sea-water');
  const canvas = plane.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = n => Math.max(0, Math.min(1, n));
  const tau = Math.PI * 2;
  // Run the sea and reflected light a little faster than the road traffic.
  const waterSpeed = 1.25;

  let surface = null, started = false, pixels = 0, rows = 600;
  let slow = 0, budget = 3840;
  function drawWater() {
    const time = elapsed * waterSpeed;
    if (surface) surface(time, Math.min(pixels, budget));
    else reflections(time);
  }

  // With a dedicated water pass the lighting canvas needs only the
  // 272 rows of traffic. The simpler renderer also uses it for glints.
  function fitLights() {
    if (!visible || document.hidden) return;
    pixels = plane.getBoundingClientRect().width * (window.devicePixelRatio || 1);
    if (surface) drawWater();
    if (!frame) return;
    const unit = surface ? 96 : 64;
    rows = surface ? 272 : 600;
    const width = Math.min(3840, Math.max(768, Math.ceil(pixels / unit) * unit));
    const height = width*rows/1536;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const scale = width / 1536;
    ctx.setTransform(scale, 0, 0, scale, 0, -256 * scale);
  }

  // Load the effect only on approach. A still frame of the same wave
  // model also works with reduced motion, blocked WebGL or a lost context.
  function usePoster() {
    surface = null;
    water.classList.remove('live');
    water.classList.add('poster');
    fitLights();
  }
  async function prepareWater() {
    if (!water || started || !visible || document.hidden) return;
    if (still.matches || !root.classList.contains('has-companion')) {
      if (!water.classList.contains('poster')) usePoster();
      return;
    }
    started = true;
    try {
      const {createSurface} = await import('./tide.js');
      const layer = document.createElement('canvas');
      const paint = await createSurface(layer);
      if (!paint) return usePoster();
      layer.addEventListener('webglcontextlost',usePoster,{once:true});
      water.replaceChildren(layer);
      surface = paint;
      if (paint.needsPoster) water.classList.add('poster');
      else water.classList.remove('poster');
      water.classList.add('live');
      fitLights();
    } catch {
      usePoster();
    }
  }

  // Trace the photographed rail, including the bend down to the shoreline.
  const road = [[0,237],[265,296],[440,334],[575,363],[678,386],[725,396],
    [810,412],[905,430],[958,440],[1050,457],[1124,470],[1166,480],
    [1200,496],[1232,500],[1320,506],[1450,513],[1536,516]];
  const pillars = [721,798,819,903,947,963,1021,1102,1133,1143,1174];
  const spacing = [0,.07,.118,.24,.401,.49,.62,.67,.845,.928];
  function glow(x,y,rx,ry,color,alpha) {
    ctx.fillStyle = color;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.ellipse(x,y,rx,ry,0,0,tau);
    ctx.fill();
  }
  function traffic(time) {
    for (let lane = 0; lane < 2; lane++) for (const phase of spacing) {
      const u = (phase + time / (lane ? 43 : 38) + lane * .18) % 1;
      const distance = lane ? u : 1 - u;
      // Foreshortening makes distant cars travel more slowly and look smaller.
      const x = 225 + 1175 * (1 - (1 - distance) ** 1.6);
      const size = 1.5 - distance * 1.06;
      let alpha = clamp((x - 225) / 170) * clamp((1390 - x) / 120);
      for (const p of pillars) alpha *= clamp((Math.abs(x-p) - 3) / 5);
      if (!alpha) continue;
      const i = road.findIndex(([px]) => px >= x);
      const [ax,ay] = road[i-1], [bx,by] = road[i];
      const slope = (by-ay)/(bx-ax);
      const y = ay + (x-ax)*slope - (lane ? .35 : 2.25)*size;
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(Math.atan(slope));
      ctx.scale(size,size);
      const tint = lane ? '#ff3f1e' : '#ffcd84';
      glow(0,0,7,3.8,tint,alpha*.09);
      glow(0,0,4,2,tint,alpha*.31);
      glow(0,0,2.1,.88,lane ? '#ff4524' : '#fff7db',alpha);
      ctx.restore();
    }
  }

  // Low-power path. Broken glints follow the lights in the still render.
  const bands = [[255,34],[446,25],[517,38],[678,32],[724,25],[785,60],
    [831,23],[890,40],[940,30],[1008,32],[1119,28],[1150,24],[1255,20],[1405,12]];
  function reflections(time) {
    for (const [center,width] of bands) {
      const silver = center > 1100;
      for (let i=0; i<38; i++) {
        const phase = i*2.39996 + center;
        const depth = (i+.5)/38;
        const wave = phase + time*(1.05+.4*Math.cos(phase));
        const x = center + width*(.94*Math.sin(phase) + .11*Math.sin(.72*wave));
        const y = 530 + depth*(silver ? 215 : 320) + (.55+depth*1.5)*Math.sin(wave);
        const alpha = (silver ? .19 : .32) * (1-depth) * (.5+.5*Math.cos(wave)) ** 2;
        const length = 2 + depth*17 + Math.cos(phase);
        const tint = silver ? '#cce2ff' : '#ffcd80';
        glow(x,y,length,.46+.5*depth,tint,alpha*.65);
        // A short bright crest travels across each broader reflection.
        glow(x+length*.52*Math.sin(wave),y-.25,length*.34,.25+.29*depth,tint,alpha);
      }
    }
    ctx.globalAlpha = 1;
  }

  let visible = false, frame = 0, last = 0, elapsed = 0, offset = 0;
  function draw(now) {
    frame = requestAnimationFrame(draw);
    if (last && now-last < 1000/30-1) return;
    if (last) {
      const delta = now-last;
      elapsed += Math.min(100,delta)/1000;
      // Several slow frames in a row indicate fill-rate pressure. Keep
      // small windows sharp and leave the original photograph untouched.
      if (surface && !surface.needsPoster && Math.min(pixels,budget)>1152) {
        slow = delta>51 ? slow+1 : Math.max(0,slow-1);
        if (slow>=16) {
          budget = Math.max(1152,Math.floor(Math.min(pixels,budget)*.75/96)*96);
          slow = 0;
        }
      }
    }
    last = now;
    const rect = view.getBoundingClientRect();
    const progress = clamp((innerHeight-rect.top)/(innerHeight+rect.height));
    const dpr = window.devicePixelRatio || 1;
    const target = Math.round((progress*2-1) * Math.min(14,rect.height*.018)*dpr)/dpr;
    if (offset !== target) {
      offset = Math.abs(target-offset) < .02 ? target : offset+(target-offset)*.2;
      plane.style.transform = 'translate3d(0,' + offset + 'px,0)';
    }
    ctx.clearRect(0,256,1536,rows);
    ctx.globalCompositeOperation = 'lighter';
    traffic(elapsed);
    drawWater();
  }
  function sync() {
    prepareWater();
    const play = visible && image.naturalWidth && !document.hidden && !still.matches
      && root.classList.contains('has-companion');
    if (play && !frame) {
      frame = requestAnimationFrame(draw);
      fitLights();
    }
    // A pending module can finish while the tab is hidden or paused.
    // Draw its first still frame upon return, without restarting the clock.
    if (!play && surface && !frame) fitLights();
    if (!play && frame) {
      cancelAnimationFrame(frame);
      frame = last = offset = 0;
      plane.style.removeProperty('transform');
      ctx.clearRect(0,256,1536,rows);
    }
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(view);
  new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['class']});
  if (window.ResizeObserver) new ResizeObserver(fitLights).observe(plane);
  window.addEventListener('resize', fitLights);
  image.addEventListener('load',sync);
  document.addEventListener('visibilitychange',sync);
  still.addEventListener('change',sync);
})();
