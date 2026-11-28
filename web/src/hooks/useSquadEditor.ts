import { arrayMove } from '@dnd-kit/sortable'
import type { Character } from '../types'
import { checkCharacterMaxedOut, getAssignedSquadIndices, getMaxDeployment } from '../utils/character'
import { createEmptySquadRow, createEmptySquads } from '../utils/squadRow'
import {
  appendSquadWith,
  deleteSquad,
  findAutoPlaceSlot,
  moveOrSwapSlot,
  placeCharacter,
  removeCharacterAt,
  removeOneFromSquad,
  setSquadCircuit,
  type SlotPosition
} from '../utils/squadEditing'
import {
  CONSUME_ERROR_MESSAGE,
  MAX_SPECIAL_CIRCUIT_SQUADS,
  canUseSpecialCircuit,
  findEmptyConsumedSlot,
  getConsumeError,
  getConsumedIds,
  getConsumedSlots,
  isSpecialCircuitKey,
  setConsumedCharacter
} from '../utils/specialCircuit'
import type { ConfirmApi } from './useConfirm'
import type { VersionBoardsApi } from './useVersionBoards'

interface Deps {
  boards: VersionBoardsApi
  showToast: (message: string) => void
  confirm: ConfirmApi
}

/** 현재 보드의 파티 편성 편집 (현재 버전의 출전 한도 규칙 적용) */
export function useSquadEditor({ boards, showToast, confirm }: Deps) {
  const { currentVersion, squadsList, squads, squadIds, updateCurrentBoard } = boards

  const consumedIds = getConsumedIds(squadsList)

  const limitOf = (charId: string) => getMaxDeployment(charId, currentVersion)
  /** 출전 불가: 출전 한도 도달 또는 특수 회로로 피로도 초기화 */
  const isMaxed = (charId: string) => consumedIds.has(charId) || checkCharacterMaxedOut(charId, squads, currentVersion)
  const assignedSquadIndicesOf = (charId: string) => getAssignedSquadIndices(charId, squads)
  /** 공명자의 피로도를 초기화한 파티 인덱스 (없으면 null) */
  const consumedSquadIndexOf = (charId: string): number | null => {
    if (!consumedIds.has(charId)) return null
    const idx = squadsList.findIndex(row => row.consumedCharacters?.some(c => c?.id === charId))
    return idx === -1 ? null : idx
  }

  const addSquad = () => updateCurrentBoard(prev => [...prev, createEmptySquadRow(prev.length)])

  const requestDeleteSquad = (squadIdx: number) =>
    confirm.requestConfirm(
      `정말 ${squadIdx + 1}번 파티를 삭제하시겠습니까?`,
      () => {
        updateCurrentBoard(prev => deleteSquad(prev, squadIdx))
        showToast(`${squadIdx + 1}번 파티가 삭제되었습니다.`)
      },
      '해당 파티의 모든 캐릭터 배치 및 회로 버프가 즉시 제거됩니다.',
      '삭제하기'
    )

  const selectCharacter = (char: Character, squadIdx: number, slotIdx: number) => {
    if (consumedIds.has(char.id)) {
      showToast(`${char.name}은(는) 특수 회로로 피로도가 초기화되어 출전할 수 없습니다.`)
      return
    }
    updateCurrentBoard(prev => placeCharacter(prev, char, { squadIdx, slotIdx }, limitOf(char.id)))
  }

  const requestRemoveCharacter = (squadIdx: number, slotIdx: number) => {
    const char = squadsList[squadIdx]?.characters[slotIdx]
    if (!char) return
    confirm.requestConfirm(
      `"${char.name}" 공명자를 파티에서 제외하시겠습니까?`,
      () => {
        updateCurrentBoard(prev => removeCharacterAt(prev, { squadIdx, slotIdx }))
        showToast(`${char.name} 편성을 해제했습니다.`)
      },
      '제외된 캐릭터는 파티 목록에서 즉시 제거됩니다.',
      '제외하기'
    )
  }

  /** 도감 카드 클릭: 한도 미만이면 빈 슬롯에 자동 배치(없으면 파티 추가 제안), 한도면 마지막 배치 해제 */
  const toggleCharacter = (char: Character) => {
    const assigned = assignedSquadIndicesOf(char.id)
    if (assigned.length < limitOf(char.id)) {
      const slot = findAutoPlaceSlot(squadsList, char.id)
      if (slot) {
        selectCharacter(char, slot.squadIdx, slot.slotIdx)
        return
      }
      confirm.openConfirm({
        message: '편성할 빈 슬롯이 없습니다.',
        subMessage: `새로운 파티를 추가하고 [${char.name}] 공명자를 배치하시겠습니까?`,
        confirmText: '파티 추가 및 배치',
        onConfirm: () => {
          updateCurrentBoard(prev => appendSquadWith(prev, char))
          showToast(`새 파티가 추가되고 ${char.name}이 배치되었습니다.`)
        }
      })
      return
    }

    const lastAssignedSquadIdx = assigned[assigned.length - 1]
    confirm.requestConfirm(
      `"${char.name}" 공명자를 파티에서 제외하시겠습니까?`,
      () => {
        updateCurrentBoard(prev => removeOneFromSquad(prev, char.id, lastAssignedSquadIdx))
        showToast(`${char.name} 편성을 해제했습니다.`)
      },
      '제외된 캐릭터는 파티 목록에서 즉시 제거됩니다.',
      '제외하기'
    )
  }

  const moveSlot = (source: SlotPosition, target: SlotPosition) =>
    updateCurrentBoard(prev => moveOrSwapSlot(prev, source, target))

  /** 파티 행 드래그 정렬 */
  const reorderSquads = (activeRowId: string, overRowId: string) => {
    const oldIndex = squadIds.indexOf(activeRowId)
    const newIndex = squadIds.indexOf(overRowId)
    if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) return
    updateCurrentBoard(prev => arrayMove(prev, oldIndex, newIndex))
    showToast('파티 순서가 변경되었습니다.')
  }

  const selectCircuitBuff = (squadIdx: number, buffId: string | null) => {
    const isSpecial = isSpecialCircuitKey(buffId)
    if (isSpecial && !canUseSpecialCircuit(squadsList, squadIdx)) {
      showToast(`특수 회로는 최대 ${MAX_SPECIAL_CIRCUIT_SQUADS}개 파티까지만 사용할 수 있습니다.`)
      return
    }
    const hadConsumed = getConsumedSlots(squadsList[squadIdx]).some(Boolean)
    updateCurrentBoard(prev => setSquadCircuit(prev, squadIdx, buffId))
    if (isSpecial) {
      showToast('특수 회로가 적용되었습니다. 피로도를 초기화할 한정 5성 공명자 3명을 지정해 주세요.')
    } else if (hadConsumed) {
      showToast(buffId ? '회로 버프가 적용되고 피로도 초기화 공명자가 해제되었습니다.' : '회로 버프와 피로도 초기화 공명자가 해제되었습니다.')
    } else {
      showToast(buffId ? '회로 버프가 적용되었습니다.' : '회로 버프 선택이 해제되었습니다.')
    }
  }

  /** 특수 회로 피로도 초기화 공명자 지정 (slotIdx 생략 시 첫 빈 칸). 성공 여부 반환 */
  const consumeCharacter = (char: Character, squadIdx: number, slotIdx?: number): boolean => {
    const error = getConsumeError(squadsList, char, squadIdx)
    if (error) {
      showToast(CONSUME_ERROR_MESSAGE[error])
      return false
    }
    const target = slotIdx ?? findEmptyConsumedSlot(squadsList[squadIdx])
    if (target === -1) {
      showToast('피로도 초기화 3칸이 모두 찼습니다. 먼저 한 명을 해제해 주세요.')
      return false
    }
    updateCurrentBoard(prev => setConsumedCharacter(prev, squadIdx, target, char))
    return true
  }

  const requestRemoveConsumed = (squadIdx: number, slotIdx: number) => {
    const char = getConsumedSlots(squadsList[squadIdx])[slotIdx]
    if (!char) return
    confirm.requestConfirm(
      `"${char.name}" 공명자의 피로도 초기화를 해제하시겠습니까?`,
      () => {
        updateCurrentBoard(prev => setConsumedCharacter(prev, squadIdx, slotIdx, null))
        showToast(`${char.name} 피로도 초기화를 해제했습니다.`)
      },
      '해제하면 다시 파티에 편성할 수 있습니다.',
      '해제하기'
    )
  }

  const requestResetSquads = () =>
    confirm.requestConfirm(
      `${currentVersion} 버전의 모든 파티 편성을 초기화하시겠습니까?`,
      () => {
        updateCurrentBoard(createEmptySquads())
        showToast('모든 파티 편성이 초기화되었습니다.')
      },
      '이 버전의 모든 파티 슬롯이 즉시 비워지며 되돌릴 수 없습니다. (다른 버전 파티는 유지)',
      '초기화하기'
    )

  return {
    limitOf,
    isMaxed,
    assignedSquadIndicesOf,
    addSquad,
    requestDeleteSquad,
    selectCharacter,
    requestRemoveCharacter,
    toggleCharacter,
    moveSlot,
    reorderSquads,
    selectCircuitBuff,
    consumedSquadIndexOf,
    consumeCharacter,
    requestRemoveConsumed,
    requestResetSquads
  }
}

export type SquadEditorApi = ReturnType<typeof useSquadEditor>
