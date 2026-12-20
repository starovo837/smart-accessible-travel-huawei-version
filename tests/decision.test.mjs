import test from 'node:test'
import assert from 'node:assert/strict'
import {swept,foldConflict,doorSlice,rank,confirmedValue,claims,project,measure} from '../src/app/decision.ts'

test('rotation detects a peak between two allowed endpoints, including wraparound',()=>{
 const peak=swept(70,112,45,60)
 assert.ok(peak.width>Math.max(project(70,112,45).width,project(70,112,60).width))
 assert.equal(peak.width,Math.hypot(70,112))
 assert.deepEqual(swept(70,112,345,360),swept(70,112,0,-15))
})
test('retain conflicting folding clauses and remove duplicate sentences',()=>{
 const evidence=claims('支持单手折叠。折叠前需拆卸电池。需要双手操作。需要双手操作。')
 assert.equal(evidence.length,3)
 assert.ok(foldConflict(evidence.map(x=>x.quote)))
 assert.equal(foldConflict(['不支持单手折叠']),false)
})
test('risk takes precedence over price and does not mutate the candidates',()=>{
 assert.deepEqual(rank([{risk:1,price:1},{risk:0,price:20},{risk:2,price:2}],'price').map(x=>x.price),[20,1,2])
})
test('confirmed dimensions only, never samples',()=>{
assert.strictEqual(confirmedValue({ sample: false, evidence: { widthCm: { confirmed: true } }, values: { widthCm: "70.5" } }, "widthCm"), 70.5);
assert.strictEqual(confirmedValue({ sample: true, evidence: { widthCm: { confirmed: true } }, values: { widthCm: "70.5" } }, "widthCm"), undefined);
assert.strictEqual(confirmedValue({ evidence: { widthCm: { confirmed: false } }, values: { widthCm: "70.5" } }, "widthCm"), undefined);
 assert.equal(confirmedValue({values:{widthCm:'82'}},'widthCm'),undefined)
})
test('a lower price cannot cancel a width conflict, zero clearance requires remeasurement',()=>{
 const rows=[{price:30,width:60},{price:20,width:90},{price:10,width:70},{price:5,width:80},{price:15}]
 assert.deepEqual(rank(rows,'price',70).map(r=>r.price),[30,10,15,5,20])
 assert.equal(rows[0].price,30)
})
test('nominal contact and measurement uncertainty are distinct',()=>{
 const r=measure(70,72,3,3,0)
 assert.equal(r.worst,-4)
 assert.equal(r.state,'check')
 assert.equal(measure(70,72,0,0,-5).left,-4)
 assert.equal(measure(70,72,0,0,5).right,-4)
 assert.equal(measure(70,72,0,0,5).state,'hit')
 assert.equal(measure(70,70,0,0,0).state,'check')
 assert.equal(measure(0,72,0,0,0),null)
})
test('swept turning footprint upper bounds all sampled angles',()=>{
 assert.equal(project(70,112,90).width,112)
 for(let angle=0;angle<=360;angle++){
  const p=project(70,112,angle)
  assert.ok(p.width<=p.turn+1e-8&&p.depth<=p.turn+1e-8)
 }
 assert.equal(project(NaN,112,0),null)
})
test('doorway slice differs from corridor footprint when turning or moving',()=>{
 assert.deepEqual(doorSlice(70,112,0,-5,0),{min:-40,max:30})
 assert.equal(doorSlice(70,112,0,0,60),null)
 assert.deepEqual(doorSlice(70,112,90,0,0),{min:-56,max:56})
 assert.ok(doorSlice(70,112,45,0,0).max<project(70,112,45).width/2)
})
test('one sentence can require multiple merchant questions',()=>{
 const hits=claims('轻便可登机。轻便可登机。')
 assert.equal(hits.length,2)
 assert.ok(hits.every(h=>h.quote==='轻便可登机'))
 assert.equal(claims('').length,0)
 assert.equal(claims('折叠尺寸75cm。宣传：单手快速折叠。')[0].quote,'宣传：单手快速折叠')
})
