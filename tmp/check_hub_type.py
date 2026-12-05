from pathlib import Path
root=Path(r'D:/Guelph/OneDrive - University of Guelph/Github/MISLResearch-sites')
paths=[root/'digital-twin/index.html',root/'robotics/index.html']
css='.hub-card h3, .hub-card p { overflow-wrap: anywhere; } .hub-hero__copy h1, .hub-hero__description { overflow-wrap: break-word; }'
for p in paths:
 s=p.read_text(encoding='utf-8')
 if s.count('</style>')!=1 or css in s: raise SystemExit('Unexpected page styles: '+str(p))
 extra=css
 if p.parent.name=='digital-twin': extra+=' .hub-research { padding-top: 64px; } @media (max-width: 768px) { .hub-research { padding-top: 48px; } }'
 p.write_text(s.replace('</style>',extra+'\n</style>',1),encoding='utf-8')
 print('Updated typography safeguards:',p.parent.name)
