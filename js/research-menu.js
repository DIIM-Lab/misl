(() => {
  const menu = document.querySelector('.research-menu');
  if (!menu) return;
  const button = menu.querySelector('.research-menu__toggle');
  const list = menu.querySelector('.research-menu__list');
  const setOpen = (open) => { list.hidden = !open; button.setAttribute('aria-expanded', String(open)); };
  button.addEventListener('click', () => setOpen(list.hidden));
  document.addEventListener('click', (event) => { if (!menu.contains(event.target)) setOpen(false); });
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !list.hidden) { setOpen(false); button.focus(); } });
  const navToggle = document.querySelector('.nav__toggle');
  if (navToggle) navToggle.addEventListener('click', () => setOpen(false));
})();
