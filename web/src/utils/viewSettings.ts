// 화면 보기 설정 (React 무관 순수 함수): 파티 목록 열 수, 크기 배율
// - 열 수는 데스크톱(lg 이상)에서만 적용. 모바일은 항상 1열
// - 2열(자동은 xl = 화면 폭 1280px 이상)일 때는 레이아웃 최대 폭을 넓히고 도감 패널 비율을 줄인다
//   (화면 폭은 브라우저·OS 배율을 반영한 CSS 폭: 1920 모니터 @150% = 1280px까지 2열)
// - 크기 배율은 파티 칸·여백(CSS 변수 --scale, index.css)과 도감 카드 열 수에 적용

export type SquadColumns = '1' | '2' | 'auto'
export type ViewScale = 'normal' | 'compact' | 'tiny'

export interface ViewSettings {
  columns: SquadColumns
  scale: ViewScale
}

export const DEFAULT_VIEW_SETTINGS: ViewSettings = { columns: 'auto', scale: 'normal' }

export const COLUMN_OPTIONS: { value: SquadColumns; label: string; title: string }[] = [
  { value: '1', label: '1열', title: '파티를 세로 1줄로 표시' },
  { value: '2', label: '2열', title: '파티를 2줄로 표시 (화면을 넓게 사용)' },
  { value: 'auto', label: '자동', title: '화면이 넓으면 2열 (브라우저 배율을 크게 키우면 1열)' }
]

export const SCALE_OPTIONS: { value: ViewScale; label: string; title: string }[] = [
  { value: 'normal', label: '보통', title: '기본 크기' },
  { value: 'compact', label: '작게', title: '파티 칸·도감 카드를 작게 (약 75%)' },
  { value: 'tiny', label: '아주 작게', title: '파티 칸·도감 카드를 더 작게 (약 60%)' }
]

const isColumns = (v: unknown): v is SquadColumns => COLUMN_OPTIONS.some(o => o.value === v)
const isScale = (v: unknown): v is ViewScale => SCALE_OPTIONS.some(o => o.value === v)

/** 저장값 → 보기 설정 (모양이 다르거나 모르는 값은 기본값) */
export function parseViewSettings(raw: unknown): ViewSettings {
  const obj = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {}
  return {
    columns: isColumns(obj.columns) ? obj.columns : DEFAULT_VIEW_SETTINGS.columns,
    scale: isScale(obj.scale) ? obj.scale : DEFAULT_VIEW_SETTINGS.scale
  }
}

/** 파티 목록 그리드 열 (모바일은 항상 1열) */
export function boardGridClass(columns: SquadColumns): string {
  if (columns === '2') return 'grid-cols-1 lg:grid-cols-2'
  if (columns === 'auto') return 'grid-cols-1 xl:grid-cols-2'
  return 'grid-cols-1'
}

/** 전체 레이아웃 최대 폭 (2열이면 넓게) */
export function layoutWidthClass(columns: SquadColumns): string {
  if (columns === '2') return 'max-w-7xl lg:max-w-[1800px]'
  if (columns === 'auto') return 'max-w-7xl xl:max-w-[1800px]'
  return 'max-w-7xl'
}

/** 도감 패널 / 파티 패널 폭 비율 (2열이면 파티 패널을 넓게) */
export function panelWidthClasses(columns: SquadColumns): { pool: string; board: string } {
  if (columns === '2') return { pool: 'lg:w-[35%]', board: 'lg:w-[65%]' }
  if (columns === 'auto') return { pool: 'lg:w-[43%] xl:w-[35%]', board: 'lg:w-[57%] xl:w-[65%]' }
  return { pool: 'lg:w-[43%]', board: 'lg:w-[57%]' }
}

/** 도감 카드 열 수 (작을수록 한 줄에 더 많이) */
export function poolGridClass(scale: ViewScale): string {
  if (scale === 'compact') return 'grid-cols-3 sm:grid-cols-4 md:grid-cols-5'
  if (scale === 'tiny') return 'grid-cols-3 sm:grid-cols-5 md:grid-cols-6'
  return 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4'
}
