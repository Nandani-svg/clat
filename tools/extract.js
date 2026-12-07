// Pulls TOP and SECV out of the board page and writes them to data.json for checking/rebuilding.
const fs = require('fs');
const s = fs.readFileSync(process.argv[2], 'utf8');
const a = s.indexOf('const SEC='), b = s.indexOf('const ys=');
const code = s.slice(a, b) + ';module.exports={SEC,TOP,SECV};';
fs.writeFileSync(__dirname + '/_d.js', code);
const { SEC, TOP, SECV } = require('./_d.js');
fs.writeFileSync(__dirname + '/data.json', JSON.stringify({ SEC, TOP, SECV }, null, 1));
const ids = new Set([...TOP.flatMap(t => t.v.map(v => v[1])), ...Object.values(SECV).flat().map(v => v[1])]);
console.log('topics', TOP.length, 'unique videos', ids.size);
console.log([...ids].join(','));
