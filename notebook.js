// Portfolio dialog, shortcuts and optional audio.
(()=>{
 'use strict';
 const $=id=>document.getElementById(id),hub=$('om-hub');
 const projects=Array.from(document.querySelectorAll('.project'));
 const link=(title,id)=>{
  const a=document.createElement('a');a.href='#'+id;a.textContent=title;return a;
 };
 for(const project of projects)hub.querySelector('.brief-links').append(link(project.querySelector('h3').textContent+' ↗',project.id));
 const tabs=[...hub.querySelectorAll('[data-tab]')];
 function show(id){
  for(const t of tabs){
   const on=t.dataset.tab===id;t.setAttribute('aria-pressed',String(on));$(t.dataset.tab+'-page').hidden=!on;
  }
  hub.dataset.view=id;
  if(!hub.open)hub.showModal();
  hub.scrollTop=0;
  hub.dispatchEvent(new CustomEvent('viewchange',{detail:id}));
  if(id==='ask'&&matchMedia('(pointer:fine)').matches)$('ask-input').focus({preventScroll:true});
  else if(id==='commands')$('term').focus();else tabs.find(t=>t.dataset.tab===id).focus({preventScroll:true});
 }
 tabs.forEach(t=>t.onclick=()=>show(t.dataset.tab));
 for(const b of document.querySelectorAll('[data-hub]')){b.hidden=false;b.onclick=()=>show(b.dataset.hub);}
 $('hub-close').onclick=()=>hub.close();
 hub.addEventListener('click',e=>{
  if(e.target===hub||e.target.closest('a[href^="#"]'))hub.close();
 });
 function readHash(){
  if(location.hash==='#recruiter')show('brief');
  if(/^#ask(?:\/|$)/.test(location.hash)){
   show('ask');
   if(location.hash.length>4)hub.dispatchEvent(new CustomEvent('orbit-link',{detail:location.hash.slice(5)}));
  }
 }
 addEventListener('hashchange',readHash);readHash();
 hub.onclose=()=>{
  if(location.hash==='#recruiter'||/^#ask(?:\/|$)/.test(location.hash))history.replaceState(null,'',location.pathname+location.search);
  document.dispatchEvent(new CustomEvent('robot-gesture',{detail:'wink'}));
 };
 let audio=false,ac,previousKey=-1e5;
 function chime(){
  if(!audio||!window.AudioContext)return;
  ac??=new AudioContext();if(ac.state==='suspended')ac.resume();
  [523,784].forEach((pitch,i)=>{
   const src=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+.074*i;
   src.type='sine';src.frequency.value=pitch;g.gain.setValueAtTime(.0001,t);
   g.gain.exponentialRampToValueAtTime(.048,t+.013);g.gain.exponentialRampToValueAtTime(.0001,t+.28);
   src.connect(g);g.connect(ac.destination);src.start(t);src.stop(t+.3);
  });
 }
 const nav={whoami:'about',projects:'work',skills:'toolkit',experience:'experience',contact:'contact',resume:'about',...Object.fromEntries(projects.map(p=>[p.id,p.id]))};
 const entries={whoami:'Meet Om',projects:'Explore projects',skills:'Engineering toolkit',experience:'Career and education',contact:'Connect with Om',resume:'Resume options',brief:'Recruiter view',ask:'Ask a question',sound:'Sound off'};
 function run(q){
  const k=q.trim().toLowerCase().replace(/^>/,'').trim();
  $('term').value='';$('term-result').textContent='';
  if(Object.hasOwn(nav,k)){hub.close();location.hash=nav[k];$(nav[k]).scrollIntoView();}
  else if(k==='brief'||k==='ask')show(k);
  else if(k==='sound'){
   audio=!audio;$('sound-label').textContent=audio?'Sound on':'Sound off';chime();
  }else $('term-result').textContent='Try one of the commands above or enter a project name such as gatekeeper.';
 }
 for(const [name,label] of Object.entries(entries)){
  const b=document.createElement('button'),s=document.createElement('span');
  b.textContent=name;s.textContent=label;if(name==='sound')s.id='sound-label';
  b.append(s);b.onclick=()=>run(name);$('cmd-list').append(b);
 }
 $('term-form').onsubmit=e=>{e.preventDefault();run($('term').value);};
 document.addEventListener('keydown',e=>{
  if(e.isComposing||e.repeat)return;
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){
   if(document.querySelector('dialog[open]')&&!hub.open)return;
   e.preventDefault();if(hub.open)hub.close();else show('commands');return;
  }
  if(e.ctrlKey||e.metaKey||e.altKey||e.target.closest('input,textarea,select,dialog,[contenteditable]'))return;
  if(e.key==='/'&&!document.querySelector('dialog[open]')){e.preventDefault();show('ask');return;}
  if(e.key.toLowerCase()==='m'&&performance.now()-previousKey<950){
   document.dispatchEvent(new CustomEvent('robot-gesture',{detail:'love'}));chime();
  }
  previousKey=e.key.toLowerCase()==='o'?performance.now():-1e5;
 });
 document.addEventListener('click',e=>{if(e.target.closest('.buddy,#perch,#farewell,.download,[data-hub],#copy-email'))chime();});

})();

