// Public, search-engine-readable pages built from the same data as the board:
// /syllabus, /topics/<slug>, /maxims, plus sitemap.xml and robots.txt.
const fs = require('fs');

const SITE = 'https://www.clathoga.xyz';
const CONTACT = { label: 'Instagram', handle: '@divy.kishorr', url: 'https://www.instagram.com/divy.kishorr/' };
const REPORT = 'https://consortiumofnlus.ac.in/documents/expert_committee_report_2026.pdf';
const PART = { E: 'Part I', G: 'Part II', L: 'Part III', R: 'Part IV', Q: 'Part V' };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slug = s => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const dur = s => s < 120 ? '1-min short' : s >= 3600 ? Math.floor(s / 3600) + 'h ' + String(Math.round(s % 3600 / 60)).padStart(2, '0') + 'm' : Math.round(s / 60) + ' min';
const jsonld = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;

function page({ title, desc, path, body, data = [] }) {
  const url = SITE + path;
  return `<!DOCTYPE html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website"><meta property="og:site_name" content="CLAT case file">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}"><meta property="og:image" content="${SITE}/og.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/icons/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
<link rel="manifest" href="/manifest.webmanifest">
<meta name="theme-color" content="#eef3ea">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400..700&family=Zilla+Slab:wght@600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/site.css">
${data.map(jsonld).join('\n')}
</head><body><div class="page">
<header class="top"><a class="brand" href="/">CLAT case file</a><nav aria-label="Site"><a href="/syllabus">Syllabus</a><a href="/maxims">Legal maxims</a><a href="/about">About</a><a class="go" href="/">Open the board</a></nav></header>
${body}
<footer><p><b>CLAT case file</b> is a free, independent study board for CLAT UG: the whole syllabus with a free YouTube lecture for every topic, legal maxims flashcards, a study room and a weekly merit list. It isn’t affiliated with the Consortium of NLUs or Origin CLAT. <a href="/about">About and contact</a> · <a href="/">Sign in with Google to track your progress</a></p></footer>
</div></body></html>
`;
}

const crumbs = list => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: list.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + path })) });

