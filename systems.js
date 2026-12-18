/* Interactive explanations. All examples run locally, without API credentials. */
(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const buttons = selector => [...document.querySelectorAll(selector)];
  const select = (items,index) => items.forEach((item,i) => item.setAttribute('aria-pressed', String(i === index)));
  function display(id, title, body) {
    const output = byId(id);
    output.querySelector('strong').textContent = title;
    output.querySelector('p').textContent = body;
  }

  const show = (id,detail) => byId(id).dispatchEvent(new CustomEvent('modelchange',{detail}));
  const views = buttons('[data-mode]');
  const tenant = byId('tenant');
  const route = byId('route');
  function gateway(outcome='ready', sent=0, allowed=0) {
    const used=buckets.get(quotaKey())?.count||0;
    show('gatekeeper',{mode:byId('traffic').hidden?'publish':'traffic',tenant:tenant.selectedOptions[0].text,
      route:route.selectedIndex, version, outcome, sent, allowed, remaining:Math.max(0,limit-used)});
  }
  // One simulated IP and one valid route per tenant. An increment does not extend the window.
  const buckets = new Map();
  const limit = 3;
  const windowMs = 60000;
  let version = 1, timer = null;
  function quotaKey() { return tenant.value + '/GET/orders/client-1'; }
  function updateCounter() {
    const now = Date.now();
    const key = quotaKey();
    const bucket = buckets.get(key);
    const valid = route.selectedIndex === 0;
    const expired = bucket && bucket.expires <= now;
    if (expired) buckets.delete(key);
    const live = valid && bucket && !expired;
    const remaining = live ? Math.max(0,limit - bucket.count) : limit;
    buttons('.bars i').forEach((bar,i) => bar.classList.toggle('spent', !valid || i>=remaining));
    byId('quota-count').textContent = valid ? remaining + ' of 3 left' : 'No route match';
    byId('timer').textContent = !valid ? 'No counter' : live ? Math.ceil((bucket.expires-now)/1000) + 's to reset' : '60s window';
    if (expired && valid && !byId('traffic').hidden) {
      gateway();
      display('result','Window reset','The previous key expired. The next matching request starts a fresh 60-second window.');
    }
    clearTimeout(timer);
    if (live && !document.hidden && !byId('traffic').hidden) timer=setTimeout(updateCounter,Math.min(1000,bucket.expires-now));
  }
  function ready() {
    updateCounter();
    gateway();
    const missing=['','POST is not enabled for /orders.','This path is missing.'][route.selectedIndex];
    display('result',missing?'Check the route':'Try the limit',missing?missing+' Send a request to see where it stops.':'Send four requests, then switch tenants to compare their remaining quotas.');
  }
  function perform(n) {
    if (route.selectedIndex !== 0) {
      const wrongMethod = route.selectedIndex === 1;
      display('result',wrongMethod ? '405 · Method not allowed' : '404 · Route not found',
        wrongMethod ? 'The orders route accepts GET. The gateway rejects POST before checking Redis.' :
        'This tenant has no matching path. The rate-limit counter stays untouched.');
      gateway(wrongMethod?'405':'404',n,0);
      return;
    }
    const key = quotaKey();
    const now = Date.now();
    let bucket = buckets.get(key);
    if (!bucket || bucket.expires<=now) {
      bucket = {count:0,expires:now+windowMs};
      buckets.set(key,bucket);
    }
    const allowed = Math.max(0,Math.min(n,limit-bucket.count));
    bucket.count += n;
    const org = tenant.selectedOptions[0].textContent;
    const retry = Math.ceil((bucket.expires-now)/1000);
    if (allowed < n) {
      const report = n > 1 ? allowed + ' allowed, ' + (n-allowed) + ' blocked. ' : 'Quota exhausted. ';
      display('result','429 · Too many requests',org + ' · ' + report + 'Retry-After was ' + retry + 's. Extra requests leave the expiry unchanged.');
    } else {
      display('result','Allowed by policy',org + ' · GET /orders matched. Redis counted request ' + bucket.count + ' for this tenant, route and client IP.');
    }
    gateway(allowed<n?'429':'pass',n,allowed);
    updateCounter();
  }
  function changeMode(mode) {
    const traffic = mode === 'traffic';
    select(views,traffic ? 0 : 1);
    byId('traffic').hidden = !traffic;
    byId('publish').hidden = traffic;
    if (traffic) return ready();
    clearTimeout(timer);
    gateway();
    display('result','Route v' + version,'A committed version triggers a Kafka notification. The gateway then fetches the active routes.');
  }
  function resetGateway() {
    buckets.clear();
    version=1;
    tenant.selectedIndex=route.selectedIndex=0;
    changeMode('traffic');
  }
  views.forEach(view => view.addEventListener('click',() => changeMode(view.dataset.mode)));
  tenant.addEventListener('change',ready);
  route.addEventListener('change',ready);
  document.addEventListener('visibilitychange',updateCounter);
  byId('restart').addEventListener('click',resetGateway);
  byId('test').addEventListener('click',() => perform(1));
  byId('burst').addEventListener('click',() => perform(4));
  byId('commit').addEventListener('click',() => {
    version++;
    gateway('published',1,1);
    display('result','Route v'+version+' committed','MySQL stored the new version. Kafka notified the gateway, which requested the updated configuration.');
  });
  byId('trace').addEventListener('click',e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    resetGateway();
    perform(1);
  });
  resetGateway();

  const drafts = [
    byId('draft').textContent,
    'I confirm my attendance at the rescheduled review on Friday at 3 PM. I will bring the revised routing diagram.',
    'Friday at 3 works great! I’ll bring the new route diagram. See you then!',
    'Sorry for the change in plans. Friday at 3 PM works for me, and I’ll have the updated route diagram ready.',
    'Let’s confirm Friday at 3 PM. I’ll bring the new diagram so we can finalize the route changes.',
    'Friday, 3 PM works. I’ll bring the diagram.'
  ];
  const tone=byId('tone'), draft=byId('draft'), edit=byId('edit-draft'), input=byId('draft-input');
  function editMode(on){
    input.hidden=!on;
    draft.hidden=on;
    edit.textContent=on?'Done':'Edit draft';
    if(on){input.value=draft.textContent;input.focus();}
  }
  edit.addEventListener('click',()=>editMode(input.hidden));
  input.addEventListener('input',()=>{draft.textContent=input.value;});
  input.addEventListener('keydown',e=>{
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();editMode(false);edit.focus();}
  });
  function showDraft(animate){
    draft.textContent=drafts[tone.selectedIndex];
    editMode(false);
    show('mailcraft',{index:tone.selectedIndex,tone:tone.value,animate});
  }
  tone.addEventListener('change',()=>showDraft(true));
  byId('reset-mail').addEventListener('click',()=>{tone.selectedIndex=0;showDraft(false);});
  showDraft(false);
  const stages = buttons('.lex-steps button');
  const walkthrough = [
    ['Document validation','The PDF reader checks that the sample contains readable contract text.'],
    ['Contract classification','The classifier identifies a renewal provision. The full agreement provides the context for the next stage.'],
    ['Clause extraction','The contract renews for one year. The cancellation deadline falls 90 days before expiry.'],
    ['Risk assessment','High risk in this example. Missing the deadline could mean paying for an extra year of service.'],
    ['Plain-English summary','To avoid another year, cancel at least 90 days before the current term ends.'],
    ['Review report','The report pairs the original clause with a suggested revision for review. “Renewal requires written consent from both parties.”']
  ];
  function review(i,animate){
    show('lexguard',{index:i,animate});

    select(stages,i);
    display('clause',...walkthrough[i]);
  }
  stages.forEach((button,i)=>button.addEventListener('click',()=>review(i,true)));
  byId('reset-lex').addEventListener('click',()=>review(0,false));
  review(0,false);

  const history = document.querySelector('.version-buttons');
  const restore = byId('restore');
  const note = byId('revision-note');
  const intro = note.textContent;
  const examples = [
    ['Backend role',byId('excerpt').textContent],
    ['Full-stack role','Connected a React search interface to a Spring Boot API with category filters.'],
    ['Data role','Wrote SQL queries to filter the catalog by category and price.']
  ];
  let versions, chosen;
  function choose(i, action='select') {
    show('resumint',{index:i, roles:versions.map(v=>examples.indexOf(v)), action});
    chosen = i;
    select([...history.children],i);
    const [label,content] = versions[i];
    byId('revision').textContent = 'v' + (i+1) + ' · ' + label;
    byId('excerpt').textContent = content;
    restore.disabled = i === versions.length-1;
    note.textContent = restore.disabled ? 'This is the current version. Select an earlier draft to restore it.' : intro;
  }
  function renderHistory() {
    history.replaceChildren();
    versions.forEach((v,i) => {
      const button = document.createElement('button');
      button.textContent = 'v'+(i+1) + (i===versions.length-1 ? ' · Current' : '');
      button.setAttribute('aria-label',button.textContent+' · '+v[0]);
      button.addEventListener('click',() => {
        choose(i);
        history.scrollLeft=button.offsetLeft-history.offsetLeft-(history.clientWidth-button.clientWidth)/2;
      });
      history.append(button);
    });
  }
  function resetHistory() {
    versions = [...examples];
    renderHistory();
    history.scrollLeft=0;
    choose(0,'reset');
  }
  restore.addEventListener('click',() => {
    const origin = chosen+1;
    versions.push(versions[chosen]);
    renderHistory();
    choose(versions.length-1,'restore');
    history.scrollLeft=history.scrollWidth;
    note.textContent = 'Restored v'+origin+' as v'+versions.length+'. All previous drafts remain available.';
    history.lastElementChild.focus({preventScroll:true});
  });
  byId('reset-versions').addEventListener('click',resetHistory);
  resetHistory();
})();