// Snapshots are replaced independently on a successful public response.
(()=>{
 const $=id=>document.getElementById(id);
 const panel=$('activity'),btn=$('activity-open'),refresh=$('refresh-stats');
 const saved=[[["2025-12-14",0],["2025-12-15",0],["2025-12-16",0],["2025-12-17",0],["2025-12-18",0],["2025-12-19",0],["2025-12-20",0],["2025-12-21",0],["2025-12-22",0],["2025-12-23",0],["2025-12-24",0],["2025-12-25",0],["2025-12-26",0],["2025-12-27",0],["2025-12-28",0],["2025-12-29",0],["2025-12-30",0],["2025-12-31",0],["2026-01-01",0],["2026-01-02",0],["2026-01-03",0],["2026-01-04",0],["2026-01-05",0],["2026-01-06",0],["2026-01-07",0],["2026-01-08",0],["2026-01-09",0],["2026-01-10",0],["2026-01-11",0],["2026-01-12",0],["2026-01-13",0],["2026-01-14",0],["2026-01-15",0],["2026-01-16",0],["2026-01-17",0],["2026-01-18",0],["2026-01-19",0],["2026-01-20",0],["2026-01-21",0],["2026-01-22",0],["2026-01-23",0],["2026-01-24",0],["2026-01-25",0],["2026-01-26",0],["2026-01-27",0],["2026-01-28",0],["2026-01-29",0],["2026-01-30",0],["2026-01-31",0],["2026-02-01",0],["2026-02-02",0],["2026-02-03",0],["2026-02-04",0],["2026-02-05",0],["2026-02-06",0],["2026-02-07",0],["2026-02-08",0],["2026-02-09",0],["2026-02-10",0],["2026-02-11",0],["2026-02-12",0],["2026-02-13",0],["2026-02-14",0],["2026-02-15",0],["2026-02-16",0],["2026-02-17",0],["2026-02-18",0],["2026-02-19",0],["2026-02-20",0],["2026-02-21",0],["2026-02-22",0],["2026-02-23",0],["2026-02-24",0],["2026-02-25",0],["2026-02-26",0],["2026-02-27",0],["2026-02-28",0],["2026-03-01",0],["2026-03-02",0],["2026-03-03",0],["2026-03-04",0],["2026-03-05",0],["2026-03-06",0],["2026-03-07",0],["2026-03-08",0],["2026-03-09",0],["2026-03-10",0],["2026-03-11",0],["2026-03-12",0],["2026-03-13",0],["2026-03-14",0],["2026-03-15",0],["2026-03-16",0],["2026-03-17",0],["2026-03-18",0],["2026-03-19",0],["2026-03-20",0],["2026-03-21",0],["2026-03-22",0],["2026-03-23",0],["2026-03-24",0],["2026-03-25",0],["2026-03-26",0],["2026-03-27",0],["2026-03-28",0],["2026-03-29",0],["2026-03-30",0],["2026-03-31",0],["2026-04-01",0],["2026-04-02",0],["2026-04-03",0],["2026-04-04",1],["2026-04-05",0],["2026-04-06",0],["2026-04-07",0],["2026-04-08",0],["2026-04-09",0],["2026-04-10",0],["2026-04-11",0],["2026-04-12",0],["2026-04-13",0],["2026-04-14",0],["2026-04-15",0],["2026-04-16",0],["2026-04-17",0],["2026-04-18",0],["2026-04-19",0],["2026-04-20",0],["2026-04-21",0],["2026-04-22",0],["2026-04-23",0],["2026-04-24",0],["2026-04-25",0],["2026-04-26",0],["2026-04-27",0],["2026-04-28",0],["2026-04-29",0],["2026-04-30",0],["2026-05-01",0],["2026-05-02",0],["2026-05-03",0],["2026-05-04",0],["2026-05-05",0],["2026-05-06",0],["2026-05-07",0],["2026-05-08",0],["2026-05-09",0],["2026-05-10",0],["2026-05-11",0],["2026-05-12",0],["2026-05-13",0],["2026-05-14",0],["2026-05-15",0],["2026-05-16",0],["2026-05-17",0],["2026-05-18",0],["2026-05-19",6],["2026-05-20",1],["2026-05-21",0],["2026-05-22",0],["2026-05-23",20],["2026-05-24",1],["2026-05-25",0],["2026-05-26",0],["2026-05-27",0],["2026-05-28",0],["2026-05-29",0],["2026-05-30",0],["2026-05-31",0],["2026-06-01",0],["2026-06-02",0],["2026-06-03",0],["2026-06-04",0],["2026-06-05",0],["2026-06-06",0],["2026-06-07",0],["2026-06-08",4],["2026-06-09",0],["2026-06-10",0],["2026-06-11",0],["2026-06-12",0],["2026-06-13",2],["2026-06-14",0],["2026-06-15",0],["2026-06-16",0],["2026-06-17",0],["2026-06-18",0],["2026-06-19",0],["2026-06-20",1],["2026-06-21",0],["2026-06-22",1],["2026-06-23",0],["2026-06-24",1],["2026-06-25",0],["2026-06-26",0],["2026-06-27",0],["2026-06-28",0],["2026-06-29",0],["2026-06-30",5],["2026-07-01",3],["2026-07-02",1],["2026-07-03",0],["2026-07-04",0],["2026-07-05",8],["2026-07-06",0],["2026-07-07",0],["2026-07-08",0],["2026-07-09",0],["2026-07-10",0],["2026-07-11",0],["2026-07-12",0],["2026-07-13",0],["2026-07-14",0],["2026-07-15",0],["2026-07-16",0],["2026-07-17",0],["2026-07-18",0],["2026-07-19",0],["2026-07-20",0],["2026-07-21",0],["2026-07-22",0],["2026-07-23",0],["2026-07-24",0],["2026-07-25",0],["2026-07-26",0],["2026-07-27",0],["2026-07-28",0],["2026-07-29",0],["2026-07-30",0],["2026-07-31",0],["2026-08-01",0],["2026-08-02",0],["2026-08-03",0],["2026-08-04",0],["2026-08-05",0],["2026-08-06",0],["2026-08-07",0],["2026-08-08",1],["2026-08-09",0],["2026-08-10",0],["2026-08-11",0],["2026-08-12",0],["2026-08-13",0],["2026-08-14",0],["2026-08-15",0],["2026-08-16",1],["2026-08-17",1],["2026-08-18",0],["2026-08-19",0],["2026-08-20",0],["2026-08-21",0],["2026-08-22",0],["2026-08-23",0],["2026-08-24",0],["2026-08-25",0],["2026-08-26",0],["2026-08-27",0],["2026-08-28",0],["2026-08-29",0],["2026-08-30",0],["2026-08-31",0],["2026-09-01",0],["2026-09-02",0],["2026-09-03",0],["2026-09-04",0],["2026-09-05",0],["2026-09-06",0],["2026-09-07",0],["2026-09-08",0],["2026-09-09",0],["2026-09-10",0],["2026-09-11",0],["2026-09-12",0],["2026-09-13",0],["2026-09-14",2],["2026-09-15",0],["2026-09-16",0],["2026-09-17",0],["2026-09-18",0],["2026-09-19",0],["2026-09-20",0],["2026-09-21",0],["2026-09-22",0],["2026-09-23",1],["2026-09-24",0],["2026-09-25",0],["2026-09-26",0],["2026-09-27",0],["2026-09-28",0],["2026-09-29",0],["2026-09-30",0],["2026-10-01",0],["2026-10-02",0],["2026-10-03",0],["2026-10-04",0],["2026-10-05",0],["2026-10-06",0],["2026-10-07",0],["2026-10-08",0],["2026-10-09",0],["2026-10-10",0],["2026-10-11",0],["2026-10-12",0],["2026-10-13",0],["2026-10-14",0],["2026-10-15",0],["2026-10-16",0],["2026-10-17",0],["2026-10-18",0],["2026-10-19",0],["2026-10-20",0],["2026-10-21",0],["2026-10-22",0],["2026-10-23",0],["2026-10-24",0],["2026-10-25",0],["2026-10-26",0],["2026-10-27",0],["2026-10-28",0],["2026-10-29",0],["2026-10-30",0],["2026-10-31",0],["2026-11-01",0],["2026-11-02",0],["2026-11-03",0],["2026-11-04",0],["2026-11-05",0],["2026-11-06",0],["2026-11-07",0],["2026-11-08",0],["2026-11-09",0],["2026-11-10",0],["2026-11-11",0],["2026-11-12",0],["2026-11-13",0],["2026-11-14",0],["2026-11-15",0],["2026-11-16",0],["2026-11-17",1],["2026-11-18",0],["2026-11-19",0],["2026-11-20",0],["2026-11-21",0],["2026-11-22",0],["2026-11-23",0],["2026-11-24",0],["2026-11-25",0],["2026-11-26",0],["2026-11-27",0],["2026-11-28",0],["2026-11-29",0],["2026-11-30",0],["2026-12-01",0],["2026-12-02",0],["2026-12-03",0],["2026-12-04",0],["2026-12-05",0],["2026-12-06",0],["2026-12-07",0],["2026-12-08",0],["2026-12-09",0],["2026-12-10",0],["2026-12-11",0],["2026-12-12",0],["2026-12-13",0],["2026-12-14",0],["2026-12-15",7],["2026-12-16",0]],[["Ecommerce-crud-app","Java","2026-05-20T05:35:29Z"],["Gatekeeper","Java","2026-11-17T19:28:34Z"],["GrievEase","Java","2026-04-04T17:08:26Z"],["LexGuard","Python","2026-09-14T17:14:18Z"],["MailCraft-backend","Java","2026-08-08T16:31:38Z"],["MailCraft-extension","JavaScript","2026-07-05T12:54:28Z"],["MailCraft-Frontend","JavaScript","2026-05-24T04:55:42Z"],["Movie_Recommendation_System","Jupyter Notebook","2026-06-08T17:19:07Z"],["ResuMint-Backend","Java","2026-09-12T15:06:15Z"],["ResuMint-Frontend","JavaScript","2026-09-12T15:06:21Z"],["sales-pulse-ai","Jupyter Notebook","2026-07-02T10:23:25Z"],["shiftwell","JavaScript","2026-12-15T15:36:52Z"]],[700,358,322,20]];
 const urls=['https://github-contributions-api.jogruber.de/v4/omshewalegit?y=last','https://api.github.com/users/omshewalegit/repos?per_page=100','https://alfa-leetcode-api.onrender.com/Om_Shewale/solved'];
 const date=x=>new Date(x).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
 const set=(id,value)=>$(id).textContent=value;
 const num=x=>Number.isInteger(x)&&x>=0;
 function present(i,raw,live){
  const stamp=live?'Fetched '+date(Date.now()):'Saved 16 Dec 2026';
  if(i===0){
   const entries=live?raw.contributions.map(d=>[d.date,d.count]):raw;
   if(entries.length<350||entries.length>380||entries.some(([d,n])=>!num(n)||isNaN(Date.parse(d))))throw Error();
   const all=entries.reduce((sum,d)=>sum+d[1],0);
   const last=entries.at(-1)[0];
   let best=0,run=0,today=0;
   const cells=document.createDocumentFragment();
   for(const [d,n] of entries){
    run=n?run+1:0;best=Math.max(run,best);
    if(n||d!==last)today=run;
    const cell=document.createElement('div');cell.title=date(d)+' · '+n;
    cell.style.setProperty('--count',Math.min(n,4));
    if(n)cell.className='worked';
    cells.append(cell);
   }
   $('gh-calendar').replaceChildren(cells);
   set('activity-total',all+' contributions in the year ending '+date(last));
   const days=n=>n+(n===1?' day':' days');
   set('streak','Current streak · '+days(today)+'   ·   Longest run · '+days(best));
   set('gh-asof',stamp);
  }else if(i===1){
   const repos=live?raw.filter(r=>!r.fork).map(r=>[r.name,r.language,r.pushed_at]):raw;
   if(!repos.length||repos.length>100)throw Error();
   const count=new Map();
   for(const [,l] of repos)if(l)count.set(l,(count.get(l)||0)+1);
   const top=[...count].sort((a,b)=>b[1]-a[1]).slice(0,3);
   set('languages','Top languages by repo count · '+top.map(([l,n])=>l+' ('+n+')').join(' · '));
   const links=repos.sort((a,b)=>Date.parse(b[2])-Date.parse(a[2])).slice(0,3).map(([name,,d])=>{
    const a=document.createElement('a');a.textContent=name+' ↗';
    a.href='https://github.com/omshewalegit/'+encodeURIComponent(name);
    a.target='_blank';a.rel='noopener noreferrer';
    const t=document.createElement('span');t.textContent='Pushed '+date(d);a.append(t);return a;
   });
   $('recent').replaceChildren(...links);set('repo-asof',stamp);
  }else{
   const points=live?[raw.solvedProblem,raw.easySolved,raw.mediumSolved,raw.hardSolved]:raw;
   if(!points.every(num)||points[0]!==points[1]+points[2]+points[3]||!points[0])throw Error();
   $('solved').replaceChildren(...points.map((n,i)=>{
    const cell=document.createElement('div'),b=document.createElement('b');
    b.textContent=n;cell.append(b,['Solved','Easy','Medium','Hard'][i]);return cell;
   }));
   set('lc-asof',stamp);
  }
 }
 let lastRefresh=0;
 async function update(){
  if(refresh.disabled)return;
  refresh.disabled=true;
  set('stats-status','Checking public profiles…');
  const states=await Promise.allSettled(urls.map(async(url,i)=>{
   const timer=new AbortController(),id=setTimeout(()=>timer.abort(),8500);
   try{
    const r=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal:timer.signal});
    if(!r.ok)throw Error();
    present(i,await r.json(),true);
   }finally{clearTimeout(id);}
  }));
  refresh.disabled=false;lastRefresh=Date.now();
  const failed=states.filter(x=>x.status==='rejected').length;
  set('stats-status',failed?'Some sources were unavailable. Dates show the last successful fetch.':'All three public sources responded.');
 }
 saved.forEach((d,i)=>present(i,d,false));
 btn.hidden=false;
 btn.onclick=()=>{panel.showModal();if(Date.now()-lastRefresh>300000)update();};
 panel.querySelector('.hub-exit').onclick=()=>panel.close();
 panel.onclick=e=>{if(e.target===panel)panel.close();};
 refresh.onclick=update;
})();

