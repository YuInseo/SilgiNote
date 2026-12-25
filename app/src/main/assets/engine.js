'use strict';
const Study = (() => {
  const areas = ['', '요구사항 확인','데이터 입출력 구현','통합 구현','서버프로그램 구현','인터페이스 구현','화면 설계',
    '애플리케이션 테스트 관리','SQL 응용','소프트웨어 개발 보안 구축','프로그래밍 언어 활용','응용 SW 기초 기술 활용','제품소프트웨어 패키징'];
  const tracks = {
    C:['구조체·트리 순회','포인터 연산','연산자·출력 서식','배열·문자열·반복','함수·재귀 호출'],
    Java:['상속·오버라이딩','생성자·접근 제어','문자열 비교·처리','배열·객체 참조','예외 처리·실행 순서'],
    Python:['리스트·문자열 슬라이싱','얕은 복사·깊은 복사','print의 end·sep','딕셔너리·자료 구조','함수·반복·연산']
  };
  const focusLangs=Object.keys(tracks);
  const languages=[...focusLangs,'C++'];
  const topics=focusLangs.flatMap(lang=>tracks[lang].map((_,i)=>lang+'-'+i));
  const drills={theory:'개념 섞어 풀기',written:'약술형 쓰기',math:'계산 집중 연습'};
  const all = areas.slice(1).map((_,i)=>i+1);
  const label = key => key === 'exam' ? '실전 모드' : key==='due' ? '오늘 복습' : key === 'wrong' ? '오답 복습' : key === 'saved' ? '북마크 복습' :
    key === 'all' ? '전 범위 연습' : drills[key] ? drills[key] :
    topics.includes(key) ? key.split('-')[0]+' · '+tracks[key.split('-')[0]][+key.split('-')[1]] :
    languages.includes(key) ? (key==='C'?'C언어':key) : areas[Number(key)];
  function shuffled(list) {
    const a = list.slice();
    for(let i=a.length-1;i>0;i--){
      const j = Math.floor(Math.random()*(i+1));
      [a[i],a[j]] = [a[j],a[i]];
    }
    return a;
  }
  function make(bank) {
    const byId = new Map(bank.map(q=>[q.id,q]));
    // Use local calendar days. A second attempt on the same day does not advance the spacing.
    function due(state, now=Date.now()){
      const day=t=>{const d=new Date(t);return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000;};
      const schedule=new Map(),intervals=[1,3,7,14];
      for(const result of state.history.slice().reverse()){
        const at=day(result.time);
        result.ids.forEach((id,i)=>{
          const last=schedule.get(id);
          if(!result.correct[i])schedule.set(id,{at,step:-1});
          else if(last && (last.step<0 || last.at<at))schedule.set(id,{at,step:last.step+1});
        });
      }
      return [...schedule].filter(([id,v])=>!state.wrong.includes(id) && v.step>=0 &&
        v.step<intervals.length && v.at+intervals[v.step]<=day(now)).map(([id])=>id);
    }
    function select(key, count, seen, wrong=[]) {
      if(['wrong','saved','due'].includes(key)) return shuffled(wrong).slice(0,count);
      if(topics.includes(key)){
        const [name,index]=key.split('-');
        const items=bank.filter(q=>q.lang===name && q.track===+index);
        const families=new Map();
        for(const q of shuffled(items)){
          if(!families.has(q.family))families.set(q.family,[]);
          families.get(q.family).push(q);
        }
        const selected=[];
        for(const bucket of families.values())bucket.sort((a,b)=>(seen[a.id]||0)-(seen[b.id]||0));
        while(selected.length<count){
          const round=shuffled([...families.values()].filter(b=>b.length));
          if(!round.length)throw Error('문제 수가 부족합니다.');
          round.sort((a,b)=>(seen[a[0].id]||0)-(seen[b[0].id]||0));
          for(const bucket of round)if(selected.length<count)selected.push(bucket.shift().id);
        }
        return selected;
      }
      const exam = key === 'exam';
      const essayArea = exam ? shuffled([1,2,3,4,5,6,7,9,12])[0] : 0;
      const language = languages.includes(key);
      const drill=!!drills[key];
      const scope = exam || drill || key==='all' ? all : language ? [10] : [Number(key)];
      let slots = [];
      if(exam) slots = [...all,10,10,10,10,10,10,8,8];
      else while(slots.length<count) slots.push(...shuffled(scope));
      const buckets = new Map();
      for(const q of bank) {
        if(!scope.includes(q.area) || (language && q.lang!==key) || (q.lang==='C++' && key!=='C++')) continue;
        if(key==='written' && !q.keys)continue;
        if(key==='math' && q.topic!=='계산 연습')continue;
        if(key==='theory' && !q.id.startsWith('t') && !q.keys)continue;
        if(!buckets.has(q.family)) buckets.set(q.family,{area:q.area,lang:q.lang,used:0,items:[]});
        const b = buckets.get(q.family);
        b.items.push(q);
        b.used += seen[q.id]||0;
      }
      const pool = shuffled([...buckets.values()]).sort((a,b)=>a.used-b.used);
      if(drill)return shuffled(pool.slice(0,count)).map(b=>shuffled(b.items).sort((a,c)=>(seen[a.id]||0)-(seen[c.id]||0))[0].id);
      const bucketsFor11 = pool.filter(b=>b.area===11).length;
      let langs = [];
      return shuffled(slots.slice(0,count).map(area=>{
        if(area===10 && !language && !langs.length) langs=shuffled(focusLangs);
        const lang = area===10 && !language ? langs.pop() : null;
        const forceEssay = exam && area===essayArea && pool.some(b=>b.area===area && b.items[0].keys);
        const forceCalc = exam && area===11 && pool.filter(b=>b.area===11).length===bucketsFor11;
        const i = pool.findIndex(b=>b.area===area && (!lang || b.lang===lang) &&
          (!forceEssay || b.items[0].keys) && (!forceCalc || b.items[0].topic==='계산 연습'));
        if(i<0) throw Error('문제 수가 부족합니다.');
        const [family] = pool.splice(i,1);
        return shuffled(family.items).sort((a,b)=>(seen[a.id]||0)-(seen[b.id]||0))[0].id;
      }));
    }
    function begin(key,count,state,now=Date.now()) {
      const ids = select(key,count,state.seen,key==='due'?due(state,now):key==='saved'?state.saved:state.wrong);
      if(!ids.length)throw Error('복습할 문제가 없습니다.');
      for(const id of ids) state.seen[id]=(state.seen[id]||0)+1;
      return state.active = {key,ids,at:0,start:now,end:key==='exam'?now+9000000:0,
        input:ids.map(()=>''),notes:ids.map(()=>''),checked:ids.map(()=>false),marks:ids.map(()=>false)};
    }
    function finish(state,now=Date.now()) {
      const s = state.active;
      const correct=s.ids.map((id,i)=>matches(byId.get(id),s.input[i]));
      const result={key:s.key,ids:s.ids,input:s.input,notes:s.notes,correct,time:s.end?Math.min(s.end,now):now,
        expired:!!s.end && now>=s.end, score:Math.round(100*correct.filter(Boolean).length/s.ids.length)};
      const missed = new Set(state.wrong);
      result.ids.forEach((id,i)=>correct[i]?missed.delete(id):missed.add(id));
      state.wrong=[...missed];
      state.history.unshift(result);
      state.history.length=Math.min(state.history.length,100);
      state.active=null;
      return result;
    }
    function clean(raw) {
      if(!raw) return {version:1,active:null,seen:{},wrong:[],saved:[],history:[],light:false,big:false,goal:10};
      const x=JSON.parse(raw);
      const assert = ok=>{if(!ok)throw Error('유효하지 않은 학습 파일');};
      assert(x.version===1 && Array.isArray(x.wrong) && x.wrong.every(id=>byId.has(id)) &&
        Array.isArray(x.history) && x.history.length<=100 && x.seen && typeof x.seen==='object');
      const seen={};
      for(const [id,n] of Object.entries(x.seen)) {
        assert(byId.has(id)&&Number.isSafeInteger(n)&&n>=0);
        seen[id]=n;
      }
      function read(s,active) {
        assert(['exam','wrong','saved','due','all',...Object.keys(drills),...languages,...topics,...all.map(String)].includes(s.key));
        assert(Array.isArray(s.ids) && s.ids.length>0 && s.ids.length<=20 && s.ids.every(id=>byId.has(id)));
        const len=s.ids.length;
        assert(new Set(s.ids).size===len && Array.isArray(s.input) && s.input.length===len &&
          s.input.every(v=>typeof v==='string' && v.length<=128));
        assert(Array.isArray(s.notes)&&s.notes.length===len&&s.notes.every(v=>typeof v==='string'&&v.length<=350));
        const base={key:s.key,ids:s.ids,input:s.input,notes:s.notes};
        const bools=a=>Array.isArray(a)&&a.length===len&&a.every(v=>typeof v==='boolean');
        if(active){
          assert(Number.isInteger(s.at)&&s.at>=0&&s.at<len&&Number.isSafeInteger(s.start)&&
            s.end===(s.key==='exam'?s.start+9000000:0)&&bools(s.marks)&&bools(s.checked));
          return {...base,at:s.at,start:s.start,end:s.end,marks:s.marks,checked:s.checked};
        }
        assert(Number.isSafeInteger(s.time)&&bools(s.correct));
        return {...base,time:s.time,correct:s.correct,expired:!!s.expired,score:Math.round(100*s.correct.filter(Boolean).length/len)};
      }
      assert(Array.isArray(x.saved) && x.saved.every(id=>byId.has(id)));
      return {version:1,active:x.active?read(x.active,true):null,seen,wrong:[...new Set(x.wrong)],history:x.history.map(s=>read(s,false)),
        saved:[...new Set(x.saved)],light:!!x.light,big:!!x.big,goal:[5,10,20,30,50].includes(x.goal)?x.goal:10};
    }
    return {byId,select,begin,finish,clean,due};
  }
  function matches(q,answer) {
    if(q.keys) {
      const norm=t=>t.toLowerCase().replace(/\s/g,'');
      return q.keys.every(group=>group.some(k=>norm(answer).includes(norm(k))));
    }
    const norm=t=>q.area===10 ? t.trim().replace(/\s+/g,' ') :
      q.area===8 ? t.trim().toUpperCase().replace(/\s+/g,' ').replace(/(\d)\.0+(?= |$)/g,'$1') :
      q.topic==='계산 연습' ? t.trim().replace(/\s+/g,' ') :
      t.trim().normalize('NFC').toLowerCase().replace(/[\s-]+/g,'');
    return q.a.some(value=>norm(value)===norm(answer));
  }
  return {areas,languages,focusLangs,tracks,topics,all,label,make,matches};
})();
if(typeof module!=='undefined') module.exports=Study;
