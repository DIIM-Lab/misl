import zipfile, xml.etree.ElementTree as ET, pathlib, re
base = pathlib.Path(r'D:/Guelph/OneDrive - University of Guelph/Publications/Published')
paths = [base/'2023-2024/IJAMT_Cloud DT_2023_Tahmid/Manuscript/Revisions/Revised Manuscript.docx', base/'2024-2025/IJAMT_DT Synchronization_2024_Tahmid/Manuscript/submission/Manuscript_Evaluation of Digital Twin Synchronization.docx', base/'2025-2026/IJAMT_Interactive DT with VR_2025_Sheng/Manuscript/IJAMT/Live DT for accessible education - V4.docx']
ns={'w':'http://schemas.openxmlformats.org/wordprocessingml/2006/main','a':'http://schemas.openxmlformats.org/drawingml/2006/main','r':'http://schemas.openxmlformats.org/officeDocument/2006/relationships'}
out=pathlib.Path('tmp/process-twin-figures'); out.mkdir(parents=True,exist_ok=True)
for i,path in enumerate(paths,1):
 print('\n===== PAPER',i,'=====')
 with zipfile.ZipFile(path) as z:
  root=ET.fromstring(z.read('word/document.xml'))
  ps=[''.join(t.text or '' for t in p.findall('.//w:t',ns)) for p in root.findall('.//w:body/w:p',ns)]
  print('\n'.join(x for x in ps if x)[:11000])
  print('\nCAPTIONS AND CONCLUSIONS')
  for j,p in enumerate(ps):
   if re.match(r'^(Fig(ure)?\.?\s*\d|\d*\.?\s*conclusion)',p.strip(),re.I): print(p[:700])
  print('MEDIA')
  for f in z.namelist():
   if f.startswith('word/media/') and not f.endswith('/'):
    dst=out/(str(i)+'-'+pathlib.PurePosixPath(f).name); dst.write_bytes(z.read(f)); print(dst, dst.stat().st_size)
