import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { DroppableSquadSlot } from './DroppableSquadSlot'
import type { Character } from '../types'
import { resolveCircuitBuff } from '../constants/circuitBuffs'
import { DroppableConsumedSlot } from './DroppableConsumedSlot'
import { FlameMark } from './FlameMark'

interface SortableSquadRowProps {
  id: string
  squadIdx: number
  squad: (Character | null)[]
  circuitBuffId?: string | null
  /** 특수 회로 피로도 소진 공명자 3칸 */
  consumedSlots?: (Character | null)[]
  version: string
  handleRemoveCharacter: (squadIdx: number, slotIdx: number) => void
  handleDeleteSquad: (squadIdx: number) => void
  onSlotClick?: (squadIdx: number, slotIdx: number) => void
  onCircuitBuffClick?: (squadIdx: number) => void
  onConsumedEmptyClick?: (squadIdx: number) => void
  onRemoveConsumed?: (squadIdx: number, slotIdx: number) => void
}

export function SortableSquadRow({
  id,
  squadIdx,
  squad,
  circuitBuffId,
  consumedSlots = [null, null, null],
  version,
  handleRemoveCharacter,
  handleDeleteSquad,
  onSlotClick,
  onCircuitBuffClick,
  onConsumedEmptyClick,
  onRemoveConsumed
}: SortableSquadRowProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id })
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 50 : ('auto' as const),
  }
  const numStr = String(squadIdx + 1).padStart(2, '0')
  const resolvedBuff = resolveCircuitBuff(circuitBuffId)
  const selectedBuff = resolvedBuff?.buff ?? null
  // 보드 버전과 다른 버전의 회로(레거시 저장값 등)일 때만 버전 배지 표시
  const isOtherVersionBuff = !!resolvedBuff && resolvedBuff.version !== version
  const isSpecial = !!selectedBuff?.special
  const consumedCount = consumedSlots.filter(Boolean).length

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={SQUAD_LIST_STYLES.row}
      data-capture-exclude={squad.every(char => char === null) ? 'true' : 'false'}
    >
      <div className={SQUAD_LIST_STYLES.rowInner}>
      {/* Left: Drag Handle + Number */}
      <div className={SQUAD_LIST_STYLES.numberBadgeArea}>
        <span
          {...attributes}
          {...listeners}
          className="cursor-grab active:cursor-grabbing text-zinc-600 hover:text-amber-400 transition-colors text-lg md:text-xl select-none touch-none"
          title="드래그하여 순서 변경"
        >
          ☰
        </span>
        <span className={SQUAD_LIST_STYLES.numberText}>
          {numStr}
        </span>
      </div>

      {/* Center: Slots Row + Circuit Buff (+ 특수 회로 피로도 소진 공명자) */}
      <div className={SQUAD_LIST_STYLES.centerColumn}>
      <div className={SQUAD_LIST_STYLES.slotsArea}>
        {squad.map((char, slotIdx) => (
          <DroppableSquadSlot
            key={slotIdx}
            id={`party-${squadIdx}-slot-${slotIdx}`}
            char={char}
            onRemove={() => handleRemoveCharacter(squadIdx, slotIdx)}
            squadIdx={squadIdx}
            slotIdx={slotIdx}
            onSlotClick={onSlotClick}
          />
        ))}

        {/* Circuit Buff Slot (Always available) */}
        <div className="flex items-center justify-center pl-1 sm:pl-2 border-l border-[#262630]/80">
          <button
            type="button"
            onClick={() => onCircuitBuffClick && onCircuitBuffClick(squadIdx)}
            className={`squad-circuit rounded-lg sm:rounded-2xl flex flex-col items-center justify-center p-1 sm:p-1.5 transition-all duration-200 cursor-pointer group relative bg-[#0e0e13] ${
              isSpecial
                ? 'border border-solid border-rose-500/70 hover:border-rose-400 shadow-[0_0_12px_rgba(244,63,94,0.15)]'
                : selectedBuff
                  ? 'border border-solid border-[#262630] hover:border-zinc-500'
                  : 'border border-dashed border-[#262630] hover:border-zinc-500'
            }`}
            title={resolvedBuff ? `특이점 확장 회로 버프 (${resolvedBuff.version}): ${resolvedBuff.buff.name}` : '회로 버프 선택'}
          >
            {resolvedBuff && selectedBuff ? (
              <div className="w-full h-full flex items-center justify-center p-0.5 sm:p-1">
                <img
                  src={selectedBuff.iconUrl}
                  alt={selectedBuff.name}
                  className="w-full h-full object-contain filter drop-shadow group-hover:scale-105 transition-transform duration-200"
                />
                {isSpecial && !isOtherVersionBuff && <FlameMark className="absolute top-0.5 right-0.5 w-[26%] h-[26%]" />}
                {isSpecial && (
                <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 px-1 rounded bg-rose-950/90 border border-rose-700/60 text-[7.5px] sm:text-[9px] lg:text-[10px] font-extrabold text-rose-300 leading-tight select-none whitespace-nowrap">
                  특수
                </span>
                )}
                {isOtherVersionBuff && (
                <span className="absolute top-0.5 right-0.5 sm:top-1 sm:right-1 px-1 rounded bg-zinc-950/85 border border-[#262630] text-[7.5px] sm:text-[9px] lg:text-[10px] font-extrabold font-mono text-amber-400 leading-tight select-none">
                  {resolvedBuff.version}
                </span>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center text-zinc-500 group-hover:text-amber-400 transition-colors select-none gap-0.5 sm:gap-1">
                <img
                  src="/circuits/T_Iconpropertyredattack_UI.webp"
                  alt="회로 선택"
                  className="w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6 object-contain opacity-40 group-hover:opacity-90 group-hover:scale-110 transition-all"
                />
                <span className="text-[7.5px] sm:text-[9px] font-bold tracking-tighter whitespace-nowrap">
                  회로 선택
                </span>
              </div>
            )}
          </button>
        </div>
      </div>

      {isSpecial && (
        <div className={SQUAD_LIST_STYLES.consumedStrip}>
          <span className={SQUAD_LIST_STYLES.consumedLabel}>
            피로도 소진 <span className="text-zinc-500 font-bold">({consumedCount}/3 · 한정 5성)</span>
          </span>
          <div className="flex gap-1 sm:gap-1.5">
            {consumedSlots.map((char, slotIdx) => (
              <DroppableConsumedSlot
                key={slotIdx}
                squadIdx={squadIdx}
                slotIdx={slotIdx}
                char={char}
                onEmptyClick={(idx) => onConsumedEmptyClick?.(idx)}
                onRemove={(idx, sIdx) => onRemoveConsumed?.(idx, sIdx)}
              />
            ))}
          </div>
        </div>
      )}
      </div>

      {/* Right: Actions */}
      <div className={SQUAD_LIST_STYLES.actionArea}>
        <button
          onClick={() => handleDeleteSquad(squadIdx)}
          className={SQUAD_LIST_STYLES.deleteBtn}
          title="파티 제거"
        >
          제거
        </button>
      </div>
      </div>
    </div>
  )
}

