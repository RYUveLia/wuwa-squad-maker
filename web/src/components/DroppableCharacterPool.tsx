import { POOL_DROPPABLE_ID } from '../utils/dragData'
import { useDroppable } from '@dnd-kit/core'

interface DroppableCharacterPoolProps {
  children: React.ReactNode
  /** 카드 열 수 클래스 (보기 설정의 크기 배율에 따라 다름) */
  gridClass?: string
}

export function DroppableCharacterPool({ children, gridClass = 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4' }: DroppableCharacterPoolProps) {
  const { setNodeRef } = useDroppable({
    id: POOL_DROPPABLE_ID
  })

  return (
    <div
      ref={setNodeRef}
      className={`${POOL_GRID_CLASS} ${gridClass}`}
    >
      {children}
    </div>
  )
}

// STYLES
const POOL_GRID_CLASS = 'grid gap-1.5 md:gap-2 overflow-y-auto pr-1 mt-4 flex-1 content-start auto-rows-max scrollbar-thin scrollbar-thumb-zinc-800 scrollbar-track-transparent'
