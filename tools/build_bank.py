"""Build the offline question bank from the authored exercises in this directory."""
from pathlib import Path
import sys, io, os, re, contextlib, subprocess, tempfile, json, sqlite3, ipaddress
from textwrap import indent
from examples import qs

ROOT = Path(__file__).resolve().parent
out = ROOT.parent / 'app/src/main/assets/bank.js'
bank = []

def add(area, uid, prompt, a, why, family=None, **kw):
    q = dict(id=uid, family=family or uid, area=area, prompt=prompt,
             a=a if isinstance(a,list) else [str(a)], why=why, **kw)
    bank.append(q)
    return q

def lines(file):
    counts={}
    for line in (ROOT/file).read_text(encoding='utf8').splitlines():
        if line.startswith('# '):
            section=line[2:]
            i=counts.get(section,0)
        elif line.strip():
            i += 1
            counts[section]=i
            yield section,i,line

for area,i,line in lines('concepts.txt'):
    terms,prompt,why = line.split('|')
    add(int(area),f't{area}-{i}',prompt,terms.split('/'),why)
assert len(bank)==300

def sql(code,tables):
    con = sqlite3.connect(':memory:')
    for name,cols,rows in tables:
        con.execute(f'CREATE TABLE {name} ('+', '.join(c+(' TEXT' if c=='team' else ' INTEGER') for c in cols)+')')
        con.executemany('INSERT INTO '+name+' VALUES ('+','.join('?'*len(cols))+')',
                        [[None if x=='NULL' else x for x in row] for row in rows])
    vals = con.execute(code).fetchall()
    con.close()
    assert vals
    return ' '.join('NULL' if v is None else str(v) for row in vals for v in row)

for q in qs:
    if q['lang']=='SQL':
        assert sql(q['code'].replace('______',q['answer']),q['tables'])==('A 3' if q['blank'] else q['answer'])
    add(8 if q['lang']=='SQL' else 10, 's'+str(q['num']), q['prompt'], q['answer'], q['why'],
        lang=q['lang'],topic=q['topic'],code=q['code'],tables=q['tables'])

def program(lang, body, pre):
    if lang=='Python': return body
    if lang=='Java':
        imports='import java.util.*;\n' if 'ArrayList' in body else ''
        return imports+'public class Main {\n'+(indent(pre,'    ')+'\n' if pre else '')+'    public static void main(String[] args) {\n'+indent(body,'        ')+'\n    }\n}'
    if lang=='C':
        headers='#include <stdio.h>\n'+('#include <string.h>\n' if 'strlen' in body else '')
    else:
        headers='#include <iostream>\n'+''.join('#include <'+h+'>\n' for name,h in
            [('vector','vector'),('stack','stack'),('queue','queue'),('set','set'),('map','map'),('sort','algorithm'),('reverse','algorithm'),('accumulate','numeric'),('string','string')] if name in body)+'using namespace std;\n'
    return headers+(pre+'\n' if pre else '')+'int main(void) {\n'+indent(body,'    ')+'\n    return 0;\n}'

for lang,i,line in lines('programs.txt'):
    for j,word in enumerate('COMPUTER DATABASE FUNCTION KEYBOARD PROTOCOL VARIABLE SOFTWARE HARDWARE TEMPLATE INTERVAL'.split()):
        raw=line.replace('@a',str(3+j)).replace('@b',str(2+(j*7+1)%13)).replace('@d',str(1+j%4)).replace('@n',str(123+61*j)).replace('@word',word).replace('\\n','\n')
        topic,why,body,*extra=re.split(r'(?<!\|)\|(?!\|)',raw,maxsplit=2 if lang=='Python' else 3)
        code=program(lang,body,extra[0] if extra else '')
        family=f'{lang}-{i}'
        add(10,f'{family}-{j}','다음 코드의 실행 결과를 쓰시오.',[],why,family,lang=lang,code=code,topic=topic)

