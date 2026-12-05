from pathlib import Path
p = Path(r'D:/Guelph/OneDrive - University of Guelph/Github/MISLResearch-sites/digital-twin/index.html')
s = p.read_text(encoding='utf-8')
old = 'href="../projects/cloud-process-twin/">Explore process twin project'
new = 'href="#process-projects">View process twin projects'
marker = '<section class="hub-contact" id="contact">'
section = '''<section class="hub-research" id="process-projects"><div class="hub-wrap"><div class="hub-section-heading"><div><p class="hub-kicker">PROCESS TWIN</p><h2>Projects and studies.</h2></div><p>Explore digital twins for manufacturing processes and remote learning.</p></div><div class="hub-grid"><article class="hub-card"><div class="hub-card__top"><span class="hub-card__number">01 / PROCESS TWIN</span><span class="hub-card__icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4v16"/></svg></span></div><h3>Cloud-Based Process Digital Twin</h3><p>Cloud-based robotic assembly, synchronization evaluation, and immersive manufacturing education.</p><a class="hub-card__link" href="../projects/cloud-process-twin/">Explore project <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg></a></article></div></div></section>\n'''
if s.count(old) != 1 or s.count(marker) != 1 or 'id="process-projects"' in s: raise SystemExit('Unexpected page structure; no changes made')
if not (p.parent/'../projects/cloud-process-twin/index.html').is_file(): raise SystemExit('Project page is missing; no changes made')
p.write_text(s.replace(old,new).replace(marker,section+marker),encoding='utf-8')
print('Updated',p)
