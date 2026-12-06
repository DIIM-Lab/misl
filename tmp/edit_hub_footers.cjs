const fs = require('fs');
const root = 'tmp/mislresearch-redirect/';
const replacement = `<div class="footer__navigation"><a href="https://mislab.ca/" class="footer__link">MIS Lab</a><nav class="footer__applications" aria-label="Research applications"><span class="footer__applications-title">Research applications</span><div class="footer__links"><a href="https://mislab.ca/research/smart-manufacturing/" class="footer__link">Smart Manufacturing</a><a href="https://mislab.ca/research/personalized-design/" class="footer__link">Personalized Design</a><a href="https://mislab.ca/research/precision-agriculture/" class="footer__link">Precision Agriculture</a><a href="https://mislab.ca/research/green-energy/" class="footer__link">Green Energy</a></div></nav></div>`;
for (const page of ['digital-twin/index.html', 'robotics/index.html']) {
  const path = root + page;
  let html = fs.readFileSync(path, 'utf8');
  const pattern = /<div class="footer__links"><a href="https:\/\/mislab\.ca\/" class="footer__link">MIS Lab<\/a>(?:<a href="https:\/\/mislab\.ca\/research\/smart-manufacturing\/" class="footer__link">Smart Manufacturing<\/a>)?<\/div>/;
  if (!pattern.test(html)) throw Error(`Footer not found in ${page}`);
  html = html.replace(pattern, replacement);
  fs.writeFileSync(path, html);
}
fs.appendFileSync(root + 'assets/css/hub.css', `\n/* Shared navigation for the research hubs. */\n.footer__navigation { display: flex; align-items: flex-start; gap: 2rem; flex-wrap: wrap; }\n.footer__applications { display: flex; flex-direction: column; gap: .65rem; }\n.footer__applications-title { color: #fff; font-size: .9rem; font-weight: 700; }\n.footer__applications .footer__links { flex-wrap: wrap; gap: .75rem 1.5rem; }\n@media (max-width: 768px) { .footer__navigation { flex-direction: column; align-items: center; gap: 1.5rem; } .footer__applications { align-items: center; } }\n`);
