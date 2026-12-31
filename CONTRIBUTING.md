# 협업 규칙

## 흐름
1. Issue 생성 (버그/기능/업체 데이터 템플릿)
2. 브랜치: `feat/<내용>`, `fix/<내용>`, `docs/<내용>`, `data/<업체>`
3. 커밋: `[feat] 결제 provider 추가`, `[fix] 모바일 지도 버튼 겹침`
4. PR → 리뷰 1명 → Merge (`main` 직접 push 금지)

## 담당 영역 (충돌 줄이기)
| 영역 | 폴더 |
|---|---|
| 프론트 화면 | `frontend/src/pages/`, `frontend/assets/css/` |
| 프론트 공통 | `frontend/src/core/`, `components/`, `features/` (변경 시 공유) |
| 백엔드 기능 | `backend/src/modules/<모듈>/` |
| 백엔드 공통 | `backend/src/core/` (변경 시 리뷰 2명) |
| 법률·문구 | `backend/content/`, `frontend/src/i18n/` |

## 체크
```bash
cd backend && npm test      # PR 전에 실행 (GitHub Actions에서도 자동 실행)
```
- 새 문구는 `i18n/en.js` 와 `ko.js` 모두 추가
- 새 API는 권한 guard(`requireAuth / requireRole / requireScope`) 필수
- 비밀키·`.env`·`data/db.json`·업로드 파일은 커밋 금지 (.gitignore 처리됨)

## Codespaces
```bash
git checkout -b feat/my-change
cd backend && npm start          # PORTS 탭 8080
git add . && git commit -m "[feat] ..." && git push -u origin feat/my-change
```