def check_programs(lang,work):
    batch=[q for q in bank if q.get('lang')==lang]
    assert len(batch)==(250 if lang=='C++' else 375)
    def run(args):
        result=subprocess.run(args,cwd=work,stdout=subprocess.PIPE)
        if result.returncode: print(result.stdout.decode('utf8','replace')[:1600])
        result.check_returncode()
        return result.stdout.decode('utf8')
    if lang=='Python':
        values=[]
        for q in batch:
            with contextlib.redirect_stdout(io.StringIO()) as buffer:
                exec(compile(q['code'],q['id'],'exec'),{})
            values.append(buffer.getvalue().strip())
    elif lang=='Java':
        chunks=['import java.util.*;\nclass Batch {']
        calls=[]
        for k,q in enumerate(batch):
            src=q['code'].replace('import java.util.*;','').replace('public class Main','static class Main')
            src=re.sub('(?m)^class ', 'static class ', src)
            chunks.append('static class T%d {\n%s\n}'%(k,src))
            calls.append('T%d.Main.main(args); System.out.println();'%k)
        chunks.extend(['public static void main(String[] args){',*calls,'}}'])
        (work/'Batch.java').write_text('\n'.join(chunks),encoding='utf8')
        run(['javac','-encoding','UTF-8','Batch.java'])
        values=run(['java','-cp','.','Batch']).splitlines()
    else:
        cpp=lang=='C++'
        fname='cases.cpp' if cpp else 'cases.c'
        chunks=[]; calls=[]
        for k,q in enumerate(batch):
            src=q['code'].replace('int main(void)',f'int sample{k}(void)')
            if cpp:
                chunks.extend(re.findall(r'(?m)^#include .+$',src))
                src=re.sub(r'(?m)^#include .+$','',src)
                chunks.append('namespace T%d {\n%s\n}'%(k,src))
                calls.append('T%d::sample%d(); std::cout << std::endl;'%(k,k))
            else:
                src=re.sub(r'\b(calc|step|show|update|swap|f|plus|minus|bits|change|Node|N|visit)\b',lambda m:m[0]+str(k),src)
                chunks.extend([src,'#undef TWICE'])
                calls.append('sample%d(); puts("");'%k)
        (work/fname).write_text('\n'.join([*chunks,'int main(void){',*calls,'return 0;}']),encoding='utf8')
        if os.name=='nt':
            run(['cl.exe','/nologo','/EHsc','/bigobj','/std:c++17' if cpp else '/std:c17',fname,'/Fe:cases.exe'])
        else:
            run(['g++','-std=c++17',fname,'-o','cases'] if cpp else ['gcc','-std=c17',fname,'-o','cases'])
        values=run([str(work/('cases.exe' if os.name=='nt' else 'cases'))]).splitlines()
    assert len(values)==len(batch),(lang,len(values))
    for q,value in zip(batch,values):
        assert value.strip()
        if q['a']: assert value.strip()==q['a'][0], q
        q['a']=[value.strip()]
    print(lang,len(batch),flush=True)

with tempfile.TemporaryDirectory() as d:
    for language in ('C','C++','Java','Python'):
        check_programs(language,Path(d))