// Each optional exercise uses the visible simulator and its real sample state.
(()=>{
 const challenges={
  gatekeeper:['Protect a second tenant','Exhaust FoodFast’s GET /orders quota. Switch to QuickShop and send a successful request.','QuickShop still has its own quota. FoodFast reached its limit without blocking another tenant.'],
  mailcraft:['One message, two audiences','Try a Friendly draft for a teammate and a Formal draft for a client.','Both replies confirm the same meeting. The voice changes with the audience.'],
  lexguard:['Find the renewal risk','Which review stage tells you how serious the 90-day notice period is? Choose that stage.','The risk assessment flags the cost of an extra year. The summary explains how to avoid it.'],
  'nep-generate':['Move the lecture','Resolve the Room A clash without moving the two-hour practical. Pick a different time or a different room.','The lecture has a free room. The practical still has both Monday slots.'],
  resumint:['From story to resume','Generate the sample draft, add a skill and preview it with the Sidebar template.','Your new skill made it into the Sidebar resume. Try another template to see the same details in a different layout.']
 };
 for(const article of document.querySelectorAll('.project')){
  const [title,body,win]=challenges[article.id];
  const panel=article.querySelector('.device-panel'),tools=panel.querySelector('.lab-tools');
  const toggle=document.createElement('button'),task=document.createElement('div');
  const heading=document.createElement('strong'),msg=document.createElement('p'),repeat=document.createElement('button');
  toggle.type='button';toggle.className='challenge-toggle';toggle.title='Try a challenge';
  toggle.setAttribute('aria-label',article.querySelector('h3').textContent+' challenge');
  toggle.innerHTML='<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21V4c5-4 9 4 15 0v11c-7 4-9-4-15-1"/></svg><span>Challenge</span>';
  toggle.setAttribute('aria-expanded','false');
  task.id=article.id+'-task';task.hidden=true;task.className='mission';task.setAttribute('role','status');
  toggle.setAttribute('aria-controls',task.id);tools.prepend(toggle);
  repeat.type='button';repeat.textContent='Play again';task.append(heading,msg,repeat);
  panel.querySelector('.panel-header').after(task);
  let done=false,blocked=false;
  const seen=new Set();
  function reset(){
   seen.clear();blocked=done=false;heading.textContent=title;msg.textContent=body;
   task.classList.remove('won');repeat.hidden=true;
  }
  const resetButton=panel.querySelector('.reset');
  resetButton.addEventListener('click',reset);
  toggle.onclick=()=>{
   task.hidden=!task.hidden;toggle.setAttribute('aria-expanded',String(!task.hidden));
   if(!task.hidden)resetButton.click();
  };
  repeat.onclick=()=>{resetButton.click();toggle.focus({preventScroll:true});};
  article.addEventListener('modelchange',e=>{
   if(task.hidden||done)return;
   const s=e.detail;
   switch(article.id){
    case 'gatekeeper':
     if(s.outcome==='429'&&s.tenant==='FoodFast'){
      blocked=true;msg.textContent='FoodFast is blocked. Select QuickShop and send one GET /orders request.';
     }
     done=blocked&&s.tenant==='QuickShop'&&s.outcome==='pass';break;
    case 'mailcraft':
     if(['Formal','Friendly'].includes(s.tone))seen.add(s.tone);
     if(seen.size===1)msg.textContent='One tone tried. Now select '+(seen.has('Formal')?'Friendly':'Formal')+' to compare.';
     done=seen.size===2;break;
    case 'lexguard':done=s.index===3;break;
    case 'nep-generate':done=!s.conflict;break;
    case 'resumint':
     done=s.index===3&&s.template===2&&s.addedSkill;
     if(s.index>0)msg.textContent=!s.addedSkill?'Add a new skill in Review, then choose the Sidebar template.':
       s.template===2?'Open Preview resume to see the skill in your layout.':'Select Sidebar in Template, then preview your resume.';
     break;
   }
   if(!done)return;
   heading.textContent='✓ Challenge complete';msg.textContent=win;repeat.hidden=false;task.classList.add('won');
   document.dispatchEvent(new CustomEvent('robot-gesture',{detail:'love'}));
  });
 }
})();
