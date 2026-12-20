// Each link seeks within the recording of the example project.
(() => {
  const video = document.querySelector('video');
  const chapters = [...document.querySelectorAll('.chapter')];
  const start = document.querySelector('.start');
  const inspect = document.querySelector('.inspect');
  const fallback = document.querySelector('.fallback');
  const problem = document.getElementById('problem');
  const dialog = document.getElementById('frameViewer');
  const frame = dialog.querySelector('.frame');
  const canvas = dialog.querySelector('canvas');
  const zoom = dialog.querySelector('.zoom');

  function highlight() {
    const active = chapters.filter(link => Number(link.dataset.start) <= video.currentTime).pop();
    for (const link of chapters) {
      if (link === active) link.setAttribute('aria-current', 'step');
      else link.removeAttribute('aria-current');
    }
  }

  function unavailable() {
    problem.hidden = false;
    start.hidden = inspect.hidden = true;
    video.controls = true;
    fallback.hidden = false;
  }

  async function playAt(time) {
    if (time !== undefined) video.currentTime = time;
    try {
      await video.play();
    } catch (error) {
      if (error.name === 'NotSupportedError') unavailable();
      // Playback may require another gesture on mobile. Keep the native controls.
    }
  }

  video.addEventListener('timeupdate', highlight);
  video.addEventListener('seeked', highlight);
  video.addEventListener('play', () => {
    video.controls = true;
    start.hidden = true;
  });
  video.addEventListener('ended', () => {
    video.controls = false;
    start.hidden = false;
    start.querySelector('.label').textContent = 'Replay';
  });
  video.addEventListener('error', unavailable);
  video.querySelector('source').addEventListener('error', unavailable);
  for (const link of chapters) {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !problem.hidden) return;
      event.preventDefault();
      playAt(Number(link.dataset.start));
      if (video.getBoundingClientRect().top < 0) video.scrollIntoView({block:'start'});
    });
  }
  start.onclick = () => playAt(0);
  video.addEventListener('click', () => { if (!video.controls) playAt(0); });

  function setZoom(on) {
    frame.classList.toggle('actual', on);
    zoom.setAttribute('aria-pressed', String(on));
    zoom.textContent = on ? 'Fit to screen' : 'Actual size';
    frame.scrollLeft = (frame.scrollWidth - frame.clientWidth) / 2;
    frame.scrollTop = (frame.scrollHeight - frame.clientHeight) / 2;
  }
  zoom.onclick = () => setZoom(!frame.classList.contains('actual'));
  dialog.querySelector('.close').onclick = () => dialog.close();
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  inspect.onclick = async () => {
    video.pause();
    try {
      let source = video;
      if (video.readyState < 2 || video.currentTime === 0) {
        source = new Image();
        source.src = video.poster;
        await source.decode();
      }
      canvas.getContext('2d').drawImage(source, 0, 0);
      canvas.setAttribute('aria-label', document.querySelector('.chapter[aria-current] .explain').textContent);
      dialog.showModal();
      setZoom(false);
    } catch {
      fallback.hidden = false;
      inspect.hidden = true;
    }
  };

  if (video.error || video.networkState === video.NETWORK_NO_SOURCE || !video.canPlayType('video/mp4')) {
    unavailable();
  } else {
    video.controls = false;
    start.hidden = false;
    if (typeof dialog.showModal === 'function') {
      inspect.hidden = false;
      fallback.hidden = true;
    }
    if (location.hash === '#play' && !matchMedia('(prefers-reduced-motion: reduce)').matches) playAt(0);
  }
})();
