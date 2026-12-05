from pathlib import Path
p=Path('tmp/audit_misl_tech.cjs');s=p.read_text(encoding='utf-8')
s=s.replace("['index.html','technologies/index.html','research/index.html','research/smart-manufacturing/index.html','research/personalized-design/index.html','research/precision-agriculture/index.html','research/green-energy/index.html','team/index.html','opening/index.html','teaching/index.html','publications/index.html']","['teaching/index.html']")
s=s.replace('[320,375,768,900,1024,1280]','[320]')
s=s.replace('return{w,scroll:',"return{bad:[...document.querySelectorAll('body *')].filter(e=>{let r=e.getBoundingClientRect();return r.width>0&&r.right>w+1}).slice(0,8).map(e=>[e.tagName,e.className,Math.round(e.getBoundingClientRect().right)]),w,scroll:")
Path('tmp/audit_teaching_overflow.cjs').write_text(s,encoding='utf-8')
