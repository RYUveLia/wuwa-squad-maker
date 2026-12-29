// 특수 회로 규칙 (React 무관 순수 함수)
// - 특수 회로는 보드 전체에서 MAX_SPECIAL_CIRCUIT_SQUADS개 파티까지, 파티당 하나(회로 칸을 차지하므로 일반 회로와 중첩 불가)
// - 특수 회로를 쓰는 파티는 피로도 소진 공명자 3명을 고른다. 피로도 소진 공명자는 피로도가 0이 되어 어느 파티에도 출전할 수 없다
// - 피로도 소진 공명자는 피로도가 가득 찬 한정 5성만 가능 (상시 5성·방랑자·4성 불가)
//   파티에 한 번이라도 편성된 공명자(2회 출전 공명자 포함)는 피로도가 가득 차지 않아 고를 수 없고, 이미 피로도를 소진시킨 공명자도 불가

import type { Character, SquadRow } from '../types'
import { ROVER_IDS, STANDARD_FIVE_STAR_IDS } from '../constants'
import { resolveCircuitBuff } from '../constants/circuitBuffs'

export const MAX_SPECIAL_CIRCUIT_SQUADS = 2
export const CONSUMED_SLOT_COUNT = 3

/** 피로도 소진 칸 드롭 ID (`party-{squad}-consumed-{slot}`) */
export const consumedSlotId = (squadIdx: number, slotIdx: number) => `party-${squadIdx}-consumed-${slotIdx}`

export function parseConsumedSlotId(id: string): { squadIdx: number; slotIdx: number } | null {
  const match = id.match(/^party-(\d+)-consumed-(\d+)$/)
  return match ? { squadIdx: parseInt(match[1], 10), slotIdx: parseInt(match[2], 10) } : null
}

/** 회로 저장 키가 특수 회로인지 */
export const isSpecialCircuitKey = (key: string | null | undefined): boolean => !!resolveCircuitBuff(key)?.buff.special

/** 한정 5성 여부 (상시 5성·방랑자 제외) */
export const isLimitedFiveStar = (char: Character): boolean =>
  char.rarity === 5 && !STANDARD_FIVE_STAR_IDS.includes(char.id) && !ROVER_IDS.includes(char.id)

/** 파티의 피로도 소진 칸 (항상 3칸) */
export function getConsumedSlots(row: SquadRow | undefined): (Character | null)[] {
  const slots = row?.consumedCharacters ?? []
  return Array.from({ length: CONSUMED_SLOT_COUNT }, (_, i) => slots[i] ?? null)
}

/** 보드 전체에서 피로도가 소진된 공명자 ID */
export function getConsumedIds(rows: SquadRow[]): Set<string> {
  const ids = new Set<string>()
  rows.forEach(row => row.consumedCharacters?.forEach(c => c && ids.add(c.id)))
  return ids
}

/** 특수 회로를 쓰는 파티 수 (exceptIdx 파티는 제외) */
export function countSpecialCircuitSquads(rows: SquadRow[], exceptIdx: number | null = null): number {
  return rows.filter((row, idx) => idx !== exceptIdx && isSpecialCircuitKey(row.circuitBuffId)).length
}

/** 해당 파티가 특수 회로를 새로 고를 수 있는지 (이미 쓰고 있으면 true) */
export function canUseSpecialCircuit(rows: SquadRow[], squadIdx: number): boolean {
  return countSpecialCircuitSquads(rows, squadIdx) < MAX_SPECIAL_CIRCUIT_SQUADS
}

export type ConsumeError = 'not-special' | 'not-limited' | 'deployed' | 'consumed-elsewhere'

export const CONSUME_ERROR_MESSAGE: Record<ConsumeError, string> = {
  'not-special': '특수 회로를 선택한 파티만 지원 공명자를 선택할 수 있습니다.',
  'not-limited': '지원 공명자는 지정 5성만 선택할 수 있습니다.',
  'deployed': '피로도를 한 번도 소모하지 않은 공명자만 선택할 수 있습니다. 파티에 편성된 공명자(2회 출전 공명자는 1회 편성 포함)는 먼저 편성을 해제해 주세요.',
  'consumed-elsewhere': '이미 다른 파티의 지원 공명자로 선택되어 피로도가 모두 소모된 공명자입니다.'
}

/** 공명자를 해당 파티의 피로도 소진 공명자로 지정할 수 없는 이유 (가능하면 null) */
export function getConsumeError(rows: SquadRow[], char: Character, squadIdx: number): ConsumeError | null {
  if (!isSpecialCircuitKey(rows[squadIdx]?.circuitBuffId)) return 'not-special'
  if (!isLimitedFiveStar(char)) return 'not-limited'
  if (rows.some(row => row.characters.some(c => c?.id === char.id))) return 'deployed'
  const elsewhere = rows.some((row, idx) => idx !== squadIdx && row.consumedCharacters?.some(c => c?.id === char.id))
  return elsewhere ? 'consumed-elsewhere' : null
}

/** 피로도 소진 칸 지정/해제. 같은 파티 다른 칸에 같은 공명자가 있으면 그 칸은 비운다 (칸 이동) */
export function setConsumedCharacter(
  rows: SquadRow[],
  squadIdx: number,
  slotIdx: number,
  char: Character | null
): SquadRow[] {
  return rows.map((row, idx) => {
    if (idx !== squadIdx) return row
    const slots = getConsumedSlots(row).map(c => (char && c?.id === char.id ? null : c))
    slots[slotIdx] = char
    return { ...row, consumedCharacters: slots }
  })
}

/** 피로도 소진 칸 중 첫 빈 칸 (없으면 -1) */
export const findEmptyConsumedSlot = (row: SquadRow | undefined): number => getConsumedSlots(row).findIndex(c => c === null)

/** 해당 파티의 피로도 소진 공명자로 고를 수 있는 후보 */
export function getConsumeCandidates(rows: SquadRow[], squadIdx: number, characters: Character[]): Character[] {
  return characters.filter(c => getConsumeError(rows, c, squadIdx) === null)
}