module.exports = function buildPages(D, MX, out) {
  const parts = Object.keys(D.SEC);
  const topics = D.TOP.map(t => ({ ...t, slug: slug(t.t.replace(/\s*\([^)]*\)/g, '')) }));
  const inPart = s => topics.filter(t => t.s === s);
  fs.mkdirSync(out + 'topics', { recursive: true });
  const urls = ['/', '/syllabus', '/maxims'];
  const cta = what => `<aside class="cta"><p><b>Track ${what} on the board.</b> Stamp topics DONE, tick off lectures, earn case points and climb from Law Intern to Judge. Free, with Google sign-in.</p><a class="btn" href="/">Open the board</a></aside>`;

  // ---- /syllabus ----
  const syl = `<main>
<p class="kicker">CLAT UG</p>
<h1>The complete CLAT syllabus, topic by topic</h1>
<p class="lead">CLAT has 120 passage-based questions in 2 hours, across five parts. A right answer earns 1 mark and a wrong one loses 0.25. Here is every topic in each part, with what to study and a free lecture for each.</p>
${parts.map(s => `<section class="part" id="${s}"><h2><span class="rn">${PART[s]}</span> ${esc(D.SEC[s][0])}</h2><p class="meta">${esc(D.SEC[s][1].replace(/ · /g, ', '))}</p>
<ol class="tl">${inPart(s).map(t => `<li><a href="/topics/${t.slug}">${esc(t.t)}</a><span>${t.v.length} lecture${t.v.length === 1 ? '' : 's'}</span></li>`).join('')}</ol></section>`).join('\n')}
${cta('your whole syllabus')}
</main>`;
  fs.writeFileSync(out + 'syllabus.html', page({
    title: 'CLAT syllabus 2028: every topic with free lectures | CLAT case file',
    desc: 'The complete CLAT UG syllabus for 2028: English, GK, Legal Reasoning, Logical Reasoning and Quantitative Techniques, topic by topic, with what to study and a free lecture for each.',
    path: '/syllabus', body: syl,
    data: [crumbs([['Home', '/'], ['Syllabus', '/syllabus']]), { '@context': 'https://schema.org', '@type': 'ItemList', name: 'CLAT syllabus topics',
      itemListElement: topics.map((t, i) => ({ '@type': 'ListItem', position: i + 1, url: SITE + '/topics/' + t.slug, name: t.t })) }],
  }));

  // ---- /topics/<slug> ----
  for (const t of topics) {
    const sib = inPart(t.s), i = sib.findIndex(x => x.id === t.id), prev = sib[i - 1], next = sib[i + 1];
    const total = t.v.reduce((a, v) => a + v[2], 0);
    const body = `<main>
<nav class="crumbs" aria-label="Breadcrumb"><a href="/syllabus">Syllabus</a> <span>›</span> <a href="/syllabus#${t.s}">${esc(D.SEC[t.s][0])}</a></nav>
<h1>${esc(t.t)} for CLAT</h1>
<p class="lead">${PART[t.s]} of the CLAT paper: ${esc(D.SEC[t.s][0])} (${esc(D.SEC[t.s][1].replace(/ · /g, ', '))}). Below is what this topic covers and ${t.v.length} free YouTube video lecture${t.v.length === 1 ? '' : 's'} (${dur(total)} in all) to learn it.</p>
<div class="two"><section><h2>What to study</h2><ul class="cov">${t.sub.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>
<section><h2>Free video lectures</h2><p class="meta">YouTube videos. The channel is shown next to each one.</p><ol class="lec">${t.v.map(([n, id, sec, ch]) => `<li><a href="https://www.youtube.com/watch?v=${id}" rel="noopener" target="_blank">${esc(n)}</a><span>${dur(sec)} · ${esc(ch || 'Origin CLAT')}</span></li>`).join('')}</ol>
<p class="more"><a href="https://www.youtube.com/@OriginCLAT/search?query=${encodeURIComponent(t.q.replace(/^CLAT /, ''))}" rel="noopener" target="_blank">More on this topic from Origin CLAT</a></p></section></div>
${cta('this topic')}
<nav class="pn" aria-label="Previous and next topic">${prev ? `<a href="/topics/${prev.slug}">← ${esc(prev.t)}</a>` : '<span></span>'}${next ? `<a href="/topics/${next.slug}">${esc(next.t)} →</a>` : ''}</nav>
</main>`;
    fs.writeFileSync(out + 'topics/' + t.slug + '.html', page({
      title: ((n) => [`${n} for CLAT: what to study and free lectures`, `${n} for CLAT: free lectures`, `${n} for CLAT`].find(x => x.length <= 70) || n)(t.t.replace(/ & /g, ' and ')),
      desc: `${t.t} for CLAT (${D.SEC[t.s][0]}): ${t.sub.slice(0, 4).join(', ')} and more, with ${t.v.length} free lecture${t.v.length === 1 ? '' : 's'}.`.slice(0, 300),
      path: '/topics/' + t.slug, body,
      data: [crumbs([['Syllabus', '/syllabus'], [D.SEC[t.s][0], '/syllabus#' + t.s], [t.t, '/topics/' + t.slug]]),
        { '@context': 'https://schema.org', '@type': 'LearningResource', name: `${t.t} for CLAT`, educationalLevel: 'CLAT UG (after Class 12)',
          teaches: t.sub, about: D.SEC[t.s][0], isAccessibleForFree: true, url: SITE + '/topics/' + t.slug, inLanguage: 'en-IN' }],
    }));
    urls.push('/topics/' + t.slug);
  }

  // ---- /maxims ----
  const cats = Object.entries(MX.cats);
  const mx = `<main>
<p class="kicker">Legal Reasoning</p>
<h1>Legal maxims for CLAT: ${MX.cards.length} maxims and terms explained</h1>
<p class="lead">The Latin maxims and legal terms that come up in CLAT legal reasoning passages, each with its literal meaning, a plain-English explanation, an everyday example and where it appears in Indian law. Practise them as flip cards on the board.</p>
<nav class="toc" aria-label="Maxim categories">${cats.map(([k, v]) => `<a href="#${k}">${esc(v)}</a>`).join('')}</nav>
${cats.map(([k, v]) => `<section class="part" id="${k}"><h2>${esc(v)}</h2><dl class="mx">${MX.cards.filter(c => c[1] === k).map(c => `<div id="${c[0]}"><dt>${esc(c[2])} <i>“${esc(c[3])}”</i></dt><dd><p>${esc(c[4])}</p><p class="ex"><b>Example:</b> ${esc(c[5])}</p>${c[6] ? `<p class="src"><b>Where it shows up:</b> ${esc(c[6])}</p>` : ''}</dd></div>`).join('')}</dl></section>`).join('\n')}
${cta('the maxims you know with 3D flashcards')}
</main>`;
  fs.writeFileSync(out + 'maxims.html', page({
    title: `Legal maxims for CLAT: ${MX.cards.length} maxims with meanings and examples`,
    desc: 'Res judicata, audi alteram partem, volenti non fit injuria and more: legal maxims and terms for CLAT with meanings, simple examples and the section or case they come from.',
    path: '/maxims', body: mx,
    data: [crumbs([['Home', '/'], ['Legal maxims', '/maxims']]), { '@context': 'https://schema.org', '@type': 'DefinedTermSet', name: 'Legal maxims for CLAT', url: SITE + '/maxims',
      hasDefinedTerm: MX.cards.map(c => ({ '@type': 'DefinedTerm', name: c[2], description: c[4], url: SITE + '/maxims#' + c[0] })) }],
  }));

  // ---- /about ----
  const IG = `<a href="${CONTACT.url}" rel="noopener">${CONTACT.handle}</a>`;
  const about = `<main class="about">
<h1>About CLAT case file</h1>
<p class="lead">A free study board for CLAT UG, made by a CLAT aspirant. It brings the syllabus, a lecture for every topic, legal maxims and a study room together, and remembers what you have finished.</p>
<h2 class="ptitle" id="particulars">Particulars</h2>
<dl class="particulars" aria-labelledby="particulars">
<div><dt>Made by</dt><dd>A CLAT aspirant, who runs it as ${IG} on ${CONTACT.label}.</dd></div>
<div><dt>Cost</dt><dd>Free. No ads, and nothing for sale.</dd></div>
<div><dt>Affiliation</dt><dd>Independent. Not connected to the Consortium of NLUs, any law university or Origin CLAT.</dd></div>
<div><dt>Lectures</dt><dd>Free YouTube videos, mostly by Abhyuday Pandey of <a href="https://www.youtube.com/@OriginCLAT" rel="noopener">Origin CLAT</a>.</dd></div>
<div><dt>Syllabus</dt><dd>The CLAT UG pattern published by the <a href="https://consortiumofnlus.ac.in" rel="noopener">Consortium of NLUs</a>.</dd></div>
<div><dt>Your data</dt><dd>Username, progress and study room messages. Messages are deleted after 24 hours.</dd></div>
</dl>
<section class="clause"><h2>Lectures</h2><div>
<p>Every lecture is a free YouTube video; the board only links to it. Most are by Abhyuday Pandey of Origin CLAT. Where he has no lesson on a topic, the best CLAT lesson on another channel is listed with that channel’s name. No channel pays for a place.</p></div></section>
<section class="clause"><h2>Syllabus</h2><div>
<p>The five parts and question counts follow the CLAT UG pattern set by the Consortium of NLUs, which runs the exam. Past papers are free on its website. The topics within each part are our breakdown, based on those papers.</p>
<p>A <a href="${REPORT}" rel="noopener">2026 expert committee report</a> recommends dropping General Knowledge and merging Legal and Logical Reasoning. Until the Consortium confirms when this applies, the board covers all five parts. Always check its official notices.</p></div></section>
<section class="clause"><h2>Your data</h2><div>
<p>Signing in with Google gives the board a private ID. Your Google name and email are never stored or shown to anyone. You can delete your account and everything in it from the bottom of the board.</p></div></section>
<section class="clause"><h2>Corrections</h2><div>
<p>Found a mistake, a broken lecture link or a better lecture for a topic? Message ${IG} on ${CONTACT.label}.</p></div></section>
${cta('your CLAT preparation')}
</main>`;
  fs.writeFileSync(out + 'about.html', page({
    title: 'About CLAT case file: who we are, lecture sources, contact',
    desc: 'CLAT case file is a free, independent CLAT UG study board. Where its YouTube lectures and syllabus come from, how your data is handled, and how to contact us.',
    path: '/about', body: about,
    data: [crumbs([['Home', '/'], ['About', '/about']]), { '@context': 'https://schema.org', '@type': 'AboutPage', name: 'About CLAT case file', url: SITE + '/about' }],
  }));
  urls.push('/about');

  // ---- sitemap and robots ----
  const today = new Date().toISOString().slice(0, 10);
  fs.writeFileSync(out + 'sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url><loc>${SITE}${u}</loc><lastmod>${today}</lastmod></url>`).join('\n')}
</urlset>
`);
  fs.writeFileSync(out + 'robots.txt', `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${SITE}/sitemap.xml\n`);
  return urls.length;
};
