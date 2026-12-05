from pathlib import Path
import re
p=Path(r'D:/Guelph/OneDrive - University of Guelph/Github/MISLResearch-sites/digital-twin/index.html')
s=p.read_text(encoding='utf-8')
start=s.index(' .hub-card { overflow: hidden; padding-top: 0; }'); end=s.index('</style>',start)
css=''' .hub-card { position: relative; isolation: isolate; overflow: hidden; padding: 180px 30px 28px; min-height: 350px; }
.dt-card-background { position: absolute; top: 0; left: 0; width: 100%; height: 260px; object-fit: cover; z-index: -2; }
.hub-card::before { content: ""; position: absolute; inset: 0; background: linear-gradient(to bottom, transparent 80px, rgba(255,255,255,.3) 125px, rgba(255,255,255,.96) 180px, #fff 245px); z-index: -1; }
.hub-card h3 { position: relative; }
@media (max-width: 768px) { .hub-hero__copy h1 { font-size: clamp(1.5rem, 5.2vw, 2.35rem); } .hub-hero__copy h1 em { white-space: normal; } .hub-card { padding: 170px 24px 24px; min-height: 330px; } .dt-card-background { height: 250px; } }
'''
s=s[:start]+css+s[end:]
s,n=re.subn(r'<div class="hub-card__top"><span class="hub-card__number">[^<]+</span></div>','',s)
if n!=12: raise SystemExit('Unexpected number of card labels; no changes written: '+str(n))
p.write_text(s,encoding='utf-8'); print('Updated layering and removed',n,'repeated labels.')
