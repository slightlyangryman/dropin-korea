# 아키텍처

## 1. 전체 구성 (Front-end / Back-end 분리)

```mermaid
flowchart LR
  subgraph Browser["Front-end (frontend/)"]
    R[router + routes.js] --> P[pages/*]
    P --> C[components/*]
    P --> F[features/* map·auth·social·legal]
    P --> API[core/api.js]
  end
  subgraph Server["Back-end (backend/)"]
    H[core/http Router] --> M[modules/*]
    M --> RB[core/rbac]
    M --> DB[(core/db JsonStore)]
    M --> CT[content/legal, company.json]
  end
  API -- "JSON /api/*  (Bearer token)" --> H
  F -. Google Identity .-> G[(Google)]
  M -. tokeninfo .-> G
  M -. 진위확인·상태조회 .-> NTS[(국세청 API)]
  F -. 지도 타일 .-> OSM[(OSM / Google Maps)]
  F -. 공식 임베드 .-> SNS[(Instagram·Facebook·X)]
```

| 구분 | 책임 | 기술 |
|---|---|---|
| Front-end | 화면·UX, 다국어, 지도·SNS 표시, 입력 검증(1차) | 정적 HTML/CSS/ES Modules, 빌드 없음 |
| Back-end | 인증, 권한(RBAC), 비즈니스 규칙(예약·환불·정산), 외부 API 비밀키 보관, 데이터 저장 | Node.js 18+ 내장 모듈만 사용 |
| 경계 원칙 | **모든 권한·금액 계산은 서버가 최종 판단**. 프론트의 탭 숨김은 UX일 뿐 보안이 아님 | |

## 2. 모듈 구조 — 추가·제거 방법

### Back-end 모듈
각 모듈은 `backend/src/modules/<name>/index.js` 에서 `register(router, ctx)` 와 선택적으로 `publicConfig(ctx)` 를 export 합니다.

| 모듈 | 역할 | 주요 의존 |
|---|---|---|
| auth | Google 로그인·자동가입, 테스트 로그인, 내 정보, 탈퇴 | core/auth |
| business | 사업자등록번호 검증(체크섬+국세청), 입점 신청 | — |
| studios | 업체 조회·등록·수정(scope별 필드), 일정, 업체 공지, 지도 설정 | rbac |
| media | 사진 업로드·URL 등록·대표 지정·삭제 | rbac |
| social | SNS 게시물 URL 등록 (공식 임베드용) | rbac |
| bookings | 예약·취소·환불 계산·상태 전이 | studios(bookedCount), payments(선택) |
| payments | 결제 provider 어댑터 (현재 mock) | — |
| settlements | 월×업체 정산 집계, 지급 처리 | — |
| admin | 대시보드, 회원·역할, 권한 부여, 입점 심사 | rbac |
| legal | 약관·방침 문서 제공, 사업자 정보 | content/ |
| notices | 사이트 공지(다국어) | — |

- **끄기**: `.env` 의 `ENABLED_MODULES` 에서 이름 제거 → API와 해당 화면(routes.js의 `module` 지정)이 함께 비활성화
- **삭제**: 폴더 삭제 + `src/modules/index.js` 의 한 줄 삭제
- **추가**: 폴더 생성 → `MODULES` 에 한 줄 → `ENABLED_MODULES` 에 이름 추가

### Front-end 모듈
| 위치 | 교체/확장 지점 |
|---|---|
| `src/routes.js` | 화면 추가·제거 (`auth`, `module` 조건 포함) |
| `src/features/map/` | 지도 provider (`leaflet.js`, `google.js`) — 공통 인터페이스 `setMarkers / setActive / fit / focus / destroy` |
| `src/features/auth/google.js` | 로그인 수단 (카카오·Apple 추가 시 같은 형태로) |
| `src/features/social/embed.js` | SNS 플랫폼별 표시 방식 |
| `src/components/studio-editor.js` | 업체 관리 탭 (`TABS` 배열) |
| `src/pages/admin.js` | 관리자 섹션 (`SECTIONS` 배열) |
| `assets/css/tokens.css` | 색·간격·반경 등 디자인 토큰 |
| `src/i18n/*.js` | 다국어 문구 |

## 3. API 명세 (요약)

