from pathlib import Path
import re,html
p=Path(r'D:/Guelph/OneDrive - University of Guelph/Github/MISLResearch-sites/digital-twin/index.html')
s=p.read_text(encoding='utf-8')
items=[
('Human Twin','../projects/human-twin-modeling/images/modeling/hero.png','Human digital twin modeling'),
('Process Twin','../projects/cloud-process-twin/images/cloud-twin.png','Robotic assembly system and its digital twin'),
('Product Twin','../projects/supersystem-product-twin/images/vehicle-and-camper.png','Vehicle and camper box design'),
('Human Twin Modeling','../projects/human-twin-modeling/images/modeling/hero.png','Human twin modeling research'),
('LightPose','../projects/lightpose/images/lightpose/hero.png','LightPose research'),
('PRECNet','../projects/precnet/images/precnet/hero.png','PRECNet research'),
('Gated MLP','../projects/gatedmlp/images/gatedmlp/hero.png','Gated MLP research'),
('Trust-Aware Collaboration','../projects/trust-aware-collaboration/images/trust/hero.png','Trust-aware human-robot collaboration'),
('Cloud-Based Process Digital Twin','../projects/cloud-process-twin/images/cloud-twin.png','Robotic assembly digital twin'),
('Supersystem Digital Twin for Product Design','../projects/supersystem-product-twin/images/vehicle-and-camper.png','Vehicle and camper design'),
('Consumer Preference Prediction','../projects/consumer-preference-prediction/images/recommendations.png','Consumer preference recommendations'),
('Automated Facial Mask Customization','../projects/automated-facial-mask-customization/images/mask-model.png','Personalized facial mask model')]
if 'dt-card-preview' in s: raise SystemExit('Previews already exist; no changes made')
for title,src,alt in items:
 if not (p.parent/src).is_file(): raise SystemExit('Missing image '+src)
 pattern=r'(<article class="hub-card">(?:(?!</article>).)*?<span class="hub-card__icon">).*?(</span></div><h3>'+re.escape(title)+r'</h3>)'
 image='<img class="dt-card-preview" src="'+src+'" alt="'+html.escape(alt,quote=True)+'" loading="lazy" />'
 s,n=re.subn(pattern,lambda m:m.group(1).replace('hub-card__icon','hub-card__icon dt-card-preview-wrap')+image+m.group(2),s,flags=re.S)
 if n!=1: raise SystemExit('Unexpected card structure for '+title+': '+str(n))
s=s.replace('</head>','<style>.dt-card-preview-wrap{width:96px;height:68px;overflow:hidden;background:#f4f7fa;flex:none}.dt-card-preview{display:block;width:100%;height:100%;object-fit:contain}</style></head>',1)
p.write_text(s,encoding='utf-8')
print('Added',len(items),'compact previews.')
