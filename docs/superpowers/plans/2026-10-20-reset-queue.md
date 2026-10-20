# 초기화 버튼 구현 계획

Date: 2026-10-20
Status: Approved (사용자 요청: 언제든 초기화 가능)
Goal: 변환 완료 후에도 대기열을 한 번에 비우고 새 작업을 바로 시작할 수 있게 `초기화` 버튼 추가

## 결정 사항

- 정책: 파일 추가를 막지 않는다. 언제든 초기화 버튼으로 대기열을 비울 수 있다.
- 초기화 가능 조건: `rows.length > 0` 이고 변환 중(`isConverting`)도 다운로드 중(`isDownloading`)도 아닐 때.
  - 변환/다운로드 중에는 상태 경합 방지를 위해 버튼 비활성화.
- 초기화 효과: 대기열 `[]`, 파일 input 값 리셋, 드래그 상태 해제, 안내 메시지 초기 문구로 복원.

## 변경 파일

### 1. `src/lib/queue.ts`
- `canResetQueue(rows: QueueRow[]): boolean` 추가
  - `return rows.length > 0`
  - UI에서는 `isConverting || isDownloading` 와 조합해 `disabled` 처리 (순수 함수는 rows만 판단, 테스트 용이).
- 기존 `removeRow`, `summarizeRows` 등 변경 없음.

### 2. `src/lib/queue.test.ts`
- 테스트 추가:
  - 빈 배열 → `canResetQueue` false
  - 1개 이상 행 → true
  - 상태(waiting/complete/error 무관)와 무관하게 true

### 3. `src/App.tsx`
- import 추가: `RotateCcw` (lucide-react), `canResetQueue` (lib/queue)
- 핸들러 추가:
```tsx
function handleReset() {
  if (isConverting || isDownloading || !canResetQueue(rows)) return;
  setRows([]);
  setIsDragActive(false);
  if (inputRef.current) inputRef.current.value = "";
  setMessage("HEIC 또는 HEIF 파일을 추가해 주세요.");
}
```
- UI 배치: `.action-bar .actions` 영역에 세 번째 버튼으로 추가
```tsx
<button className="reset-action" type="button"
  disabled={isConverting || isDownloading || !canResetQueue(rows)}
  onClick={handleReset}>
  <RotateCcw size={22} />
  초기화
</button>
```
- 접근성: `aria-label="목록 초기화"`, keyboard focus 가능 (기본 button 동작).

### 4. `src/styles.css`
- `.reset-action` 스타일 추가:
  - `.primary-action`, `.success-action`과 동일한 크기/폰트/라운드(8px), 중립 톤(흰 배경 + 슬레이트 테두리).
  - `:hover:not(:disabled)` 시 연한 붉은 톤으로 위험/리셋 암시 (기존 `.icon-button` 호버와 일관).
  - `:disabled` 시 `#cbd5e1` 비활성 스타일 공유.
  - 반응형(`@media max-width:1080px/760px`)에서 `width:100%` 규칙에 `.reset-action` 포함.
- 선택: 변환 완료 후 초기화 버튼에 `btn-pulse` 안내를 넣을지는 후속 작업에서 결정 (이번 범위 제외).

## 검증

- `npm test` → PASS (queue 테스트 포함)
- `npm run build` → PASS
- 브라우저 수동 확인:
  - 파일 1개 추가 → 초기화 활성화 확인
  - 초기화 클릭 → 목록 비움 + 메시지 초기화 + 버튼 비활성화 확인
  - 변환 완료 후 → 초기화 클릭 → 새 파일 추가 가능 확인
  - 변환 중 → 초기화 비활성화 확인

## 범위 밖

- 파일 추가 잠금 (초기화 강제 플로우) — 사용자 요청으로 제외
- 개별 행 삭제 변경 없음
- ZIP/변환 로직 변경 없음
