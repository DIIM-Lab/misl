// Public walkthroughs move or reveal layers of a fixed illustration.
(() => {
  const byId = id => document.getElementById(id);
  const steps = [...document.querySelectorAll('.stages button')];
  const next = document.querySelector('.next');
  const scene = byId('preview');
  const drawing = scene.querySelector('.drawing');
  const descriptions = [drawing.getAttribute('aria-label')];
  const set = (id, attr, value) => byId(id).setAttribute(attr, value);
  const move = (id,x,y) => set(id,'transform',`translate(${x} ${y})`);
  let active = 0;

  function face(step, fraction) {
    if (step === 0) set('mesh','opacity',fraction);
    if (step === 1) set('maskView','opacity',fraction);
    if (step === 2) {
      const height = 205 * fraction;
      set('printedArea','height',height);
      set('printedArea','y',424-height);
      move('plane',0,382+(8-height)*1.53);
    }
  }

  function bracket(step, fraction) {
    if (step === 0) {
      const part = (id, dx, dy, x, y, line) => {
        move(id,dx*fraction,dy*fraction);
        set(id+'Point','cx', x+dx*fraction);
        set(id+'Point','cy', y+dy*fraction);
        set(id+'Line','d',`M${x+dx*fraction} ${y+dy*fraction}${line}`);
      };
      part('base',0,40,532,324,'L570 292H666');
      part('upright',18,-30,463,169,'L555 102H658');
      part('rib',-146,-114,360,263,'L164 166H70');
      const d = fraction;
      set('align','d',`M332 ${260+40*d}l${18*d} ${-70*d}M476 ${304+40*d}l${18*d} ${-70*d}M322 ${345+40*d}l${-146*d} ${-154*d}`);
    }
    if (step === 1) set('targets','fill-opacity',fraction*.82);
    if (step === 2) {
      const x = 80+560*fraction;
      set('oldArea','width',x);
      move('divider',x,0);
    }
  }

  const forFace = document.body.classList.contains('face');
  if (forFace) {
    descriptions.push('Shell with the outline of the rim marked over a synthetic face.',
      'A layer plane crosses the example shell above a print bed.');
  } else {
    descriptions.push('The two bolt holes in the base plate and the pin bore in the upright are highlighted.',
      'The original rib on the left and a twin-support concept on the right share the same mounting holes.');
    function compare(event) {
      const x = (event.clientX - drawing.getBoundingClientRect().left) / drawing.getBoundingClientRect().width * 720;
      const slider = byId('setting2');
      slider.value = (x-80) / 560 * 100;
      slider.dispatchEvent(new Event('input'));
    }
    drawing.addEventListener('pointerdown', event => {
      if (active !== 2 || !event.isPrimary || event.button !== 0) return;
      drawing.setPointerCapture(event.pointerId);
      compare(event);
    });
    drawing.addEventListener('pointermove', event => {
      if (active === 2 && drawing.hasPointerCapture(event.pointerId)) compare(event);
    });
  }

  function show(step) {
    active = step;
    steps.forEach((button,index) => {
      button.setAttribute('aria-pressed',index === step);
      byId('step'+index).hidden = index !== step;
    });
    scene.dataset.stage = step;
    drawing.setAttribute('aria-label',descriptions[step]);
    next.querySelector('span').textContent = step === steps.length-1 ? 'Start again' : 'Next step';
  }

  steps.forEach((button,index) => {
    const control = byId('setting'+index);
    const output = byId('step'+index).querySelector('output');
    function update() {
      const percent = control.valueAsNumber;
      output.value = percent + '%';
      control.setAttribute('aria-valuetext', output.value);
      (forFace ? face : bracket)(index,percent/100);
    }
    update();
    control.addEventListener('input',update);
    button.addEventListener('click',() => show(index));
  });
  next.addEventListener('click',() => {
    show((active+1)%steps.length);
    steps[active].focus({preventScroll:true});
    if (steps[active].getBoundingClientRect().top < 0) {
      steps[active].scrollIntoView({block:'start'});
    }
  });
})();