| Method | Path | 권한 | 설명 |
|---|---|---|---|
| GET | /api/config | 공개 | 공개 설정(모듈·지도·로그인·환불규칙·사업자정보) |
| POST | /api/auth/google | 공개 | `{credential}` Google ID 토큰 → 세션 (최초 시 자동 가입) |
| POST | /api/auth/dev-login | DEV만 | 테스트 로그인 |
| GET/PATCH/DELETE | /api/auth/me | 로그인 | 내 정보 / 수정 / 탈퇴 |
| POST | /api/business/verify | 로그인 | 사업자번호 체크섬 + 국세청 진위확인 |
| POST | /api/business/applications | 로그인 | 입점 신청 |
| GET | /api/studios, /api/studios/:id | 공개 | 목록·상세(14일 일정·잔여석) |
| POST/DELETE | /api/studios(/:id) | admin | 업체 등록·삭제 |
| PATCH | /api/studios/:id | scope | 필드별 scope 검사 (`FIELD_SCOPES`) |
| POST/PATCH/DELETE | /api/studios/:id/slots(/:slotId) | studio.schedule | 일정 |
| POST/PUT/DELETE | /api/studios/:id/photos… | studio.media | 사진 |
| POST/DELETE | /api/studios/:id/posts… | studio.media | SNS 게시물 |
| POST/DELETE | /api/studios/:id/notices… | studio.notices | 업체 공지 |
| POST | /api/bookings | 로그인 | 예약 (필수 동의 5종 서버 검증) |
| GET | /api/bookings/me | 로그인 | 내 예약 + 예상 환불액 |
| POST | /api/bookings/:id/cancel | 본인/admin | 환불 규정 자동 적용 |
| GET | /api/studios/:id/bookings | bookings.manage | 예약자 현황 |
| PATCH | /api/bookings/:id/status | bookings.manage | 확정·거절·완료·노쇼·취소 |
| GET | /api/studios/:id/settlements | settlement.view | 업체 정산 |
| GET/POST | /api/admin/* | admin | 통계·회원·권한·심사·정산 지급 |
| GET | /api/legal/:doc?lang= | 공개 | 법률 문서 |
| GET/POST/DELETE | /api/notices | 공개/admin | 사이트 공지 |

## 4. 데이터 모델
```mermaid
erDiagram
  USER ||--o{ BOOKING : makes
  USER ||--o{ GRANT : has
  STUDIO ||--o{ GRANT : "managed via"
  STUDIO ||--o{ SLOT : schedules
  STUDIO ||--o{ BOOKING : receives
  SLOT ||--o{ BOOKING : "instant only"
  USER ||--o{ APPLICATION : submits
  STUDIO ||--o{ SETTLEMENT : "paid per month"
  USER { string id string email string role "customer|partner|admin" string provider }
  GRANT { string userId string studioId array scopes }
  STUDIO { string id string bookingMode "instant|request" int priceKRW object seller array photos array posts array notices string status }
  SLOT { string date string time int capacity }
  BOOKING { string code string status int totalKRW int commissionKRW int payoutKRW object payment object consents }
  APPLICATION { string brn string ownerName string openDate object verification string status }
```

### 예약 상태 전이
```mermaid
stateDiagram-v2
  [*] --> confirmed: 즉시 예약 + 결제
  [*] --> requested: 요청 예약 (결제 승인만)
  requested --> confirmed: 업체/운영 확정 (결제 확정)
  requested --> declined: 거절 (승인 해제)
  requested --> cancelled: 고객 취소 (전액)
  confirmed --> completed: 이용 완료
  confirmed --> no_show: 노쇼
  confirmed --> cancelled: 고객 취소(환불 규정) / 업체 취소(전액)
```

## 5. 저장소 교체
`core/db.js` 의 `JsonStore` 는 `list / find / get / insert / update / remove / col` 만 사용됩니다. 같은 메서드를 가진 Postgres·Supabase·Firestore 어댑터를 만들고 `server.js` 한 줄만 바꾸면 됩니다. (운영에서는 트랜잭션이 필요한 예약 잔여석 처리부터 DB 제약조건으로 옮기세요.)

## 6. 보안 메모
- 세션: HMAC 서명 토큰(Bearer). 운영 시 `SESSION_SECRET` 필수, HTTPS 필수
- 비밀키(국세청·결제·Google Client Secret)는 **서버 .env 에만**. Google Maps 브라우저 키는 공개되므로 콘솔에서 **HTTP 리퍼러 제한 + 할당량 제한** 설정
- 업로드: MIME·용량 검사, 클라이언트 리사이즈. 운영 시 오브젝트 스토리지 + 악성파일 검사 권장
- 레이트리밋: 인증·사업자 확인 API에 IP 기준 적용 (메모리) → 다중 서버 시 Redis 등으로 교체
