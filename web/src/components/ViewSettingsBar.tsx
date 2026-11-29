import type { ViewSettingsApi } from '../hooks/useViewSettings'
import { COLUMN_OPTIONS, SCALE_OPTIONS } from '../utils/viewSettings'

interface Option<T extends string> {
  value: T
  label: string
  title: string
}

function Segmented<T extends string>({ options, value, onChange }: { options: Option<T>[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className={STYLES.segmented}>
      {options.map(opt => (
        <button key={opt.value} type="button" title={opt.title} onClick={() => onChange(opt.value)} className={STYLES.segmentBtn(opt.value === value)}>
          {opt.label}
        </button>
      ))}
    </div>
  )
}

/** 파티 보드 보기 설정: 열 수(데스크톱 전용) + 크기 배율 */
export function ViewSettingsBar({ view }: { view: ViewSettingsApi }) {
  return (
    <div className={STYLES.bar}>
      <div className={`${STYLES.group} hidden lg:flex`}>
        <span className={STYLES.label}>파티 열</span>
        <Segmented options={COLUMN_OPTIONS} value={view.columns} onChange={view.setColumns} />
      </div>
      <div className={STYLES.group}>
        <span className={STYLES.label}>크기</span>
        <Segmented options={SCALE_OPTIONS} value={view.scale} onChange={view.setScale} />
      </div>
    </div>
  )
}

const STYLES = {
  bar: 'flex items-center justify-end gap-3 sm:gap-4 px-1 select-none flex-shrink-0',
  group: 'flex items-center gap-1.5',
  label: 'text-[10px] sm:text-[11px] font-bold text-zinc-500 whitespace-nowrap',
  segmented: 'flex bg-[#14141a] border border-[#262630] rounded-lg p-0.5',
  segmentBtn: (active: boolean) =>
    `px-2 py-0.5 text-[10px] sm:text-[11px] font-bold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
      active ? 'bg-amber-400 text-zinc-950' : 'text-zinc-400 hover:text-zinc-200'
    }`
}
