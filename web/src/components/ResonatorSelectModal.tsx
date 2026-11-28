import type { Character } from '../types'
import { ELEMENT_KR_MAP } from '../constants'
import { DraggableCharacterCard } from './DraggableCharacterCard'
import { COMMON_STYLES } from '../styles/theme'
import { getSeasonBuffInfo } from '../utils/character'

interface ResonatorSelectModalProps {
  onSelect: (char: Character) => void
  onClose: () => void
  getAssignedSquadIndices: (charId: string) => number[]
  isCharacterMaxedOut: (charId: string) => boolean
  getMaxDeployment: (charId: string) => number
  filteredCharacters: Character[]
  elements: string[]
  selectedElement: string
  setSelectedElement: (elem: string) => void
  
  // Mini slots preview props
  activeSquadIdx: number
  currentSquad: (Character | null)[]
  onRemoveSlot: (slotIdx: number) => void

  // Ownership states
  onOpenOwnedSettings: () => void

  // Board version
  version: string

  // Hide Maxed Out states
  hideMaxedOut: boolean
  setHideMaxedOut: (val: boolean) => void

  /** 헤더 배지 문구 (기본: "N번 파티") */
  headerLabel?: string
  /** 완료 버튼 문구 (기본: "편성 완료") */
  doneLabel?: string
  /** 후보가 없을 때 안내 문구 */
  emptyMessage?: string
  /** 특수 회로로 피로도를 소진시킨 파티 인덱스 (도감 카드 배지용) */
  getConsumedSquadIdx?: (charId: string) => number | null
}

export function ResonatorSelectModal({
  onSelect,
  onClose,
  getAssignedSquadIndices,
  isCharacterMaxedOut,
  getMaxDeployment,
  filteredCharacters,
  elements,
  selectedElement,
  setSelectedElement,
  activeSquadIdx,
  currentSquad,
  onRemoveSlot,
  onOpenOwnedSettings,
  version,
  hideMaxedOut,
  setHideMaxedOut,
  headerLabel,
  doneLabel = '편성 완료',
  emptyMessage,
  getConsumedSquadIdx
}: ResonatorSelectModalProps) {
  return (
    <div className={COMMON_STYLES.modalOverlay} onClick={onClose}>
      <div
        className={`${COMMON_STYLES.modalContainer} max-w-md max-h-[75vh]`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with Mini slots preview */}
        <div className={SELECT_MODAL_STYLES.header}>
          <div className={SELECT_MODAL_STYLES.headerLeft}>
            <span className={SELECT_MODAL_STYLES.partyBadge}>
              {headerLabel ?? `${activeSquadIdx + 1}번 파티`}
            </span>
            {/* 미니 3 슬롯 */}
            <div className={SELECT_MODAL_STYLES.miniSlotsArea}>
              {currentSquad.map((slotChar, idx) => (
                <div 
                  key={idx} 
                  className={SELECT_MODAL_STYLES.miniSlot(!!slotChar)}
                  onClick={() => slotChar && onRemoveSlot(idx)}
                >
                  {slotChar ? (
                    <>
                      <img
                        src={slotChar.img}
                        alt={slotChar.name}
                        className={SELECT_MODAL_STYLES.miniSlotImg}
                      />
                      <div className={SELECT_MODAL_STYLES.miniSlotRemoveOverlay}>
                        <span className={SELECT_MODAL_STYLES.miniSlotRemoveText}>✕</span>
                      </div>
                    </>
                  ) : (
                    <span className={SELECT_MODAL_STYLES.miniSlotEmptyText}>{idx + 1}</span>
                  )}
                </div>
              ))}
            </div>
          </div>
          <button
            onClick={onClose}
            className={SELECT_MODAL_STYLES.doneBtn}
          >
            {doneLabel}
          </button>
        </div>

        {/* Element Filter */}
        <div className={SELECT_MODAL_STYLES.filterBar}>
          {elements.map((elem) => (
            <button
              key={elem}
              onClick={() => setSelectedElement(elem)}
              className={SELECT_MODAL_STYLES.filterBtn(selectedElement === elem)}
            >
              {ELEMENT_KR_MAP[elem] || elem}
            </button>
          ))}
        </div>

        {/* Owned filter inside Modal */}
        <div className={SELECT_MODAL_STYLES.ownedFilterArea}>
          <button
            onClick={onOpenOwnedSettings}
            className={SELECT_MODAL_STYLES.ownedModalTrigger}
          >
            ⚙️ 보유 설정
          </button>
          
          <div className="flex items-center gap-3">
            <label className={SELECT_MODAL_STYLES.ownedLabel}>
              <input
                type="checkbox"
                checked={hideMaxedOut}
                onChange={(e) => setHideMaxedOut(e.target.checked)}
                className={SELECT_MODAL_STYLES.ownedCheckbox}
              />
              완료 숨기기
            </label>

          </div>
        </div>

        {/* Characters Scroller */}
        <div className={SELECT_MODAL_STYLES.scroller}>
          {filteredCharacters.length === 0 && emptyMessage && (
            <p className="col-span-4 text-center text-xs text-zinc-500 py-6 break-keep">{emptyMessage}</p>
          )}
          {filteredCharacters.map((char) => {
            const assignedSquadIndices = getAssignedSquadIndices(char.id)
            const maxAllowed = getMaxDeployment(char.id)
            const isMaxedOut = isCharacterMaxedOut(char.id)

            return (
              <DraggableCharacterCard
                key={char.id}
                char={char}
                assignedSquadIndices={assignedSquadIndices}
                isMaxedOut={isMaxedOut}
                maxAllowed={maxAllowed}
                onClick={() => onSelect(char)}
                isDraggable={false}
                isSeasonBuff={getSeasonBuffInfo(version).character?.id === char.id}
                consumedSquadIdx={getConsumedSquadIdx?.(char.id) ?? null}
              />
            )
          })}
        </div>
      </div>
    </div>
  )
}

