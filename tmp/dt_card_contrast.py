from pathlib import Path
p=Path(r'D:/Guelph/OneDrive - University of Guelph/Github/MISLResearch-sites/digital-twin/index.html')
s=p.read_text(encoding='utf-8')
start=s.index('.hub-card { position: relative; overflow: hidden; isolation: isolate;')
end=s.index('</style>',start)
styles=''' .hub-card { overflow: hidden; padding-top: 0; }
.dt-card-background { display: block; width: calc(100% + 60px); max-width: none; height: 160px; margin: 0 -30px 24px; object-fit: cover; background: #eef3f7; }
.hub-card__top { margin-bottom: 14px; }
@media (max-width: 768px) { .hub-hero__copy h1 { font-size: clamp(1.5rem, 5.2vw, 2.35rem); } .hub-hero__copy h1 em { white-space: normal; } .hub-card { padding-top: 0; } .dt-card-background { width: calc(100% + 48px); height: 150px; margin: 0 -24px 20px; } }
'''
if s.count('class="dt-card-background"')!=12: raise SystemExit('Unexpected card count; no changes made.')
p.write_text(s[:start]+styles+s[end:],encoding='utf-8')
print('Updated 12 cards with separate image and text areas.')
