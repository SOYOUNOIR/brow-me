# 살롱노트 — 통합 예약관리 문서 앱

인스타그램 DM, 문자, 전화로 흩어져 들어오는 고객 문의를 한곳에서 기록하고 예약 문서로 전환하는 살롱용 관리 앱입니다.

## 주요 기능

- 인스타그램 DM·문자·전화 문의 통합 기록(현재 수동 입력)
- 고객별 대화 스레드와 상담 메모
- 문의에서 예약 문서로 바로 전환
- 오늘 일정, 신규 문의, 확정 예약, 예상 매출 대시보드
- 예약 상태 관리: 문의, 예약금 대기, 예약 확정, 시술 완료, 취소
- 고객 기록 자동 정리
- 전체 예약 CSV 내보내기
- 브라우저 로컬 저장소 자동 저장
- PC와 모바일 반응형 화면
- `@soyou.noir` 비즈니스 계정 연결 준비 화면
- Meta Business Suite 실제 Instagram Inbox 바로가기
- 고객용 공개 예약 요청 페이지 (`reserve.html`)
- 예약 요청 문구 자동 생성 및 `@soyou.noir` DM 연결
- 문의 → 예약금 대기 → 예약 확정 → 방문 예정 → 방문 완료 진행 관리
- 상태별 고객 안내문 자동 생성·복사
- 실제 고객 데이터가 없는 빈 상태로 시작

## 실행

```powershell
npx serve .
```

또는 정적 웹 호스팅(GitHub Pages, Vercel, Netlify)에 배포할 수 있습니다.

## 실제 채널 자동 연동 전 확인 사항

현재 버전은 DM·문자·전화 내용을 직접 기록하는 즉시 사용 가능한 MVP입니다. 자동 수집에는 별도 설정이 필요합니다.

현재 로그인된 Meta Business Suite에서는 Instagram Inbox 접근이 확인되어 앱에서 실제 받은편지함으로 바로 이동할 수 있습니다. Meta 개발자 API 접근 권한이 활성화되기 전까지는 DM 상담 후 예약만 살롱노트에 직접 기록하는 방식으로 운영합니다.

- Instagram Messaging API: Meta 비즈니스 계정, 연결된 Facebook 페이지, 앱 검수 및 웹훅
- 문자: 알리고·솔라피·Twilio 등 문자 사업자 API와 수신 번호
- 전화: 통화 기록을 제공하는 인터넷 전화/CTI 서비스 API
- 운영 데이터: Supabase/Firebase 등 서버 DB, 로그인, 권한, 암호화 및 백업

고객 개인정보를 실제로 저장하기 전 개인정보 처리방침, 보관 기간 및 접근 권한을 반드시 정해야 합니다.

### Instagram 연결 권한

Instagram API with Instagram Login 방식에서 DM 수신에는 최소한 아래 권한과 HTTPS 웹훅 서버가 필요합니다.

- `instagram_business_basic`
- `instagram_business_manage_messages`
- Webhook `messages` 이벤트

액세스 토큰은 브라우저 코드나 GitHub 저장소가 아니라 서버 비밀환경변수에 보관해야 합니다.
