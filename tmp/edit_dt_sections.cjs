const fs = require('fs');
const file = 'tmp/mislresearch-redirect/digital-twin/index.html';
let html = fs.readFileSync(file, 'utf8');
const names = [['human', 'Human Twin', 5], ['process', 'Process Twin', 1], ['product', 'Product Twin', 3]];
for (const [id, name, count] of names) {
  const pattern = new RegExp(`(<section class="hub-research" id="${id}-projects"><div class="hub-wrap">)<div class="hub-section-heading">[\\s\\S]*?</div><div class="hub-grid">([\\s\\S]*?)</div></div></section>`);
  const match = html.match(pattern);
  if (!match || (match[2].match(/<article class="hub-card">/g) || []).length !== count) throw Error(`Unexpected ${id} project section`);
  html = html.replace(pattern, `$1<details class="project-accordion"><summary><span>${name} projects <small>${count} ${count === 1 ? 'project' : 'projects'}</small></span><span class="project-accordion__icon" aria-hidden="true"></span></summary><div class="hub-grid">$2</div></details></div></section>`);
}
const css = `.project-accordion { border: 1px solid #d8e2ea; border-radius: 16px; background: #fff; overflow: hidden; } .project-accordion summary { display: flex; align-items: center; justify-content: space-between; gap: 16px; cursor: pointer; padding: 22px 26px; color: #102038; font-size: clamp(1.2rem, 2vw, 1.5rem); font-weight: 700; list-style: none; } .project-accordion summary::-webkit-details-marker { display: none; } .project-accordion summary:focus-visible { outline: 3px solid #008eb5; outline-offset: -4px; } .project-accordion small { display: block; margin-top: 4px; color: #526579; font-size: .9rem; font-weight: 500; } .project-accordion__icon::before { content: '+'; font-size: 1.8rem; color: #008eb5; } .project-accordion[open] .project-accordion__icon::before { content: '−'; } .project-accordion .hub-grid { padding: 0 24px 24px; } #human-projects, #process-projects, #product-projects { padding-top: 16px; padding-bottom: 0; scroll-margin-top: 90px; } #product-projects { padding-bottom: 64px; } @media (max-width: 768px) { .project-accordion summary { padding: 20px; } .project-accordion .hub-grid { padding: 0 16px 16px; } #product-projects { padding-bottom: 48px; } }`;
html = html.replace('</style></head>', `${css}\n</style></head>`);
const script = `<script>function openProjectSection() { const id = location.hash.slice(1); if (!['human-projects', 'process-projects', 'product-projects'].includes(id)) return; const details = document.querySelector('#' + id + ' details'); if (details) details.open = true; } document.querySelectorAll('a[href^="#"]').forEach(link => link.addEventListener('click', () => { const section = document.getElementById(link.hash.slice(1)); const details = section && section.querySelector('details'); if (details) details.open = true; })); window.addEventListener('hashchange', openProjectSection); openProjectSection();</script>`;
html = html.replace('</body></html>', `${script}</body></html>`);
fs.writeFileSync(file, html);
