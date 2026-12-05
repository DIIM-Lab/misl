from pathlib import Path
p=Path(r'D:/Guelph/OneDrive - University of Guelph/Github/MISLResearch-sites/digital-twin/index.html')
s=p.read_text(encoding='utf-8')
items=[('Consumer Preference Prediction','../projects/consumer-preference-prediction/images/recommendations.png','Example consumer preference recommendations for a wireless mouse'),('Automated Facial Mask Customization','../projects/automated-facial-mask-customization/images/mask-model.png','A generated facial mask model on a facial mesh')]
for title,src,alt in items:
 old=f'<h3>{title}</h3>'
 if s.count(old)!=1 or not (p.parent/src).is_file(): raise SystemExit('Missing or ambiguous card/image; no changes made: '+title)
 s=s.replace(old,f'<img src="{src}" alt="{alt}" loading="lazy" style="display:block;width:100%;height:auto;border-radius:8px;margin-bottom:20px" />'+old)
p.write_text(s,encoding='utf-8')
print('Added both project figures to hub cards.')
