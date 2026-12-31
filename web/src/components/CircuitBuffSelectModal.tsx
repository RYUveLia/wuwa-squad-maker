import { useEffect } from 'react'
import {
  CIRCUIT_BUFFS_BY_VERSION,
  SPECIAL_CIRCUIT_BUFFS_BY_VERSION,
  resolveCircuitBuff,
  toCircuitBuffKey,
  type CircuitBuff
} from '../constants/circuitBuffs'
import { COMMON_STYLES } from '../styles/theme'
import { MAX_SPECIAL_CIRCUIT_SQUADS } from '../utils/specialCircuit'
import { FlameMark } from './FlameMark'

interface CircuitBuffSelectModalProps {
  squadIdx: number
  selectedBuffId: string | null
  version: string
  /** 이 파티가 특수 회로를 고를 수 있는지 (다른 파티가 이미 최대 수만큼 쓰면 false) */
  specialAvailable: boolean
  onSelectBuff: (squadIdx: number, buffId: string | null) => void
  onClose: () => void
}

export function CircuitBuffSelectModal({
  squadIdx,
  selectedBuffId,
  version,
  specialAvailable,
  onSelectBuff,
  onClose
}: CircuitBuffSelectModalProps) {
  // ESC 키로 모달 닫기
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  // 선택된 버전 보드의 회로 버프만 노출
  const selected = resolveCircuitBuff(selectedBuffId)
  const buffsOfVersion = CIRCUIT_BUFFS_BY_VERSION[version] ?? []
  const specialBuffsOfVersion = SPECIAL_CIRCUIT_BUFFS_BY_VERSION[version] ?? []

  const handleSelect = (buff: CircuitBuff) => {
    // 이미 선택된 버프를 다시 누르면 선택 해제
    const isSame = selected?.version === version && selected.buff.id === buff.id
    onSelectBuff(squadIdx, isSame ? null : toCircuitBuffKey(version, buff.id))
    onClose()
  }

  const handleClear = () => {
    onSelectBuff(squadIdx, null)
    onClose()
  }

  const renderBuffCard = (buff: CircuitBuff, disabled: boolean) => {
    const isSelected = selected?.version === version && selected.buff.id === buff.id

    return (
      <button
        key={buff.id}
        type="button"
        onClick={() => !disabled && handleSelect(buff)}
        disabled={disabled}
        className={`flex flex-col text-left p-3 sm:p-3.5 rounded-xl border transition-all duration-200 relative group ${
          disabled ? 'opacity-40 cursor-not-allowed bg-[#14141a] border-[#262630]' : 'cursor-pointer'
        } ${
          disabled
            ? ''
            : isSelected
              ? 'bg-amber-950/20 border-amber-400 shadow-[0_0_15px_rgba(251,189,35,0.15)] ring-1 ring-amber-400/50'
              : buff.special
                ? 'bg-rose-950/10 border-rose-900/60 hover:bg-rose-950/20 hover:border-rose-500/60'
                : 'bg-[#14141a] border-[#262630] hover:bg-[#1a1a22] hover:border-zinc-700'
        }`}
      >
        {/* Header with Icon & Title */}
        <div className="flex items-center gap-3">
          <div className={`relative w-11 h-11 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center p-1.5 flex-shrink-0 transition-transform duration-200 group-hover:scale-105 ${
            isSelected ? 'bg-amber-400/20 border border-amber-400/50' : 'bg-[#09090d] border border-[#262630]'
          }`}>
            <img 
              src={buff.iconUrl} 
              alt={buff.name} 
              className="w-full h-full object-contain filter drop-shadow"
              crossOrigin="anonymous"
            />
            {buff.special && <FlameMark className="absolute -top-1 -right-1 w-4 h-4" />}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-1">
              <h3 className={`text-xs sm:text-sm font-bold truncate ${
                isSelected ? 'text-amber-400' : 'text-zinc-100 group-hover:text-amber-300'
              }`}>
                {buff.name}
              </h3>
              {isSelected && (
                <span className="text-[10px] font-extrabold text-amber-400 bg-amber-950/50 border border-amber-500/40 px-1.5 py-0.5 rounded">
                  선택됨
                </span>
              )}
            </div>
            <p className="text-[9.5px] sm:text-[10px] text-zinc-500 font-mono truncate">
              {buff.nameEn}
            </p>
          </div>
        </div>

        {/* Description */}
        <div className="mt-2.5 pt-2 border-t border-[#262630]/60 flex-1">
          <p className="text-[11px] sm:text-xs text-zinc-300 leading-relaxed break-keep whitespace-pre-line">
            {buff.description}
          </p>
        </div>
      </button>
    )
  }

  return (
    <div className={COMMON_STYLES.modalOverlay} onClick={onClose}>
      <div 
        className={`${COMMON_STYLES.modalContainer} max-w-2xl w-full p-4 sm:p-6 animate-scale-up`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 sm:pb-4 border-b border-[#262630]">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-amber-400 font-bold text-xs sm:text-sm px-2 py-0.5 rounded bg-amber-950/40 border border-amber-800/40">
                {squadIdx + 1}번 파티
              </span>
              <h2 className="text-base sm:text-xl font-black text-zinc-100 tracking-tight">
                {version} 특이점 확장 회로 버프
              </h2>
            </div>
            <p className="text-[11px] sm:text-xs text-zinc-400 mt-1">
              파티에 적용할 {version} 시즌 회로 버프를 선택해 주세요.
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-zinc-500 hover:text-zinc-200 text-lg sm:text-xl transition-colors cursor-pointer px-1 leading-none select-none"
            title="닫기"
          >
            ✕
          </button>
        </div>

        {/* Buff Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3.5 my-4 max-h-[60vh] overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-zinc-800 scrollbar-track-transparent">
          {buffsOfVersion.map(buff => renderBuffCard(buff, false))}
          {buffsOfVersion.length === 0 && (
            <p className="sm:col-span-2 py-6 text-center text-xs sm:text-sm text-zinc-500 break-keep">
              {version} 회로 버프는 아직 공개되지 않았습니다.
            </p>
          )}

          {specialBuffsOfVersion.length > 0 && (
            <div className="sm:col-span-2 mt-1 pt-3 border-t border-[#262630]">
              <h3 className="text-xs sm:text-sm font-black text-rose-300">특수 회로</h3>
              <p className="text-[10.5px] sm:text-[11px] text-zinc-400 mt-0.5 break-keep">
                「연산 지원」을 사용하려면 보유 중인 지정 5성 공명자 중 피로도를 한 번도 소모하지 않은 3명을 선택해야 합니다.
                선택한 공명자 3명의 피로도를 모두 소모하면 현재 출전 중인 파티에 특수 버프가 제공됩니다. 각 도전 단계마다 최대 {MAX_SPECIAL_CIRCUIT_SQUADS}회 사용할 수 있습니다.
                {!specialAvailable && <span className="text-rose-400 font-bold"> 남은 사용 횟수: 0 (다른 {MAX_SPECIAL_CIRCUIT_SQUADS}개 파티에서 사용 중)</span>}
              </p>
            </div>
          )}
          {specialBuffsOfVersion.map(buff => renderBuffCard(buff, !specialAvailable))}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between pt-3 border-t border-[#262630]">
          {selectedBuffId ? (
            <button
              onClick={handleClear}
              className="px-3 py-1.5 text-xs font-bold text-rose-400 hover:text-rose-300 bg-rose-950/20 hover:bg-rose-950/40 border border-rose-900/40 rounded-lg cursor-pointer transition-colors"
            >
              버프 선택 해제
            </button>
          ) : (
            <div />
          )}

          <button
            onClick={onClose}
            className={COMMON_STYLES.confirmBtn}
          >
            확인
          </button>
        </div>
      </div>
    </div>
  )
}
