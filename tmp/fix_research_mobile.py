from pathlib import Path
import re
root=Path(r'D:/Guelph/OneDrive - University of Guelph/Github/MISLResearch-sites')
dirs=[x for x in (root/'projects').iterdir() if x.is_dir() and (x/'index.html').is_file()]+[root/'templates/project']
cssfiles=[x/'css/project.css' for x in dirs]+[root/'assets/css/styles.css']
jsfiles=[x/'js/main.js' for x in dirs]+[root/'assets/js/main.js']
old='''  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
      }
    });
  }, observerOptions);

  // Observe all animated elements
  document.querySelectorAll(".fade-in, .project-card").forEach((el) => {
    observer.observe(el);
  });'''
new='''  const animatedElements = document.querySelectorAll(".fade-in, .project-card");
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) entry.target.classList.add("visible");
      });
    }, observerOptions);
    animatedElements.forEach((el) => observer.observe(el));
  } else {
    animatedElements.forEach((el) => el.classList.add("visible"));
  }'''
common='''\n/* Mobile identity and navigation: preserve the wordmark as a single image. */
@media (max-width: 768px) {
  .nav__logo { min-width: 0; justify-content: flex-start; }
  .nav__logo-img { display: block; flex: 0 0 auto; width: auto; max-width: 40vw; height: 38px; object-fit: contain; }
  .nav__logo .lab-name { min-width: 0; overflow-wrap: normal; }
  .nav--enhanced .nav__links.is-open { align-items: stretch; text-align: left; max-height: min(70vh, 32rem); overflow-y: auto; overscroll-behavior: contain; }
  .nav--enhanced .nav__link { min-height: 44px; display: flex; align-items: center; }
  .footer__copy, .footer__link { overflow-wrap: anywhere; }
}
'''
project='''\n/* Keep project titles, publication details and diagrams readable on phones. */
@media (max-width: 600px) {
  .project-hero__title { font-size: clamp(1.75rem, 7.8vw, 2.2rem); overflow-wrap: break-word; }
  .project-hero__author + .project-hero__author { margin-top: 0.65rem; }
  .project-prose, .project-section, .project-publication__content { min-width: 0; overflow-wrap: anywhere; }
  .article-nav__links a { display: inline-block; padding: 0.2rem 0; }
  .project-content__image img, .gallery-diagram img, video, iframe { max-width: 100%; height: auto; }
}
'''
for p in cssfiles:
 if not p.is_file() or 'Mobile identity and navigation: preserve the wordmark' in p.read_text(encoding='utf-8'): raise SystemExit('Missing or already modified: '+str(p))
for p in jsfiles:
 if not p.is_file() or p.read_text(encoding='utf-8').count(old)!=1: raise SystemExit('Unexpected script: '+str(p))
for p in cssfiles:
 s=p.read_text(encoding='utf-8'); p.write_text(s+common+(project if p.name=='project.css' else ''),encoding='utf-8')
for p in jsfiles:
 s=p.read_text(encoding='utf-8'); p.write_text(s.replace(old,new),encoding='utf-8')
print('Updated',len(cssfiles),'stylesheets and',len(jsfiles),'scripts across hubs, projects and template.')
