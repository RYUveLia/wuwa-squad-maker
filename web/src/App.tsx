import { useState } from 'react'
import { DndContext, DragOverlay } from '@dnd-kit/core'

import { useSquadState } from './hooks/useSquadState'
import { TurnstileGate } from './components/TurnstileGate'
import { AppHeader } from './components/layout/AppHeader'
import { ResonatorPoolPanel } from './components/layout/ResonatorPoolPanel'
import { SquadBoardPanel } from './components/layout/SquadBoardPanel'
import { AppModals } from './components/layout/AppModals'
import { DragPreview } from './components/layout/DragPreview'
import { layoutWidthClass, panelWidthClasses } from './utils/viewSettings'

function App() {
  const state = useSquadState()
  const [isVerified, setIsVerified] = useState(false)

  const panelWidths = panelWidthClasses(state.view.columns)

  if (!isVerified) {
    return <TurnstileGate onVerify={() => setIsVerified(true)} />
  }

  return (
    <DndContext sensors={state.dnd.sensors} onDragStart={state.dnd.handleDragStart} onDragEnd={state.dnd.handleDragEnd}>
      <div className={LAYOUT_STYLES.wrapper}>
        <AppHeader
          currentVersion={state.boards.currentVersion}
          versions={state.boards.versions}
          onSelectVersion={state.boards.switchVersion}
        />

        {/* 파티 2열이면 레이아웃을 넓히고 파티 패널 비율을 키운다 (보기 설정) */}
        <div className={`${LAYOUT_STYLES.splitGrid} ${layoutWidthClass(state.view.columns)}`}>
          <ResonatorPoolPanel state={state} className={`${LAYOUT_STYLES.leftColumn} ${panelWidths.pool}`} />
          <SquadBoardPanel state={state} className={`${LAYOUT_STYLES.rightColumn} ${panelWidths.board}`} />
        </div>

        <AppModals state={state} />
      </div>

      <DragOverlay dropAnimation={null}>
        {state.dnd.activeDragChar ? <DragPreview char={state.dnd.activeDragChar} /> : null}
      </DragOverlay>
    </DndContext>
  )
}

export default App

// STYLES (ads-admin Colocation Style Pattern)
const LAYOUT_STYLES = {
  wrapper: 'min-h-screen bg-[#09090d] text-zinc-100 flex flex-col items-center py-3 px-2 sm:py-6 sm:px-4 font-sans selection:bg-amber-400 selection:text-black animate-fade-in max-w-full',
  splitGrid: 'w-full flex flex-col lg:flex-row gap-3 lg:gap-6 items-stretch flex-1',
  leftColumn: 'w-full bg-[#121217]/70 border border-[#262630] rounded-2xl p-4 md:p-5 backdrop-blur-sm shadow-xl flex flex-col max-h-none lg:max-h-[76vh] lg:overflow-hidden',
  rightColumn: 'w-full flex flex-col gap-3 lg:gap-4 max-h-none lg:max-h-[76vh] lg:overflow-hidden'
}
