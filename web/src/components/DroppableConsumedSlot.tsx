import { useDroppable } from '@dnd-kit/core'
import type { Character } from '../types'
import { consumedSlotId } from '../utils/specialCircuit'

interface DroppableConsumedSlotProps {
  squadIdx: number
  slotIdx: number
  char: Character | null
  /** 빈 칸 클릭: 피로도 초기화 공명자 선택 시트 열기 */
  onEmptyClick: (squadIdx: number) => void
  /** 채워진 칸 클릭: 피로도 초기화 해제 */
  onRemove: (squadIdx: number, slotIdx: number) => void
}

/** 특수 회로 피로도 초기화 공명자 칸 (도감 카드를 끌어다 놓거나 클릭해서 선택) */
export function DroppableConsumedSlot({ squadIdx, slotIdx, char, onEmptyClick, onRemove }: DroppableConsumedSlotProps) {
  const { isOver, setNodeRef } = useDroppable({ id: consumedSlotId(squadIdx, slotIdx) })

  return (
    <button
      ref={setNodeRef}
      type="button"
      onClick={() => (char ? onRemove(squadIdx, slotIdx) : onEmptyClick(squadIdx))}
      className={SLOT_CLASS(isOver, !!char)}
      title={char ? `${char.name} (피로도 초기화) — 클릭하여 해제` : '피로도를 초기화할 한정 5성 공명자 선택'}
    >
      {char ? (
        <>
          <img src={char.img} alt={char.name} className="w-full h-full object-cover grayscale-[60%] opacity-80" draggable="false" />
          <span className="absolute inset-x-0 bottom-0 bg-black/70 text-[7px] sm:text-[8px] lg:text-[9px] font-extrabold text-rose-300 leading-tight py-px truncate px-0.5">
            {char.name}
          </span>
        </>
      ) : (
        <span className={`text-[10px] sm:text-xs font-black ${isOver ? 'text-rose-300' : 'text-zinc-600 group-hover:text-rose-300'}`}>＋</span>
      )}
    </button>
  )
}

const SLOT_CLASS = (isOver: boolean, filled: boolean) =>
  `w-9 h-9 sm:w-11 sm:h-11 lg:w-12 lg:h-12 rounded-md sm:rounded-lg overflow-hidden relative flex items-center justify-center cursor-pointer group transition-all border ${
    isOver
      ? 'border-rose-400 bg-rose-400/10'
      : filled
        ? 'border-rose-900/60 bg-[#0e0e13] hover:border-rose-400/70'
        : 'border-dashed border-rose-900/50 bg-[#0e0e13]/80 hover:border-rose-400/60'
  }`
