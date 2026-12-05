from pathlib import Path
import shutil,re,os
root=Path.cwd(); research=root/'research/index.html'; original=research.read_text(encoding='utf-8'); dest=root/'technologies/index.html'
if dest.exists(): raise SystemExit('Technologies page exists; no changes made')
paths=[root/'index.html',*[root/x/'index.html' for x in ['research','research/smart-manufacturing','research/personalized-design','research/precision-agriculture','research/green-energy','team','opening','teaching','publications']]]
for p in paths:
 if not p.is_file() or p.read_text(encoding='utf-8').count('<li class="research-menu">')!=1: raise SystemExit('Unexpected navigation: '+str(p))
assets=Path(r'D:/Guelph/OneDrive - University of Guelph/Github/MISLResearch-sites/assets/images')
images=[('human-twin-concept.jpg','technology-digital-twin.jpg'),('robotics-hero-concept.jpg','technology-robotics.jpg')]
for src,_ in images:
 if not (assets/src).is_file(): raise SystemExit('Missing image '+src)
page=original.replace('<title>Research | MIS Lab | University of Guelph</title>','<title>Technologies | MIS Lab | University of Guelph</title>').replace('Explore the research areas and funding partners of the Manufacturing and Intelligent Systems Lab at the University of Guelph.','Explore digital twins, robotics, and additive manufacturing technologies developed by the Manufacturing and Intelligent Systems Lab.').replace('Research | MIS Lab | University of Guelph','Technologies | MIS Lab | University of Guelph').replace('https://mislab.ca/research/','https://mislab.ca/technologies/')
start=page.index('    <!-- ── PAGE HEADER');end=page.index('    <!-- ── FOOTER',start)
main='''    <main>
      <div class="page-header"><h1 class="page-header__title">Research Technologies</h1><p class="page-header__desc">Explore the technologies we develop to connect people, physical systems, and intelligent engineering across the lab’s applications.</p></div>
      <section class="technology-section" aria-labelledby="technology-title"><div class="technology-inner"><div class="technology-heading"><div><p class="technology-kicker">OUR TECHNOLOGIES</p><h2 id="technology-title">Explore by technology</h2></div><p>Discover our research projects, methods, and applications across three connected technology areas.</p></div><div class="technology-grid">
        <article class="technology-card"><img src="../images/technology-digital-twin.jpg" alt="Conceptual illustration of a human and a digital twin" /><div class="technology-card__body"><h3>Digital Twins</h3><p>Connecting physical and virtual systems to understand people, processes, and products.</p><a href="https://research.mislab.ca/digital-twin/" class="technology-card__link">Explore Digital Twins <span aria-hidden="true">→</span></a></div></article>
        <article class="technology-card"><img src="../images/technology-robotics.jpg" alt="Conceptual illustration of a person working alongside a robotic arm" /><div class="technology-card__body"><h3>Robotics</h3><p>Building intelligent robotic systems that perceive, collaborate, and act across real-world environments.</p><a href="https://research.mislab.ca/robotics/" class="technology-card__link">Explore Robotics <span aria-hidden="true">→</span></a></div></article>
        <article class="technology-card"><img src="../images/facility/custom-catalyst-printer-clean.png" alt="Additive manufacturing equipment in the lab" /><div class="technology-card__body"><h3>Additive Manufacturing</h3><p>Advancing materials, processes, and data-driven methods for manufacturing customized products.</p><span class="technology-card__note">Technology hub in development</span></div></article>
      </div><div class="technology-applications"><h2>Explore by application</h2><p>See how these technologies support smart manufacturing, personalized design, agriculture, and energy.</p><a href="../research/">Explore research applications <span aria-hidden="true">→</span></a></div></div></section>
    </main>
'''
page=page[:start]+main+page[end:]
css='''<style>
.technology-section{padding:72px 24px 88px;background:#fff}.technology-inner{max-width:1200px;margin:0 auto}.technology-heading{display:flex;justify-content:space-between;align-items:end;gap:32px;margin-bottom:30px}.technology-kicker{font-size:.72rem;letter-spacing:.13em;font-weight:700;color:#1f6b94;margin-bottom:8px}.technology-heading h2,.technology-applications h2{font-size:clamp(1.5rem,3vw,2rem);line-height:1.2;letter-spacing:-.025em}.technology-heading>p{max-width:400px;color:#526277}.technology-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px}.technology-card{display:flex;flex-direction:column;min-width:0;border:1px solid #dfe6ed;border-radius:16px;overflow:hidden;background:#fff;box-shadow:0 5px 20px rgba(15,23,42,.05)}.technology-card>img{width:100%;height:190px;object-fit:cover;background:#eef3f7}.technology-card:last-child>img{object-fit:contain;padding:12px}.technology-card__body{display:flex;flex:1;flex-direction:column;gap:12px;padding:24px}.technology-card h3{font-size:1.25rem;line-height:1.3;color:#0f172a}.technology-card p{color:#526277;font-size:.95rem;line-height:1.7}.technology-card__link,.technology-card__note{margin-top:auto;padding-top:14px;font-size:.9rem;font-weight:700;color:#1f6b94}.technology-card__note{color:#718096}.technology-card__link:hover,.technology-applications a:hover{text-decoration:underline;text-underline-offset:4px}.technology-card__link:focus-visible,.technology-applications a:focus-visible{outline:3px solid #38bdf8;outline-offset:4px}.technology-applications{margin-top:56px;padding:28px 30px;border-radius:16px;background:#f4f7fa}.technology-applications p{color:#526277;margin:10px 0 16px}.technology-applications a{color:#1f6b94;font-weight:700}.research-menu__item[aria-disabled="true"]{color:#7b8795;cursor:default}.research-menu__item[aria-disabled="true"]:hover{background:transparent;color:#7b8795}@media(max-width:768px){.technology-section{padding:48px 20px 64px}.technology-heading{display:block}.technology-heading>p{margin-top:12px}.technology-grid{grid-template-columns:1fr}.technology-card>img{height:180px}.technology-card__body{padding:20px}.technology-applications{margin-top:36px;padding:24px}}
</style>\n'''
page=page.replace('<link rel="stylesheet" href="../css/research-menu.css" />',css+'<link rel="stylesheet" href="../css/research-menu.css" />',1)
page=page.replace('href="../research/" class="nav__link nav__link--active"','href="../research/" class="nav__link"',1)
dest.parent.mkdir(exist_ok=True);dest.write_text(page,encoding='utf-8');paths.append(dest)
for p in paths:
 s=p.read_text(encoding='utf-8'); prefix=os.path.relpath(str(root),str(p.parent)).replace('\\','/');prefix='' if prefix=='.' else prefix+'/'
 pattern=r'(<li class="research-menu">.*?</ul></li>)'
 match=re.search(pattern,s,re.S)
 if not match: raise SystemExit('Missing menu '+str(p))
 active=' nav__link--active' if p==dest else ''
 nav='''\n          <li class="research-menu"><a href="'''+prefix+'''technologies/" class="nav__link'''+active+'''">Technologies</a><button class="research-menu__toggle" type="button" aria-label="Technology areas" aria-expanded="false" aria-controls="technologies-menu-list"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button><ul id="technologies-menu-list" class="research-menu__list" hidden><li><a class="research-menu__item" href="https://research.mislab.ca/digital-twin/">Digital Twins</a></li><li><a class="research-menu__item" href="https://research.mislab.ca/robotics/">Robotics</a></li><li><span class="research-menu__item" aria-disabled="true">Additive Manufacturing</span></li></ul></li>'''
 s=s[:match.end()]+nav+s[match.end():];p.write_text(s,encoding='utf-8')
for src,name in images: shutil.copy2(assets/src,root/'images'/name)
sitemap=root/'sitemap.xml';xml=sitemap.read_text(encoding='utf-8');needle='  <url><loc>https://mislab.ca/research/</loc></url>'
if xml.count(needle)!=1: raise SystemExit('Unexpected sitemap structure')
sitemap.write_text(xml.replace(needle,needle+'\n  <url><loc>https://mislab.ca/technologies/</loc></url>'),encoding='utf-8')
print('Created Technologies page; updated',len(paths),'navigation bars and sitemap.')
