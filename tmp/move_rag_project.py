from pathlib import Path
import re
p=Path(r'D:/Guelph/OneDrive - University of Guelph/Github/MISLResearch-sites/robotics/index.html'); s=p.read_text(encoding='utf-8')
pattern=r'<article class="hub-card">(?:(?!</article>).)*?<h3>Retrieval-Augmented Robotic Manipulation</h3>(?:(?!</article>).)*?</article>'
matches=list(re.finditer(pattern,s,re.S))
if len(matches)!=1: raise SystemExit('Expected one project card; no changes made')
m=matches[0]; card=m.group(); s=s[:m.start()]+s[m.end():]
start=s.index('<section class="hub-research" id="assembly-disassembly-projects">'); end=s.index('<section class="hub-contact" id="contact">',start); sec=s[start:end]; marker='</article></div></div></section>'
if sec.count(marker)!=1: raise SystemExit('Unexpected project section; no changes made')
sec=sec.replace(marker,'</article>'+card+'</div></div></section>')
s=s[:start]+sec+s[end:]
s=s.replace('Developing perception, robotic disassembly, and intelligent assembly guidance.','Developing robotic perception, manipulation, disassembly, and intelligent assembly guidance.')
p.write_text(s,encoding='utf-8'); print('Moved project card to assembly and disassembly.')
