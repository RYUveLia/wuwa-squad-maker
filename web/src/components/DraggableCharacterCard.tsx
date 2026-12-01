import { useDraggable } from '@dnd-kit/core'
import type { Character } from '../types'
import { ELEMENT_KR_MAP } from '../constants'
import { FlameMark } from './FlameMark'

interface DraggableCharacterCardProps {
  char: Character
  assignedSquadIndices: number[]
  onClick: () => void
  isMaxedOut: boolean
  maxAllowed: number
  isDraggable?: boolean
  isSeasonBuff?: boolean
  /** 특수 회로로 피로도를 소진시킨 파티 인덱스 (없으면 null) */
  consumedSquadIdx?: number | null
}

export function DraggableCharacterCard({
  char,
  assignedSquadIndices,
  onClick,
  isMaxedOut,
  maxAllowed,
  isDraggable = true,
  isSeasonBuff = false,
  consumedSquadIdx = null
}: DraggableCharacterCardProps) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `pool-char-${char.id}`,
    data: { isPool: true, char },
    disabled: isMaxedOut || !isDraggable,
  })

  const style = undefined

  const isAssigned = assignedSquadIndices.length > 0

  const rarityBorder = char.rarity === 5
    ? 'hover:border-amber-500/50 hover:shadow-amber-500/5'
    : 'hover:border-purple-500/50 hover:shadow-purple-500/5'

  const elementColor =
    char.element === 'Spectro' ? 'text-amber-400 border-amber-900/50 bg-amber-950/40' :
    char.element === 'Aero' ? 'text-emerald-400 border-emerald-900/50 bg-emerald-950/40' :
    char.element === 'Electro' ? 'text-violet-400 border-violet-900/50 bg-violet-950/40' :
    char.element === 'Fusion' ? 'text-rose-400 border-rose-900/50 bg-rose-950/40' :
    char.element === 'Glacio' ? 'text-cyan-400 border-cyan-900/50 bg-cyan-950/40' :
    char.element === 'Havoc' ? 'text-fuchsia-400 border-fuchsia-900/50 bg-fuchsia-950/40' :
    'text-slate-400 border-slate-900/50 bg-slate-950/40'

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...(isDraggable ? listeners : {})}
      {...(isDraggable ? attributes : {})}
      onClick={() => {
        if (isMaxedOut && assignedSquadIndices.length === 0) return
        onClick()
      }}
      className={`${CONTAINER_CLASS(isMaxedOut, isDragging)} ${rarityBorder}`}
    >
      <div className={IMAGE_WRAPPER_CLASS}>
        <img
          src={char.img}
          alt={char.name}
          className={`${IMAGE_CLASS} ${consumedSquadIdx !== null ? 'grayscale' : ''}`}
          draggable="false"
        />
        
        {/* 피로도 소진: 게임 화면처럼 회색 초상화 + 왼쪽 아래 불꽃 표식 */}
        {consumedSquadIdx !== null && (
          <div className={CONSUMED_OVERLAY_CLASS}>
            <span className={CONSUMED_BADGE_CLASS}>
              P{consumedSquadIdx + 1} 피로도 0
            </span>
            <FlameMark className={FLAME_CLASS} />
          </div>
        )}

        {isAssigned && (
          <div className={DEPLOYED_OVERLAY_CLASS(isMaxedOut)}>
            <span className={DEPLOYED_BADGE_CLASS}>
              P{assignedSquadIndices.map(i => i + 1).join(',')}
            </span>
          </div>
        )}
      </div>
      <div className={NAME_CLASS}>
        {char.name}
      </div>
      
      {/* 속성을 이름 아래에 배치 */}
      <div className={TAG_AREA_CLASS}>
        <span className={ELEMENT_BADGE_CLASS(elementColor)}>
          {ELEMENT_KR_MAP[char.element] || char.element}
        </span>
        {maxAllowed === 2 && (
          <span className={LIMIT2_BADGE_CLASS}>
            {isSeasonBuff ? '2회 (시즌)' : '2회'}
          </span>
        )}
      </div>
    </div>
  )
}

// STYLES
const CONTAINER_CLASS = (isMaxedOut: boolean, isDragging: boolean) => {
  const isDimmed = isMaxedOut
  return `bg-[#14141a]/80 border border-[#262630] rounded-xl sm:rounded-2xl p-1 sm:p-1.5 md:p-2 flex flex-col items-center select-none group transition-all duration-200 h-fit ${
    isDimmed ? 'opacity-30 border-zinc-900 cursor-not-allowed' : 'cursor-grab active:cursor-grabbing hover:bg-[#1a1a22] hover:border-amber-400/40 hover:shadow-md'
  } ${isDragging ? 'scale-95 border-amber-400/80 shadow-2xl' : ''}`
}

const IMAGE_WRAPPER_CLASS = 'aspect-square w-full bg-[#09090d] rounded-lg sm:rounded-xl overflow-hidden relative'
const IMAGE_CLASS = 'w-full h-full object-cover transition-transform duration-300 group-hover:scale-105'
const DEPLOYED_OVERLAY_CLASS = (isMaxedOut: boolean) => `absolute inset-0 flex items-center justify-center pointer-events-none transition-all ${
  isMaxedOut ? 'bg-black/75' : 'bg-transparent'
}`
const CONSUMED_OVERLAY_CLASS = 'absolute inset-0 flex items-center justify-center pointer-events-none bg-black/55'
const FLAME_CLASS = 'absolute left-0.5 bottom-0.5 w-[28%] h-[28%]'
const DEPLOYED_BADGE_CLASS = 'text-[9.5px] sm:text-xs md:text-sm font-extrabold text-amber-400 tracking-wider bg-[#09090d] border border-amber-500/40 px-1.5 sm:px-2.5 py-0.5 rounded shadow select-none'
const CONSUMED_BADGE_CLASS = 'text-[9.5px] sm:text-xs md:text-sm font-extrabold text-rose-300 tracking-wider bg-[#09090d] border border-rose-500/50 px-1.5 sm:px-2.5 py-0.5 rounded shadow select-none whitespace-nowrap'
const NAME_CLASS = 'mt-1 text-[10.5px] sm:text-xs md:text-[13px] font-bold text-zinc-300 group-hover:text-zinc-100 transition-colors truncate w-full text-center whitespace-nowrap overflow-hidden leading-tight'
const TAG_AREA_CLASS = 'mt-1 select-none flex flex-wrap items-center justify-center gap-0.5 sm:gap-1 w-full font-bold'
const ELEMENT_BADGE_CLASS = (elementColor: string) => `px-1 sm:px-1.5 py-0.5 rounded border text-[9px] sm:text-[10.5px] md:text-[11px] whitespace-nowrap leading-none ${elementColor}`
const LIMIT2_BADGE_CLASS = 'text-[9px] sm:text-[10.5px] md:text-[11px] font-extrabold text-emerald-400 bg-emerald-950/40 border border-emerald-900/40 px-1 sm:px-1.5 py-0.5 rounded whitespace-nowrap leading-none'
