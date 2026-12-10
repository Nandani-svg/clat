// Builds clat-board/index.html + app.js from data.json, template.html and app.template.js, applying the audit fixes.
const fs = require('fs');
const D = JSON.parse(fs.readFileSync(__dirname + '/data.json', 'utf8'));
const T = id => D.TOP.find(t => t.id === id);

// Criminal law: real upload order is 0qCZ → TMX3 → Vzoq, then practice questions.
T('L5').v = [
  ['Criminal Law for CLAT: part 1', '0qCZJ66lPY4', 5037],
  ['Criminal Law for CLAT: part 2', 'TMX3Y9vKWX4', 2520],
  ['Criminal Law for CLAT: part 3', 'VzoqPMolwpA', 5989],
  ['Criminal Law: practice questions', 'hqVBwcD5bMQ', 4620],
];
// Official QT syllabus includes basic statistics.
T('Q4').t = 'Averages & basic statistics';
T('Q4').sub = ['Simple & weighted averages', 'Mean, median & mode', 'Reading averages from tables'];
// Past-paper videos were mislabelled; these are the verified titles.
D.SECV = {
  E: [['RC & CR marathon (CLAT 2027)', 'VraL_D8mWlY', 24537]],
  G: [['Static GK marathon: complete revision', 'kkAJ4xrktz0', 11554], ['Static GK complete one shot', 'EQigsVMPPRM', 27352, '12 Minutes to CLAT'], ['Lucent for CLAT: static GK', 'Qdlbhp_rbPg', 721]],
  L: [['Legal Reasoning: 5 years of past papers analysed', '3PAiJ9YSM_w', 2811], ['CLAT Legal Reasoning one shot', 'w8EpSJHvLw4', 31140]],
  R: [['Logical Reasoning: 5 years of past papers analysed', '1G8WDD0Z3SY', 2028], ['Critical reasoning past-paper practice (2020–2025)', 'vf5ZHrEma_0', 2813]],
  Q: [['Maths: 5 years of past papers analysed', 'FVTRugMuT5c', 1258], ['CLAT 2027 Quantitative Techniques one shot', 'zQX0QQA2qXQ', 20687]],
};
D.SEC.G = ['General Knowledge (static)', '28–32 Qs in the paper · this board covers static GK only'];

for (const t of D.TOP) for (const v of t.v) if (!/^[\w-]{11}$/.test(v[1]) || !(v[2] > 0)) throw new Error('bad video ' + t.id + ' ' + v);
const MX = JSON.parse(fs.readFileSync(__dirname + '/maxims.json', 'utf8'));
const seen = new Set();
for (const c of MX.cards) if (c.length !== 7 || !MX.cats[c[1]] || seen.has(c[0]) || !/^[a-z0-9-]{1,40}$/.test(c[0]) || seen.add(c[0]) === 0) throw new Error('bad maxim ' + c[0]);
const GAMES = JSON.parse(fs.readFileSync(__dirname + '/games.json', 'utf8'));
for (const c of GAMES.cases) if (c.length !== 7 || !(c[3][c[4]]) || !(c[6] >= 1 && c[6] <= 3)) throw new Error('bad case ' + c[1]);
for (const w of GAMES.words) if (w.length !== 6 || !w[1].toLowerCase().includes(w[0])) throw new Error('bad word ' + w[0]);
delete GAMES.note;
const PS = JSON.parse(fs.readFileSync(__dirname + '/passages.json', 'utf8')).passages;
for (const ps of PS) {
  if (!/^[a-z0-9-]+$/.test(ps.id) || !ps.title || !Array.isArray(ps.text) || !ps.text.length) throw new Error('bad passage ' + ps.id);
  for (const q of ps.qs) if (q.length !== 4 || q[1].length !== 4 || !(q[2] >= 0 && q[2] < 4) || !q[3]) throw new Error('bad passage question in ' + ps.id + ': ' + q[0]);
}
GAMES.passages = PS;
const ICONS = JSON.parse(fs.readFileSync(__dirname + '/game-icons.json', 'utf8'));
const json = JSON.stringify({ SEC: D.SEC, TOP: D.TOP, SECV: D.SECV, MX, GAMES, ICONS }).replace(/</g, '\\u003c');
const out = __dirname + '/../clat-board/';
const js = fs.readFileSync(__dirname + '/app.template.js', 'utf8');
if (!js.includes('/*DATA*/')) throw new Error('app.template.js missing /*DATA*/');
fs.writeFileSync(out + 'app.js', js.replace('/*DATA*/', () => 'const DATA=' + json + ';').replace('/*GAMES*/', () => fs.readFileSync(__dirname + '/games.client.js', 'utf8')));
fs.writeFileSync(out + 'index.html', fs.readFileSync(__dirname + '/template.html', 'utf8').replace('/*MXTOTAL*/', MX.cards.length));
// The server accepts only these ids, so nobody can earn points or merit-list places for made-up topics.
const ids = { topics: D.TOP.map(t => t.id), videos: [...new Set(D.TOP.flatMap(t => t.v.map(v => v[1])).concat(Object.values(D.SECV).flat().map(v => v[1])))], maxims: MX.cards.map(c => c[0]) };
fs.writeFileSync(__dirname + '/../api/_ids.json', JSON.stringify(ids) + '\n');
const ver = require('crypto').createHash('sha256').update(fs.readFileSync(out + 'app.js')).update(fs.readFileSync(out + 'index.html')).digest('hex').slice(0, 12);
fs.writeFileSync(out + 'sw.js', fs.readFileSync(__dirname + '/sw.template.js', 'utf8').replace('/*VERSION*/', ver));
const pages = require('./pages.js')(D, MX, out);
console.log('built', D.TOP.length, 'topics,', MX.cards.length, 'maxims,', pages, 'public pages');
