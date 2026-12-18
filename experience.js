/* Small interactive examples for NEP Generate and the Pidilite internship. */
(() => {
  'use strict';
  const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const pressed = (buttons, current) => buttons.forEach(button => {
    button.setAttribute('aria-pressed', String(button === current));
  });

  // The source content is a pair of readable ordered lists without JavaScript.
  const pipeline = document.querySelector('.flow-views');
  const selector = pipeline.querySelector('.modes');
  const modes = all('button', selector);
  const flows = all('.flow', pipeline);
  function showFlow(index) {
    pressed(modes, modes[index]);
    flows.forEach((flow, i) => { flow.hidden = i !== index; });
  }
  flows.forEach((flow, i) => {
    const result = document.createElement('div');
    result.className = 'flow-readout';
    result.setAttribute('role', 'status');
    result.setAttribute('aria-atomic', 'true');
    flow.append(result);
    const captions = all('.step-info', flow);
    const controls = all('.step-label', flow).map((label, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'step-label';
      button.replaceChildren(...label.childNodes);
      label.replaceWith(button);
      captions[index].remove();
      button.addEventListener('click', () => chooseStep(index));
      return button;
    });
    function chooseStep(index) {
      pressed(controls, controls[index]);
      controls.forEach((button, n) => button.parentElement.classList.toggle('reached', n < index));
      const count = document.createElement('span');
      count.className = 'flow-index';
      count.textContent = (index + 1) + ' / ' + controls.length;
      result.replaceChildren(count, captions[index]);
    }
    chooseStep(0);
    modes[i].addEventListener('click', () => showFlow(i));
  });
  pipeline.classList.add('interactive');
  selector.hidden = false;
  showFlow(0);

  // Compare a single-slot lecture to a fixed two-slot practical. Each class
  // has its own faculty member and cohort, so only a room overlap is possible.
  const rooms = all('[data-room]');
  const cells = all('.timetable button');
  const outcome = document.getElementById('plan-result');
  let room = rooms[0], lecture = cells[3];
  function renderSchedule(animate=true) {
    pressed(rooms, room);
    pressed(cells, lecture);
    const {day, hour} = lecture.dataset;
    const place = room.dataset.room;
    for (const cell of cells) {
      const lab = cell.dataset.day === 'Monday' && place === 'A';
      const occupied = cell === lecture;
      const label = lab && occupied ? 'Clash' : lab ? 'Practical' : occupied ? 'Lecture' : 'Free';
      cell.textContent = label;
      cell.dataset.state = label;
      cell.setAttribute('aria-label', cell.dataset.day + ' at ' + cell.dataset.hour + ' AM, ' + label);
    }
    const conflict = lecture.dataset.state === 'Clash';
    document.getElementById('nep-generate').dispatchEvent(new CustomEvent('modelchange',{
      detail:{room:place,index:cells.indexOf(lecture),conflict,animate}
    }));
    outcome.classList.toggle('clear', !conflict);
    outcome.querySelector('strong').textContent = conflict ? 'Room clash' : 'No room clash';
    const slot = day + ' at ' + hour + ' AM';
    outcome.querySelector('p').textContent = conflict
      ? 'Both classes need Room A on ' + slot + '. Move the lecture to another day or choose Room B.'
      : 'The lecture fits in Room ' + place + ' on ' + slot + '. The Monday practical keeps both periods in Room A.';
  }
  rooms.forEach(button => button.addEventListener('click', () => { room = button; renderSchedule(); }));
  cells.forEach(button => button.addEventListener('click', () => { lecture = button; renderSchedule(); }));
  document.getElementById('reset-plan').addEventListener('click', () => {
    room = rooms[0];
    lecture = cells[3];
    renderSchedule(false);
  });
  const timeGrid=document.getElementById('schedule-hours');
  const toggleGrid=document.getElementById('toggle-grid');
  function expandGrid(open){
    timeGrid.hidden=!open;
    toggleGrid.setAttribute('aria-expanded',String(open));
    toggleGrid.textContent=open?'Hide time grid':'Show time grid';
  }
  toggleGrid.addEventListener('click',()=>expandGrid(timeGrid.hidden));
  document.getElementById('reset-plan').addEventListener('click',()=>expandGrid(false));
  document.getElementById('fit-slot').addEventListener('click',()=>{
    const from=cells.indexOf(lecture);
    for(let k=1;k<=cells.length;k++){
      const next=cells[(from+k)%cells.length];
      if(room.dataset.room==='B' || next.dataset.day!=='Monday'){lecture=next;break;}
    }
    renderSchedule();
  });
  renderSchedule(false);

  // Stagger only the last few pixels of a card's entrance. Content stays readable
  // if the observer never runs or the user prefers reduced motion.
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  if (!motion.matches && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('arrived');
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.04 });
    document.querySelectorAll('.milestone').forEach(item => observer.observe(item));
  }
})();
