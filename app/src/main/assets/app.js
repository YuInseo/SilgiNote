'use strict';
const $=s=>document.querySelector(s), app=$('#app'), nav=$('nav'), dialog=$('dialog');
const {all,areas,label,languages,matches}=Study, core=Study.make(BANK), get=id=>core.byId.get(id);
const paths={
  home:'M3 10 12 3 21 10V21H15V14H9V21H3Z',
  notes:'M6 3H19A2 2 0 0 1 21 5V21H6A3 3 0 0 1 3 18V6A3 3 0 0 1 6 3ZM3 18Q3 15 6 15H21M8 7H16M8 11H13',
  stats:'M4 20V12M11 20V5M18 20V9M2 20H22',
  settings:'M3 7H7M11 7H21M3 17H13M17 17H21M11 7a2 2 0 1 1-4 0a2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0a2 2 0 1 1 4 0',
  close:'M5 5L19 19M5 19L19 5', next:'M9 5L16 12L9 19', back:'M15 5L8 12L15 19',
  arrow:'M4 12H20M14 6L20 12L14 18', check:'M4 12L10 18L20 6',
  mark:'M5 4Q5 3 7 3H17Q19 3 19 5V21L12 16L5 21Z',
  flag:'M5 21V4Q8 2 13 4T21 4V14Q17 16 13 14T5 14',
  time:'M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0M12 7V12L16 14',
  help:'M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0M9 9a3 3 0 1 1 5 2L12 13V14M12 17V17.1',
  grid:'M4 4H10V10H4ZM14 4H20V10H14ZM4 14H10V20H4ZM14 14H20V20H14Z',
  book:'M3 5Q8 3 12 6Q16 3 21 5V20Q16 18 12 21Q8 18 3 20ZM12 6V21'
};
function icon(n,size=22,fill=false) {
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round" fill="${fill?'currentColor':'none'}"><path d="${paths[n]}"/></svg>`;
}
const art=`<svg viewBox="0 0 140 160" aria-hidden="true">
 <g transform="rotate(12 70 80)"><rect x="32" y="30" width="82" height="105" rx="10" fill="#205f5b"/>
 <rect x="28" y="25" width="81" height="105" rx="10" fill="#fafff5" stroke="#173e41" stroke-width="2.5"/>
 <rect x="49" y="19" width="39" height="14" rx="5" fill="#ffd17c" stroke="#173e41" stroke-width="2.5"/>
 <path d="M42 53l4 4 7-9m-11 25 4 4 7-9m-11 25 4 4 7-9" fill="none" stroke="#138171" stroke-width="3.5" stroke-linecap="round"/>
 <path d="M62 53h32M62 73h25M62 93h30M42 113h32" stroke="#9abbb7" stroke-width="4" stroke-linecap="round"/></g>
 <g fill="#ffdb88" stroke="#173e41" stroke-width="2.5"><circle cx="96" cy="111" r="28"/><path d="M96 94V111L108 118" stroke-width="3.8" stroke-linecap="round"/><path d="M95 83v5m0 46v5m-27-28h5m46 0h5"/></g>
 <path d="M14 32v14m-7-7h14M125 53v10m-5-5h10" stroke="#24534d" stroke-linecap="round" stroke-width="2.5"/></svg>`;
