from textwrap import dedent

qs = []
def add(topic, answer, code, why, hint, prompt=None, tables=None, blank=False):
    n = len(qs)
    lang = ['C','Python','Java','SQL'][n//5]
    if not prompt:
        prompt = "다음 코드의 실행 결과를 쓰시오."
    qs.append(dict(num=n+1, lang=lang, topic=topic, level=['기초','기초','응용','응용','심화'][n%5],
                   prompt=prompt, code=dedent(code).strip(), answer=answer, why=why, hint=hint,
                   tables=tables or [], blank=blank))

add("배열과 반복문", "12", """
    #include <stdio.h>
    int main(void) {
        int a[] = {3, 1, 4, 2, 5};
        int sum = 0;
        for (int i = 0; i < 5; i += 2)
            sum += a[i];
        printf("%d", sum);
        return 0;
    }
""", "i는 0, 2, 4 순서로 바뀐다. 각 위치의 값은 3, 4, 5이므로 합은 12이다.",
     "반복문이 한 번 끝날 때마다 i가 얼마나 증가하는지 보세요.")

add("포인터 연산", "10 9", """
    #include <stdio.h>
    int main(void) {
        int a[] = {2, 7, 9, 4};
        int *p = a + 1;
        *p += 3;
        p++;
        printf("%d %d", *(p - 1), *p);
        return 0;
    }
""", "처음 p는 a[1]을 가리킨다. *p += 3을 실행하면 a[1]이 10이 된다. p++로 a[2]까지 이동했으므로 바로 앞의 값은 10, 현재 값은 9이다.",
     "종이에 배열을 그린 뒤 p가 가리키는 칸에 화살표를 표시해 보세요.")

add("정적 지역 변수", "3 6 5", """
    #include <stdio.h>
    int step(int x) {
        static int s = 1;
        s += x;
        return s;
    }
    int main(void) {
        int a = step(2);
        int b = step(3);
        int c = step(-1);
        printf("%d %d %d", a, b, c);
        return 0;
    }
""", "정적 지역 변수 s의 초기값은 1이며, 호출이 끝나도 값이 유지된다. 1에 2를 더하면 3, 여기에 3을 더하면 6, 다시 1을 빼면 5이다.",
     "static으로 선언한 s의 초기화가 몇 번 일어나는지 생각해 보세요.")

add("재귀 호출 순서", "531135", """
    #include <stdio.h>
    void show(int n) {
        if (n <= 0) return;
        printf("%d", n);
        show(n - 2);
        printf("%d", n);
    }
    int main(void) {
        show(5);
        return 0;
    }
""", "호출이 깊어지면서 5, 3, 1을 출력한다. show(-1)은 즉시 끝난다. 호출이 하나씩 끝날 때 두 번째 printf가 1, 3, 5를 출력한다. 숫자 사이에 공백은 없다.",
     "재귀 호출 앞의 출력과 뒤의 출력을 두 줄로 나눠 적어 보세요.")

add("주소 전달과 값 전달", "5 13 18", """
    #include <stdio.h>
    void update(int *p, int x) {
        x += *p;
        *p = x;
        *(p + 1) += x;
    }
    int main(void) {
        int a[] = {2, 3, 5};
        update(a, a[1]);
        update(a + 1, a[0]);
        printf("%d %d %d", a[0], a[1], a[2]);
        return 0;
    }
""", "첫 호출에서는 x가 3 + 2 = 5가 되어 배열은 [5, 8, 5]가 된다. 두 번째 호출에서 x의 초깃값은 5이고 *p는 8이다. 두 번째 호출 후 배열은 [5, 13, 18]이다.",
     "x에는 호출할 때의 정숫값이 복사됩니다. p를 통해 바꾼 배열은 다음 호출에서도 그대로 사용합니다.")

add("문자열 슬라이싱", "TPO", """
    s = "COMPUTER"
    t = s[1:7:2]
    print(t[::-1])
""", "인덱스 1, 3, 5의 문자를 차례로 고르면 OPT가 된다. [::-1]은 문자를 뒤에서부터 읽으므로 TPO가 출력된다.",
     "슬라이스의 끝 인덱스는 범위에 포함되지 않습니다.")

add("리스트 컴프리헨션", "4 24", """
    a = [x * 2 for x in range(1, 7) if x % 3 != 0]
    print(len(a), sum(a))
""", "1부터 6까지 중 3의 배수를 제외하면 1, 2, 4, 5가 남는다. 각각 2배로 만든 리스트는 [2, 4, 8, 10]이다. 원소는 4개이고 합은 24이다.",
     "먼저 조건을 통과하는 x만 적고, 그 다음 각 값에 2를 곱해 보세요.")

add("대입과 얕은 복사", "7 2 3", """
    a = [[1, 2], [3, 4]]
    b = a[:]
    b[0][0] = 7
    b[1] = [8, 9]
    print(a[0][0], a[0][1], a[1][0])
""", "a[:]는 바깥 리스트를 새로 만들고 안쪽 리스트는 공유한다. b[0][0]의 변경은 a에도 보인다. b[1]에 새 리스트를 대입해도 a[1]은 [3, 4]로 남는다.",
     "안쪽 리스트의 원소를 바꾸는 동작과 바깥 리스트의 칸을 교체하는 동작을 구분하세요.")

add("딕셔너리 누적", "9 6 0", """
    counts = {}
    for i, ch in enumerate("BANANA"):
        counts[ch] = counts.get(ch, 0) + i
    print(counts["A"], counts["N"], counts["B"])
""", "enumerate가 주는 인덱스는 0부터 시작한다. 처음 만난 키의 누적값은 0이다. A는 1 + 3 + 5 = 9, N은 2 + 4 = 6, B는 첫 위치의 인덱스 0만 더한다.",
     "한 글자를 처리할 때마다 더하는 값이 무엇인지 확인하세요.")

add("가변 기본 인수", "1 3 4 11", """
    def push(x, items=[]):
        items.append(x)
        return sum(items)

    a = push(1)
    b = push(2)
    c = push(4, [])
    d = push(8)
    print(a, b, c, d)
""", "함수를 정의할 때 만든 기본 리스트를 첫째, 둘째, 넷째 호출에서 공유한다. 이 리스트는 [1], [1, 2], [1, 2, 8] 순으로 바뀐다. 셋째 호출은 별도 리스트 [4]의 합을 반환한다.",
     "items를 생략한 호출과 빈 리스트를 직접 넘긴 호출을 나눠 보세요.")

add("덧셈과 문자열 연결", "5A23", """
    public class Main {
        public static void main(String[] args) {
            int x = 2, y = 3;
            System.out.print(x + y + "A" + x + y);
        }
    }
""", "왼쪽의 x + y는 정수 덧셈이므로 5가 된다. 이후 문자열 A와 연결되어 5A가 되고, 뒤의 2와 3도 차례대로 붙는다.",
     "+ 연산을 왼쪽부터 한 번씩 처리하면서 중간 결과의 자료형을 확인하세요.")

add("향상된 for문", "2 15", """
    public class Main {
        public static void main(String[] args) {
            int[] a = {2, 4, 6};
            int sum = 0;
            for (int x : a) {
                x++;
                sum += x;
            }
            System.out.print(a[0] + " " + sum);
        }
    }
""", "반복할 때마다 배열의 정숫값을 x에 복사한다. x만 1씩 증가해 합은 3 + 5 + 7 = 15가 되고, 배열 첫 원소는 2로 유지된다.",
     "반복 변수 x와 배열의 각 칸이 같은 저장 공간인지 생각해 보세요.")

add("문자열 비교", "false true", """
    public class Main {
        public static void main(String[] args) {
            String a = "IT";
            String b = new String("IT");
            System.out.print((a == b) + " " + a.equals(b));
        }
    }
""", "new String으로 별도의 객체를 만들었으므로 두 참조를 비교하는 ==의 결과는 false이다. String의 equals는 내용을 비교하고 두 문자열 모두 IT이므로 true를 반환한다.",
     "두 비교 연산이 각각 객체의 어느 부분을 비교하는지 확인하세요.")

add("필드 접근과 오버라이딩", "2 10", """
    class Parent {
        int x = 2;
        int get() { return x; }
    }
    class Child extends Parent {
        int x = 5;
        int get() { return x * 2; }
    }
    public class Main {
        public static void main(String[] args) {
            Parent p = new Child();
            System.out.print(p.x + " " + p.get());
        }
    }
""", "필드 p.x는 변수의 선언 타입 Parent를 기준으로 결정되어 2이다. 메서드 p.get()은 실제 객체 Child에서 재정의한 메서드가 호출되어 5 × 2인 10을 반환한다.",
     "변수의 선언 타입과 생성한 객체의 타입을 각각 적어 보세요.")

add("예외 처리와 반환 순서", "ABC4", """
    public class Main {
        static int calc(int n) {
            try {
                System.out.print("A");
                return 12 / n;
            } catch (ArithmeticException e) {
                System.out.print("B");
                return 4;
            } finally {
                System.out.print("C");
            }
        }
        public static void main(String[] args) {
            System.out.print(calc(0));
        }
    }
""", "A를 출력한 다음 정수를 0으로 나누면 예외가 발생한다. catch에서 B를 출력하고 반환값 4를 정한다. 메서드를 빠져나가기 전에 finally가 C를 출력한다. 마지막으로 main이 4를 출력한다.",
     "calc 내부에서 출력하는 문자와 main에서 반환값을 출력하는 시점을 구분하세요.")

score = ["SCORE", ["id", "team", "point"], [[1, "A", 80], [2, "B", 90], [3, "A", "NULL"], [4, "B", 60], [5, "A", 80]]]
team = ["TEAM", ["team"], [["A"],["B"],["C"]]]
add("COUNT와 NULL", "5 4 3", """
    SELECT COUNT(*), COUNT(point), COUNT(DISTINCT point)
    FROM SCORE;
""", "전체 행은 5개이다. COUNT(point)는 NULL을 제외한 4개를 세고, DISTINCT까지 적용하면 80, 90, 60의 세 값만 남는다.",
     "행의 개수, 값이 있는 행의 개수, 서로 다른 값의 개수를 차례로 세어 보세요.",
     "조회 결과 한 행의 세 값을 왼쪽부터 공백으로 구분해 쓰시오.", [score])

add("그룹 조건", "HAVING", """
    SELECT team, COUNT(*)
    FROM SCORE
    GROUP BY team
    ______ COUNT(*) >= 3;
""", "HAVING은 그룹별 집계 결과에 조건을 적용한다. A팀은 3행, B팀은 2행이므로 A팀만 남는다. WHERE는 그룹을 만들기 전에 개별 행을 거른다.",
     "조건에 사용된 COUNT(*)는 팀별로 묶은 뒤 계산됩니다.",
     "소속 인원이 3명 이상인 팀을 조회한다. 빈칸에 들어갈 키워드를 쓰시오.", [score], True)

add("외부 조인과 집계", "2 2 0", """
    SELECT COUNT(s.point)
    FROM TEAM t LEFT JOIN SCORE s ON t.team = s.team
    GROUP BY t.team
    ORDER BY t.team;
""", "LEFT JOIN은 왼쪽의 A, B, C팀을 모두 남긴다. A팀은 3명 중 1명의 점수가 NULL이고 B팀은 두 점수가 모두 있다. C팀은 일치하는 행이 없어 s.point가 NULL이므로 개수는 0이다.",
     "왼쪽 테이블의 C팀이 남는지 확인한 뒤, 점수가 있는 행만 세어 보세요.",
     "조회된 세 행의 값을 결과 순서대로 공백으로 구분해 쓰시오.", [team, score])

add("상관 서브쿼리", "2", """
    SELECT x.id
    FROM SCORE x
    WHERE x.point > (
        SELECT AVG(y.point)
        FROM SCORE y
        WHERE y.team = x.team
    );
""", "AVG는 NULL을 제외하므로 A팀 평균은 80, B팀 평균은 75이다. 자기 팀 평균을 초과하는 점수는 B팀의 90뿐이다. 해당 행의 id는 2이다.",
     "각 행의 팀에 맞춰 평균을 구하세요. 비교 연산자가 등호를 포함하는지도 확인하세요.",
     "SQL을 실행했을 때 조회되는 id를 쓰시오.", [score])

add("NOT IN과 NULL", "0", """
    SELECT COUNT(*)
    FROM SCORE
    WHERE point NOT IN (60, NULL);
""", "60은 목록에 있으므로 제외된다. 80과 90은 60과 다르지만 NULL과의 비교 결과가 UNKNOWN이다. 점수 자체가 NULL인 행도 조건을 만족하지 않는다. WHERE는 TRUE인 행만 남기므로 결과는 0이다.",
     "NOT IN 조건을 point <> 60 AND point <> NULL로 풀어 생각해 보세요.",
     "SQL을 실행했을 때 반환되는 숫자 하나를 쓰시오.", [score])
