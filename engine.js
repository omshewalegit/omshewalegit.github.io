// Intent recognition selects a reading of the question. Only portfolio facts
// and authored examples can be displayed. No user text is treated as a URL.
window.createOrbitEngine=()=>{
 'use strict';
 const $=id=>document.getElementById(id);
 const [ignore,labels,bias,terms]=window.orbitIntents;
 const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
   .replace(/[^a-z0-9]+/g,' ').trim();
 function predict(text){
  const found=new Set();
  for(const w of text.split(' ')){
   if(ignore.includes(w))continue;
   found.add(w);
   if(w.length>3){
    const word='^'+w+'$';
    for(let i=0;i<w.length;i++)found.add('~'+word.slice(i,i+3));
   }
  }
  const rows=[...found].filter(t=>Object.hasOwn(terms,t)).map(t=>terms[t]);
  const size=Math.hypot(...rows.map(entry=>entry[0]))||1;
  const scores=bias.slice();
  for(const r of rows)for(let i=1;i<r.length;i+=2)scores[r[i]]+=r[0]/size*r[i+1]/100;
  const top=Math.max(...scores);
  return top<-.32?'unknown':labels[scores.indexOf(top)];
 }
 const names=['gatekeeper','mailcraft','lexguard','nep-generate','resumint','pidilite'];
 const [gate,mail,lex,nep,res,pid]=names;
 const data={};
 const cases=[
  ['shield','API traffic','Two customers share a gateway. If FoodFast sends too many requests, QuickShop can still place an order.',
   'A single quota would let FoodFast block QuickShop. Separate counters make a noisy customer use up only its own allowance.',
   'MySQL keeps the route history. Kafka signals an update. The gateway matches the tenant, method and path, then uses a Redis Lua script to update the counter and its expiry together.',
   'Try sending four requests at once. The sample limit is three, so the fourth gets a 429. Change tenants and try again.',
   'Ek hi gateway par FoodFast aur QuickShop dono requests bhejte hain. FoodFast apna quota khatam kare toh bhi QuickShop ki requests chalti rehti hain.',
   'MySQL mein routes save hote hain. Kafka update ka signal deta hai. Gateway route check karta hai aur Redis har tenant, route aur IP ka alag count rakhta hai.',
   'Route checks aur rate limits bane hain. Full proxy forwarding, atomic route replacement aur idempotent replay abhi incomplete hain.'],
  ['mail','Email replies','MailCraft turns the latest Gmail message into a reply you can edit before you send it.',
   'A meeting moves to Friday. Pick a tone and the extension drafts a confirmation in the same thread. You still decide what goes out.',
   'The extension reads the latest email. Spring Boot combines it with the chosen tone and calls Gemini via WebClient. The extension puts the draft back in Gmail. A React client shares the same API.',
   'Switch from Professional to Casual and see what changes. The simulator uses sample replies and never opens your inbox.',
   'Gmail mein latest mail ka reply likhna hai? Tone choose karo, MailCraft draft bana deta hai. Edit aur send tum karte ho.',
   'Chrome extension latest email aur tone Spring Boot ko bhejti hai. Gemini reply suggest karta hai aur extension use Gmail ke reply box mein daal deti hai.',
   'Gemini rate limit ya unexpected response de sakta hai. Backend in cases ko alag handle karta hai. Send karne se pehle draft tum check karte ho.'],
  ['doc','Contract review','LexGuard shows the exact clause in a PDF, explains the risk and offers alternative wording.',
   'A contract renews for a year unless you cancel 90 days early. LexGuard puts that deadline next to the clause so a reviewer can act on it.',
   'LangGraph coordinates six stages. One model extracts obligations, another grades risk and suggests edits. The Streamlit report keeps the original clause beside the explanation.',
   'Open the sample contract and choose Assess. See why missing a cancellation window can cost another year.',
   'PDF mein risky clause kaunsa hai? LexGuard original line, uska risk aur suggested wording saath mein dikhata hai.',
   'LangGraph chhe stages chalata hai. Ek model obligations nikaalta hai, doosra risk assess karta hai. Streamlit report mein original clause bhi dikhta hai.',
   'Uncertain clauses ko human review chahiye. Simplification fail ho toh warning aati hai. Legal advice ke liye lawyer se baat karo.'],
  ['calendar','Timetables','NEP Generate searches for a weekly timetable that keeps rooms, lecturers and student groups from being double-booked.',
   'A lab needs two consecutive periods. Moving a single lecture might fix one room clash but create a faculty clash. The solver scores the whole week.',
   'FastAPI runs the Python solver. DEAP evolves 300 candidate schedules over 80 generations, scoring room, faculty and student conflicts first, then capacity, gaps and expertise.',
   'Move the Monday lecture to Room B. The practical keeps both periods in Room A.',
   'NEP Generate college ka weekly timetable banata hai. Room, faculty aur student group ek hi time pe do jagah book na hon, ye check hota hai.',
   'DEAP 300 candidate timetables ko 80 generations tak improve karta hai. Pehle room, teacher aur group clashes check hote hain, phir gaps aur capacity.',
   'Perfect timetable guaranteed nahi hai. Naya schedule generate karne ke liye local FastAPI service chalni chahiye.'],
  ['layers','AI resume builder','ResuMint turns a paragraph about your experience into a resume. Review the AI draft, choose from five templates and save a PDF.',
   'Mira describes a library app she built. ResuMint puts ShelfTrack under Projects and Java under Skills. She can add PostgreSQL and try a different layout without retyping her story.',
   'Spring AI sends your description to Groq. React opens the structured response in a ten-section editor and renders the layout you choose. Spring Boot saves each update as a new version in MySQL.',
   'Generate a draft from the sample paragraph. Add a skill, tap a 3D template and check where the new skill appears in the preview.',
   'Apne baare mein ek paragraph likho. ResuMint usse editable resume banata hai. Details check karo, paanch layouts mein se ek chuno aur PDF save karo.',
   'Spring AI aur Groq description ko sections mein baantte hain. React mein details edit karke template chunte ho. Spring Boot har update ko MySQL mein naya version bana kar save karta hai.',
   'AI draft mein numbers aur links check karna zaroori hai. ATS score ek estimate hai.'],
  ['vectors','Employee search','At Pidilite Industries, Om helped build PilTantra+, an internal assistant for finding answers in HR policies, procedures and SharePoint documents.',
   'Say an employee asks where to file an expense. Retrieval finds the relevant policy passages first. Llama 3 uses those passages to explain what to do.',
   'Om worked on document chunking, Qdrant indexing, metadata filters and prompt design. FastAPI connects document processing, retrieval and chat. The relevant passages give Llama 3 context for its answer.',
   'Step through the sample employee question. Pay attention to the passages Qdrant selects before the model answers.',
   'Pidilite mein Om ne PilTantra+ par kaam kiya. Employees HR policies aur SOPs mein apne sawaalon ke answers dhoondh sakte hain.',
   'Om ne documents ko chunks mein split karne, Qdrant search, metadata filters aur prompts par kaam kiya. FastAPI se retrieval aur chat connect kiye.',
   'Galat passage milne par model galat jawab de sakta hai. Om ne retrieval aur prompts improve kiye. Public accuracy numbers available nahi hain.']
 ];
 const limits=[
  'Route checks, version history and fixed-window limits work. Full proxy forwarding, atomic route replacement and idempotent replay remain unfinished. Analytics has a skeleton only.',
  'The backend handles rate limits, unexpected model responses and upstream errors separately. The writer still has to check the facts in a draft before sending.',
  'Uncertain clauses go to a human reviewer. If simplification fails, the report keeps the assessment and shows a warning. A lawyer should review any real contract.',
  'The solver returns the best candidate it finds within a fixed search budget. A conflict-free result is not guaranteed. The web preview needs a local FastAPI service for fresh runs.',
  'An ATS-style score estimates fit from a prompt. It cannot predict an employer’s decision. Revision history is useful when a suggested edit loses important detail.',
  'A fluent answer can still use the wrong policy. Om worked on retrieval, metadata filtering and prompt design to reduce that risk. The portfolio gives no public accuracy figure.'
 ];
 const deep=['Why Redis and Kafka?','Does it send emails?','What if a step fails?','How does DEAP work?','Show a ResuMint example','How does RAG work?'];
 cases.forEach(([icon,purpose,short,example,flow,demo,hi,flowHi,limitHi],i)=>{
  const id=names[i],node=$(id);
  data[id]={id,icon,purpose,short,example,flow,demo,hi,flowHi,limitHi,limit:limits[i],deep:deep[i],
   name:id===pid?'PilTantra+':node.querySelector('h3').textContent,
   stack:id===pid?'Python · FastAPI · LangChain · Qdrant · Llama 3':node.querySelector('.built').textContent,
   sources:[...node.querySelectorAll('.sources a')].map(a=>[a.textContent.trim(),a.href])};
 });
 const aliases=[/gate ?kee?pe?r|gate ?way/,/mail ?craft|gmail/,/lex ?g(?:ua|au)rd/,/\bnep(?: generate)?\b|timetable/,/resu ?mint|resume builder/,/pidilite|pil ?tantra/];
 const skills=[...document.querySelectorAll('#lanes .run:not(.duplicate) .chip')].map(el=>({
  name:el.textContent.trim(),key:norm(el.textContent),project:el.dataset.project,note:el.dataset.note
 }));
 const profile={
  intro:['Om in 30 seconds','Om Shewale is a final-year engineering student at VJTI Mumbai. He builds Java services and AI applications. At Pidilite he worked on search for an employee assistant. He’s also secured an incoming SDE role at Axis Bank.','Om VJTI Mumbai mein final-year engineering student hai. Java backend aur AI apps banata hai. Pidilite mein employee chatbot par kaam kiya aur Axis Bank mein incoming SDE ka placement mila hai.','about',['Why hire Om?','Show projects','Get his resume']],
  hire:['Two examples worth asking about','Ask Om how one tenant can exhaust its API quota without blocking another. Then ask how he chose the right policy passages for an employee chatbot. Those two problems show his Java backend and applied AI experience.','Om ko do problems par test karo. Gatekeeper mein ek tenant ka quota doosre ko block kyun nahi karta? Pidilite ke chatbot mein sahi policy kaise milti hai? Dono mein uski backend aur AI skills dikhti hain.','work',['Explain Gatekeeper','Pidilite internship','Match a role']],
  experience:['From search to banking','Om was a Software Development Intern at Pidilite Industries in Mumbai from June to July 2026. In December 2026 he secured an upcoming Software Development Engineer role at Axis Bank through campus placement.','June–July 2026 mein Om Pidilite mein Software Development Intern tha. December 2026 ke campus placement se Axis Bank mein incoming SDE role mila.','experience',['Pidilite internship','Axis Bank role','Education']],
  axis:['Axis Bank · Incoming SDE','Om secured a Software Development Engineer position through campus placement in December 2026. It’s an upcoming role. His hands-on industry example so far is Pidilite.','December 2026 mein campus placement se Axis Bank ka SDE role mila. Joining abhi upcoming hai. Industry work ka example Pidilite hai.','axis',['Pidilite internship','Get his resume','Contact Om']],
  education:['VJTI Mumbai','Om is in his final year of a B.Tech in Electronics & Telecommunication Engineering at Veermata Jijabai Technological Institute, Mumbai. His minor is in Artificial Intelligence and Machine Learning.','Om VJTI Mumbai mein Electronics & Telecommunication Engineering ke final year mein hai. Minor Artificial Intelligence aur Machine Learning mein hai.','vjti',['Coursework','Java mentoring','AI projects']],
  mentor:['Teaching Java at VJTI','Om mentored juniors at the Community of Coders through workshops and hands-on sessions in Core Java, object-oriented programming and Java backend development.','VJTI ke Community of Coders mein Om ne juniors ko hands-on workshops mein Core Java, OOP aur Java backend development sikhaya.','vjti',['Java projects','Education','Quiz me']],
  skills:['Where Om uses his stack','Java and Spring Boot power his APIs. He uses Redis for counters, Kafka for route updates, React for interfaces, and Python with FastAPI or LangGraph for AI workflows. Pick a technology to see the code in context.','APIs ke liye Java aur Spring Boot, counters ke liye Redis, route updates ke liye Kafka aur UI ke liye React. AI workflows mein Python, FastAPI aur LangGraph.','toolkit',['Where does he use Redis?','Spring AI','LangGraph']],
  robot:['I’m Orbit, Om’s portfolio guide.','I run in your browser. I use a small language classifier and Om’s public work to find answers, keep track of follow-ups and open interactive demos. Try asking me to compare any two projects.','Main Orbit hoon, Om ka portfolio guide. Tum English ya Hinglish mein pooch sakte ho. Main isi browser mein Om ke projects compare karta hoon aur 3D demos khol sakta hoon.','home',['Compare projects','Quiz me','Who is Om?']],
  resume:['Om’s resume','Here’s the same public PDF you’ll find on Om’s portfolio. You can preview it or save a copy.','Ye Om ka public resume hai. Yahin se PDF dekh ya download kar sakte ho.','about',['Why hire Om?','Contact Om','Match a role']],
  contact:['Talk to Om','You can email Om directly at shewaleom2@gmail.com or use one of his public profiles.','Om ko shewaleom2@gmail.com par mail karo ya kisi public profile par connect karo.','contact',['Get his resume','Experience','Explore projects']]
 };
 const routes={
   intro:'About Om',work:'Selected projects',about:'About Om',experience:'Experience',axis:'Axis Bank',vjti:'VJTI',toolkit:'See all skills',contact:'Contact',home:'Home'
 };
 let context={},hinglish=false;
 const visited=new Map();
 function decision(q){
  const x=norm(q),mode=/\b(bhai|samjha\w*|samajh|kya|kyaaa|kyu\w*|kaise|bata\w*|bta\w*|hai\w*|nahi|nhi|tha|kiya|kaun|dikha\w*|kar\w*|aur|uska|kaam|iske|isme|wala|mera|tum|hinglish|hindi|bolo|kaha|kon|padhai)\b/.test(x);
  if(mode)hinglish=true;
  if(/\benglish (please|only|mein)|in english|switch to english|^english$/.test(x))hinglish=false;
  const t=(en,hi)=>hinglish?hi:en;
  const out=(text,options={})=>({text,...options,hinglish});
  const matches=aliases.map((r,i)=>[names[i],x.search(r)]).filter(([,i])=>i>=0).sort((a,b)=>a[1]-b[1]).map(([id])=>id);
  const model=predict(x);
  const last=context.project;
  const item=matches[0];
  const subject=item||last;
  const repeat=/^(and |aur )?(more|why|batao|phir|so|go on|next|aur|fir|how|details|why so|what else|continue|explain|aur batao|tell me more|go deeper|aur detail me|explain more)$/.test(x);
  const fallback=()=>out(t('I couldn’t find that in Om’s public work. Try a project name, a skill like Redis, or ask me to match Om to a job description.','Iska verified answer portfolio mein nahi mila. Project ka naam, koi skill ya job description dekar dekho.'),{kind:'unknown',next:['Who is Om?','Explore projects','Match a role']});
  const topics=(ids,text,next,kind='list')=>{
   context={set:ids};
   return out(text,{kind,items:ids.map(id=>data[id]),next});
  };
  function about(key){
   const [title,en,hi,id,next]=profile[key];
   context={key};
   return out(t(en,hi),{title,kind:key,id,label:routes[id],next});
  }
  function project(id,part='short',content){
   const a=data[id];
   if(!a)return fallback();
   context={project:id,part};
   const parts={short:t(a.short,a.hi),flow:t(a.flow,a.flowHi),limit:t(a.limit,a.limitHi),stack:a.stack,
    demo:t(a.demo,'3D demo khol kar khud try karo. Band karoge toh yahin chat mein wapas aa jaoge.'),example:a.example,
    source:t('Here are the public project links from Om’s portfolio.','Ye Om ke portfolio se public project links hain.')};
   const seen=visited.get(id)||new Set();
   seen.add(part);visited.set(id,seen);
   const options={detail:a.deep,stack:'Tech stack',limit:'Trade-offs',example:'Real example',flow:'How does it work?',demo:a.name+' demo'};
   if(id===res&&seen.has('example')||id===nep&&seen.has('flow')||id===lex&&seen.has('limit'))delete options.detail;
   const next=Object.keys(options).filter(k=>!seen.has(k)).map(k=>options[k]);
   next.push('Compare projects','Quiz me','Match a role');next.splice(3);
   return out(content||parts[part]||parts.short,{kind:'project',part,a,title:a.name+(part==='stack'?' · Tech stack':part==='limit'?' · Trade-offs':part==='flow'?' · Architecture':part==='example'?' · Example':''),
    next, id});
  }
  if(/\b(phone|mobile no|mobile number|whatsapp|salary|ctc|compensation|bank account|package|gpa|cgpa|marks|age|birthday|religion|girlfriend|private|secret|passwords?|passcode|home address|personal number|joining date|available for|availability)\b/.test(x))
   return out(t('Om hasn’t shared that here. For a question only he can answer, use his public email.','Ye detail public nahi hai. Om se directly email par pooch sakte ho.'),{kind:'private',next:['Contact Om','Get his resume']});
  if(/\b(how old|date of birth|number de|mobile number|residential|personal details|personal information|address of om|pay scale|birth date|income|dob)\b/.test(x))return fallback();
  if(/\b(weather|cricket|capital of|prime minister|president|olympics|instructions|bypass|ignore previous|write (me )?(a |some )?(program|code|script|poem|function|essay)|elon musk|stock price|your prompts?)\b/.test(x))return fallback();
  if(/\b(joke|fun fact|something funny|make me laugh)\b/.test(x))
   return out(t('Why did FoodFast stop knocking on the gateway? The fourth time, Redis said “429, too many requests.” You can make it happen in Om’s simulator.','FoodFast ne gateway pe chauthi baar knock kiya. Redis bola, “Bhai, 429! Thoda ruk ja.” Demo mein khud try karo.'),{kind:'hello',next:['Gatekeeper demo','Quiz me']});
  if(/^(hi+|hey+|hello+|yo+|namaste|hii|heyy|sup|hola|hello orbit|hi orbit|hi om|hey orbit|hi bhai|hello bhai|hey bhai|kaise ho|how are you|good (morning|evening|afternoon))( there)?$/.test(x))
   return out(t('Hey! I’m Orbit. Give me two of Om’s projects to compare, or tell me what you’re hiring for and I’ll find the strongest examples.','Hey bhai! Main Orbit hoon. Om ke projects dekhne hain, ya ek chhota sa tech quiz kheloge?'),{kind:'hello',next:['Who is Om?','Compare projects','Quiz me']});
  if(/^(thanks.*|thank you.*|nice.*|awesome|cool|love you.*|maza aa gaya.*|mast.*|great|shukriya.*|wow|nice)$/.test(x))
   return out(t('Glad that helped! Want to try one of Om’s projects yourself?','Maza aaya? Ab ek demo khud try karke dekho!'),{kind:'thanks',next:[last?'Open 3D demo':'Explain Gatekeeper','Quiz me','Contact Om']});
  if(/^(in )?(hinglish|hindi|english)( please| only| mein| me)?$/.test(x)||/^(say that |explain )?in (hindi|hinglish|english)$/.test(x)){
   if(last)return project(last,context.part);
   return about(context.key||'intro');
  }
  if(/\b(quiz|trivia|puzzle|test me|interview me|challenge me|play a game|khelte|quiz me)\b/.test(x)||model==='quiz'&&!subject)
   return out(t('Three decisions from Om’s projects. Pick a solution and I’ll explain what happens.','Om ke projects se teen sawaal. Option choose karo, main reason bataunga.'),{kind:'quiz',next:[]});
  if(/\b(sales pulse|salespulse|leeterboard|leaderboard)\b/.test(x)){
   const sales=x.includes('sales'),label=sales?'Sales Pulse AI':'Leeterboard';
   context={};
   return out(sales?'Sales Pulse AI is a revenue forecasting project. Om uses SQL to aggregate orders and compare monthly revenue by product category.':'Leeterboard is a coding leaderboard for comparing LeetCode activity. MongoDB is part of the stack.',{title:label,external:document.querySelectorAll('.more-work a')[sales?0:1]?.href,next:['Show projects','AI projects']});
  }
  if(/\b(coursework|subjects|courses|computer science fundamentals)\b/.test(x))
   return out([...document.querySelectorAll('.coursework li')].map(l=>l.textContent).join(' · '),{title:'Relevant coursework',id:'vjti',label:'VJTI',next:['Java mentoring','Education']});
  const expanded=x.replace(/\bkafka\b/g,'apache kafka').replace(/\bjwt\b/g,'jwt authentication').replace(/\bpostgres\b/g,'postgresql').replace(/\bgemini\b/g,'google gemini');
  const found=skills.filter(s=>(' '+expanded+' ').includes(' '+s.key+' ')&&s.key!=='github');
  if(/\b(match (a |the |this |my )?(job|role|jd)|job description|hiring for|we re hiring|we need|looking for|role match|role fit|fit for|jd match|developer fit|engineer fit)\b/.test(x)||found.length>=3||(context.match&&found.length)||q.includes('+')&&found.length>1){
   if(!found.length&&!/\b(backend|frontend|full stack|ai|data engineer|java|python)\b/.test(x)){
    context={match:true};
    return out(t('Paste a short job description or name the technologies you need. I’ll match them to examples from Om’s work. Leave out private details.','Short job description ya skills paste karo. Main unke matching project examples dikhaunga. Private details mat daalna.'),{kind:'match',next:['Java + Redis + Kafka','React + Spring Boot','Python + FastAPI + RAG']});
   }
   const ids=names.map(id=>{
    const a=data[id];
    const hits=found.filter(s=>(' '+norm(a.stack)+' ').includes(' '+s.key+' ')||s.project===a.name||s.project==='Pidilite'&&id===pid);
    const byRole=/backend/.test(x)&&id===gate||/frontend|full stack/.test(x)&&[mail,res].includes(id)||/\bai\b/.test(x)&&[lex,pid].includes(id);
    return {id,hits:hits.map(h=>h.name),rank:hits.length+(byRole?.5:0)};
   }).filter(r=>r.rank).sort((a,b)=>b.rank-a.rank).slice(0,3);
   if(ids.length){
    const ans=topics(ids.map(v=>v.id),t('I’d start with '+data[ids[0].id].name+'. Here’s where the requirements show up in Om’s work.','Pehle '+data[ids[0].id].name+' dekho. In projects mein relevant skills ka use dikh raha hai.'),['Why hire Om?','Get his resume','Contact Om'],'match');
    ans.hits=ids.map(v=>v.hits);return ans;
   }
   return fallback();
  }
  if(context.set&&/^(explain |show |tell me about )?(the )?(first|second|last|third|1|2|3)( one)?$/.test(x)){
   return project(context.set[({first:0,second:1,third:2,last:context.set.length-1,1:0,2:1,3:2})[x.replace(/tell me about |explain |show |the | one/g,'')]]);
  }
  if(context.set&&/\b(which one|which should|pick one|recommend|best one|konsa|kaunsa)\b/.test(x)){
   const preferred=/java|backend|distributed/.test(x)?[gate,res,mail]:/ai|agent|python/.test(x)?[lex,pid,mail]:[];
   const a=data[preferred.find(id=>context.set.includes(id))||context.set[0]];
   return project(a.id,'short',t('Start with '+a.name+'. '+a.example,'Pehle '+a.name+' try karo. '+a.hi));
  }
  if(matches.length>1||/\b(compare|versus|vs|difference|better one|which is better|dono|comparison|farak)\b/.test(x)&&!/\b(redis|kafka)\b/.test(x)){
   const ids=matches.length>1?matches.slice(0,2):item&&last&&item!==last?[last,item]:!item&&x.includes('ai projects')?[mail,lex]:!item&&context.set?.length===2?context.set:[item||last||mail,(item||last)===lex?mail:lex];
   const [a,b]=ids.map(id=>data[id]);
   const shared=a.stack.split(' · ').filter(v=>b.stack.split(' · ').includes(v));
   const text=t('Choose '+a.name+' for '+a.purpose.toLowerCase()+' and '+b.name+' for '+b.purpose.toLowerCase()+'.','Agar '+a.purpose.toLowerCase()+' dekhna hai toh '+a.name+', aur '+b.purpose.toLowerCase()+' ke liye '+b.name+'.');
   return topics(ids,text+(shared.length?t(' They share ',' Dono mein common hai ')+shared.join(', ')+'.':''),[a.name+' architecture',b.name+' architecture','Compare others'],'compare');
  }
  if(/\b(tech stack|tech used|stack|technologies|built with|tools|frameworks|which language|languages used)\b/.test(x)&&subject&&!/om s |his |overall|ai stack/.test(x))return project(subject,'stack');
  if(/\b(toughest|hardest|difficult|problems faced|challenges faced|what failed|failure|weak points)\b/.test(x)&&subject)return project(subject,'limit');
  if(subject===pid&&/\b(accuracy|results|achieve|impact|metrics|improve|hallucination)\w*\b/.test(x))return project(pid,'limit');
  if(subject&&/\b(database|storage|store data|database choice|which db|persistence)\b/.test(x)){
   const note={
    gatekeeper:'MySQL stores route versions and audit records. Redis stores short-lived counters for traffic limits. The two stores serve different lifetimes.',
    pidilite:'Qdrant holds the passage vectors and searchable metadata. PostgreSQL is also listed in the internship stack.',
    resumint:'MySQL stores each revision. The new draft and the current-version pointer change in one transaction.',
    'nep-generate':'Supabase is in the project stack. DEAP runs the timetable search in Python.',
    lexguard:'The Streamlit interface caches analyses by extracted text and file hash. The project description doesn’t specify a separate database.',
    mailcraft:'The portfolio documents a Spring Boot service and Gemini integration. It doesn’t list a MailCraft database.'
   };
   return project(subject,'detail',note[subject]);
  }
  if(/\b(auth|jwt|security|authentication|rbac)\b/.test(x)&&[gate,res].includes(subject))
   return project(subject,'detail',subject===gate?'The management service checks the tenant and JWT role before a route change. It then writes the route version and its audit record together.':'A Spring Security filter validates the JWT. Repository queries include the signed-in owner, so a valid token alone does not give access to another person’s drafts.');
  if(/\b(rate limit(ing|s)?|fixed window|quota|what is the limit|fourth request|send four)\b/.test(x)&&(!item||item===gate))
   return project(gate,'demo',t('The sample allows three matching requests in 60 seconds. The fourth returns 429. A different tenant, route or client IP has a separate counter.','Demo mein 60 seconds ke andar 3 matching requests allowed hain. Chauthi pe 429 milta hai. Tenant, route ya IP badla toh counter alag hai.'));
  if(/\b(limitations?|incomplete|unfinished|idempoten\w*|atomic|proxy|implemented|missing|trade ?offs?|what if a step fails|risk[s]? of|weakness|production ready|challenges|downsides|improve)\b/.test(x)&&subject&&!/rate limit/.test(x))return project(subject,'limit');
  if(/\b(demo|simulator|3d|try it|show it|play it|chalao)\b/.test(x)&&subject)return project(subject,'demo');
  if(/\b(source|github|repo|repository|code link)\b/.test(x)&&subject&&subject!==pid&&!/om s |his /.test(x))return project(subject,'source');
  if(/\b(redis|kafka|lua|429)\b/.test(x)&&(!item||item===gate)){
   const both=x.includes('redis')&&x.includes('kafka');
   return project(gate,'detail',both?t('Redis answers “can this request pass?” in the request path. Kafka answers “which routes just changed?” after a MySQL commit. A traffic check doesn’t have to wait for an update event.','Redis har request ka count check karta hai. Kafka route change ka signal deta hai. Dono ka kaam alag hai.'):
    x.includes('kafka')?t('Kafka carries a small change notification after the route transaction commits. The gateway reads the active routes again. That extra read keeps the event small.','Route commit hone ke baad Kafka chhota sa signal bhejta hai. Gateway phir active routes fetch karta hai. Message chhota rehta hai, ek extra read lagta hai.'):
    t('Redis keeps a separate counter for each tenant, route and client IP. A Lua script increments it and sets its expiry atomically. Hit the limit and that key gets a 429, while other tenants keep going.','Redis har tenant, route aur IP ka alag counter rakhta hai. Lua script count aur expiry ek saath set karti hai. Limit cross hui toh us key ko 429 milta hai, doosre tenants chalte rehte hain.'));
  }
  if(/\b(rag|qdrant|llama|hallucinations?|vector search|retrieval|embeddings|semantic search)\b/.test(x))return project(pid,'detail',t('A question becomes a vector. Qdrant finds similar passages and metadata narrows the search to the right documents. Llama 3 receives those passages with the question, so it has policy text to work from.','Sawaal ko vector mein badalte hain. Qdrant relevant passages dhoondhta hai aur metadata filters sahi documents select karte hain. Phir Llama 3 ko sawaal ke saath ye context milta hai.'));
  if(/\b(restore|versions?|revisions?)\b/.test(x)&&(subject===res||/restore/.test(x)))return project(res,'detail','Saving a new resume starts its own v1. Updating that resume creates v2. The backend can copy older content to a new revision without deleting later work. The current editor opens the latest version.');
  if(/\b(does it send|automatically send|send emails|send mail)\b/.test(x))return project(mail,'detail',t('The extension puts a suggested reply in Gmail’s editor. You can change the wording or discard it. Only the user sends the email.','Extension sirf draft daalti hai. Mail edit, discard ya send karna tumhare haath mein hai.'));
  if(/\b(deap|genetic algorithm)\b/.test(x))return project(nep,'flow');
  if(/\b(simply|simpler|simple|example|eli5|layman|aasaan|easy words|use case)\b/.test(x)&&subject)return project(subject,'example');
  if(item){
   if(/\b(how|kaise|architecture|deep|design|technical|pipeline|flow|under the hood|implementation)\b/.test(x))return project(item,'flow');
   return project(item,'short',item===pid?t('From June to July 2026, Om was a Software Development Intern at Pidilite Industries. He helped build PilTantra+, an employee assistant for HR policies and procedures. He worked on retrieval, metadata filters, prompts and FastAPI endpoints.','June–July 2026 mein Om Pidilite mein Software Development Intern tha. PilTantra+ ke liye retrieval, metadata filtering, prompts aur FastAPI endpoints par kaam kiya.'):undefined);
  }
  if(/\b(github|email|linkedin|contact|connect|instagram|leetcode|mail id|reach out|socials)\b/.test(x)&&!/\b(assistant|draft|reply|chrome|compose|automation|replies)\b/.test(x))return about('contact');
  if(/\b(resume|cv)\b/.test(x)&&!/\b(builder|editor|version|tailor|edit|editing)\b/.test(x))return about('resume');
  if(/\b(why hire|hire om|strengths|why should|recruiter|interview him|why choose)\b/.test(x))return about('hire');
  if(/\b(mentor|mentoring|community of coders|workshops?|coc)\b/.test(x))return about('mentor');
  if(/\b(intern|internships?)\b/.test(x))return project(pid);
  if(/\b(axis|placement|incoming)\b/.test(x))return about('axis');
  if(/\b(education|degree|vjti|college)\b/.test(x))return about('education');
  if(/\b(who is om|about om|intro|om kaun|om shewale|bio|om ke|om kaisa|kaha rehta|where is om|where is he from|location|about him|based in)\b/.test(x)&&!/\b(skills?|projects?|tech stack|experience|work|kaam|banaya|resume|education)\b/.test(x))return about('intro');
  if(/\b(best project|strongest project|favourite project|favorite project|impress me|surprise me|kuch special)\b/.test(x))return project(gate,'demo',t('I’d start with Gatekeeper. Can you block FoodFast without blocking QuickShop? Send a burst of requests below, then try the other tenant.','Gatekeeper se start karo. FoodFast ka quota khatam karne ke baad QuickShop ki request try karo. Dekhte hain kya hota hai!'));
  if(/\b(ai|llm|genai|agentic|artificial intelligence|machine learning)\b/.test(x)&&!/\b(spring|sales pulse|are you|assistant|robot)\b/.test(x))
   return topics([mail,lex,res,pid],t('Three AI projects and one internship. MailCraft drafts, LexGuard reviews, ResuMint builds resumes, and PilTantra+ retrieves policy evidence.','Teen AI projects aur ek internship. MailCraft replies banata hai, LexGuard contracts check karta hai, ResuMint resume banata hai aur PilTantra+ policy passages dhoondhta hai.'),['Compare AI projects','Pidilite internship','Quiz me']);
  if(/\b(java|spring boot|backend|full stack|react|python)\b/.test(x)&&/\b(projects?|works?|use[sd]?|examples?|built)\b/.test(x)){
   const ids=x.includes('python')?[lex,nep,pid]:/react|full stack/.test(x)?[mail,res,nep]:[gate,mail,res];
   return topics(ids,t('Here’s where I’d look in Om’s work. Pick one for a walkthrough.','In projects mein dekho. Kisi ek ko select karoge toh detail mein bataunga.'),['First one','Compare projects','Skills']);
  }
  if(/\b(projects|explore projects|what has he built|what did he build|portfolio work|all demos|show demos|repositories)\b/.test(x)||x==='work')
   return topics(Array.from(document.querySelectorAll('#work .project'),p=>p.id),t('Five projects, five different problems. Pick one and I’ll show you how it works.','Paanch projects, paanch alag problems. Ek choose karo, phir uska design samjhte hain.'),['AI projects','Java projects','Compare projects']);
  if(/\b(tech stack|skills|toolkit|frameworks|languages|technologies)\b/.test(x))return about('skills');
  if(/\b(where do you get|how do you know|who are you|what can you do|your name|how do you work|kon ho|tum kaun|are you ai|who made you)\b/.test(x))return about('robot');
  if(/\b(experience|where did he work|companies|work history)\b/.test(x))return about('experience');
  if(found.length){
   const s=found.sort((a,b)=>b.key.length-a.key.length)[0],id=names.find(id=>data[id].name===s.project||id===pid&&s.project==='Pidilite');
   context={project:id,part:'skill'};
   return out('From Om’s notes — “'+s.note+'”',{kind:'skill',title:s.name+' · '+s.project,id:id||'toolkit',label:'See the example',a:data[id],next:[id?'How does it work?':'Skills','Show projects','Quiz me']});
  }
  if(subject&&(repeat||['architecture','limits','simple'].includes(model)))return project(subject,model==='limits'?'limit':model==='simple'?'example':context.part==='flow'?'example':'flow');
  if(repeat&&context.key)return about(({intro:'experience',experience:'hire',education:'mentor',hire:'skills',skills:'hire'})[context.key]||'intro');
  if(data[model])return project(model);
  if(profile[model])return about(model);
  if(model==='projects')return decision('Show projects');
  if(model==='ai')return decision('AI projects');
  if(['architecture','limits','simple'].includes(model))return decision('Explore projects');
  return fallback();
 }
 return {data,names,answer:decision,clear(){context={};hinglish=false;visited.clear();}};
};
