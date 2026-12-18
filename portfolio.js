(() => {
  'use strict';
  // Keep native anchor scrolling, including older links ending in #home.
  // Other fragments identify sections or open the assistant and must survive.
  function cleanHomeUrl() {
    if (location.hash === '#home' && /^https?:$/.test(location.protocol)) {
      history.replaceState(history.state, '', location.pathname + location.search);
    }
  }
  addEventListener('hashchange', cleanHomeUrl);
  addEventListener('pageshow', cleanHomeUrl);

  const pick = id => document.getElementById(id);
  const menu = pick('menu');
  const nav = pick('mainnav');
  const links = [...nav.querySelectorAll('a'), document.querySelector('.contact-link')];
  const anchors = links.map(link => pick(link.hash.slice(1)));
  const narrow = matchMedia('(max-width: 940px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function toggleMenu(open) {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', (open ? 'Close' : 'Open') + ' navigation');
    if (open) nav.querySelector('a').focus({preventScroll:true});
  }
  menu.addEventListener('click', () => toggleMenu(!nav.classList.contains('open')));
  document.addEventListener('click', e => { if (!menu.contains(e.target)) toggleMenu(false); });
  document.addEventListener('focusin', e => {
    if (nav.classList.contains('open') && !nav.contains(e.target) && e.target !== menu) toggleMenu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      toggleMenu(false);
      menu.focus();
    }
  });
  narrow.addEventListener('change', () => toggleMenu(false));
  let active, queued = false;
  function updateNav() {
    queued = false;
    let current = 0;
    anchors.forEach((section,i) => {
      if (section.getBoundingClientRect().top <= innerHeight * .25 + 60) current = i;
    });
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) current = links.length-1;
    if (current === active) return;
    links.forEach(link => link.removeAttribute('aria-current'));
    links[current].setAttribute('aria-current','location');
    active = current;
  }
  function requestNav() {
    if (!queued) requestAnimationFrame(updateNav);
    queued = true;
  }
  addEventListener('scroll', requestNav, {passive:true});
  addEventListener('resize', requestNav);
  addEventListener('pageshow',requestNav);
  document.addEventListener('toggle', requestNav, true);
  updateNav();

  const mumbai = new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',hour12:true});
  function updateTime() {
    const now = new Date();
    pick('mumbai').dateTime = now.toISOString();
    pick('mumbai').textContent = mumbai.format(now) + ' IST';
    pick('year').textContent = now.getFullYear();
  }
  updateTime();
  setInterval(() => { if (!document.hidden) updateTime(); }, 15000);
  const copy = pick('copy-email');
  const feedback = document.querySelector('.feedback');
  let feedbackTimeout;
  copy.addEventListener('click', async () => {
    const mail = copy.previousElementSibling;
    let done = false;
    try {
      await navigator.clipboard.writeText(mail.textContent);
      done = true;
    } catch {
      const range = document.createRange();
      range.selectNodeContents(mail);
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      try { done = document.execCommand('copy'); } catch {}
      if (done) selection.removeAllRanges();
    }
    copy.querySelector('use').setAttribute('href', done ? '#check' : '#copy');
    if(done) copy.dispatchEvent(new Event('copied'));
    feedback.textContent = done ? 'Email address copied' : 'Address selected. Use Copy to save it.';
    clearTimeout(feedbackTimeout);
    feedbackTimeout = setTimeout(() => {
      feedback.textContent = '';
      copy.querySelector('use').setAttribute('href','#copy');
    },3000);
  });

  const lanes = pick('lanes'), grid = pick('grid-tools'), pause = pick('pause-tools');
  const dialog = pick('tool-pop'), jump = pick('jump');
  let inView = false;
  // Each strip contains two identical runs. Only one is in the keyboard sequence.
  for (const run of lanes.querySelectorAll('.run')) {
    const clone = run.cloneNode(true);
    clone.classList.add('duplicate');
    clone.setAttribute('aria-hidden','true');
    clone.querySelectorAll('button').forEach(button => button.tabIndex = -1);
    run.after(clone);
  }
  function updateLoop() {
    lanes.classList.toggle('moving',inView && !document.hidden && !dialog.open);
  }
  function setGrid(on) {
    lanes.classList.toggle('still',on);
    grid.querySelector('span').textContent = on ? 'Show rows' : 'Show all';
    pause.hidden = on;
    document.querySelector('.switches').hidden = reduced.matches;
    if (on) lanes.querySelectorAll('.belt').forEach(b => b.scrollLeft = 0);
  }
  function togglePause() {
    const paused = lanes.classList.toggle('paused');
    pause.querySelector('span').textContent = paused ? 'Resume' : 'Pause';
    pause.querySelector('use').setAttribute('href',paused ? '#play' : '#pause');
  }
  setGrid(reduced.matches);
  pause.addEventListener('click',togglePause);
  grid.addEventListener('click',() => setGrid(!lanes.classList.contains('still')));
  reduced.addEventListener('change',e => setGrid(e.matches));
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    updateLoop();
  }).observe(lanes);
  document.addEventListener('visibilitychange', () => {
    updateLoop();
    if (!document.hidden) updateTime();
  });
  lanes.addEventListener('focusin', e => {
    if (e.target.matches(':focus-visible') && !lanes.classList.contains('still')) {
      setGrid(true);
      e.target.scrollIntoView({behavior:'instant', block:'nearest'});
    }
  });
  const external = {
    'Sales Pulse AI':'https://github.com/omshewalegit/sales-pulse-ai',
    'Leeterboard':'https://github.com/omshewalegit/leeterboard'
  };
  lanes.addEventListener('click', e => {
    const button = e.target.closest('.chip');
    if (!button) return;
    const {project,note} = button.dataset;
    pick('category').textContent = button.closest('.lane').querySelector('h3').textContent;
    pick('tool-title').replaceChildren(button.firstElementChild.cloneNode(true),button.textContent);
    pick('note').textContent = note;
    jump.href = external[project] || '#' + project.toLowerCase().replaceAll(' ', '-');
    jump.textContent = 'Explore ' + project;
    jump.target = external[project] ? '_blank' : '_self';
    jump.rel = 'noopener noreferrer';
    dialog.showModal();
    updateLoop();
  });
  dialog.addEventListener('close', updateLoop);
  dialog.addEventListener('click', e => {
    if (e.target === dialog || e.target.closest('#dismiss,#jump')) dialog.close();
  });
})();
