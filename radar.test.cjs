const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)];
const context = vm.createContext({});
vm.runInContext(scripts[0][1], context);
const { parseGRS, selectRows, stats, demoBytes } = context;
const start = [254, 0xf1, 26, 23, 58];
const first = [0, 0, 50, 42, 255];
const second = [0, 2, 60, 255, 127];
const close = [255, 0x01, 26, 0, 0];
const parse = (...records) => parseGRS(Uint8Array.from(records.flat()));
const file = parse(start, first, second, close, [26,26,26,26,26,26,26]);
const defaults = {speed:'v1',limit:50};

test('Scripts compile and the reset control does not mask form.reset()', () => {
  new vm.Script(scripts[1][1]);
  assert.doesNotMatch(html, /(?:name|id)="reset"/);
});

test('Midnight, high day bit, direction flag, missing V2 and EOF padding', () => {
  assert.equal(file.rows.length,2);
  assert.equal(file.marks.length,2);
  assert.equal(file.padding,7);
  assert.equal(file.rows[0].day,'2026-01-15');
  assert.equal(file.rows[1].day,'2026-01-16');
  assert.equal(file.rows[1].time,'00:00');
  assert.equal(file.rows[1].t,file.marks[1].t);
  assert.equal(file.rows[0].dir,'+');
  assert.equal(file.rows[1].dir,'-');
  assert.equal(file.rows[1].v2,null);
  assert.equal(file.rows[1].delta,null);
});

test('Handles repeated timestamps, offsets above 255 and unclosed final blocks', () => {
  const d=parse(start,first,first,close,close,[1,1,77,65,255]);
  assert.equal(d.blocks.length,2);
  assert.equal(d.rows.length,3);
  assert.equal(d.rows[2].time,'04:17');
  assert.equal(d.rows[2].i,25);
});

test('Reset time is estimated from the end and can be filtered out', () => {
  const d=parse([254,17,0,0,0],first,second,close);
  assert.equal(d.estimated,2);
  assert.equal(d.rows[0].time,'23:58');
  assert.equal(selectRows(d,{...defaults,exact:true}).length,0);
  assert.equal(parse(start,[1,0,55,50,255],close).uncertain,1);
});

test('Filters include boundaries, wrap across midnight and omit missing V2', () => {
  const count = opts => selectRows(file,{...defaults,...opts}).length;
  assert.equal(count({over:true}),1);
  assert.equal(count({dir:'-',speed:'v2'}),0);
  assert.equal(count({speed:'v2'}),1);
  assert.equal(count({min:'50',max:'50'}),1);
  assert.equal(count({from:'2026-01-16',to:'2026-01-16'}),1);
  assert.equal(count({start:'22:00',stop:'06:00'}),2);
  assert.equal(count({start:'00:00',stop:'00:00'}),1);
  assert.equal(count({day:'3'}),1);
});

test('Strict limit, median, nearest rank V85 and paired reduction', () => {
  const s=stats(file.rows,'v1',50);
  assert.equal(s.over,1);
  assert.equal(s.median,55);
  assert.equal(s.mean,55);
  assert.equal(s.reduction,8);
  assert.equal(s.pairs,1);
  assert.equal(stats(Array.from({length:20},(_,i)=>({v1:i+1,delta:null})),'v1',50).v85,17);
  assert.equal(stats([],'v1',50).mean,null);
});

test('Rejects unsupported, empty and damaged records', () => {
  for (const records of [[],[first],[start],[start,first,[0,1]],[start,[0,0,10,5,111]],
     [[254,0xf0,26,12,0],first],[start,second,first],[[254,17,0,0,0],first]]) {
    assert.throws(()=>parse(...records));
  }
});

test('Demo uses the same wire format', () => {
  const d=parseGRS(demoBytes());
  assert.equal(d.blocks.length,7);
  assert.equal(d.rows.length,selectRows(d,defaults).length);
  assert.equal(d.uncertain,0);
});
