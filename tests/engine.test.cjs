const assert = require("node:assert/strict");
const test = require("node:test");
const fs=require("node:fs");
const Study=require("../app/src/main/assets/engine.js");
const bank=JSON.parse(fs.readFileSync("app/src/main/assets/bank.js","utf8").trim().slice(11,-1));
const {begin,finish,clean,select,byId}=Study.make(bank);
const get=id=>byId.get(id);
const all=[...Study.all].sort((a,b)=>a-b);
const unique=arr=>[...new Set(arr)];
test("One practical exam, twelve areas",()=>{
  assert.deepEqual(all,Array.from({length:12},(_,i)=>i+1));
  assert.equal(bank.length,byId.size);
  for(const q of bank){
    assert.ok(q.prompt && q.why && q.a.length && all.includes(q.area),q.id);
    assert.ok(!Study.matches(q,''),q.id);
    for(const a of q.a)assert.ok(Study.matches(q,a),q.id+' '+a);
  }
});
test("All sizes, areas and languages, no variants of one template in a set",()=>{
  for (const key of [...all.map(String),...Study.languages,'all']){
    let batches=new Set();
    for(let j=0;j<15;j++){
      const n=[5,10,20][j%3],ids=select(key,n,{});
      assert.equal(unique(ids.map(id=>get(id).family)).length,n);
      assert.equal(ids.length,n);
      if(+key)assert.ok(ids.every(id=>get(id).area===+key));
      if(Study.languages.includes(key))assert.ok(ids.every(id=>get(id).lang===key));
      batches.add(ids.join());
    }
    assert.ok(batches.size>12);
  }
});
test("Exam has 12 areas, code, calculation, SQL and short answers, fixed deadline",()=>{
  const state=clean();
  for(let j=0;j<50;j++){
    const s=begin("exam",20,state,10000);
    const qs=s.ids.map(get);
    assert.equal(qs.length,20);
    assert.equal(unique(qs.map(q=>q.family)).length,20);
    assert.equal(unique(qs.map(q=>q.area)).length,12);
    assert.ok(qs.some(q=>q.keys));
    assert.ok(qs.some(q=>q.topic==='계산 연습'));
    assert.equal(qs.filter(q=>q.area===8).length,3);
    const code=qs.filter(q=>q.area===10);
    assert.equal(code.length,7);
    assert.ok(Study.focusLangs.every(lang=>code.filter(q=>q.lang===lang).length>=2));
    assert.ok(code.every(q=>q.lang!=='C++'));
    assert.equal(s.end,9010000);
    s.input=qs.map((q,i)=>i<12?q.a[0]:'');
    let r=finish(state,s.end+1);
    assert.equal(r.score,60);assert.ok(r.expired);assert.equal(r.time,9010000);
  }
  assert.deepEqual(clean(JSON.stringify(state)),state);
});
test("The five focus areas of each language support every size",()=>{
  assert.equal(Study.topics.length,15);
  for(const key of Study.topics){
    const [lang,idx]=key.split('-');
    for(const count of [5,10,20]){
      const state=clean();
      const ids=begin(key,count,state).ids;
      assert.equal(new Set(ids).size,count);
      assert.ok(ids.every(id=>get(id).lang===lang&&get(id).track===+idx));
      assert.deepEqual(clean(JSON.stringify(state)),state);
    }
  }
});
test("Resume input, notes and flags. Retry removes mistakes. Reject malformed backups",()=>{
  const first=clean();
  const s=begin('C',5,first);
  first.saved=[s.ids[1]];s.at=2;s.input[2]=get(s.ids[2]).a[0];
  s.notes[2]='x=2';s.marks[2]=true;s.checked[2]=true;
  const state=clean(JSON.stringify(first));assert.deepEqual(state,first);
  assert.equal(finish(state).score,20);assert.equal(state.wrong.length,4);
  const retry=begin('wrong',20,state);
  retry.input=retry.ids.map(id=>get(id).a[0]);
  assert.equal(finish(state).score,100);assert.equal(state.wrong.length,0);
  assert.deepEqual(begin('saved',5,state).ids,state.saved);
  state.active.ids[0]='fake';
  assert.throws(()=>clean(JSON.stringify(state)));
});
test("Spacing, case, repeat avoidance and score history",()=>{
  assert.ok(!Study.matches(get("s6"),"tpo"));
  assert.ok(Study.matches(get("s17")," having  "));
  assert.ok(Study.matches(get("s3"),"  3   6  5  "));
  assert.ok(!Study.matches(get("s3"),"365"));
  const state=clean(),groups=[];
  for(let j=0;j<110;j++){
    const s=begin("1",10,state);
    if(j<3)groups.push(...s.ids);
    finish(state);
  }
  assert.equal(unique(groups).length,30);
  assert.equal(state.history.length,100);
});

test('Review dates follow local calendar days and a repeat mistake restarts the cycle',()=>{
  const engine=Study.make(bank),state=clean();
  const at=n=>new Date(2026,6,n,18,0).getTime();
  const wrong=begin('1',5,state,at(1));finish(state,at(1));
  const retry=begin('wrong',5,state,at(1));
  retry.input=retry.ids.map(id=>get(id).a[0]);
  finish(state,at(1));
  assert.equal(engine.due(state,at(1)).length,0);
  assert.equal(engine.due(state,at(2)).length,5);
  const next=begin('due',5,state,at(2));
  next.input=next.ids.map((id,i)=>i?get(id).a[0]:'');
  finish(state,at(2));
  assert.deepEqual(state.wrong,[next.ids[0]]);
  assert.equal(engine.due(state,at(4)).length,0);
  assert.equal(engine.due(state,at(5)).length,4);
});
test('Focused written, theory and calculation sessions are complete with distinct families',()=>{
 for(const key of ['written','theory','math']){
   for(const count of [5,10,20]){
     const s=begin(key,count,clean());
     const items=s.ids.map(get);
     assert.equal(unique(items.map(q=>q.family)).length,count);
     if(key==='math')assert.ok(items.every(q=>q.topic==='계산 연습'));
     if(key==='written')assert.ok(items.every(q=>q.keys));
     if(key==='theory')assert.ok(items.every(q=>q.id.startsWith('t')||q.keys));
   }
 }
});
