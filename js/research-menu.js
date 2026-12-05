(() => {
  const menus = Array.from(document.querySelectorAll('.research-menu')).map((menu) => ({
    menu,
    button: menu.querySelector('.research-menu__toggle'),
    list: menu.querySelector('.research-menu__list')
  })).filter(({ button, list }) => button && list);
  const setOpen = (item, open) => {
    item.list.hidden = !open;
    item.button.setAttribute('aria-expanded', String(open));
  };
  menus.forEach((item) => item.button.addEventListener('click', () => {
    const open = item.list.hidden;
    menus.forEach((other) => setOpen(other, other === item && open));
  }));
  document.addEventListener('click', (event) => {
    menus.forEach((item) => { if (!item.menu.contains(event.target)) setOpen(item, false); });
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    const open = menus.find((item) => !item.list.hidden);
    if (open) { setOpen(open, false); open.button.focus(); }
  });
  const navToggle = document.querySelector('.nav__toggle');
  if (navToggle) navToggle.addEventListener('click', () => menus.forEach((item) => setOpen(item, false)));
})();
