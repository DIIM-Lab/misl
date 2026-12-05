from pathlib import Path
import zipfile,xml.etree.ElementTree as E,re
base=Path(r'D:/Guelph/OneDrive - University of Guelph/Talks/Key talks/DT and AI for product design/Archived')
files=['FacialMask_Presentation _v2.pptx','Data-Driven Consumer Preference Prediction - Carter Powell Thesis.pptx']
for name in files:
 print('\n',name)
 with zipfile.ZipFile(base/name) as z:
  for num in ([6,7,8,13,15,16,18,19,20] if name.startswith('Facial') else [23,24,28,33,34,36]):
   rel=f'ppt/slides/_rels/slide{num}.xml.rels'
   if rel in z.namelist():
    r=E.fromstring(z.read(rel)); print(num,[(x.attrib.get('Id'),x.attrib.get('Target')) for x in r if '/media/' in x.attrib.get('Target','')])
print('\nDOC MEDIA')
for x in Path('tmp/design-projects-source').glob('2-*'): print(x.name,x.stat().st_size)