const SQUAD_LIST_STYLES = {
  row: 'squad-row bg-transparent lg:bg-[#14141a]/70 border-b border-zinc-900 lg:border lg:border-[#262630] rounded-none lg:rounded-2xl shadow-none lg:shadow-md animate-scale-up select-none',
  rowInner: 'squad-row-inner flex flex-row items-center justify-between w-full',
  numberBadgeArea: 'squad-row-numarea flex items-center select-none flex-shrink-0',
  numberText: 'squad-row-number font-black font-mono text-zinc-500 tracking-wider',
  centerColumn: 'flex flex-col items-center gap-1.5 sm:gap-2 flex-1 min-w-0',
  slotsArea: 'squad-row-slots flex flex-row w-full justify-center',
  consumedStrip: 'flex items-center justify-center gap-2 sm:gap-3 px-2 py-1 rounded-lg sm:rounded-xl bg-rose-950/15 border border-rose-900/40',
  consumedLabel: 'text-[9px] sm:text-[11px] font-extrabold text-rose-300 whitespace-nowrap select-none',
  actionArea: 'flex items-center justify-end select-none flex-shrink-0 min-w-[36px] sm:min-w-[48px]',
  deleteBtn: 'text-[9.5px] sm:text-[11px] lg:text-[12px] font-bold text-rose-400 hover:text-rose-300 bg-rose-950/20 hover:bg-rose-950/40 border border-rose-900/40 px-2 sm:px-2.5 py-1 rounded-lg cursor-pointer transition-colors whitespace-nowrap',
}

