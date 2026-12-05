from pathlib import Path
p=Path('technologies/index.html');s=p.read_text(encoding='utf-8')
old='Explore the technologies we develop to connect people, physical systems, and intelligent engineering across the lab’s applications.'
new='We combine digital twins, robotics, additive manufacturing, and applied AI to develop intelligent systems for real-world engineering challenges.'
if s.count(old)!=1: raise SystemExit('Expected introduction not found; no changes made')
p.write_text(s.replace(old,new),encoding='utf-8');print('Updated Technologies introduction.')
