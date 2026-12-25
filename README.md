# 실기노트

[최신 Android APK 다운로드](https://github.com/YuInseo/SilgiNote/releases/latest/download/SilgiNote.apk) · [릴리스와 SHA-256](https://github.com/YuInseo/SilgiNote/releases/latest) · [자동 빌드](https://github.com/YuInseo/SilgiNote/actions/workflows/build-apk.yml)

정보처리기사 실기 **정보처리 실무** 한 과목을 연습하는 Android 앱입니다. 최신 Android System WebView를 권장합니다. 문제와 해설은 앱에 들어 있어 오프라인에서 풀 수 있습니다.

## 공부 방법

- 처음에는 전체 섞기로 20문제를 풀어 보세요. 기록에서 정답률을 보고 약한 주제를 누르면 5·10·20문제로 다시 연습할 수 있습니다.
- 홈에서 C언어, Java, Python 중 하나를 선택합니다. 언어별로 다섯 가지 핵심 유형을 섞거나 한 가지만 고를 수 있습니다. C++는 별도 추가 연습입니다.
- 검토할 문항은 깃발을 누르고 답안표에서 이동하세요. 풀이 메모에는 변수와 출력 순서를 적을 수 있습니다. 자주 볼 문제에는 북마크를 남기세요.
- 실전 모드는 150분 동안 20문제를 풉니다. 앱을 닫아도 시간은 흐르며, 마감 후 처음 실행할 때 저장한 답안으로 채점합니다. 한 번에 한 회차를 이어 풀 수 있습니다.
- SQL 연습에서 질의를 읽고, 개념과 계산에서 약술형 또는 계산에 집중할 수 있습니다. 536개 기본 유형으로 구성한 창작 문제 2,120개에는 코드와 수치를 바꾼 변형이 포함됩니다.
- 제출 후 결과에서 문항을 펼쳐 내 답안과 해설을 확인하세요. 약술형의 핵심어 판정이 뜻과 다르면 직접 정정하세요. 다시 맞힌 오답은 ‘오늘 복습’에서 1일, 3일, 7일, 14일 간격으로 복습할 수 있습니다. 일정은 최근 100회 기록을 바탕으로 계산됩니다.

[큐넷의 시험 안내](https://www.q-net.or.kr/crf005.do?id=crf00503s02&jmCd=1320&jmInfoDivCcd=B0)에 따른 실기 시간은 2시간 30분이며 합격 기준은 100점 중 60점입니다. [실기 출제 범위 정리](https://edu.moamoang.co.kr/information-processing/engineer/practical-preparation/)를 참고해 12개 영역을 구성했습니다. 이 앱은 독립적으로 만든 연습 도구입니다. 문항은 창작 예제입니다. 실전 모드의 코드 7문제, SQL 3문제, 나머지 10문제 배분과 문항당 5점은 학습용 설정입니다.

## 저장과 업데이트

답안과 메모, 진행 중인 회차, 최근 100회 풀이, 오답과 북마크는 기기 내부에 저장합니다. 설정에서 JSON 파일로 내보내거나 불러올 수 있습니다. 앱을 삭제하거나 데이터를 지우기 전에 백업하세요. 백업을 복원하면 기존 기록을 교체합니다.

자동 업데이트가 켜져 있으면 앱 실행 시와 주기적인 비과금 네트워크 작업에서 GitHub Releases의 버전 정보를 확인합니다. 확인에 성공한 후 4시간 동안 자동 확인을 건너뜁니다. 새 APK는 다운로드 후 SHA-256, 패키지명, 버전과 기존 앱의 서명 인증서를 대조합니다. 업데이트는 사용자 확인 후 Android 설치 화면에서 완료합니다. 설정에서 자동 확인을 끄거나 직접 확인할 수 있습니다. 학습 기록을 전송하지 않습니다.

## 개발

JDK 17, Android SDK 34와 빌드 도구 34.0.0이 필요합니다. 디버그 앱은 패키지명 끝에 .dev를 붙입니다.

```sh
./gradlew :app:assembleDebug
node --test tests/engine.test.cjs
```

문제 원본은 tools에 있습니다. Python 3.11 이상, JDK 17과 GCC/G++ 또는 MSVC 개발자 셸에서 다음 명령을 실행합니다. 생성기는 저장소에 포함된 예제 코드를 실행하므로 검토한 소스에서만 사용하세요.

```sh
python3 tools/build_bank.py
python3 tools/build_bank.py --check
```

화면 테스트는 Playwright와 Chromium을 설치한 환경에서 `node tests/screens.cjs`로 실행합니다. 선택적으로 SILGI_BROWSER에 브라우저 실행 파일을 지정합니다.

main에 앱 변경을 푸시하면 GitHub Actions가 정답과 출제 로직을 확인한 뒤 서명 APK, version.json, SHA256SUMS를 릴리스합니다. 서명용 PKCS12 파일의 별칭은 silgi이고 저장소 보안 비밀 SILGI_KEY와 SILGI_PASSWORD로만 빌드에 제공합니다. 개인 키는 Git에 넣지 않습니다.
