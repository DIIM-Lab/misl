from pathlib import Path
import re
root=Path(r'D:/Guelph/OneDrive - University of Guelph/Github/MISLResearch-sites'); p=root/'robotics/index.html'; dt=root/'digital-twin/index.html'
s=p.read_text(encoding='utf-8'); design=dt.read_text(encoding='utf-8'); css=design[design.index('<style>'):design.index('</style>')+8]
title='<h1 id="hero-title">Robotics research <em>for intelligent collaboration.</em></h1>'
newtitle='<h1 id="hero-title"><span>Robotics research</span><em>for intelligent collaboration.</em></h1>'
items=[('Human–Robot Collaboration','robotics-collaboration.jpg'),('Robotic Disassembly','robotics-disassembly.jpg'),('AI-Enabled Assembly Instruction','robotics-assembly.jpg'),('Human-Guided Robotic Manipulation','robotics-manipulation.jpg')]
if s.count(title)!=1 or s.count('</head>')!=1: raise SystemExit('Unexpected page structure')
for label,img in items:
 if not (root/'assets/images'/img).is_file(): raise SystemExit('Missing image '+img)
 pattern=r'<article class="hub-card"><div class="hub-card__top">.*?</div><h3>'+re.escape(label)+r'</h3>'
 new='<article class="hub-card"><img class="dt-card-background" src="../assets/images/'+img+'" alt="" loading="lazy" /><h3>'+label+'</h3>'
 s,n=re.subn(pattern,lambda m:new,s,flags=re.S)
 if n!=1: raise SystemExit('Unexpected card for '+label)
s=s.replace(title,newtitle).replace('</head>',css+'\n</head>',1)
p.write_text(s,encoding='utf-8'); print('Updated four robotics cards and hero title.')
