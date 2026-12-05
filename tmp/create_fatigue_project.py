from pathlib import Path
import re,shutil,html
root=Path(r'D:/Guelph/OneDrive - University of Guelph/Github/MISLResearch-sites'); base=root/'projects/screw-detection-localization'; dest=root/'projects/fatigue-aware-motion-planning'; hub=root/'robotics/index.html'; trust=root/'projects/trust-aware-collaboration/index.html'
if dest.exists(): raise SystemExit('Project already exists; no changes made')
src=(base/'index.html').read_text(encoding='utf-8'); hs=hub.read_text(encoding='utf-8'); ts=trust.read_text(encoding='utf-8')
hero=base.parent/'trust-aware-collaboration/images/trust/gallery-4.png'
if not hero.is_file(): raise SystemExit('Figure missing')
names=['Junfei Li','Jasmun Banwait','Da Long','Simon X. Yang','Sheng Yang']
authors=''.join('<div class="author-card"><div class="author-card__avatar">'+''.join(w[0] for w in name.split()[-2:])+'</div><div><p class="author-card__name">'+html.escape(name)+'</p></div></div>' for name in names)
body='''<section class="project-hero"><div class="project-hero__container"><h1 class="project-hero__title">Fatigue-Aware Motion Planning for Human–Robot Assembly</h1><p class="project-hero__author">Using human fatigue information to adapt mobile robot paths during collaborative assembly.</p><p class="project-hero__author">Research by Junfei Li, Jasmun Banwait, Da Long, Simon X. Yang, and Sheng Yang.</p></div></section>
<main id="main-content" class="project-content"><div class="project-content__container"><figure class="project-content__image"><img src="images/fatigue-paths.png" alt="Robot paths around a human work region and an obstacle under different conditions" /></figure>
<nav class="article-nav" aria-label="On this page"><span class="article-nav__label">On this page</span><div class="article-nav__links"><a href="#problem">Overview</a><a href="#methods">Methods</a><a href="#outcomes">Outcomes</a><a href="#authors">Authors</a><a href="#publication">Publication</a></div></nav><div class="project-prose">
<h2 id="problem">The Problem</h2><p>In collaborative assembly, mobile robots and people may share constrained spaces. A fixed clearance around a human work area cannot reflect changes in a worker’s state or the available space. This research investigates how fatigue-related information can inform a robot’s choice of route.</p>
<h2 id="methods">Our Approach</h2><p>The framework constructs a vision-derived fatigue-related index from observed eye and mouth behaviors. It incorporates that index into a bio-inspired neural network, shaping an inhibitory field around the human work region. A nonholonomic connection strategy accounts for the mobile robot’s movement constraints when generating a path.</p>
<h2 id="outcomes">Key Outcomes</h2><p>In simulations and real-world experiments, the planner used a narrow passage in low-fatigue conditions and chose a detour with greater clearance in high-fatigue conditions. These results demonstrate the behavior in the tested scenarios; the study does not establish safety performance for every workplace or operating condition.</p>
<section class="project-section" id="authors"><h2>About the Authors</h2><p>The study was conducted by researchers affiliated with Lakehead University and the University of Guelph.</p><div class="project-authors">'''+authors+'''</div><p>Contact: <a href="mailto:syang19@uoguelph.ca">syang19@uoguelph.ca</a></p></section>
<section class="project-section" id="publication"><h2>Read the Paper</h2><div class="project-publications"><a href="https://doi.org/10.3390/machines14101165" class="project-publication" target="_blank" rel="noopener noreferrer"><div class="project-publication__icon" aria-hidden="true">▤</div><div class="project-publication__content"><h4>A Novel Neurodynamics-Based Approach to Fatigue-Aware Motion Planning in Human–Robot Collaborative Assembly</h4><p>Junfei Li, Jasmun Banwait, Da Long, Simon X. Yang, and Sheng Yang · Machines, 2026</p></div><span aria-hidden="true">↗</span></a></div></section></div></div></main>'''
page,n=re.subn(r'<section class="project-hero">.*?</main>',lambda m:body,src,flags=re.S)
if n!=1: raise SystemExit('Unexpected project template')
page=page.replace('Screw Detection and Localization | MIS Lab','Fatigue-Aware Motion Planning | MIS Lab').replace('Vision-based screw detection and localization for robotic disassembly.','Neurodynamics-based fatigue-aware motion planning for human–robot collaborative assembly.')
start=hs.index('<section class="hub-research" id="human-robot-projects">'); end=hs.index('<section class="hub-research" id="assembly-disassembly-projects">',start); section=hs[start:end]; marker='</article></div></div></section>'
if section.count(marker)!=1: raise SystemExit('Unexpected robotics section')
card='''<article class="hub-card"><img class="dt-card-background" src="../projects/fatigue-aware-motion-planning/images/fatigue-paths.png" alt="" loading="lazy" /><h3>Fatigue-Aware Motion Planning</h3><p>Adapting mobile robot routes to human fatigue in collaborative assembly.</p><a class="hub-card__link" href="../projects/fatigue-aware-motion-planning/">Explore project <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg></a></article>'''
section=section.replace(marker,'</article>'+card+'</div></div></section>')
replacement='''<h2 id="fatigue-aware-planning">Fatigue-Aware Motion Planning</h2><p>A related study investigates how fatigue-related observations can inform mobile robot routes during collaborative assembly. <a href="../fatigue-aware-motion-planning/">Explore the fatigue-aware motion planning project</a>.</p>\n\n'''
ts,n=re.subn(r'<h2 id="fatigue-aware-planning">.*?(?=<section class="project-section" id="gallery">)',lambda m:replacement,ts,flags=re.S)
if n!=1: raise SystemExit('Unexpected related project section')
dest.mkdir()
for name in ['css','js']: shutil.copytree(base/name,dest/name)
(dest/'images').mkdir()
for name in ['MISL_Logo_outlined.svg','guelph_horizontal.svg']: shutil.copy2(base/'images'/name,dest/'images'/name)
shutil.copy2(hero,dest/'images/fatigue-paths.png')
(dest/'index.html').write_text(page,encoding='utf-8')
hub.write_text(hs[:start]+section+hs[end:],encoding='utf-8')
trust.write_text(ts,encoding='utf-8')
print('Created project and connected robotics hub and related trust project.')
