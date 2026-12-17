import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { cachedJudge, canonicalPost, evaluateStage2Gate, fitsSource, verifyPost } from './selection.mjs';

const url = 'https://x.com/author/status/42';
assert.equal(canonicalPost('https://twitter.com/Author/status/42?s=1'), url);
const tweet = {id:'42', author:{screen_name:'Author'}, replying_to:'Guest', quote:{author:{screen_name:'Other'}}};
assert.equal(verifyPost(tweet,'author','42'), 'Author');
assert.throws(() => verifyPost(tweet,'Guest','42'));
assert.throws(() => verifyPost(tweet,'author','43'));
assert.throws(() => verifyPost({id:'42'},'author','42'));
const good = {lane:'engineering',is_ai_tech:.9,is_ad_or_pr:.1,is_thin:.1,utility:.9,actionable:.95,score:3.1};
const judge = d => evaluateStage2Gate({...good,...d},100,url);
assert.equal(judge({}).level, '立即采用');
assert.equal(judge({actionable:.1}).level, '值得观察');
for (const d of [{utility:.1},{is_thin:.8},{is_ad_or_pr:.9},{is_ai_tech:.1},{lane:'reject'}]) assert(!judge(d).pass);
for (const [site, min] of [[url,100],['https://example.org/x.com',300],['https://lobste.rs/s',100]]) {
  assert(!fitsSource(site,min-1));
  assert(fitsSource(site,min));
  assert(!fitsSource(site,95001));
  assert.equal(evaluateStage2Gate(good,min-1,site).pass,false);
  assert.equal(evaluateStage2Gate(good,min,site).pass,true);
}

const dir = fs.mkdtempSync(path.join(os.tmpdir(),'study-decisions-'));
try {
  const q = {lane:{type:'choice',criteria:{reject:'thin'}}};
  let calls = 0;
  const fake = async () => {calls++; return {answers:{lane:{choice:'reject'}}}};
  const {decide} = cachedJudge(dir,'m',fake);
  await Promise.all([decide('same',q),decide('same',q)]);
  await cachedJudge(dir,'m',fake).decide('same',q);
  assert.equal(calls,1);
  await decide('changed',q);
  await decide('same',{lane:{...q.lane,instructions:'revised'}});
  await cachedJudge(dir,'new-model',fake).decide('same',q);
  assert.equal(calls,4);
  await assert.rejects(cachedJudge(dir,'m',async()=>({answers:{}})).decide('retry',q));
  await decide('retry',q);
  assert.equal(calls,5);
  for (const name of fs.readdirSync(dir)) fs.utimesSync(path.join(dir,name),0,0);
  await cachedJudge(dir,'m',fake).decide('same',q);
  assert.equal(calls,6);
} finally {
  fs.rmSync(dir,{recursive:true,force:true});
}
console.log('PASS author and reply context, shared thresholds, learning value, decision cache and invalidation');

import {freshFirst} from './selection.mjs'
const ordered=[{date:'2026-12-16',score:4},{date:'2026-12-17',score:2.7},{date:'2026-12-17',score:3}]
assert.deepEqual(ordered.sort(freshFirst('2026-12-17')).map(x=>x.score),[3,2.7,4])
assert.deepEqual(ordered.map(({date,score})=>({date,stage1:{score}})).reverse().sort(freshFirst('2026-12-17')).map(x=>x.stage1.score),[3,2.7,4])
