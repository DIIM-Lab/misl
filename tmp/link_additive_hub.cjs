const fs=require('fs'),path=require('path');
const paths=['index.html','technologies/index.html','research/index.html','research/smart-manufacturing/index.html','research/personalized-design/index.html','research/precision-agriculture/index.html','research/green-energy/index.html','team/index.html','publications/index.html','opening/index.html','teaching/index.html'];
const old='<span class="research-menu__item" aria-disabled="true">Additive Manufacturing</span>';
const next='<a class="research-menu__item" href="https://research.mislab.ca/additive-manufacturing/">Additive Manufacturing</a>';
for(const file of paths){let html=fs.readFileSync(file,'utf8'); if(!html.includes(old))throw Error('Menu not found: '+file);html=html.replace(old,next);
 if(file==='technologies/index.html'){const a='<span class="technology-card__note">Technology hub in development</span>';if(!html.includes(a))throw Error('Card missing');html=html.replace(a,'<a href="https://research.mislab.ca/additive-manufacturing/" class="technology-card__link">Explore Additive Manufacturing <span aria-hidden="true">→</span></a>')}
 if(file==='research/personalized-design/index.html'){const title='<h2 class="project-card__title">Design for Additive Manufacturing</h2>';if(!html.includes(title))throw Error('Design card missing');html=html.replace(title,'<h2 id="design-for-additive-manufacturing" class="project-card__title">Design for Additive Manufacturing</h2>')}
 fs.writeFileSync(file,html);
}
