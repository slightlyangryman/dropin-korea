# 외부 연동 가이드

## 1. Google 로그인 (자동 회원가입)
1. Google Cloud Console → APIs & Services → Credentials → **OAuth client ID (Web application)**
2. Authorized JavaScript origins: `http://localhost:8080`, Codespaces 주소, 운영 도메인
3. `backend/.env` → `GOOGLE_CLIENT_ID=...` · 관리자 이메일은 `ADMIN_EMAILS=a@x.com,b@y.com`
4. 동작: 브라우저(Google Identity Services) → ID 토큰 → 서버가 Google `tokeninfo`로 검증(aud·iss·email_verified·exp) → 없는 회원이면 자동 생성
5. 운영 전 `DEV_LOGIN=false`

## 2. 지도 (무료 기본 + Google 선택)
| provider | 설정 | 비고 |
|---|---|---|
| `leaflet` (기본) | 없음 | OpenStreetMap 타일. 핀 디자인(종목 색·가격) 커스터마이징. Leaflet은 `frontend/vendor/` 사본 우선 로드 → CDN 차단 환경 대응. **OSM 공용 타일 서버는 상업 서비스 대량 트래픽용이 아니므로** 트래픽이 늘면 상업 타일 제공자로 교체 |
| `google` | `MAP_PROVIDER=google`, `GOOGLE_MAPS_API_KEY`, `GOOGLE_MAP_ID` | Maps JavaScript API + Advanced Markers. Google은 SKU별 월 무료 사용량을 제공하고 초과분은 과금되므로 **결제 계정 등록, 키의 리퍼러 제한, 일일 할당량 제한**을 반드시 설정. 키 오류 시 자동으로 leaflet으로 전환 |
- 길찾기는 상세 화면에서 네이버·카카오·구글 지도 링크로 연결 (한국 내 정확도 고려)

## 3. 사업자 확인 (국세청)
- 공공데이터포털 **「국세청_사업자등록정보 진위확인 및 상태조회 서비스」** 활용신청 → 인증키 → `NTS_SERVICE_KEY`
- 1차: 사업자번호 체크섬(프론트+서버) / 2차: `validate`(번호+개업일자+대표자명 일치) + 상태(계속·휴업·폐업)
- 키가 없으면 체크섬만 통과시키고 관리자가 수동 심사 (관리자 화면에 표시)
- 인증키는 서버에서만 사용

## 4. SNS·외부 콘텐츠 (사진·공지)
| 플랫폼 | 방식 | 비고 |
|---|---|---|
| Instagram | 게시물 URL → 공식 임베드(blockquote + embed.js) | 공개 계정·임베드 허용 게시물만 |
| Facebook | 게시물 URL → 공식 Post/Video 플러그인 | 공개 게시물만 |
| X | 게시물 URL → 공식 위젯 | |
| YouTube | 영상 URL → youtube-nocookie 임베드 | |
| NAVER | 링크 카드(네이버에서 열기) | 플레이스 사진·블로그용 공식 임베드가 없어 링크로 연결 |
| 직접 업로드 | 사진 업로드/URL | 사용 권한 확인 체크 필수 |
- **스크래핑(무단 수집)은 하지 않음** — 플랫폼 약관·저작권 문제
- 자동 동기화가 필요하면 업체가 Instagram 비즈니스 계정을 연결하는 토큰 기반 API를 `backend/src/modules/social/` 에 provider로 추가
- 외부 임베드는 사용자가 **불러오기**를 눌러야 로드 (개인정보·성능)

## 5. 결제
- `backend/src/modules/payments/providers/` 에 `authorize / capture / void / refund` 를 구현한 provider 추가 → `PAYMENT_PROVIDER=이름`
- 요청 예약은 **승인(authorize) → 확정 시 매입(capture) / 거절 시 승인취소(void)** 흐름에 맞춰 설계됨
- 결제 화면 위치: `frontend/src/pages/checkout.js` 의 `[data-payment-slot]`
- 비밀키는 서버 `.env` 에만
