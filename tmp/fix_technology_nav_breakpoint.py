from pathlib import Path
p=Path('css/research-menu.css'); s=p.read_text(encoding='utf-8')
old='@media (max-width: 768px) {'
if s.count(old)!=1: raise SystemExit('Unexpected menu styles; no changes made')
s=s.replace(old,'@media (max-width: 1024px) {',1)
s+='''\n/* Give the expanded navigation enough room on tablet-sized screens. */
@media (min-width: 769px) and (max-width: 1024px) {
  .nav .nav__toggle { display: flex; }
  .nav .nav__links { display: none; flex-direction: column; align-items: stretch; gap: 2px; position: absolute; top: var(--nav-h); left: 0; right: 0; background: rgba(255,255,255,.98); border-bottom: 1px solid rgba(0,0,0,.08); padding: 12px 16px 16px; box-shadow: 0 8px 24px rgba(0,0,0,.08); }
  .nav .nav__links.open { display: flex; }
  .nav .nav__links > li:not(.research-menu) > .nav__link { display: block; width: 100%; text-align: center; }
  .nav .nav__link { padding: 11px 16px; font-size: .95rem; }
}
'''
p.write_text(s,encoding='utf-8');print('Adjusted tablet navigation breakpoint.')