for j in range(10):
    a,b,c=40+j*2, 81+j, 63+j
    t=[['R',['id','team','v'],[[1,'A',a],[2,'B',b],[3,'A','NULL'],[4,'B',c],[5,'A',a]]]]
    cases=[
      ('조건 합계',"SELECT SUM(v) FROM R\nWHERE team = 'A';",f'A팀의 NULL은 제외하고 {a} 두 개를 더한다.'),
      ('평균',"SELECT AVG(v) FROM R\nWHERE team = 'B';",f'B팀의 두 값 {b}와 {c}를 더해 2로 나눈다.'),
      ('치환',"SELECT SUM(COALESCE(v, 10)) FROM R;",'NULL 한 칸을 10으로 바꿔 합산한다.'),
      ('BETWEEN',f'SELECT SUM(v) FROM R\nWHERE v BETWEEN {a} AND {c};','양 끝값도 범위에 포함된다. NULL과 최댓값만 빠진다.'),
      ('그룹별 합계',"SELECT SUM(v) FROM R\nGROUP BY team ORDER BY team;",'A팀의 합을 먼저 쓰고 B팀의 합을 쓴다. NULL은 합산하지 않는다.'),
      ('중복 제거','SELECT DISTINCT v FROM R\nWHERE v IS NOT NULL\nORDER BY v DESC;','중복값을 한 번만 남긴 뒤 큰 수부터 정렬한다.'),
      ('조건부 합계',"SELECT SUM(CASE WHEN team = 'B'\n    THEN v ELSE 1 END) FROM R;",'B팀의 두 값에 A팀 행마다 1씩 총 3을 더한다.'),
      ('평균 비교','SELECT SUM(v) FROM R\nWHERE v > (SELECT AVG(v) FROM R);',f'NULL을 뺀 전체 평균은 {(a+a+b+c)/4:g}이다. 이보다 큰 값만 더한다.'),
      ('자체 조인','SELECT SUM(x.v) FROM R x\nJOIN R y ON x.team = y.team\nWHERE x.id < y.id;',f'A팀 쌍은 (1,3), (1,5), (3,5)이고 B팀은 (2,4)이다. 왼쪽 값 {a}, {a}, NULL, {b}를 집계한다.'),
      ('그룹 조건','SELECT MAX(v) FROM R\nGROUP BY team HAVING COUNT(*) = 3;','NULL 행까지 세어 A팀만 남기고 최댓값을 구한다.'),
      ('UNION',"SELECT SUM(v) FROM (\n SELECT v FROM R WHERE team='A'\n UNION\n SELECT v FROM R WHERE id=1\n) t;",'UNION은 중복을 제거한다. A팀의 같은 값이 한 번만 더해진다.'),
      ('UNION ALL',"SELECT SUM(v) FROM (\n SELECT v FROM R WHERE team='A'\n UNION ALL\n SELECT v FROM R WHERE id=1\n) t;",'UNION ALL은 중복도 보존하므로 같은 값을 세 번 더한다.'),
      ('두 집계','SELECT MIN(v), MAX(v) FROM R;', 'NULL을 제외하고 가장 작은 값과 가장 큰 값을 고른다.'),
      ('복합 조건',"SELECT SUM(v) FROM R\nWHERE team='A' OR team='B' AND id=2;",'AND가 OR보다 먼저 적용되어 A팀 전체와 2번 행을 선택한다.'),
      ('IN',"SELECT SUM(v) FROM R\nWHERE id IN (1, 3, 4);",'선택한 세 행 중 3번이 NULL이므로 1번과 4번만 합한다.'),
      ('상관 질의','SELECT x.v FROM R x\nWHERE x.v > (SELECT AVG(y.v)\n FROM R y WHERE y.team=x.team);','A팀은 같은 점수이고 B팀의 높은 값 하나만 평균을 초과한다.'),
      ('합계와 개수','SELECT COUNT(v), SUM(v) FROM R\nWHERE id <> 2;', '2번을 제외하고 남은 네 행 중 NULL은 두 집계에서 모두 제외한다.'),
      ('순위','SELECT v, RANK() OVER(ORDER BY v)\nFROM R WHERE v IS NOT NULL\nORDER BY v;','오름차순에서 공동 1위 둘 다음은 3위다. 각 행을 값, 순위 순서로 읽는다.'),
      ('누적 합계','SELECT SUM(v) OVER(ORDER BY id)\nFROM R WHERE v IS NOT NULL\nORDER BY id;', 'NULL 행을 제외하고 id 순서로 바로 앞까지의 합에 현재 값을 더한다.'),
      ('그룹 내 정렬','SELECT v FROM R WHERE v IS NOT NULL\nORDER BY team DESC, v ASC;', '팀을 역순으로 정렬하고 같은 팀에서는 점수 오름차순으로 읽는다.')]
    for k,(topic,code,why) in enumerate(cases):
        fam='sql'+str(k)
        result=sql(code,t)
        add(8,f'{fam}-{j}','조회 결과를 행 순서대로 쓰시오. 여러 값은 공백으로 구분하시오.',
            result,why,fam,lang='SQL',code=code,tables=t,topic=topic)
    n=24+j%6
    ip=ipaddress.ip_interface(f'192.168.{j+1}.{31+21*j}/{n}')
    net=ip.network
    cap=net.num_addresses
    def calc(area,k,prompt,ans,why):
        add(area,f'm{k}-{j}',prompt,ans,why,f'm{k}',topic='계산 연습')
    calc(11,1,f'{ip}의 네트워크 주소만 쓰시오.',net.network_address,
         f'주소 블록 길이는 2의 {32-n}제곱인 {cap}이다. 마지막 옥텟을 {cap}의 배수로 내림한다.')
    calc(11,2,f'{ip}의 브로드캐스트 주소만 쓰시오.',net.broadcast_address,
         f'네트워크 주소 {net.network_address}에 블록 크기에서 1을 뺀 {cap-1}을 더한다.')
    calc(11,3,f'IPv4 {net}를 /{n+1} 두 개로 나눴다. 한 서브넷에서 예약 주소 두 개를 뺀 호스트 주소 수는?',cap//2-2,
         f'전체 주소를 반으로 나누면 {cap//2}개다. 네트워크 주소와 브로드캐스트 주소를 제외한다.')
    x,y,z=6+j,2+j%3,4+j%2
    calc(11,4,f'P1, P2, P3가 시각 0에 이 순서로 도착한다. CPU 시간은 각각 {x}, {y}, {z}이다. FCFS의 총 대기 시간은?',2*x+y,
         f'P1은 0, P2는 {x}, P3는 {x+y}만큼 기다린다. 세 시간을 합산한다.')
    calc(11,5,f'모두 동시에 도착한 세 작업의 실행 시간이 {x}, {y}, {z}이다. 비선점 SJF의 총 대기 시간은?',2*y+z,
         f'{y}, {z}, {x} 순으로 처리한다. 총 대기 시간은 0 + {y} + {y+z}이다.')
    length=3+j
    spent=2*((length+1)//2)
    calc(11,6,f'시간 할당량이 2인 RR에서 P1과 P2가 시각 0에 순서대로 들어온다. CPU 시간은 {x}, {length}이다. 교환 비용이 0일 때 P2의 완료 시각은?',spent+length,
         f'P2는 {spent//2}회 실행된다. 그 전에 P1이 총 {spent}만큼 실행되므로 여기에 P2의 실행 시간 {length}을 더한다.')
    seq=[(i+j)%5 for i in [1,2,3,1,4,2,1,3,4,2]][:5+j%5]+[j%5]+([1,4,3] if j>=5 else [])
    for k,policy in enumerate(['FIFO','LRU']):
        frames=[];miss=0;trace=[]
        for page in seq:
            if page not in frames:
                miss+=1
                trace.append(str(page))
                if len(frames)==3: frames.pop(0)
                frames.append(page)
            elif policy=='LRU':
                frames.remove(page)
                frames.append(page)
        calc(11,7+k,f'빈 프레임 3개와 {policy} 교체 정책을 쓴다. 참조열 {" ".join(map(str,seq))}에서 부재 횟수는?',
             miss,('적재 순서' if k==0 else '최근 사용 순서')+'를 기준으로 교체한다. 부재가 발생한 참조는 '+', '.join(trace)+'이다.')
    calc(7,9,f'연결된 제어 흐름 그래프의 노드 {x}개, 간선 {x+y}개일 때 순환 복잡도는?',y+2,f'간선 수 - 노드 수 + 2 = {x+y} - {x} + 2이다.')
    calc(7,10,f'테스트 대상 문장 50개 중 서로 다른 {x+20}개가 실행되었다. 구문 커버리지는 몇 %인가? 숫자만 쓰시오.',2*(x+20),f'실행한 {x+20}개를 50으로 나누고 100을 곱한다.')
    calc(2,11,f'열이 각각 3개, 4개이고 행이 각각 {x}개, {y}개인 두 릴레이션을 카티션 곱한다. 결과의 차수와 튜플 수를 순서대로 쓰시오.',f'7 {x*y}',f'차수는 열 수의 합이다. 모든 행을 짝지으므로 튜플 수는 {x} × {y}이다.')
    calc(2,12,f'중복 없는 집합 R과 S의 행 수는 {x}, {x+3}이다. 공통 행이 {y}개일 때 합집합의 행 수는?',x*2+3-y,f'두 행 수를 합한 뒤 겹치는 {y}개를 한 번 뺀다.')
    calc(11,13,f'IP가 {ip}인 호스트와 같은 서브넷에서 할당할 수 있는 마지막 IPv4 주소는?',net.broadcast_address-1,f'브로드캐스트 주소 {net.broadcast_address}에서 1을 뺀다.')
    calc(11,14,f'{net}에서 서브넷 마스크를 점으로 구분한 10진수로 쓰시오.',net.netmask,f'앞 {n}비트가 1이다. 마지막 옥텟은 256 - {cap}이다.')
    calc(11,15,f'페이지 크기가 1024바이트일 때 논리 주소 {x*1024+11*x}의 페이지 번호와 오프셋을 순서대로 쓰시오. 페이지는 0부터 센다.',f'{x} {11*x}',f'주소를 1024로 나눈 몫 {x}가 페이지 번호이고 나머지 {11*x}가 오프셋이다.')
    calc(11,16,f'블록 크기 8KiB의 고정 분할 방식에서 {8*x-y}KiB 작업에 필요한 최소 블록 수와 내부 단편화 크기(KiB)를 쓰시오.',f'{x} {y}',f'{x}블록을 배정하면 총 {8*x}KiB이다. 사용하지 않는 마지막 블록의 공간은 {y}KiB이다.')
    calc(11,17,f'시각 {x}에 도착한 프로세스가 CPU를 총 {y}만큼 사용하고 시각 {x+y+j+3}에 끝났다. 입출력 대기는 없다. 반환 시간과 대기 시간을 순서대로 쓰시오.',f'{y+j+3} {j+3}',f'반환 시간은 종료 시각에서 도착 시각을 뺀 값이다. 여기서 CPU 사용 시간 {y}를 뺀 값이 대기 시간이다.')
    calc(7,18,f'테스트에서 {z}초 동안 요청 {x*z*10}건을 처리했다. 초당 평균 처리 건수는?',x*10,f'전체 처리량을 초 단위 시간 {z}로 나눈다.')
    calc(7,19,f'결정문 {x}개가 각각 참과 거짓 두 결과를 가진다. 그중 참은 모두 실행했고 거짓은 {y}개만 실행했다. 결정 커버리지 100%까지 더 실행할 서로 다른 분기 수는?',x-y,f'거짓 분기 {x}개 중 미실행한 {x-y}개를 추가로 실행해야 한다.')
    calc(2,20,f'관계 R에 행 {x*2}개가 있다. 선택 연산으로 {y}행을 제외한 뒤, 열 두 개로 투영한다. 투영 결과에서 중복으로 제거되는 행이 3개일 때 최종 행 수는?',2*x-y-3,f'선택 후 {2*x-y}행이 남는다. 관계 대수의 투영은 중복을 제거하므로 3행을 더 뺀다.')

for i,(goal,word,reason) in enumerate([
 ("중복된 행을 제거한다.","DISTINCT","SELECT 다음에 중복 제거 키워드를 둔다."),
 ("모든 행의 개수를 센다.","COUNT","별표를 인수로 쓰면 NULL이 있는 행도 센다."),
 ("변경 내용을 최종 확정한다.","COMMIT","현재 트랜잭션의 변경 내용을 영구 반영한다."),
 ("현재 트랜잭션의 변경을 전부 취소한다.","ROLLBACK","확정 전의 변경을 되돌린다."),
 ("기존 권한을 회수한다.","REVOKE","GRANT로 부여한 권한을 회수한다."),
 ("사용자에게 조회 권한을 부여한다.","GRANT","부여할 권한과 대상, 사용자를 지정한다."),
 ("기존 테이블에 컬럼을 추가한다.","ALTER","테이블의 구조 변경에는 ALTER TABLE을 사용한다."),
 ("테이블 정의 자체를 삭제한다.","DROP","행만 지우는 DELETE와 구분한다."),
 ("선택한 행의 값을 수정한다.","UPDATE","SET으로 변경할 열과 값을 지정한다."),
 ("새로운 행을 추가한다.","INSERT","INTO 다음에 대상 테이블을 적는다.")]):
    stmt=['SELECT ___ team FROM R;', 'SELECT ___(*) FROM R;', '___;', '___;', '___ SELECT ON R FROM user1;',
          '___ SELECT ON R TO user1;', '___ TABLE R ADD score INT;', '___ TABLE R;', '___ R SET v=3 WHERE id=1;',
          '___ INTO R(id,v) VALUES (1,2);'][i]
    add(8,'keyword'+str(i),goal+' 빈칸에 들어갈 SQL 키워드를 쓰시오.',word,reason,lang='SQL',code=stmt)

for area,i,line in lines('written.txt'):
    prompt,answer,terms,why=line.split('|')
    add(int(area),f'w{area}-{i}',prompt,answer,why,keys=[s.split('/') for s in terms.split(',')])
tracks={
    'C': [[7,17,22,31,32,33],[4,5,15,20,21,23,26,29,36],[1,2,3,8,9,19,27,34,35,37],
          [6,10,11,12,14,18,25,28],[13,16,24,30]],
    'Java': [[8,22,23,35,37],[6,7,21,31,32,33],[2,3,13,26,28,34,36],[4,5,12,15,17,24,27,29,30],
             [1,9,10,11,14,16,18,19,20,25]],
    'Python': [[2,5,17,25,31,32],[3,4,23,26,33,34],[11,14,35,36,37],
               [6,7,12,16,20,27,30],[1,8,9,10,13,15,18,19,21,22,24,28,29]]
}
original=[3,1,4,4,1,0,3,1,3,4,2,3,2,0,4]
for q in bank:
    if q.get('lang') in tracks:
        if q['id'].startswith('s'):
            q['track']=original[int(q['id'][1:])-1]
        else:
            no=int(q['family'].split('-')[1])
            q['track'],=[i for i,nums in enumerate(tracks[q['lang']]) if no in nums]
assert len({q['id'] for q in bank})==len(bank)
assert len({json.dumps([q['prompt'],q.get('code'),q.get('tables')]) for q in bank})==len(bank)
content='const BANK=[\n'+',\n'.join(json.dumps(q,ensure_ascii=False,separators=(',',':')) for q in bank)+'\n];\n'
if '--check' in sys.argv:
    assert content==out.read_text(encoding='utf8'),'Regenerate bank.js'
else:
    out.write_text(content,encoding='utf8',newline='\n')
print('Questions:',len(bank),'Families:',len(set(q['family'] for q in bank)))