const esc=t=>String(t??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const btn=(act,txt,cls='',attr='')=>`<button class="${cls}" data-do="${act}" ${attr}>${txt}</button>`;
const ib=(act,name,title,on,cls='')=>btn(act,icon(name,22,!!on),'icon '+cls+(on?' good':''),`aria-label="${title}"`+(on===undefined?'':` aria-pressed="${on}"`));
const arrow=icon('next',17);
const meter=f=>`<div class="meter"><i style="width:${Math.min(100,100*f)}%"></i></div>`;
const row=(act,title,desc='',suffix=arrow)=>btn(act,`<span>${title}${desc?`<small>${desc}</small>`:''}</span>${suffix}`,'line');
const native=window.Silgi;
const tabs={home:'학습',notes:'복습',stats:'기록',settings:'설정'};
let state, page='home', pane='wrong', shown=20, resultIndex=0, config={}, restore, timer, lastFocus;
try {state=core.clean(native?native.read():localStorage.getItem('silgi'));} catch(e) {state=core.clean();toast('저장한 기록을 읽지 못했어요. 백업을 확인해 주세요.');}
function toast(msg){
  clearTimeout(timer);$('#toast').textContent=msg;
  timer=setTimeout(()=>$('#toast').textContent='',2600);
}
function save(){
  try {
    const json=JSON.stringify(state);
    if(native) {if(!native.write(json))throw Error();}
    else localStorage.setItem('silgi',json);
  } catch(e) {toast('저장하지 못했어요. 기기 저장 공간을 확인해 주세요.');}
}
function theme(){
  document.documentElement.className=(state.light?'light ':'')+(state.big?'big':'');
  if(native)native.appearance(state.light);
}
function sheet(title,body){
  if(!dialog.open)lastFocus=document.activeElement;
  dialog.innerHTML=`<div class="bar"><h2 id="sheetTitle">${title}</h2>${ib('close','close','닫기')}</div>${body}`;
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
}
function hide(){if(dialog.open){dialog.close();if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true});}}
function render(target=page,keep=false){
  const y=keep?scrollY:0;
  hide();page=target;theme();
  const tab=!!tabs[page];
  app.className=tab?'tabbed':'';
  nav.innerHTML=tab?Object.keys(tabs).map(t=>btn('tab:'+t,icon(t)+tabs[t],'',page===t?'aria-current="page"':'')).join(''):'';
  app.innerHTML=({home,notes,stats,settings,quiz,results})[page]();
  scrollTo(0,y);
  updateClock();
}
function title(text,desc=''){
  return `<div class="bar"><h1>${text}</h1>${ib('guide','help','학습 안내')}</div>${desc?`<p class="intro">${desc}</p>`:''}`;
}
function todayCount(){
  const today=new Date().toDateString();
  return state.history.reduce((n,s)=>n+(new Date(s.time).toDateString()===today?s.ids.length:0),0);
}
function updatesUI(){
 if(!native)return '';
 const v=native.ready();
 if(page==='home')return v?btn('install','새 버전 '+esc(v)+' 설치하기 '+arrow,'soft good'):'';
 const checking=native.checking();
 return `<h2 class="section">앱 업데이트</h2><div class="card">
   <div class="between"><b>실기노트 ${esc(native.version())}</b>${v?'<b class="good">새 버전 '+esc(v)+'</b>':''}</div>
   ${row('automatic','자동 업데이트','',native.automatic()?'켜짐':'꺼짐')}
   <p class="gap">앱을 열 때 새 버전을 확인합니다. 백그라운드에서는 비과금 네트워크에서 주기적으로 확인합니다. 새 APK는 자동으로 내려받고 설치 직전에 승인을 받습니다.</p>
   ${v?btn('install','업데이트 설치','primary mt'):''}
   ${btn('checkUpdate',checking?'확인 중…':'지금 업데이트 확인','soft mt',checking?'disabled':'')}</div>`;
}
window.updateStatus=()=>{
 const box=$('#updates');
 if(box)box.innerHTML=updatesUI();
};
function home(){
  const s=state.active,today=todayCount();
  return `<div class="bar"><div class="row brand"><span class="good">${icon('notes',25)}</span>실기노트</div>
   <div class="row"><span class="small">오늘 <b class="good">${today}</b> / ${state.goal}문제</span>
   <div class="tools">${ib('guide','help','학습 안내')}</div></div></div>
   <div id="updates">${updatesUI()}</div>
   ${s?btn('resume',`<div class="grow"><strong class="good">이어서 풀기</strong>
      <h3 class="gap">${label(s.key)} · ${s.at+1} / ${s.ids.length}</h3>
      ${s.end?'<span class="clock"></span>':''}<div class="gap">${meter(s.input.filter(v=>v.trim()).length/s.ids.length)}</div></div>${arrow}`,'card between'):''}
   ${btn('exam',`<small style="color:inherit;font-weight:650">정보처리기사 실기</small><h1>정보처리 실무</h1>
      <p>20문제 · 150분 · 60점 이상 합격</p><span class="cta">실전 모드 ${icon('arrow',17)}</span>${art}`,'hero')}
   <div class="between section"><h2>언어별 핵심 유형</h2>${btn('config:10','혼합 연습 '+icon('arrow',16),'text')}</div>
   <div class="language-list">${Study.focusLangs.map((lang,i)=>btn('config:'+lang,`<span><strong>${label(lang)}</strong>${icon('next',16)}</span><small>${['구조체·포인터','상속·생성자','슬라이싱·복사'][i]}</small>`,'language lang'+i)).join('')}</div>
   <div class="mt card practice">
   ${row('config:8','SQL 연습','조회 결과 · 조인 · 빈칸 채우기')}
   ${row('mix','개념과 계산','이론 단답형 · 약술 · 계산 문제')}
   ${row('config:all','전체 섞기','시간 제한 없이 전 범위 연습')}
   </div>
   <div class="foot">창작 문제 ${BANK.length.toLocaleString('ko-KR')}개 · 변형 포함 · 기기 자동 저장</div>`;
}
function opts(action,list,current,format=x=>x,cls=''){
  return `<div class="options">${list.map(x=>btn(action+':'+x,format(x),cls,`aria-pressed="${x===current}"`)).join('')}</div>`;
}
function setup(key){
  if(key)config={key,choice:key,lang:key,count:10};
  const sel=config.choice;
  const limit=sel==='due'?core.due(state).length:['wrong','saved'].includes(sel)?state[sel].length:20;
  const sizes=[...new Set([5,10,20].map(n=>Math.min(n,limit)))];
  config.count=Math.min(config.count,limit);
  const lang=config.lang;
  const trackOptions=Study.tracks[lang]?`<p>핵심 유형</p><div class="tracklist">${[lang,...Study.tracks[lang].map((_,i)=>lang+'-'+i)].map((id,i)=>
    btn('track:'+id,`<span>${i?Study.tracks[lang][i-1]:'다섯 유형 섞기'}</span>${id===sel?icon('check',20):'<small>'+BANK.filter(q=>q.lang===lang && (!i || q.track===i-1)).length+'개</small>'}`,'track',`aria-pressed="${id===sel}"`)).join('')}</div>`:'';
  sheet(label(config.key),(config.key==='10'?'<p>연습할 언어</p>'+opts('language',['10',...Study.focusLangs],lang,x=>x==='10'?'혼합':label(x)):'')+
    trackOptions+
    '<p>문제 수</p>'+opts('count',sizes,config.count,n=>n+'문제','number')+
    '<p class="tip">시간 제한 없이 풀고 해설을 바로 확인하세요.</p>'+
    btn('start','연습 시작하기','primary mt launch'));
}
function mix(){
  sheet('개념과 계산',row('config:theory','개념 섞어 풀기','단답형과 약술형')+
    row('config:math','계산 집중 연습','스케줄링, IP 주소, 페이지 교체 등')+
    row('config:written','약술형 쓰기','예시 답안과 비교하고 직접 채점')+
    '<details><summary>주제 직접 고르기</summary>'+
    all.filter(a=>![8,10].includes(a)).map(a=>row('config:'+a,areas[a])).join('')+'</details>');
}
function exam(){
  config={key:'exam',choice:'exam',count:20};
  sheet('실전 모드',`<h3>전 범위 20문제 · 2시간 30분</h3>
    <p class="gap">C·Java·Python 코드 7문제, SQL 3문제, 개념·계산·약술 10문제를 출제합니다. 앱의 연습 기준은 문항당 5점, 60점 이상입니다.</p>
    <p class="gap">해설은 제출 후에 볼 수 있습니다. 앱을 닫아도 시간이 흐르며 시간이 끝나면 저장된 답으로 자동 채점합니다.</p>${btn('start','실전 시작하기','primary mt')}`);
}
function start(force=false){
  if(!force&&state.active)return sheet('진행 중인 풀이가 있어요',
    '<p>새로 시작하면 현재 답안과 메모가 사라져요. 제출한 기록은 보관됩니다.</p>'+btn('resume','이어서 풀기','primary mt')+btn('replace','진행 중인 풀이 삭제 후 시작','soft bad gap'));
  core.begin(config.choice,config.count,state);save();render('quiz');
}
function guide(){
 sheet('공부 순서',`<h3 class="good">01　약점부터 찾기</h3><p class="gap">전체 섞기 20문제로 시작하세요. 기록에서 정답률이 낮은 영역을 누르면 바로 연습할 수 있어요.</p>
 <h3 class="mt good">02　코드·SQL·계산 집중</h3><p class="gap">풀이 메모에 포인터가 가리키는 칸, 재귀 호출 순서, SQL 조건에 남은 행을 적어 보세요. 운영체제는 대기 시간, 네트워크는 서브넷의 첫 주소와 끝 주소를 구해 보세요.</p>
 <h3 class="mt good">03　헷갈린 문제 다시 풀기</h3><p class="gap">답이 맞아도 헷갈리면 북마크하세요. 복습에서 정답을 가린 채 다시 풀 수 있어요. 틀린 문제는 맞힐 때까지 오답노트에 남아요.</p>
 <h3 class="mt good">04　실전처럼 마무리</h3><p class="gap">모르는 문항은 표시하고 넘긴 뒤 답안표에서 다시 확인하세요. 약술형은 핵심어로 임시 채점하므로 제출 후 예시와 비교해 주세요.</p>
 <p class="mt">정보처리 실무 필답형 연습용 창작 문제입니다. 문항 구성과 채점 방식은 앱 자체 기준입니다.</p>${btn('config:all','전체 섞어 풀기','primary mt')}`);
}

