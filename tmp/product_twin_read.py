from pathlib import Path
import zipfile, xml.etree.ElementTree as E, re
doc=Path(r'D:/Guelph/OneDrive - University of Guelph/Publications/Published/2023-2024/ADEI_2023_Patrick/Manuscript/Revsion 2/Supersystem Digital Twin-Driven Framework_final.docx')
ppt=Path(r'D:/Guelph/OneDrive - University of Guelph/Talks/Key talks/DT and AI for product design/Archived/thesis presentation rev 4.pptx')
out=Path('tmp/product-twin-source'); out.mkdir(parents=True,exist_ok=True)
ns={'w':'http://schemas.openxmlformats.org/wordprocessingml/2006/main','a':'http://schemas.openxmlformats.org/drawingml/2006/main'}
with zipfile.ZipFile(doc) as z:
 root=E.fromstring(z.read('word/document.xml')); ps=[''.join(t.text or '' for t in p.findall('.//w:t',ns)) for p in root.findall('.//w:body/w:p',ns)]
 print('MANUSCRIPT\n'+'\n'.join(x for x in ps if x)[:17000]); print('\nCAPTIONS\n'+'\n'.join(x for x in ps if re.match(r'^(figure|fig\.)\s*\d',x.strip(),re.I)))
 for f in z.namelist():
  if f.startswith('word/media/') and not f.endswith('/'):
   dst=out/('doc-'+Path(f).name);dst.write_bytes(z.read(f));print('MEDIA',dst,dst.stat().st_size)
with zipfile.ZipFile(ppt) as z:
 for f in sorted((n for n in z.namelist() if re.fullmatch(r'ppt/slides/slide\d+\.xml',n)),key=lambda x:int(re.search(r'\d+',x).group())):
  root=E.fromstring(z.read(f)); print('\n',f,':',' | '.join(t.text for t in root.findall('.//a:t',ns) if t.text)[:3000])
 for f in z.namelist():
  if f.startswith('ppt/media/') and not f.endswith('/'):
   dst=out/('ppt-'+Path(f).name);dst.write_bytes(z.read(f));print('MEDIA',dst,dst.stat().st_size)
