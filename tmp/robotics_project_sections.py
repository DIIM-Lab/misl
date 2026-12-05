from pathlib import Path
import html
root=Path(r'D:/Guelph/OneDrive - University of Guelph/Github/MISLResearch-sites'); p=root/'robotics/index.html'; s=p.read_text(encoding='utf-8')
old='<h1 id="hero-title"><span>Robotics research</span><em>for intelligent collaboration.</em></h1>'
new='<h1 id="hero-title">Robotics research <em>for intelligent collaboration.</em></h1>'
assert s.count(old)==1
s=s.replace(old,new).replace('.hub-hero__copy h1 { font-size: clamp(1.65rem, 3vw, 2.35rem); }\n.hub-hero__copy h1 span { display: block; }\n.hub-hero__copy h1 em { display: block; white-space: nowrap; }\n','').replace('.hub-hero__copy h1 { font-size: clamp(1.5rem, 5.2vw, 2.35rem); } .hub-hero__copy h1 em { white-space: normal; } ','')
items=[('human-robot-projects','Human–Robot Collaboration','Trust-Aware Collaboration','A digital twin framework for mutual trust between people and robots.','../projects/trust-aware-collaboration/','../projects/trust-aware-collaboration/images/trust/hero.png','Explore trust research'),('disassembly-projects','Robotic Disassembly','Screw Detection and Localization','Vision-based detection and localization of fasteners for robotic disassembly.','../projects/screw-detection-localization/','../projects/screw-detection-localization/images/screw-detection-study.png','Explore the project'),('assembly-projects','AI-Enabled Assembly Instruction','AI for Assembly Instruction','Object recognition as a foundation for interactive assembly guidance and progress monitoring.','../projects/ai-assembly-instruction/','../projects/ai-assembly-instruction/images/ai-assembly-instruction/ensemble-detection.png','Explore the project')]
arrow='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>'
sections=''
for anchor,area,title,desc,link,img,label in items:
 if not (p.parent/img).is_file() or not (p.parent/link/'index.html').is_file(): raise SystemExit('Missing project asset: '+link)
 oldlink='href="'+link+'">'+label
 if s.count(oldlink)!=1: raise SystemExit('Expected link not found: '+link)
 s=s.replace(oldlink,'href="#'+anchor+'">View projects',1)
 sections+=f'''<section class="hub-research" id="{anchor}"><div class="hub-wrap"><div class="hub-section-heading"><div><p class="hub-kicker">{html.escape(area.upper())}</p><h2>Projects and studies.</h2></div><p>Explore our research in {html.escape(area.lower())}.</p></div><div class="hub-grid"><article class="hub-card"><img class="dt-card-background" src="{img}" alt="" loading="lazy" /><h3>{html.escape(title)}</h3><p>{html.escape(desc)}</p><a class="hub-card__link" href="{link}">Explore project {arrow}</a></article></div></div></section>\n'''
marker='    <section class="hub-contact" id="contact">'
if s.count(marker)!=1: raise SystemExit('Missing contact section')
s=s.replace(marker,sections+marker,1)
p.write_text(s,encoding='utf-8'); print('Added three project sections and restored the larger hero title.')