function codeHTML(code){
 const token=/("[^"\n]*"|'[^'\n]*'|\b(?:if|else|finally|try|return|void|public|int|auto|struct|class|private|new|static|switch|case|break|continue|while|for|from|def|import|lambda|print|printf|SELECT|WHERE|GROUP|ORDER|BY|HAVING|FROM|JOIN|AS|UNION|NULL|COUNT|SUM|AND|OR|DISTINCT|AVG|LEFT|ON|NOT|IN)\b|\b\d+\b)/g;
 return code.split(token).map((s,i)=>i%2?(/^\d/.test(s)?'<em>'+s+'</em>':/^["']/.test(s)?'<i>'+esc(s)+'</i>':'<b>'+s+'</b>'):esc(s)).join('');
}
function problem(q){
 const table=(q.tables||[]).map(([name,cols,rows])=>`<table><caption>${esc(name)}</caption><thead><tr>${cols.map(v=>'<th>'+esc(v)+'</th>').join('')}</tr></thead>
  <tbody>${rows.map(r=>`<tr>${r.map(v=>'<td>'+esc(v)+'</td>').join('')}</tr>`).join('')}</tbody></table>`).join('');
 return `<h2 class="qtitle">${esc(q.prompt)}</h2>${table}${q.code?`<pre><code>${codeHTML(q.code)}</code></pre>`:''}`;
}
const bookmark=id=>ib('save:'+id,'mark','북마크',state.saved.includes(id));
const subject=q=>q.lang||areas[q.area];
function drill(q){
 const key=q.track!==undefined?q.lang+'-'+q.track:q.keys?'written':q.topic==='계산 연습'?'math':q.lang==='C++'?'C++':String(q.area);
 return btn('config:'+key,label(key)+' 더 풀기','soft fill mt');
}
function feedback(q,ok){
 return `<div class="answer card"><div class="between"><strong class="${ok!==false?'good':'bad'}">${ok===undefined?'해설':(q.keys?'약술 · ':'')+(ok?'정답':'오답')}</strong><small>${q.keys?'예시 답안':esc(q.topic||'모범 답안')}</small></div>
 <strong class="model">${esc(q.a[0])}</strong>${q.a.length>1?`<p>인정 답안　${esc(q.a.slice(1).join(' / '))}</p>`:''}
 <p>${esc(q.why)}</p>${q.keys?'<p>핵심어만 비교했어요. 뜻과 순서는 직접 확인해 주세요.</p>':''}</div>`;
}
function quiz(){
 const s=state.active,i=s.at,q=get(s.ids[i]),checked=!s.end&&s.checked[i],last=i===s.ids.length-1;
 return `<div class="bar">${ib('exit','back','저장하고 홈으로',undefined,'back')}
  <div class="grow">${s.end?'<div class="clock"></div>':`<b>${i+1} / ${s.ids.length}</b> <small>· 연습</small>`}</div>
  ${btn('grid',icon('grid',17)+' 답안표','text')}${btn('submit','제출','text')}</div>
  ${meter((i+1)/s.ids.length)}
  <div class="between qhead"><span class="pill">${s.end?(i+1)+' / '+s.ids.length+'　':''}${subject(q)}${q.keys?' · 약술':''}</span>
  <div class="row">${ib('flag','flag','검토 표시',s.marks[i])}${bookmark(q.id)}</div></div>
  ${problem(q)}
  <details ${s.notes[i]?'open':''}><summary>풀이 메모${s.notes[i]?' · 저장됨':''}</summary><textarea maxlength="350" id="memo" aria-label="풀이 메모" placeholder="변수의 값이나 계산 과정을 적어 보세요.">${esc(s.notes[i])}</textarea></details>
  <label for="answer">내 답안</label>
  ${q.keys?`<textarea id="answer" maxlength="128" placeholder="핵심을 한 문장으로 쓰세요." ${checked?'readonly':''}>${esc(s.input[i])}</textarea>`:
  `<input id="answer" maxlength="128" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(s.input[i])}" ${checked?'readonly':''}
  placeholder="${q.area===10?'출력 결과를 그대로 입력하세요':'답을 직접 입력하세요'}">`}
  <div class="between gap"><small>${q.area===10?'대소문자 구분 · 공백으로 값 구분':q.keys?'제출 후 직접 채점 가능':'앞뒤 공백 무시'}</small><small class="good" id="saved">자동 저장</small></div>
  ${checked?feedback(q,matches(q,s.input[i])):''}
  ${s.end||checked?'':btn('check','정답 확인','primary mt')}
  <div class="buttons mt">${btn('prev','이전','soft',!i?'disabled':'')}${btn(last?'submit':'next',last?'제출하기':'다음 문제',s.end||checked?'primary':'soft')}</div>
  ${btn('exit','저장하고 나가기','fill text gap')}`;
}
function grid(submit){
 const s=state.active;
 const blank=s.input.filter(v=>!v.trim()).length, flags=s.marks.filter(Boolean).length;
 sheet(submit?'답안을 제출할까요?':'답안표',`<p>작성 ${s.ids.length-blank}개 · 미작성 ${blank}개 · 검토 표시 ${flags}개</p>
   <div class="grid">${s.ids.map((id,i)=>btn('jump:'+i,(i+1)+(s.marks[i]?'*':''),[s.input[i].trim()?'done':'',i===s.at?'now':'',s.marks[i]?'flag':''].join(' '),`aria-label="${i+1}번 ${s.input[i].trim()?'작성':'미작성'} ${s.marks[i]?'검토':''}"`)).join('')}</div>
   <p>번호를 누르면 이동합니다. 별표는 검토할 문제입니다.</p>
   ${submit?`<p class="mt">${blank?'미작성 문항은 오답으로 처리됩니다. ':''}제출하면 풀이가 종료됩니다.</p>`:''}
   ${btn(submit?'finish':'submit',submit?'제출하고 채점하기':'제출 전 확인','primary mt')}${btn('close','계속 풀기','soft gap')}`);
}
function updateClock(){
 const end=state.active?.end;
 if(!end)return false;
 const t=Math.ceil((end-Date.now())/1000);
 if(t<=0){finish();return true;}
 const el=$('.clock');
 if(el)el.textContent=[Math.floor(t/3600),Math.floor(t/60)%60,t%60].map(v=>String(v).padStart(2,'0')).join(':');
 return false;
}
function finish(){
 if(!state.active)return;
 core.finish(state);save();resultIndex=0;render('results');
}
const correctCount=s=>s.correct.filter(Boolean).length;
const date=t=>new Date(t).toLocaleDateString('ko-KR',{year:'numeric',month:'short',day:'numeric'})+' '+new Date(t).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit'});
function results(){
 const r=state.history[resultIndex], n=correctCount(r), total=r.ids.length;
 return `<div class="bar">${ib('tab:stats','back','기록',undefined,'back')}<h2 class="grow">학습 결과</h2>${btn('tab:home','홈으로','text')}</div>
 <div class="card"><p>${label(r.key)} · ${r.expired?'시간 종료':date(r.time)}</p>
 <div class="between gap"><strong class="score">${r.score}점</strong>${r.key==='exam'?`<b class="${r.score>=60?'good':'bad'}">${r.score>=60?'합격선 도달':'60점 미만'}</b>`:''}</div>
 <div class="gap">${meter(n/total)}</div><div class="between mt"><b class="good">정답 ${n}개</b><b class="bad">오답 ${total-n}개</b><small>총 ${total}문제</small></div></div>
 ${r.ids.some(id=>get(id).keys)?'<p class="mt">약술형은 핵심어로 임시 채점했어요. 해설을 펼쳐 의미와 순서를 비교하고 판정을 고쳐 주세요.</p>':''}
 <div class="buttons mt">${btn('tab:notes','복습하러 가기','soft')}${!['wrong','saved','due','exam'].includes(r.key)?btn('again','새 문제 풀기','primary'):btn('tab:home','학습 홈','primary')}</div>
 <h2 class="section">답안과 해설</h2>${r.ids.map((id,i)=>{
  const q=get(id),ok=r.correct[i];
  return `<details class="card" id="r${i}"><summary><strong class="${ok?'good':'bad'}">${i+1}. ${ok?'정답':'오답'}</strong>　${subject(q)}${q.keys?' · 약술':''}</summary>
    <div class="between"><strong>문제</strong>${bookmark(id)}</div>${problem(q)}
    <p>내 답안　${esc(r.input[i])||'미작성'}</p>${r.notes[i]?`<p>메모　${esc(r.notes[i])}</p>`:''}${feedback(q,ok)}
    ${r.input[i].trim()?btn('adjust:'+i,ok?'오답으로 정정':'정답으로 정정','outline'):''}${drill(q)}
   </details>`;
 }).join('')}`;
}
function adjust(i){
 const r=state.history[resultIndex],id=r.ids[i];
 r.correct[i]=!r.correct[i];r.score=Math.round(100*correctCount(r)/r.ids.length);
 if(!state.history.slice(0,resultIndex).some(s=>s.ids.includes(id))){
   const ids=new Set(state.wrong);
   if(r.correct[i])ids.delete(id);else ids.add(id);
   state.wrong=[...ids];
 }
 save();render('results',true);
 const el=$('#r'+i);el.open=true;el.scrollIntoView({block:'start'});toast('점수와 기록을 수정했어요.');
}
function notes(){
 const due=core.due(state),ids=pane==='due'?due:state[pane],wrong=pane==='wrong';
 const labels={wrong:'오답',saved:'북마크',due:'오늘 복습'};
 const spacing='다시 맞힌 오답은 1일, 3일, 7일, 14일 간격으로 복습합니다.';
 return title('복습 노트')+opts('pane',['wrong','saved','due'],pane,p=>labels[p]+' '+(p==='due'?due.length:state[p].length))+
 (ids.length?`<p>${wrong?'다시 맞힌 문제는 오답에서 빠집니다.':pane==='due'?spacing:'따로 표시한 문제를 모았어요.'}</p>${btn('config:'+pane,'가리고 다시 풀기','primary mt')}
 <div class="mt">${ids.slice().reverse().slice(0,shown).map(id=>{
   const q=get(id);return `<button data-do="read:${id}" class="card between"><span class="grow"><b class="good small">${subject(q)} ${q.topic?'· '+esc(q.topic):''}</b>
   <span class="truncate gap">${esc(q.prompt)}</span></span>${arrow}</button>`;
 }).join('')}</div>${ids.length>shown?btn('more','더 보기','soft mt'):''}`:
 `<div class="card empty">${icon(wrong?'check':pane==='due'?'time':'mark',36)}<h3>${wrong?'남은 오답이 없어요':pane==='due'?'오늘 복습할 문제가 없어요':'북마크가 비어 있어요'}</h3>
 <p>${wrong?'틀리거나 건너뛴 문제는 제출 후 모아 드려요.':pane==='due'?spacing:'풀이 중 오른쪽 책갈피를 눌러 저장하세요.'}</p>${btn('tab:home','학습하러 가기','primary mt')}</div>`);
}
function read(id){
 if(state.active?.end && state.active.ids.includes(id))return toast('실전 모드에서 풀고 있는 문제는 제출 후 확인하세요.');
 const q=get(id), last=state.history.find(s=>s.ids.includes(id)),i=last?.ids.indexOf(id);
 sheet(subject(q),problem(q)+`<details><summary>정답과 해설 보기</summary>${last?`<p>최근 답안　${esc(last.input[i]||'미작성')}</p><p>내 메모　${esc(last.notes[i]||'없음')}</p>`:''}
   ${feedback(q,last?.correct[i])}${drill(q)}</details>
   ${btn('save:'+id,state.saved.includes(id)?'북마크 해제':'북마크에 추가','soft mt')}`);
}
function stats(){
 const history=state.history,total=history.reduce((n,s)=>n+s.ids.length,0);
 const solved=history.reduce((n,s)=>n+correctCount(s),0);
 const stats=areas.map((name,id)=>({name,id,right:0,count:0}));
 history.forEach(s=>s.ids.forEach((id,i)=>{const a=stats[get(id).area];a.count++;a.right+=+s.correct[i];}));
 const used=stats.filter(a=>a.count).sort((a,b)=>a.right/a.count-b.right/b.count);
 const today=todayCount();
 return title('학습 기록')+`<div class="card">
 <div class="between"><h3>오늘 목표</h3><b class="good">${today} / ${state.goal}문제</b></div><div class="mt">${meter(today/state.goal)}</div>
 <div class="stats mt"><div><strong>${total}</strong><small>푼 문제</small></div><div><strong>${total?Math.round(100*solved/total)+'%':'–'}</strong><small>정답률</small></div><div><strong>${history.length}</strong><small>완료한 회차</small></div></div></div>
 ${total?`<h2 class="section">약한 영역부터 연습</h2><div class="card">${used.map(a=>row('config:'+a.id,a.name,`${a.count}문제 중 ${a.right}개 정답`,`<b class="good">${Math.round(100*a.right/a.count)}%</b>${arrow}`)).join('')}</div>
 <h2 class="section">최근 기록</h2><p>최근 100회 기준입니다. 기록을 눌러 풀이를 확인하세요.</p>
 ${history.slice(0,shown).map((s,i)=>row('result:'+i,label(s.key)+' · '+s.ids.length+'문제',date(s.time),'<b>'+s.score+'점</b>'+arrow)).join('')}
 ${shown<history.length?btn('more','더 보기','soft mt'):''}`:
 `<div class="card empty"><h3>아직 제출한 답안이 없어요</h3><p>풀이를 마치면 영역별 정답률을 볼 수 있어요.</p>${btn('config:all','첫 연습 시작','primary mt')}</div>`}`;
}
function settings(){
 return title('설정')+`<h2 class="section">학습 환경</h2><div class="card"><h3>하루 목표</h3>
 ${opts('goal',[5,10,20,30,50],state.goal,x=>x+'개')}
 ${row('light','화면 모드','',state.light?'라이트':'다크')}
 ${row('big','글자 크기','',state.big?'크게':'기본')}</div>
 <div id="updates">${updatesUI()}</div>
 <h2 class="section">학습 데이터</h2><div class="card"><p>답안, 풀이 메모와 기록은 이 기기에 저장됩니다. 앱을 삭제하기 전에 백업하세요.</p>
 ${native?row('export','백업 파일 저장')+row('import','백업 불러오기'):''}</div>
 <div class="card">${row('guide','공부 순서와 채점 안내')}
 ${row('config:C++','추가 연습 · C++','실전 모드 출제에서 제외')}
 <p class="mt">실기노트 · 정보처리 실무<br>${new Set(BANK.map(q=>q.family)).size}개 기본 유형 · 변형 포함 ${BANK.length.toLocaleString('ko-KR')}문제</p></div>`;
}

window.offerRestore=text=>{
 try {
   restore=core.clean(text);
   sheet('백업을 불러올까요?',`<p>기록 ${restore.history.length}회 · 오답 ${restore.wrong.length}개 · 북마크 ${restore.saved.length}개</p>
    <p class="mt">기기의 현재 학습 기록과 진행 중인 풀이가 백업 내용으로 교체됩니다.</p>
    ${btn('restore','백업으로 교체','primary mt')}${btn('close','취소','soft gap')}`);
 } catch(e) {toast('실기노트에서 만든 백업 파일을 선택해 주세요.');}
};
function toggleSave(id,el){
 const set=new Set(state.saved);
 if(set.has(id)) set.delete(id);else set.add(id);
 state.saved=[...set];save();
 if(dialog.open){
   render('notes',true);toast(set.has(id)?'북마크에 저장했어요.':'북마크를 해제했어요.');
 }else{
   el.outerHTML=bookmark(id);toast(set.has(id)?'북마크에 저장했어요.':'북마크를 해제했어요.');
 }
}
function goTo(i){
 const s=state.active;
 s.at=Math.min(Math.max(i,0),s.ids.length-1);save();render('quiz');
}
function handle(el){
 if(updateClock())return;
 const [act,x]=el.dataset.do.split(':'),s=state.active;
 switch(act){
  case 'tab': shown=20;render(x);break;
  case 'config':setup(x);break;
  case 'mix':mix();break;
  case 'guide':guide();break;
  case 'exam':exam();break;
  case 'language':config.lang=x;config.choice=x;setup();break;
  case 'track':config.choice=x;setup();break;
  case 'count':config.count=+x;setup();break;
  case 'start':start();break;
  case 'replace':start(true);break;
  case 'resume':render('quiz');break;
  case 'exit':save();render('home');toast('답안과 메모를 저장했어요.');break;
  case 'next':goTo(s.at+1);break;
  case 'prev':goTo(s.at-1);break;
  case 'jump':goTo(+x);break;
  case 'check':
    if(s.end)break;
    if(!s.input[s.at].trim()){
      sheet('정답을 먼저 볼까요?','<p>답을 쓰지 않고 확인하면 오답노트에 모아 둡니다.</p>'+btn('reveal','해설 보기','primary mt')+btn('close','돌아가기','soft gap'));break;
    }
    reveal();break;
  case 'reveal':if(!s.end)reveal();break;
  case 'save':toggleSave(x,el);break;
  case 'flag':
    s.marks[s.at]=!s.marks[s.at];save();el.outerHTML=ib('flag','flag','검토 표시',s.marks[s.at]);
    toast(s.marks[s.at]?'답안표에 검토 표시를 남겼어요.':'검토 표시를 지웠어요.');break;
  case 'grid':grid(false);break;
  case 'submit':grid(true);break;
  case 'finish':finish();break;
  case 'adjust':adjust(+x);break;
  case 'again':{
    const r=state.history[resultIndex];config={choice:r.key,count:r.ids.length};start();break;
  }
  case 'result':resultIndex=+x;render('results');break;
  case 'read':read(x);break;
  case 'more':shown+=20;render(page,true);break;
  case 'pane':pane=x;shown=20;render('notes');break;
  case 'goal':state.goal=+x;save();render(page,true);break;
  case 'light':case 'big':state[act]=!state[act];save();render(page,true);break;
  case 'automatic':native.toggleAuto();break;
  case 'checkUpdate':native.check();break;
  case 'install':sheet('실기노트 '+esc(native.ready()),'<p>진행 중인 풀이와 기록은 유지됩니다. 처음에는 Android에서 실기노트의 앱 설치 권한을 요청할 수 있습니다. 설치 화면에서 업데이트를 확인해 주세요.</p>'+btn('installNow','설치 화면 열기','primary mt')+btn('close','나중에','soft gap'));break;
  case 'installNow':hide();save();native.install();break;
  case 'export':case 'import':save();native.document(act==='export');break;
  case 'restore':state=restore;save();render('home');toast('기록을 불러왔어요.');break;
  case 'close':hide();break;
 }
}
function reveal(){
 const s=state.active;s.checked[s.at]=true;save();render('quiz',true);
 $('.answer')?.scrollIntoView({block:'center'});
}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-do]');
 if(el)handle(el);
 else if(e.target===dialog && e.clientY<dialog.getBoundingClientRect().top)hide();
});
document.addEventListener('input',e=>{
 const {id,value}=e.target;
 if(page!=='quiz'||updateClock()||!['memo','answer'].includes(id))return;
 const s=state.active;
 s[id==='memo'?'notes':'input'][s.at]=value;
 save();
});
window.addEventListener('resize',()=>{
 const el=document.activeElement;
 if(el?.matches('input,textarea'))el.scrollIntoView({block:'center'});
});
window.goBack=()=>{
 if(dialog.open){hide();return true;}
 if(page==='home')return false;
 if(page==='quiz')save();
 render(page==='results'?'stats':'home');return true;
};
document.addEventListener('visibilitychange',updateClock);
window.addEventListener('pageshow',updateClock);
setInterval(updateClock,1000);
render('home');
