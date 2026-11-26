import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewWithStress} from '../extension/core/stress-test.js';
test('stress test: shows link dependence without replacing actual verdict',()=>{
 const r=reviewWithStress({useModel:false,text:'Read the update.',links:[{href:'https://different.test',text:'https://original.test'}]});
 assert.equal(r.title,'Suspicious email');assert.equal(r.stressTest[1].result,'No warning found');
 assert.ok(r.stressTest[1].removedFindings.includes('link-mismatch'));
});
test('stress test: secret request survives loss of sender and links',()=>{
 const r=reviewWithStress({useModel:false,text:'Send your OTP.',sender:'desk@example.test'});
 assert.ok(r.stressTest.every(x=>x.result==='Suspicious email'));
});
test('stress test: does not mutate the provided evidence',()=>{
 const input={text:'Visit https://different.test',links:[{href:'https://different.test',text:'https://original.test'}],sender:'hello@example.test'};
 const before=JSON.stringify(input);reviewWithStress(input);assert.equal(JSON.stringify(input),before);
});
test('stress test: removes URLs in subject as well as body',()=>{
 const r=reviewWithStress({useModel:false,subject:'https://bit.ly/check',text:'Notice'});
 assert.equal(r.stressTest[1].result,'No warning found');
});
