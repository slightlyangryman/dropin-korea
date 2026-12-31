# 권한 모델 (역할 + 업체별 scope)

- **역할(role)**: `customer` · `partner` · `admin`
- **관리자는 모든 업체·기능에 전체 권한** — 업체 등록, 일정 관리 등 운영을 전부 대행할 수 있습니다.
- 사업자가 직접 운영을 원하면 관리자가 **업체 단위로 scope를 부여**합니다(관리자 > 회원·권한). 부여된 scope의 탭만 보이고, 서버도 같은 기준으로 검사합니다.

| scope | 할 수 있는 일 | 수정 가능한 필드/API |
|---|---|---|
| studio.profile | 업체명·소개·전화·운영시간·주소·좌표·언어·편의시설·준비물·이용수칙·SNS 링크 | PATCH studios (`FIELD_SCOPES`) |
| studio.pricing | 1일권 가격, 수업 시간 | priceKRW, durationMin |
| studio.media | 사진 업로드·교체·대표 지정·삭제, SNS 게시물 등록 | /photos, /posts |
| studio.schedule | 수업 일정 일괄 등록·정원 변경·삭제 | /slots |
| studio.notices | 업체 공지 | /notices |
| bookings.manage | 예약자 현황, 확정·거절·완료·노쇼·취소 | /bookings |
| settlement.view | 월별 매출·수수료·정산액·예정액 | /settlements |

| 기능 | 고객 | 사업자 | 관리자 |
|---|:-:|:-:|:-:|
| 탐색·예약·취소·탈퇴 | ✅ | ✅ | ✅ |
| 입점 신청 | ✅ | — | — |
| 업체 관리 (부여받은 scope) | — | ✅ | ✅(전체) |
| 노출 상태·예약유형·종목·판매자 정보 | — | — | ✅ |
| 업체 등록·삭제 | — | — | ✅ |
| 입점 심사·권한 부여·역할 변경 | — | — | ✅ |
| 정산 지급 처리 | — | 조회만 | ✅ |
| 사이트 공지 | — | — | ✅ |

**권한 범위 조정**: `backend/src/core/rbac.js`(scope 목록) · `backend/src/modules/studios/index.js`의 `FIELD_SCOPES`, `ADMIN_ONLY`
