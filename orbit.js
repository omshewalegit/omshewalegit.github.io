// Orbit uses the site's own simulator controls, so a demo in chat and the
// corresponding project always run the same code.
(()=>{
 'use strict';
 const $=id=>document.getElementById(id), el=(tag,cls,text)=>{
  const n=document.createElement(tag);
  if(cls)n.className=cls;
  if(text)n.textContent=text;
  return n;
 };
 const hub=$('om-hub'),welcome=$('ask-welcome'),scroll=$('ask-scroll'),log=$('history');
 const clear=$('ask-clear'),input=$('ask-input'),form=$('ask-form'),follow=$('ask-follow');
 const engine=window.createOrbitEngine();
 const icon=id=>{
  const node=document.createElementNS('http://www.w3.org/2000/svg','svg');
  node.setAttribute('class','icon');node.setAttribute('aria-hidden','true');
  const use=document.createElementNS(node.namespaceURI,'use');
  use.setAttribute('href','#'+id);node.append(use);return node;
 };
 function button(cls,label,fn,symbol){
  const b=el('button',cls);b.type='button';
  if(symbol)b.append(icon(symbol));
  if(label)b.append(label);
  b.onclick=fn;return b;
 }
 function utility(name,title,fn){
  const b=button('orbit-util','',fn,name);b.title=title;b.setAttribute('aria-label',title);return b;
 }
 const promptButton=(label,q=label)=>button('orbit-prompt',label,()=>ask(q));
 function link(label,href,symbol){
  const a=el('a','orbit-link');a.href=href;
  if(symbol)a.append(icon(symbol));
  a.append(label);
  if(!href.startsWith('#')&&!href.startsWith('mailto:')){a.target='_blank';a.rel='noopener noreferrer';}
  return a;
 }
 const reduced=()=>matchMedia('(prefers-reduced-motion:reduce)').matches||!document.documentElement.classList.contains('has-companion');
 function stage(){
  const asking=hub.open&&hub.dataset.view==='ask';
  clear.hidden=!asking||!log.childElementCount;
  welcome.hidden=!!log.childElementCount;
  hub.dispatchEvent(new CustomEvent('orbit-stage',{detail:asking&&!welcome.hidden}));
 }
 const desktop=()=>matchMedia('(pointer:fine)').matches;
 function fit(){
  input.style.height='auto';
  input.style.height=input.scrollHeight+'px';
  form.querySelector('button').disabled=!input.value.trim();
 }
 function focus(){
  if(desktop())input.focus({preventScroll:true});
  else input.blur();
 }
 function composer(){
  const narrow=innerWidth<520;
  input.placeholder=log.childElementCount?(narrow?'Ask a follow-up…':'Ask a follow-up or start another topic…'):(narrow?'Ask about Om…':'Ask about Om in English or Hinglish…');
  fit();
 }
 function reveal(n){
  const r=n.getBoundingClientRect(),box=scroll.getBoundingClientRect();
  if(r.bottom>box.bottom||r.top<box.top){
   scroll.scrollTop+=Math.min(r.top-box.top-10,r.bottom-box.bottom+6);
  }
 }
 function flash(b,label,success){
  const original=Array.from(b.childNodes);
  b.replaceChildren(icon(success?'check':'x'),label);
  b.disabled=true;
  setTimeout(()=>{b.replaceChildren(...original);b.disabled=false;},1600);
 }
 async function copy(b,value){
  try{
   await navigator.clipboard.writeText(value);
   flash(b,b.classList.contains('orbit-util')?'':'Copied',true);
   b.setAttribute('aria-label','Copied');
   setTimeout(()=>b.setAttribute('aria-label',b.title||b.textContent),1700);
  }catch{
   const field=el('textarea','orbit-manual');field.readOnly=true;field.value=value;
   field.setAttribute('aria-label','Select and copy');b.closest('.orbit-response').append(field);
   field.focus();field.select();field.onblur=()=>field.remove();
  }
 }
 const voice=window.speechSynthesis;
 let speaking;
 function stopReading(){
  if(!speaking)return;
  const b=speaking;speaking=null;voice.cancel();b.replaceChildren(icon('speak'));b.title='Read aloud';b.setAttribute('aria-label',b.title);
 }
 function controls(row,r){
  const strip=el('div','orbit-tools');
  strip.append(utility('copy','Copy answer',e=>copy(e.currentTarget,row.innerText.trim())));
  const local=voice?.getVoices().filter(v=>v.localService&&v.lang.startsWith('en'));
  if(local?.length&&!r.hinglish&&r.kind!=='quiz'){
   const b=utility('speak','Read aloud',()=>{
    const was=speaking===b;stopReading();if(was)return;
    const msg=new SpeechSynthesisUtterance(r.text);msg.voice=local.find(v=>v.lang==='en-IN')||local[0];
    msg.onend=msg.onerror=()=>{if(speaking===b)stopReading();};
    speaking=b;b.replaceChildren(icon('stop-audio'));b.title='Stop reading';b.setAttribute('aria-label',b.title);voice.speak(msg);
   });
   strip.append(b);
  }
  return strip;
 }
 function launch(a,tour=false){
  const target=$(a.id).querySelector(tour?'.map-link':'.enlarge');
  const modal=$(tour?'cutaway':'lab-dialog');
  if(!target||modal.open)return;
  stopReading();
  const trigger=document.activeElement,position=scroll.scrollTop;
  target.click();
  if(modal.open)modal.addEventListener('close',()=>{
   if(hub.open){trigger?.focus({preventScroll:true});scroll.scrollTop=position;}
  },{once:true});
 }
 function demo(a,tour=false){
  const b=button('orbit-link'+(tour?'':' hot'),tour?'3D architecture':'Try simulator',()=>launch(a,tour),tour?'orbit3d':'play');
  b.setAttribute('aria-haspopup','dialog');return b;
 }
 // A tiny replayable window demonstrates the gateway's isolation rule
 // without changing the state of the full simulator.
 function traffic(box){
  const pad=el('div','orbit-traffic'),track=el('div','orbit-path');
  const state=el('div','orbit-decision'),tools=el('div','orbit-links');
  state.setAttribute('role','status');
  const nodes=[['api','FoodFast'],['shield','Gateway'],['db','Redis'],['check','Ready']].map(([sym,label])=>{
   const n=el('div');n.append(icon(sym),el('span','',label));return n;
  });
  track.append(...nodes);pad.append(track,state,tools);
  const status=(n,label)=>{nodes[n].lastChild.textContent=label;};
  const atlas=button('orbit-link hot','Send four',()=>play(false),'play');
  const nova=button('orbit-link','Try QuickShop',()=>play(true),'arr');
  const reset=utility('rotateview','Reset request trace',init);
  tools.append(atlas,nova,reset);box.append(pad);
  let timer;
  function init(){
   clearTimeout(timer);
   track.removeAttribute('data-outcome');track.removeAttribute('data-step');
   atlas.disabled=false;nova.disabled=true;atlas.replaceChildren(icon('play'),'Send four');
   status(0,'FoodFast');status(2,'Redis');status(3,'Ready');
   nodes[3].firstChild.replaceWith(icon('check'));
   state.textContent='Sample window · 3 requests per tenant';
  }
  function play(second){
   const who=second?'QuickShop':'FoodFast';
   atlas.disabled=nova.disabled=true;
   status(0,who);status(2,'Redis');status(3,'Checking');
   track.removeAttribute('data-outcome');
   nodes[3].firstChild.replaceWith(icon('pulse'));
   state.textContent=second?'Does QuickShop still have a request left?':'Checking four matching requests…';
   let n=0;
   function advance(){
    if(!pad.isConnected)return;
    track.dataset.step=n;
    if(n===2)status(2,second?'1 of 3':'4 of 3');
    if(n++<3){timer=setTimeout(advance,reduced()?0:185);return;}
    track.dataset.outcome=second?'ok':'block';
    nodes[3].firstChild.replaceWith(icon(second?'check':'x'));
    status(3,second?'Allowed':'429');
    state.textContent=second?'QuickShop gets a fresh counter. FoodFast is still limited.':'FoodFast used all three. Request four is blocked. Now try QuickShop.';
    nova.disabled=second;
    if(second)atlas.replaceChildren(icon('rotateview'),'Replay');
    atlas.disabled=!second;
   }
   advance();
  }
  init();
 }
 function projectCard(r,box){
  const a=r.a,toolbar=el('div','orbit-links');
  if(a.id==='gatekeeper'&&r.part==='demo')traffic(box);
  if(r.part==='flow'){
   const stages=el('div','orbit-pipeline');
   const path={
    gatekeeper:['MySQL','Kafka','Gateway','Redis'],mailcraft:['Gmail','Spring Boot','Gemini','Draft'],
    lexguard:['PDF','LangGraph','Groq','Report'],'nep-generate':['Courses','Scoring','DEAP','Export'],
    resumint:['Story','AI draft','Review','PDF'],pidilite:['Files','Qdrant','Llama 3','Reply']
   };
   path[a.id].forEach((name,i)=>{if(i)stages.append(icon('arr'));stages.append(el('span','',name));});
   box.append(stages);
  }
  if(r.part==='short'||r.part==='demo')box.append(el('div','orbit-stack',a.stack));
  if(r.part!=='source'){
   if(a.id!=='pidilite')toolbar.append(demo(a));
   toolbar.append(demo(a,true));
   if(a.sources.length)toolbar.append(link('Code ↗',a.sources[0][1],'api'));
   else toolbar.append(link('Internship ↗','#pidilite','folio'));
  }else for(const [label,url] of a.sources)toolbar.append(link(label+' ↗',url,'api'));
  box.append(toolbar);
 }
 function projectList(r,box){
  const group=el('div','orbit-list');
  r.items.forEach((a,i)=>{
   const row=button('orbit-project','',()=>ask('Explain '+a.name));
   const title=el('span');title.append(el('b','',a.name),el('small','',r.hits?.[i]?.length?r.hits[i].join(' · '):a.purpose));
   row.append(icon(a.icon),title,icon('arr'));group.append(row);
  });
  box.append(group);
 }
 function comparison(r,box){
  const grid=el('div','orbit-vs'),picks=[];
  const pick=a=>{
   const slot=el('section'),list=el('select');
   for(const id of engine.names)list.add(new Option(engine.data[id].name,id,false,id===a.id));
   list.setAttribute('aria-label',picks.length?'Second project':'First project');
   picks.push(list);
   slot.append(list,el('p','',r.hinglish?a.hi:a.short),el('div','orbit-stack',a.stack),demo(a,true));return slot;
  };
  grid.append(...r.items.map(pick));
  const compare=button('orbit-link','Compare selection',()=>ask('Compare '+picks[0].selectedOptions[0].text+' vs '+picks[1].selectedOptions[0].text),'steps');
  const update=()=>{
   for(const [i,s] of picks.entries())for(const o of s.options)o.disabled=o.value===picks[1-i].value;
   compare.hidden=picks.every((s,i)=>s.value===r.items[i].id);
   grid.classList.toggle('choosing',!compare.hidden);
   if(!compare.hidden)reveal(compare);
  };
  picks.forEach(s=>s.onchange=update);box.append(grid,compare);update();
 }
 function evidence(r,box){
  if(r.a)return projectCard(r,box);
  if(r.kind==='compare')return comparison(r,box);
  if(r.items)return projectList(r,box);
  if(r.kind==='quiz')return quiz(r,box);
  const links=el('div','orbit-links');
  if(r.external)links.append(link('Source code ↗',r.external,'api'));
  else if(r.kind==='contact'){
   const email='shewaleom2@gmail.com';
   links.append(link('Email Om','mailto:'+email,'mail'),button('orbit-link','Copy email',e=>copy(e.currentTarget,email),'copy'));
   for(const a of document.querySelectorAll('#contact .social a'))links.append(link(a.textContent.trim()+' ↗',a.href));
  }else if(r.kind==='resume'){
   const pdf=$('home').querySelector('.download').getAttribute('href');
   const save=link('Download PDF',pdf,'download');save.download=pdf;save.removeAttribute('target');
   links.append(link('View resume ↗',pdf,'doc'),save);
  }else if(['intro','hire','experience'].includes(r.kind)){
   links.append(link('View resume ↗',$('home').querySelector('.download').href,'doc'),link('Experience','#experience','folio'),demo(engine.data[r.kind==='experience'?'pidilite':'gatekeeper'],true));
  }else if(r.id&&r.label)links.append(link(r.label+' ↗','#'+r.id));
  if(links.childElementCount)box.append(links);
 }

 // A shared seed selects the same cases and answer order without publishing
 // the visitor's questions, name, choices or score.
 const deck=[
  ['gatekeeper','FoodFast hits its API limit. QuickShop shares the gateway. How do you keep QuickShop online?',['One global request counter','Counters keyed by tenant, route and IP','Pause every route for a minute'],1,'Each key has its own window. A burst from FoodFast cannot drain QuickShop’s allowance.'],
  ['lexguard','The simplifier fails after a risky clause is found. What should the reader see?',['A blank report','An invented plain-English summary','The original assessment and a warning'],2,'Keeping the assessment lets a reviewer inspect the evidence and see what is missing.'],
  ['resumint','What lets ResuMint switch layouts without asking you to enter your details again?',['One structured draft','A second AI request','Five saved PDFs'],0,'Each React template renders the same reviewed data.'],
  ['nep-generate','The room is empty, but the lecturer is teaching elsewhere. Can the solver place the class here?',['Yes, the room is free','No, it creates a faculty clash','Only if the room is bigger'],1,'Faculty, rooms and student groups must all be available. A free room is only one check.'],
  ['mailcraft','Gemini returns a draft. Who decides whether to send the email?',['The writer in Gmail','The model','A scheduled backend task'],0,'MailCraft places the draft in the reply box. The writer can edit it or discard it.'],
  ['pidilite','An employee needs the current travel policy. What should happen before Llama 3 answers?',['Generate the answer first','Send every document to the model','Retrieve relevant passages with metadata filters'],2,'Qdrant finds related passages. Filters help keep unrelated policies out of the context.'],
  ['gatekeeper','A route update has not committed yet. When should the change notification go to Kafka?',['Before the write','After the transaction commits','On each API request'],1,'The gateway reads active routes after notification. Publishing after commit avoids announcing a change that might roll back.'],
  ['resumint','Two users have valid tokens. What keeps one from reading the other’s resume?',['A hidden button','Sequential IDs','An owner-scoped repository query'],2,'Authentication establishes identity. A query scoped to that owner checks access to the specific draft.'],
  ['lexguard','Which detail makes an automatic renewal easy to verify?',['A score alone','The original clause beside the assessment','A generic contract summary'],1,'The reviewer can check the deadline and the consequence directly against the contract.']
 ];
 let lastSeed=-1;
 function quiz(r,box){
  const seed=r.seed??(lastSeed+1+Math.floor(Math.random()*8))%deck.length;
  lastSeed=seed;
  const game=el('div','orbit-game');box.append(game);
  const heading=el('div','orbit-score'),body=el('div','orbit-question');
  game.append(heading,body);
  const markers=el('div','orbit-marks'),label=el('b');
  heading.append(label,markers);
  for(let i=0;i<3;i++)markers.append(el('i'));
  let score=0,num=0;
  function question(){
   const [id,text,opts,key,why]=deck[(seed+num*4)%deck.length];
   const a=engine.data[id];
   label.textContent=a.name+'  ·  '+(num+1)+' / 3';
   markers.children[num].className='current';
   body.replaceChildren(el('h4','',text));
   const answers=opts.map((v,i)=>button('orbit-choice',v,()=>{
    if(answers.some(b=>b.disabled))return;
    const good=i===key;
    if(good)score++;
    for(const [index,b] of answers.entries()){
     b.disabled=true;
     if(index===key)b.classList.add('win');
     else if(index===i)b.classList.add('miss');
    }
    markers.children[num].className=good?'win':'miss';
    const feedback=el('p','orbit-reason',(good?'Exactly. ':'Here’s the catch. ')+why);
    feedback.setAttribute('role','status');
    const next=button('orbit-link hot',num<2?'Next question':'See result',()=>{
     num++;if(num===3)finish();else question();
     reveal(game);
    },'arr');
    const tools=el('div','orbit-links');tools.append(next,demo(a,true));
    body.append(feedback,tools);reveal(game);next.focus({preventScroll:true});
   }));
   body.append(...answers);
   if(num)answers[0].focus({preventScroll:true});
  }
  function finish(){
   label.textContent='Orbit challenge';
   body.replaceChildren(el('h4','orbit-final',score+' / 3  ·  '+['A fresh start','One down','Nearly there','Perfect run'][score]));
   const url=new URL(location.href);url.search='';url.hash='ask/quiz/'+seed;
   const bar=el('div','orbit-links');
   bar.append(button('orbit-link hot','Play again',()=>ask('Quiz me'),'rotateview'),
    button('orbit-link','Copy challenge link',e=>copy(e.currentTarget,url.href),'copy'));
   body.append(el('p','orbit-reason','Challenge a friend to the same three questions. Your conversation and score stay here.'),bar);
   if(score===3&&!reduced())for(let i=0;i<26;i++){
    const spark=el('i','orbit-confetti');
    spark.style.setProperty('--a',i*360/26+'deg');spark.style.setProperty('--d',54+Math.random()*120+'px');body.append(spark);
    spark.onanimationend=()=>spark.remove();
   }
   bar.firstChild.focus({preventScroll:true});
  }
  question();
 }
 function ask(q,seed){
  q=q.trim();if(!q)return;
  stopReading();
  const r=engine.answer(q);
  if(seed!==undefined)r.seed=seed;
  const turn=el('article','orbit-turn');
  const question=el('p','orbit-user',q),reply=el('div','orbit-response');
  const avatar=el('img','orbit-avatar');
  avatar.alt='';avatar.width=44;avatar.height=44;
  const mood=({hello:'wave',thanks:'love',unknown:'curious',private:'curious',quiz:'hello'})[r.kind]||'thumb';
  avatar.src='assets/orbit-'+mood+'.webp';
  const msg=el('div','orbit-answer');
  const title=el('div','orbit-byline');title.append(el('b','','Orbit'),controls(msg,r));
  msg.append(title);
  if(r.title)msg.append(el('h3','',r.title));
  msg.append(el('p','orbit-copy',r.text));
  evidence(r,msg);
  reply.append(avatar,msg);turn.append(question,reply);
  log.append(turn);
  while(log.childElementCount>18)log.firstChild.remove();
  stage();
  follow.replaceChildren();
  for(const label of r.next||[]){
   if(label==='Compare others'){
    follow.append(button('orbit-prompt','Change pair',()=>{const s=msg.querySelector('select');s.focus();reveal(s);}));continue;
   }
   follow.append(promptButton(label));
  }
  follow.hidden=!follow.childElementCount;
  input.value='';composer();focus();
  scroll.scrollTop=Math.min(scroll.scrollHeight,turn.offsetTop-log.offsetTop);
  if(!reduced())reply.animate([{opacity:.35,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:230,easing:'ease-out'});
 }
 const ideas=[
  ['folio','#ff904e','Meet Om in 30s','Skills & experience','Give me a 30-second intro'],
  ['orbit3d','#80c4ff','Try a 3D demo','Trace an API request','Show me the Gatekeeper demo'],
  ['vectors','#bd9aff','Compare AI projects','MailCraft vs LexGuard','Compare MailCraft vs LexGuard'],
  ['bolt','#64ddbb','Challenge me','3 design decisions','Quiz me']
 ];
 for(const [symbol,tone,title,detail,q] of ideas){
  const b=button('','',()=>ask(q)),desc=el('span'),art=el('span','tile-symbol');
  b.style.setProperty('--tone',tone);art.append(icon(symbol));
  desc.append(el('b','',title),el('small','',detail));
  b.append(art,desc,icon('arr'));welcome.querySelector('.orbit-ideas').append(b);
 }
 $('orbit-host').onclick=()=>ask('Hey Orbit!');
 const fitRole=button('orbit-link','Match a job description',()=>{
  hub.querySelector('[data-tab="ask"]').click();ask('Match a role');
 },'spark');
 fitRole.style.marginTop='14px';
 $('brief-page').querySelector('h3').before(fitRole);
 clear.onclick=()=>{
  stopReading();engine.clear();log.replaceChildren();follow.hidden=true;follow.replaceChildren();input.value='';
  stage();composer();scroll.scrollTop=0;focus();
 };
 input.oninput=fit;
 form.onsubmit=e=>{e.preventDefault();ask(input.value);};
 input.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&!e.isComposing&&!e.shiftKey){e.preventDefault();ask(input.value);}
 });
 hub.addEventListener('viewchange',()=>{stopReading();stage();composer();});
 hub.addEventListener('close',()=>{stopReading();stage();});
 hub.addEventListener('orbit-link',e=>{
  if(/^quiz\/[0-8]$/.test(e.detail))ask('Quiz me',Number(e.detail.at(-1)));
  else if(engine.names.includes(e.detail))ask('Explain '+engine.data[e.detail].name);
 });
 // On phones the visual viewport can shrink while the layout viewport and
 // the native dialog bounds stay unchanged.
 function viewport(){
  if(!hub.open)return;
  const vp=window.visualViewport;
  if(vp&&vp.scale===1){
   hub.style.setProperty('--visible',vp.height+'px');
   hub.style.setProperty('--offset',vp.offsetTop+'px');
  }
 }
 window.visualViewport?.addEventListener('resize',viewport);
 window.visualViewport?.addEventListener('scroll',viewport);
 hub.addEventListener('viewchange',viewport);
})();
