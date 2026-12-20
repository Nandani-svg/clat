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
// Dedicated lectures for topics that only had general one-shots (all verified playable, Dec 2026).
// put(id, videos) puts these first: a topic's first lecture is its "start here" lecture, the one the pace planner counts.
const put = (id, vids) => { const t = T(id); t.v = [...vids, ...t.v.filter(v => !vids.some(n => n[1] === v[1]))]; };
put('E4', [['Main idea based questions', 'mr6HkyaSBV0', 3141, 'PW CLAT'], ['How to find the title of a passage', 'A4wkbrdWbC4', 1457, '12 Minutes to CLAT']]);
put('GS6', [['CLAT 2027 Indian polity', 'jYE94aw9WIk', 4448, 'Law Prep Tutorial']]);
put('GS8', [['General science: physics', 'OaNBY2uJfks', 3141, 'Adda247'], ['General science: chemistry', 'j39KKaErF2Y', 3143, 'Adda247'], ['Important inventions & discoveries', 'WxwOgzkPGxw', 755, 'StudyIQ']]);
put('R6', [['Cause & effect statements', 'NiA26NIq4cg', 1970, 'PW CLAT'], ['Statement & course of action (one shot)', '_w0pfHv35tE', 2045, 'Law Wallah']]);
put('Q9', [['Linear equations: complete basics', 'va1DT5T4lfI', 4370, 'Viral Maths']]);
T('Q3').v.push(['Mixture & alligation one shot', '2AcVWraGWEw', 5590, 'Law Prep Tutorial']);
T('Q4').v.push(['Statistics in one shot (mean, median, mode)', 'HIJQTslEX6A', 2913, 'Adda247']);
put('E6', [T('E6').v.find(v => v[1] === 'CQh6LD0hL-0')]); // grammar-only lecture before the 6-hour English marathon

// Logical Reasoning was nearly all critical reasoning: split analytical (logical) reasoning into its own topics.
// R8 keeps its id (saved ticks and the server's allowed list depend on it) and becomes the overview.
const LPT = 'Law Prep Tutorial', PW = 'PW CLAT', LE = 'LegalEdge';
const AR1 = ['Origin CLAT: Analytical Reasoning one shot (CLAT 2027)', 'V5VOVHP9I-Y', 22587];
Object.assign(T('R8'), { t: 'Analytical reasoning: how CLAT asks it', sub: ['What the analytical part covers', 'How to approach an arrangement set', 'Which types come up most'],
  v: [['Analytical reasoning: syllabus & strategy', '2c-d88aJglQ', 1220], AR1, ['CLAT 2026 Analytical Reasoning one shot', 'qPjQkLYw8u4', 11512]], q: 'CLAT analytical reasoning' });
const lr = (id, t, sub, vids, q) => ({ id, s: 'R', t, sub, v: [...vids, AR1], q });
D.TOP.splice(D.TOP.indexOf(T('R8')) + 1, 0,
  lr('R9', 'Syllogisms', ['All / some / no statements', 'Venn-diagram method', 'Definite vs possible conclusions', 'Either–or cases'],
    [['Syllogism: complete concept + questions', 'xJIhpasVktc', 3532, LPT], ['Syllogism one shot', 'gYCtX8x2_jA', 5551, PW]], 'CLAT syllogism'),
  lr('R10', 'Seating arrangements & puzzles', ['Linear arrangement', 'Circular arrangement (facing in / out)', 'Square & rectangular tables', 'Floor & scheduling puzzles'],
    [['Seating arrangement one shot', 'caUh9Kpf3Wc', 9458, LPT], ['Puzzles', 'nNMo1nmQVSo', 2251, PW]], 'CLAT seating arrangement'),
  lr('R11', 'Blood relations', ['Family-tree method', 'Coded relations', 'Mixed relation puzzles'],
    [['Blood relations: complete concept + questions', 'kQ9a7sooeso', 2775, LPT], ['Blood relation', 'c24gEI1iFQs', 2315, PW]], 'CLAT blood relations'),
  lr('R12', 'Direction sense', ['Directions & turns', 'Shortest distance', 'Shadows at sunrise & sunset'],
    [['Direction sense: complete concept + questions', 'vFOKVEGmmzY', 3775, LPT], ['Direction & distance', 'ct7zDYkyaoE', 2631, PW]], 'CLAT direction sense'),
  lr('R13', 'Coding–decoding', ['Letter shifting', 'Number coding', 'Word & sentence coding'],
    [['Coding & decoding: complete concept + questions', 'NBl3siiZ-wQ', 3275, LPT], ['Coding–decoding: ultimate revision', 'FB01F9fn_uY', 5275, LE]], 'CLAT coding decoding'),
  lr('R14', 'Series', ['Number series', 'Letter & alphanumeric series', 'Missing term & wrong term'],
    [['Alphabetical series', 'rE5nB1aRsfo', 1319, PW], ['Series and sequence', '12VQxj0xzc0', 3795, LE], ['Alphanumeric series tricks', 'MMVRmv1cuJU', 1311, LPT]], 'CLAT series reasoning'),
  lr('R15', 'Ranking & ordering', ['Position from left and right', 'Ranks in a row or class', 'Ordering by height, age or marks'],
    [['Ranking arrangement', 'zoi5fHsOHxg', 2414, PW], ['Ranking concepts', 'nnwznRXP7NU', 3750, LE]], 'CLAT ranking ordering'));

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
fs.writeFileSync(out + 'app.js', js.replace('/*DATA*/', () => 'const DATA=' + json + ';').replace('/*GAMES*/', () => fs.readFileSync(__dirname + '/games.client.js', 'utf8')).replace('/*PLAYER*/', () => fs.readFileSync(__dirname + '/player.client.js', 'utf8')));
fs.writeFileSync(out + 'index.html', fs.readFileSync(__dirname + '/template.html', 'utf8').replace('/*MXTOTAL*/', MX.cards.length));
// The server accepts only these ids, so nobody can earn points or merit-list places for made-up topics.
const ids = { topics: D.TOP.map(t => t.id), videos: [...new Set(D.TOP.flatMap(t => t.v.map(v => v[1])).concat(Object.values(D.SECV).flat().map(v => v[1])))], maxims: MX.cards.map(c => c[0]) };
fs.writeFileSync(__dirname + '/../api/_ids.json', JSON.stringify(ids) + '\n');
const ver = require('crypto').createHash('sha256').update(fs.readFileSync(out + 'app.js')).update(fs.readFileSync(out + 'index.html')).digest('hex').slice(0, 12);
fs.writeFileSync(out + 'sw.js', fs.readFileSync(__dirname + '/sw.template.js', 'utf8').replace('/*VERSION*/', ver));
const pages = require('./pages.js')(D, MX, out);
console.log('built', D.TOP.length, 'topics,', MX.cards.length, 'maxims,', pages, 'public pages');
