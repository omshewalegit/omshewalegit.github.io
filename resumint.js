/* ResuMint miniature. Fictional stories, local sentence matching and in-memory drafts.
   The actual app uses Spring AI. The portfolio never submits visitor text. */
(() => {
  'use strict';
  const article = document.getElementById('resumint');
  const panel = article.querySelector('.rm-panel');
  const find = selector => panel.querySelector(selector);
  const all = selector => [...panel.querySelectorAll(selector)];
  const stages = all('.rm-stage'), steps = all('.rm-steps button');
  const story = find('#rm-story'), fields = all('[data-field]');
  const skill = find('#rm-skill'), tags = find('#rm-tags');
  const saved = find('#rm-saved'), save = find('#rm-save');
  const status = find('#rm-status'), output = find('.rm-output');
  const samples = [
    'I’m Mira Rao, a Java developer in Mumbai. I built ShelfTrack to help students track library loans. I use Java, Spring Boot and React. I study computer science at VJTI.',
    'I’m Aarav Shah, a data analyst in Pune. I worked on sales forecasts for a local retailer. I created a dashboard to spot seasonal trends. My skills are Python, SQL and Power BI.',
    'I’m Tara Roy, a product designer in Delhi. I designed an accessible booking flow for a travel app. I use Figma, prototyping and user research. I studied design at NID.'
  ];
  const layouts = ['Classic','Modern','Sidebar','Two Column','Timeline'];
  const titles = ['Describe','Review','Template','Export'];
  const hints = ['Tap the AI chip to build a draft','Tap the draft to choose a layout',
    'Tap a resume to select it','Tap the PDF to print or save'];
  const shelf = [];
  let index, sample, template, draft, source, initialSkills, entry;
  function element(tag, text, cls) {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  }
  const splitSkills = text => text.split(/\s*(?:,|;|\band\b)\s*/i).map(t=>t.trim()).filter(Boolean);
  // Keep unrecognized sentences in the editable summary. Never infer credentials.
  function extract(text) {
    const data = {name:'',role:'',skills:[],education:'',experience:'',project:'',summary:''};
    for (const sentence of text.trim().split(/(?<=[.!?])\s+|\n+/)) {
      const s = sentence.trim().replace(/[.!?]$/,'');
      if (!s) continue;
      const intro = s.match(/^(?:I[’']m|I am|My name is|Name:)\s+(.+?)(?:,\s*(?:an? )?(.+))?$/i);
      const list = s.match(/^(?:I use|I work with|My skills (?:are|include)|Skills:)\s+(.+)$/i);
      if (intro && !data.name && !/^an? /i.test(intro[1])) {
        data.name = intro[1];
        data.role = intro[2] || '';
      } else if (list) data.skills.push(...splitSkills(list[1]));
      else if (/^(?:I (?:built|created|developed|designed|made)|Project:)/i.test(s)) data.project += sentence.replace(/^(?:I |Project: )([a-z])/i,(_,ch)=>ch.toUpperCase())+' ';
      else if (/^(?:I (?:study|studied|graduated|attend)|Education:)/i.test(s)) data.education += sentence.replace(/^(?:I (?:studied|study) |Education: )([a-z])/i,(_,ch)=>ch.toUpperCase())+' ';
      else if (/^(?:I (?:worked|work|interned|led|joined)|Experience:)/i.test(s)) data.experience += sentence.replace(/^(?:I |Experience: )([a-z])/i,(_,ch)=>ch.toUpperCase())+' ';
      else data.summary += sentence+' ';
    }
    data.skills = [...new Set(data.skills)];
    for (const k of Object.keys(data)) if (typeof data[k]==='string') data[k]=data[k].trim();
    return data;
  }
  function sync(action) {
    article.dispatchEvent(new CustomEvent('modelchange',{detail:{
      index, template, layout:layouts[template], action,
      draft:{...draft,skills:[...draft.skills]},
      addedSkill:draft.skills.some(s=>!initialSkills.includes(s.toLowerCase()))
    }}));
  }
  function renderTags() {
    tags.replaceChildren(...draft.skills.map((s,i)=>{
      const b=element('button',s);
      b.type='button';
      b.setAttribute('aria-label','Remove '+s);
      b.onclick=()=>{
        draft.skills.splice(i,1);
        renderTags();
        (tags.children[i] || skill).focus({preventScroll:true});
        sync('change');
      };
      return b;
    }));
  }
  function addSkill() {
    for (const next of splitSkills(skill.value)) {
      if (!draft.skills.some(s=>s.toLowerCase()===next.toLowerCase())) draft.skills.push(next);
    }
    skill.value='';
    renderTags();
    sync('change');
  }
  find('#rm-add').onclick=()=>{addSkill();skill.focus({preventScroll:true});};
  skill.onkeydown=e=>{
    if (!e.isComposing && (e.key==='Enter'||e.key===',')) { e.preventDefault(); addSkill(); }
  };
  function fillEditor() {
    fields.forEach(field=>{ field.setCustomValidity(''); field.value=draft[field.dataset.field]; });
    find('.rm-more').open = !!draft.summary;
    skill.value='';
    renderTags();
  }
  fields.forEach(field=>field.oninput=()=>{
    draft[field.dataset.field]=field.value.trim();
    if (field.required && field.value.trim()) {
      status.classList.remove('rm-notice');
      field.setCustomValidity('');
    }
    sync('change');
  });
  function parseStory() {
    if (source===story.value) return;
    source=story.value;
    draft=extract(source);
    initialSkills=draft.skills.map(s=>s.toLowerCase());
    fillEditor();
  }
  story.oninput=()=>{
    parseStory();
    status.classList.remove('rm-notice');
    status.textContent='';
    sync('change');
  };
  find('#rm-sample').onclick=()=>{
    sample=(sample+1)%samples.length;
    story.value=samples[sample];
    parseStory();
    status.classList.remove('rm-notice');
    sync('sample');
  };
  const choices=layouts.map((name,i)=>{
    const b=element('button',name);
    b.type='button';
    b.onclick=()=>choose(i);
    find('.rm-layouts').append(b);
    return b;
  });
  function choose(i) {
    template=i;
    choices.forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)));
    status.textContent=layouts[i]+' selected';
    sync('select');
  }
  function preview() {
    const paper=element('div',null,'rm-page rm-t'+template);
    const heading=element('div',null,'rm-head');
    heading.append(element('b',draft.name),element('div',draft.role));
    const content=element('div',null,'rm-main'),side=element('div',null,'rm-side');
    if (template===2) side.append(element('span',draft.name.split(/\s+/).map(w=>w[0]).join('').slice(0,2).toUpperCase(),'rm-initials'));
    for (const [key,title] of [['summary','Summary'],['experience','Experience'],['project','Projects'],['education','Education'],['skills','Skills']]) {
      const value=key==='skills'?draft.skills.join(' · '):draft[key];
      if (!value) continue;
      const block=element('div',null,'rm-block');
      block.append(element('b',title),element('div',value));
      (key==='skills'||key==='education'?side:content).append(block);
    }
    paper.append(heading,content,side);
    output.replaceChildren(paper);
    find('#rm-ready').textContent=layouts[template]+' preview';
    save.textContent=entry?'Update draft':'Save draft';
  }
  function go(target, notify=true) {
    if (index===1 && skill.value.trim()) addSkill();
    if (target>0 && !story.value.trim()) {
      status.classList.add('rm-notice');
      status.textContent='Describe yourself or switch to a sample.';
      story.focus();
      return;
    }
    if (target>1 && !draft.name) {
      if (index!==1) go(1);
      const name=find('[data-field="name"]');
      name.setCustomValidity('Enter a name for the heading.');
      name.focus();
      name.reportValidity();
      status.textContent='Enter a name for the heading.';
      return;
    }
    const before=index;
    index=target;
    stages.forEach((stage,i)=>{ stage.hidden=i!==index; });
    steps.forEach((button,i)=>{
      if (i===index) button.setAttribute('aria-current','step');
      else button.removeAttribute('aria-current');
      button.querySelector('i').textContent=i<index?'✓':i+1;
      button.classList.toggle('rm-done',i<index);
    });
    choices.forEach((b,i)=>b.setAttribute('aria-pressed',String(template===i)));
    find('.scene-caption span').textContent=hints[index];
    find('canvas').setAttribute('aria-label',hints[index]+'. Enter to '+['generate','choose a template','cycle templates','read the preview'][index]+'. Arrow keys rotate. Home resets the view.');
    status.classList.remove('rm-notice');
    status.textContent=titles[index]+' · Step '+(index+1)+' of 4';
    if (index===3) preview();
    sync(!notify?'reset':index===3?'export':index===1&&before===0?'generate':'step');
    if (notify) {
      steps[index].focus({preventScroll:true});
      // Keep the model visible after a tap near the bottom of a long form.
      const dialog=panel.closest('dialog');
      if (dialog) dialog.scrollTop=0;
      else {
        const rect=panel.getBoundingClientRect();
        if (rect.top<document.querySelector('header').offsetHeight || steps[index].getBoundingClientRect().bottom>innerHeight)
          panel.scrollIntoView({block:'start',behavior:'instant'});
      }
    }
  }
  steps.forEach((button,i)=>button.onclick=()=>go(i));
  all('[data-go]').forEach(b=>b.onclick=()=>go(Number(b.dataset.go)));
  panel.addEventListener('resumepick',e=>{
    if (index===2) choose(e.detail==='next'?(template+1)%layouts.length:e.detail);
    else if (index===3 && e.detail==='pdf') find('#rm-print').click();
    else if (index===3) { output.focus({preventScroll:true});output.scrollIntoView({block:'center'}); }
    else go(index+1);
  });
  // The dashboard is session-only. Each new document starts at v1.
  save.onclick=()=>{
    if (!entry) {
      entry={versions:[]};
      shelf.push(entry);
      saved.add(new Option());
    }
    entry.versions.push({draft:structuredClone(draft),template,source,initialSkills});
    const id=shelf.indexOf(entry);
    saved.options[id+1].textContent=(id+1)+'. '+draft.name+' · '+layouts[template]+' · v'+entry.versions.length;
    saved.selectedIndex=id+1;
    find('#rm-shelf').hidden=false;
    save.textContent='Update draft';
    status.classList.add('rm-notice');
    status.textContent='Saved v'+entry.versions.length+' in this tab.';
    sync('save');
  };
  saved.onchange=()=>{
    if (!saved.selectedIndex) return;
    entry=shelf[saved.selectedIndex-1];
    ({draft,template,source,initialSkills}=structuredClone(entry.versions.at(-1)));
    story.value=source;
    fillEditor();
    go(3);
  };
  function start(reset) {
    sample=reset?0:(sample+1)%samples.length;
    saved.selectedIndex=0;
    entry=null;
    template=1;
    source=null;
    story.value=samples[sample];
    parseStory();
    go(0,!reset);
  }
  find('.reset').addEventListener('click',()=>start(true));
  find('#rm-new').onclick=()=>start(false);
  // Print only the reviewed sheet, even from the expanded simulator.
  find('#rm-print').onclick=()=>{
    document.getElementById('rm-print-page')?.remove();
    const page=output.firstElementChild.cloneNode(true);
    page.id='rm-print-page';
    document.body.append(page);
    window.addEventListener('afterprint',()=>page.remove(),{once:true});
    window.print();
  };
  saved.add(new Option('Open a saved resume',''));
  saved.options[0].disabled=true;
  start(true);
})();
