from pathlib import Path
import zipfile, xml.etree.ElementTree as E, re
base=Path(r'D:/Guelph/OneDrive - University of Guelph/Talks/Key talks/DT and AI for product design/Archived')
files=['FacialMask_Presentation _v2.pptx','Carter_Predicting Consumer Preferences - v2.docx','Data-Driven Consumer Preference Prediction - Carter Powell Thesis.pptx']
out=Path('tmp/design-projects-source');out.mkdir(parents=True,exist_ok=True)
ns={'a':'http://schemas.openxmlformats.org/drawingml/2006/main','w':'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
for i,name in enumerate(files,1):
 print('\n==========',name,'==========')
 with zipfile.ZipFile(base/name) as z:
  if name.endswith('.docx'):
   root=E.fromstring(z.read('word/document.xml')); ps=[''.join(t.text or '' for t in p.findall('.//w:t',ns)) for p in root.findall('.//w:body/w:p',ns)]; print('\n'.join(x for x in ps if x)); prefix='word/media/'
  else:
   for f in sorted((x for x in z.namelist() if re.fullmatch(r'ppt/slides/slide\d+\.xml',x)),key=lambda x:int(re.search(r'\d+',x).group())):
    root=E.fromstring(z.read(f)); print('\n'+f+' : '+' | '.join(t.text for t in root.findall('.//a:t',ns) if t.text))
   prefix='ppt/media/'
  for f in z.namelist():
   if f.startswith(prefix) and not f.endswith('/'):
    dest=out/(str(i)+'-'+Path(f).name); dest.write_bytes(z.read(f)); print('MEDIA',dest,dest.stat().st_size)
