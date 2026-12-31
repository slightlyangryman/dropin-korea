# Drop-in Korea

외국인 여행자·거주자가 한국의 필라테스·요가·복싱 등 운동 시설 **1일권**을 지도에서 찾고 예약하는 플랫폼입니다.
온라인 예약 시스템이 없는 업체(복싱장 등)는 **요청 예약**으로 접수하고, 운영팀 또는 업체가 확인해서 확정합니다.

> ⚠ 시범 버전입니다. 업체 14곳은 **샘플 데이터**이며, 결제는 **테스트 모드**(mock)로 동작합니다. 법률 문서는 **초안**이므로 오픈 전 전문가 검토가 필요합니다.

## 빠른 시작 (Codespaces 또는 로컬)

```bash
cd backend
cp .env.example .env      # 필요 시 값 입력
npm start                 # → http://localhost:8080 (프론트 + API 동시 서빙)
npm test                  # API 스모크 테스트
```
Codespaces에서는 **PORTS** 탭의 8080 주소를 열면 됩니다. 외부 패키지 설치는 필요 없습니다(Node 18+ 기본 기능만 사용).

**테스트 로그인**(DEV_LOGIN=true): 로그인 화면 하단 *개발자 테스트 로그인*
| 계정 | 역할 |
|---|---|
| traveler@example.com | 일반 회원 |
| partner@example.com | 사업자 (Seoul Flow Pilates 전체 권한) |
| admin@example.com | 관리자 |

## 폴더 구조
```
frontend/                정적 프론트엔드 (빌드 불필요, ES Modules)
  index.html
  assets/css/            tokens(디자인 토큰) · base · components · layout
  vendor/leaflet/        지도 라이브러리 사본 (CDN 차단 환경 대비)
  src/
    app.js               부트스트랩
    routes.js            ★ 화면 레지스트리 (화면 추가/제거)
    config.js            API 주소
    core/                api · router · store · i18n · dom · loader
    features/            map(leaflet|google) · auth(google) · social(embed) · legal
    components/          layout · studio-card · studio-editor(관리자·사업자 공용)
    pages/               화면 단위 모듈
    i18n/                en.js · ko.js
backend/                 Node.js API 서버 (의존성 0개)
  server.js
  .env.example           ★ 모든 설정
  src/core/              http · db(JSON 저장소) · auth · rbac · seed
  src/modules/           ★ 기능 모듈 (auth, business, studios, media, social, bookings, payments, settlements, admin, legal, notices)
  content/legal/         약관·방침 마크다운 (ko/en)
  content/company.json   ★ 사업자 정보 (푸터·약관 자동 반영)
  test/                  스모크 테스트
docs/                    아키텍처 · IA · 권한 · 연동 · 법률 체크리스트
```

## 문서
- [아키텍처 · API · 모듈 추가/제거](docs/ARCHITECTURE.md)
- [IA · 화면 구조 · 디자인 시스템](docs/IA.md)
- [권한(역할·scope) 매트릭스](docs/PERMISSIONS.md)
- [외부 연동: Google 로그인 · 지도 · 국세청 · SNS · 결제](docs/INTEGRATIONS.md)
- [법률·규제 체크리스트](docs/LEGAL_CHECKLIST.md)
- [협업 규칙](CONTRIBUTING.md)

## 배포
- **프론트+백엔드 한 번에**: Node 실행이 가능한 호스팅(클라우드 VM, PaaS 등)에서 `cd backend && npm start`. `NODE_ENV=production`, `SESSION_SECRET`, `DEV_LOGIN=false` 필수.
- **프론트만 GitHub Pages**: `frontend/` 를 배포하고 `index.html` 에 `window.DK_API_BASE='https://백엔드주소'` 지정, 백엔드 `.env` 의 `ALLOWED_ORIGINS` 에 Pages 주소 추가. (GitHub Pages는 정적 호스팅이라 백엔드는 따로 필요)
- JSON 저장소(`backend/data/db.json`)는 시범용입니다. 디스크가 초기화되는 호스팅에서는 데이터가 사라질 수 있으니 운영 전 DB 어댑터로 교체하세요 → [ARCHITECTURE.md](docs/ARCHITECTURE.md#저장소-교체)

## 오픈 전 필수 체크
- [ ] `backend/content/company.json` 실제 사업자 정보 입력 (관리자 > 설정에서 미입력 항목 표시)
- [ ] 약관·개인정보처리방침·환불규정 법률 검토 후 시행일 확정
- [ ] Google OAuth Client ID 발급 · `DEV_LOGIN=false`
- [ ] 결제 provider 연동 (PayPal/국내 PG)
- [ ] 샘플 업체 삭제 또는 실제 정보로 교체
- [ ] DB 교체 · 백업 · HTTPS