// STYLES (App.tsx Colocation Style Pattern 기조 통일)
const SELECT_MODAL_STYLES = {
  header: 'flex items-center justify-between mb-2.5 flex-shrink-0 bg-[#14141a] p-2 rounded-xl border border-[#262630]',
  headerLeft: 'flex items-center gap-2',
  partyBadge: 'text-[10px] font-black font-mono text-amber-400 bg-amber-950/60 px-1.5 py-0.5 rounded border border-amber-800/40 select-none',
  miniSlotsArea: 'flex gap-1.5 select-none',
  miniSlot: (isAssigned: boolean) => `w-8 h-8 rounded-lg overflow-hidden border flex items-center justify-center relative group cursor-pointer transition-all ${
    isAssigned ? 'border-amber-400 bg-[#14141a] shadow-md shadow-amber-950/20' : 'border-dashed border-[#262630] bg-[#09090d]/60'
  }`,
  miniSlotImg: 'w-full h-full object-cover',
  miniSlotRemoveOverlay: 'absolute inset-0 bg-rose-950/80 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity',
  miniSlotRemoveText: 'text-[10px] font-black text-rose-400',
  miniSlotEmptyText: 'text-[10px] text-zinc-600 font-bold',
  doneBtn: 'text-[10px] sm:text-xs font-extrabold text-zinc-950 bg-amber-400 hover:bg-amber-300 border border-amber-400/50 px-3.5 py-1.5 rounded-lg cursor-pointer shadow-md active:scale-95 transition-all',
  filterBar: 'flex flex-wrap justify-center gap-1 bg-[#14141a] p-1 rounded-lg border border-[#262630] mb-2 flex-shrink-0',
  filterBtn: (isActive: boolean) => `px-2 py-0.5 sm:px-2.5 sm:py-1 text-[10px] sm:text-xs font-bold rounded-md transition-all duration-200 cursor-pointer ${
    isActive ? 'bg-amber-400 text-zinc-950 shadow-sm' : 'text-zinc-400 hover:text-zinc-200'
  }`,
  ownedFilterArea: 'flex justify-between items-center px-1 mb-2.5 select-none flex-shrink-0',
  ownedModalTrigger: COMMON_STYLES.subBtn,
  ownedLabel: COMMON_STYLES.checkboxLabel,
  ownedCheckbox: COMMON_STYLES.checkboxInput,
  scroller: 'grid grid-cols-4 gap-1.5 justify-items-center overflow-y-auto flex-1 pr-1 pb-4 scrollbar-thin scrollbar-thumb-zinc-800 scrollbar-track-transparent'
}
