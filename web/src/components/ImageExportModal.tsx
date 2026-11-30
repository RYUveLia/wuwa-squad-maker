import { useState, useRef, useEffect } from 'react'
import { COMMON_STYLES } from '../styles/theme'
import type { Character } from '../types'
import { resolveCircuitBuff } from '../constants/circuitBuffs'
import { LEAK_VERSIONS } from '../constants/versions'
import { FlameMark } from './FlameMark'

interface ImageExportModalProps {
  isOpen: boolean
  squads: (Character | null)[][]
  circuitBuffs?: (string | null)[]
  /** 파티별 특수 회로 피로도 소진 공명자 */
  consumedSlots?: (Character | null)[][]
  version: string
  onClose: () => void
  showToast: (msg: string) => void
}

export function ImageExportModal({
  isOpen,
  squads,
  circuitBuffs,
  consumedSlots,
  version,
  onClose,
  showToast
}: ImageExportModalProps) {
  const [isProcessing, setIsProcessing] = useState(false)
  const boardRef = useRef<HTMLDivElement>(null)
  const previewWrapperRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)
  const [boardHeight, setBoardHeight] = useState(0)

  // ESC 키로 모달 닫기
  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  // 활성화된 파티 목록
  const activeSquadsWithIndex = squads
    .map((squad, idx) => ({ squad, idx }))
    .filter(({ squad }) => squad.some((char) => char !== null))

  const displaySquads =
    activeSquadsWithIndex.length > 0
      ? activeSquadsWithIndex
      : [{ squad: [null, null, null], idx: 0 }]

  const currentDateStr = new Date().toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  })

  // 모바일 및 좁은 화면에서의 2xN 캡처 보드 반응형 축소 스케일링 계산
  useEffect(() => {
    if (!isOpen) return

    const updateScale = () => {
      if (previewWrapperRef.current && boardRef.current) {
        const containerWidth = previewWrapperRef.current.clientWidth - 16
        const targetWidth = 920
        const newScale = containerWidth < targetWidth ? Math.max(0.2, containerWidth / targetWidth) : 1
        setScale(newScale)
        setBoardHeight(boardRef.current.offsetHeight)
      }
    }

    updateScale()

    const observer = new ResizeObserver(() => {
      updateScale()
    })

    if (previewWrapperRef.current) {
      observer.observe(previewWrapperRef.current)
    }
    if (boardRef.current) {
      observer.observe(boardRef.current)
    }

    window.addEventListener('resize', updateScale)

    return () => {
      observer.disconnect()
      window.removeEventListener('resize', updateScale)
    }
  }, [isOpen, displaySquads.length])

  if (!isOpen) return null

  // PNG 다운로드 핸들러
  const handleDownload = async () => {
    if (!boardRef.current || isProcessing) return
    setIsProcessing(true)
    showToast('파티 배치도 이미지 생성 중...')

    try {
      const { toPng } = await import('html-to-image')
      const dataUrl = await toPng(boardRef.current, {
        backgroundColor: '#09090d',
        pixelRatio: 2,
        cacheBust: true
      })

      const link = document.createElement('a')
      link.download = `wuwa-matrix-squad-v${version}-${new Date().toISOString().slice(0, 10)}.png`
      link.href = dataUrl
      link.click()
      showToast('파티 배치도가 이미지(PNG)로 저장되었습니다!')
    } catch (err) {
      console.error(err)
      showToast('이미지 저장 중 오류가 발생했습니다.')
    } finally {
      setIsProcessing(false)
    }
  }

  // 클립보드 복사 핸들러
  const handleCopyClipboard = async () => {
    if (!boardRef.current || isProcessing) return
    setIsProcessing(true)
    showToast('이미지를 클립보드에 복사하는 중...')

    try {
      const { toBlob } = await import('html-to-image')
      const blob = await toBlob(boardRef.current, {
        backgroundColor: '#09090d',
        pixelRatio: 2,
        cacheBust: true
      })

      if (blob && navigator.clipboard && window.ClipboardItem) {
        await navigator.clipboard.write([
          new ClipboardItem({ 'image/png': blob })
        ])
        showToast('이미지가 클립보드에 복사되었습니다!')
      } else {
        throw new Error('Clipboard API unsupported')
      }
    } catch (err) {
      console.error(err)
      showToast('클립보드 복사를 지원하지 않는 브라우저입니다. 다운로드를 이용해 주세요.')
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <div
      className={COMMON_STYLES.modalOverlay}
      onClick={onClose}
    >
      <div
        className={`${COMMON_STYLES.modalContainer} max-w-5xl w-full max-h-[90vh] flex flex-col p-3 sm:p-6 shadow-2xl`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className={MODAL_STYLES.header}>
          <div className="flex items-center gap-2">
            <span className="text-amber-400 font-bold text-sm sm:text-base">📸</span>
            <h2 className={MODAL_STYLES.title}>파티 배치도 이미지 저장</h2>
          </div>
          <button
            onClick={onClose}
            className={MODAL_STYLES.closeButton}
            title="닫기"
          >
            ✕
          </button>
        </div>

        {/* Scrollable Preview Area */}
        <div
          ref={previewWrapperRef}
          className={MODAL_STYLES.previewArea}
        >
          <div
            className="flex justify-center items-start w-full"
            style={
              scale < 1 && boardHeight > 0
                ? {
                    height: `${Math.ceil(boardHeight * scale) + 16}px`,
                    overflow: 'hidden',
                    padding: '8px 0'
                  }
                : { padding: '16px' }
            }
          >
            <div
              style={
                scale < 1
                  ? {
                      transform: `scale(${scale})`,
                      transformOrigin: 'top center',
                      width: '920px',
                      flexShrink: 0
                    }
                  : undefined
              }
            >
              {/* Capture Target Canvas */}
              <div
                ref={boardRef}
                className={MODAL_STYLES.boardContainer}
              >
                {/* Header Title Banner */}
                <div className={MODAL_STYLES.boardHeader}>
                  <div>
                    <h1 className={MODAL_STYLES.boardTitle}>
                      WuWa Matrix Squad Maker
                    </h1>
                    <p className={MODAL_STYLES.boardSubtitle}>
                      명조: 워더링 웨이브 종말 매트릭스 v{version} 파티 편성표
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className={MODAL_STYLES.boardVersionBadge}>
                      v{version}{LEAK_VERSIONS.includes(version) ? ' (유출)' : ''}
                    </div>
                    <div className={MODAL_STYLES.boardDateBadge}>
                      {currentDateStr}
                    </div>
                  </div>
                </div>

                {/* Squads 2xN Grid */}
                <div className={MODAL_STYLES.squadsGrid}>
                  {displaySquads.map(({ squad, idx }) => {
                    const numStr = String(idx + 1).padStart(2, '0')
                    const buffId = circuitBuffs ? circuitBuffs[idx] : null
                    const resolvedBuff = resolveCircuitBuff(buffId)
                    const buff = resolvedBuff?.buff ?? null
                    const consumed = buff?.special ? (consumedSlots?.[idx] ?? []).filter((c): c is Character => !!c) : []

                    return (
                      <div
                        key={idx}
                        className={MODAL_STYLES.squadCard}
                      >
                        {/* Left: Squad Number */}
                        <div className={MODAL_STYLES.squadNumberArea}>
                          <span className={MODAL_STYLES.squadNumberText}>
                            {numStr}
                          </span>
                        </div>

                        {/* Center/Right: 3 Character Slots + Circuit Buff */}
                        <div className={MODAL_STYLES.slotsRow}>
                          {squad.map((char, slotIdx) => (
                            <div
                              key={slotIdx}
                              className={MODAL_STYLES.slotItem}
                            >
                              <div className={`${MODAL_STYLES.slotBox} ${char ? 'border-solid border-[#262630]' : 'border-dashed border-[#262630]'}`}>
                                {char ? (
                                  <img
                                    src={char.img}
                                    alt={char.name}
                                    className={MODAL_STYLES.charImage}
                                    draggable="false"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center select-none">
                                    <img
                                      src="/SP_FuncIconRole.webp"
                                      alt="공명자 슬롯"
                                      className="w-5 h-5 sm:w-6 sm:h-6 object-contain opacity-25"
                                    />
                                  </div>
                                )}
                              </div>
                              <span className={MODAL_STYLES.slotNameText}>
                                {char ? char.name : '-'}
                              </span>
                            </div>
                          ))}

                          {/* Circuit Buff Slot (Always rendered for consistent alignment) */}
                          <div className="flex items-center justify-center pl-1 sm:pl-1.5 border-l border-[#262630]/80">
                            <div className={MODAL_STYLES.slotItem}>
                              {buff ? (
                                <>
                                  <div className={`${MODAL_STYLES.circuitBox} relative`}>
                                    <img
                                      src={buff.iconUrl}
                                      alt={buff.name}
                                      className="w-full h-full object-contain filter drop-shadow"
                                    />
                                    {buff.special && <FlameMark className="absolute top-0 right-0 w-3 h-3" />}
                                  </div>
                                  <span className={buff.special ? MODAL_STYLES.specialCircuitNameText : MODAL_STYLES.circuitNameText}>
                                    {resolvedBuff && resolvedBuff.version !== version ? `v${resolvedBuff.version} ` : ''}{buff.special ? buff.name : buff.name.replace(' 강화', '')}
                                  </span>
                                </>
                              ) : (
                                <>
                                  <div className={`${MODAL_STYLES.slotBox} border-dashed border-[#262630] bg-[#0e0e13]`}>
                                    <img
                                      src="/circuits/T_Iconpropertyredattack_UI.webp"
                                      alt="미선택 회로"
                                      className="w-4 h-4 sm:w-5 sm:h-5 object-contain opacity-20"
                                    />
                                  </div>
                                  <span className="mt-1 text-[10px] sm:text-[11px] font-bold text-zinc-600 truncate w-full text-center whitespace-nowrap leading-tight">
                                    -
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* 특수 회로 피로도 소진 공명자 (출전 불가) */}
                        {buff?.special && (
                          <div className={MODAL_STYLES.consumedStrip}>
                            <span className={MODAL_STYLES.consumedLabel}>피로도 소진 (출전 불가)</span>
                            {consumed.length > 0 ? (
                              consumed.map(c => (
                                <span key={c.id} className={MODAL_STYLES.consumedItem}>
                                  <span className="relative flex-shrink-0">
                                    <img src={c.img} alt={c.name} className={MODAL_STYLES.consumedImg} draggable="false" />
                                    <FlameMark className="absolute -left-0.5 -bottom-0.5 w-3 h-3" />
                                  </span>
                                  {c.name}
                                </span>
                              ))
                            ) : (
                              <span className="text-[10px] font-bold text-zinc-600">미지정</span>
                            )}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer Controls */}
        <div className={MODAL_STYLES.footer}>
          <p className={MODAL_STYLES.infoText}>
            💡 2열(2×N) 배치로 이미지의 세로 길이를 줄여 깔끔하게 저장 및 공유할 수 있습니다.
          </p>
          <div className="flex items-center gap-2 flex-wrap justify-end">
            <button
              onClick={onClose}
              className={COMMON_STYLES.cancelBtn}
            >
              닫기
            </button>
            <button
              onClick={handleCopyClipboard}
              disabled={isProcessing}
              className={COMMON_STYLES.cancelBtn}
              title="클립보드로 복사"
            >
              📋 클립보드 복사
            </button>
            <button
              onClick={handleDownload}
              disabled={isProcessing}
              className={COMMON_STYLES.confirmBtn}
            >
              {isProcessing ? '처리 중...' : '💾 PNG 다운로드'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

const MODAL_STYLES = {
  header: 'flex items-center justify-between pb-3 border-b border-[#262630] select-none gap-2 shrink-0',
  title: 'text-sm sm:text-base font-bold text-zinc-200 flex items-center gap-1.5',
  closeButton: 'text-zinc-400 hover:text-zinc-200 transition-colors p-1.5 rounded-lg text-sm select-none cursor-pointer',
  previewArea: 'flex-1 overflow-y-auto overflow-x-hidden my-3 bg-[#09090d]/80 rounded-xl border border-[#262630] scrollbar-thin scrollbar-thumb-zinc-800 scrollbar-track-transparent',
  
  // Capture Board Styles (Fixed 2xN Width)
  boardContainer: 'bg-[#09090d] text-zinc-100 p-5 sm:p-6 rounded-2xl border border-[#262630] shadow-2xl flex flex-col gap-4 select-none w-[920px]',
  boardHeader: 'flex items-center justify-between border-b border-[#262630] pb-3',
  boardTitle: 'text-lg sm:text-xl font-extrabold text-white tracking-tight',
  boardSubtitle: 'text-xs text-zinc-400 font-semibold mt-0.5',
  boardVersionBadge: 'text-xs font-extrabold text-zinc-950 bg-amber-400 px-2.5 py-1 rounded-md',
  boardDateBadge: 'text-xs font-mono font-bold text-amber-400 bg-[#14141a] border border-[#262630] px-2.5 py-1 rounded-md',
  
  squadsGrid: 'grid grid-cols-2 gap-3.5',
  squadCard: 'bg-[#14141a] border border-[#262630] rounded-2xl p-2.5 sm:p-3 flex flex-wrap items-center justify-between gap-2 shadow-md overflow-hidden',
  squadNumberArea: 'flex items-center justify-center flex-shrink-0 w-8 sm:w-9',
  squadNumberText: 'text-lg sm:text-xl font-black font-mono text-zinc-500 tracking-wider',
  slotsRow: 'flex flex-row gap-1.5 sm:gap-2 items-center justify-center flex-1',
  slotItem: 'flex flex-col items-center w-[64px] sm:w-[70px] flex-shrink-0',
  slotBox: 'w-full aspect-square rounded-xl bg-[#09090d] border relative overflow-hidden flex flex-col items-center justify-center shadow-inner',
  slotNameText: 'mt-1 text-[10px] sm:text-[11px] font-bold text-zinc-200 truncate w-full text-center whitespace-nowrap leading-tight',
  circuitBox: 'w-full aspect-square rounded-xl border border-solid border-[#262630] bg-[#09090d] p-1 flex items-center justify-center shadow-inner',
  specialCircuitNameText: 'mt-1 text-[10px] sm:text-[11px] font-bold text-rose-300 truncate w-full text-center whitespace-nowrap leading-tight',
  consumedStrip: 'basis-full flex items-center gap-2 px-2 py-1 rounded-lg bg-rose-950/15 border border-rose-900/40',
  consumedLabel: 'text-[10px] font-extrabold text-rose-300 whitespace-nowrap',
  consumedItem: 'flex items-center gap-1 text-[10px] font-bold text-zinc-300 whitespace-nowrap',
  consumedImg: 'block w-6 h-6 rounded-md object-cover grayscale opacity-75 border border-rose-900/60',
  circuitNameText: 'mt-1 text-[10px] sm:text-[11px] font-bold text-zinc-200 truncate w-full text-center whitespace-nowrap leading-tight',
  charImage: 'w-full h-full object-cover',
  emptySlot: 'flex flex-col items-center justify-center text-zinc-600',
  emptyPlus: 'text-base sm:text-lg leading-none',
  emptyLabel: 'text-[9.5px] font-bold mt-0.5 text-zinc-500',
  
  footer: 'flex flex-col sm:flex-row items-center justify-between gap-2.5 pt-3 border-t border-[#262630] shrink-0 select-none',
  infoText: 'text-[11px] sm:text-xs text-zinc-400 text-center sm:text-left break-keep'
}
