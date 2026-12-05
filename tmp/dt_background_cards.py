from pathlib import Path
import re
p=Path(r'D:/Guelph/OneDrive - University of Guelph/Github/MISLResearch-sites/digital-twin/index.html')
s=p.read_text(encoding='utf-8')
old='<style>.dt-card-preview-wrap{width:96px;height:68px;overflow:hidden;background:#f4f7fa;flex:none}.dt-card-preview{display:block;width:100%;height:100%;object-fit:contain}</style>'
css='''<style>
.hub-hero__copy h1 { font-size: clamp(1.65rem, 3vw, 2.35rem); }
.hub-hero__copy h1 span { display: block; }
.hub-hero__copy h1 em { display: block; white-space: nowrap; }
.hub-card { position: relative; overflow: hidden; isolation: isolate; min-height: 285px; }
.dt-card-background { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -2; }
.hub-card::before { content: ""; position: absolute; inset: 0; background: linear-gradient(100deg, rgba(255,255,255,.97), rgba(255,255,255,.91) 55%, rgba(255,255,255,.76)); z-index: -1; }
@media (max-width: 768px) { .hub-hero__copy h1 { font-size: clamp(1.5rem, 5.2vw, 2.35rem); } .hub-hero__copy h1 em { white-space: normal; } .hub-card { min-height: 245px; } }
</style>'''
title='<h1>Digital twins for <em>people, processes and products.</em></h1>'
if s.count(old)!=1 or s.count(title)!=1: raise SystemExit('Unexpected page structure; no changes made')
pattern=r'<article class="hub-card"><div class="hub-card__top">(<span class="hub-card__number">.*?</span>)<span class="hub-card__icon dt-card-preview-wrap"><img class="dt-card-preview" src="([^"]+)" alt="[^"]*" loading="lazy" /></span></div>'
def replace(m): return '<article class="hub-card"><img class="dt-card-background" src="'+m.group(2)+'" alt="" loading="lazy" /><div class="hub-card__top">'+m.group(1)+'</div>'
s,n=re.subn(pattern,replace,s,flags=re.S)
if n!=12: raise SystemExit('Expected 12 image cards, found '+str(n)+'; no changes made')
s=s.replace(old,css).replace(title,'<h1><span>Digital twins for</span><em>people, processes and products.</em></h1>')
p.write_text(s,encoding='utf-8')
print('Updated title and',n,'background cards.')
