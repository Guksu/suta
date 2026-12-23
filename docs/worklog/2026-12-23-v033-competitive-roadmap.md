# 경쟁 플러그인 조사 및 suta v0.33+ 순차 실행 로드맵 문서화

| 항목 | 내용 |
|------|------|
| 날짜 | 2026-12-23 |
| 작성 | 코디네이터 · implementer 서브에이전트 2명 |
| 관련 경로 | `docs/research/2026-12-23-competitor-landscape.md`, `docs/design/2026-12-23-v033-competitive-roadmap.md`, `AGENTS.md` |

## 1. 개요

`v0.32.0`(PR #113) 병합 직후, 시중 인기 Claude 디자인·Anti-AI-Slop 플러그인 9종의 실제 구조와 강점을 확인해 `suta`의 경쟁 포지션과 다음 4단계 순차 실행 계획을 문서로 고정했다. 다른 코딩 에이전트(Claude Code·Codex·Antigravity·Cursor 등)나 새 세션에서도 이번 결정을 그대로 이어받아 Phase 1부터 작업할 수 있도록 단일 계획 정본과 인수인계 프로토콜을 마련하는 것이 목적이다.

## 2. 작업내용

- 신규 생성 — `docs/research/2026-12-23-competitor-landscape.md`: 2026-12-23 GitHub 직접 확인 기준 상위 디자인·Anti-AI-Slop 플러그인 9종(`anthropics/skills`, `ui-ux-pro-max-skill`, `taste-skill`, `impeccable`, `hallmark`, `emilkowalski/skills`, `unslop`, `interface-design`, `oil-ui`)의 스타·라이선스·핵심 방식 비교표, `suta v0.32.0`과의 9축 기능 매트릭스, 독보적 강점 5가지와 현재 약점 4가지, `Product UI Engineering Kit` 포지셔닝 및 차용 패턴 4가지를 기록했다.
- 신규 생성 — `docs/design/2026-12-23-v033-competitive-roadmap.md`: `v0.32.0` 기준선 스냅샷, 포지셔닝 및 Non-Goals 5가지, 에이전트 공용 진행 현황 트래커 표(Phase 0~4), Phase 1~4별 수정 대상 파일·설계 제약·완료 기준(DoD), 다른 에이전트를 위한 시작 순서·불변 제약 8개·오케스트레이션 협업 가이드·공통 게이트와 릴리스 절차를 정리했다.
- 포인터 추가 — `AGENTS.md`: 공통 작업 지침에 `docs/design/2026-12-23-v033-competitive-roadmap.md` 포인터 한 줄을 더해 어떤 에이전트든 저장소를 열자마자 현재 로드맵을 발견할 수 있게 했다.

## 3. 주의사항

- 이 PR은 전략 조사·설계 계획 문서만 다루며 화면·코드 변경이 없으므로 AS-IS/TO-BE 전후 캡처 이미지는 생략했다(`AGENTS.md` 규칙 12).
- Phase 1(`feat/brownfield-design-memory`) 착수 시 `docs/design/2026-12-23-v033-competitive-roadmap.md` §2 트래커의 Phase 0 완료 PR 번호를 반영하고 Phase 1 상태를 `진행 중`으로 갱신한다.
- Phase 3(`docs/readme-repositioning`)은 착수 첫 턴에 영문 `SKILL.md` 병행 배포 여부를 사용자에게 먼저 확인한 뒤 진행한다.
