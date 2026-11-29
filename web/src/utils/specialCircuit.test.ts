import { describe, expect, it } from 'vitest'
import {
  CONSUMED_SLOT_COUNT,
  MAX_SPECIAL_CIRCUIT_SQUADS,
  canUseSpecialCircuit,
  consumedSlotId,
  countSpecialCircuitSquads,
  findEmptyConsumedSlot,
  getConsumeCandidates,
  getConsumeError,
  getConsumedIds,
  getConsumedSlots,
  isLimitedFiveStar,
  isSpecialCircuitKey,
  parseConsumedSlotId,
  setConsumedCharacter
} from './specialCircuit'
import { setSquadCircuit } from './squadEditing'
import { SPECIAL_CIRCUIT_BUFFS_BY_VERSION, resolveCircuitBuff, toCircuitBuffKey } from '../constants/circuitBuffs'
import { char, row } from '../test/fixtures'
import type { SquadRow } from '../types'

const SPECIAL = toCircuitBuffKey('4.0', SPECIAL_CIRCUIT_BUFFS_BY_VERSION['4.0'][0].id)
const NORMAL = '4.0:T_Iconpropertyredcrit_UI'

/** 특수 회로 파티 (피로도 소진 공명자 포함) */
const specialRow = (ids: (string | null)[], consumed: (string | null)[] = []): SquadRow => ({
  ...row(ids, SPECIAL),
  consumedCharacters: [0, 1, 2].map(i => (consumed[i] ? char(consumed[i]!) : null))
})

describe('특수 회로 데이터', () => {
  it('특수 회로 키는 해당 버전 특수 회로로 해석된다', () => {
    expect(resolveCircuitBuff(SPECIAL)?.buff.special).toBe(true)
    expect(isSpecialCircuitKey(SPECIAL)).toBe(true)
    expect(isSpecialCircuitKey(NORMAL)).toBe(false)
    expect(isSpecialCircuitKey(null)).toBe(false)
  })

  it('다른 버전 키로는 특수 회로를 찾지 않는다', () => {
    expect(resolveCircuitBuff(`3.8:${SPECIAL_CIRCUIT_BUFFS_BY_VERSION['4.0'][0].id}`)).toBeNull()
  })
})

describe('한정 5성 판정', () => {
  it('한정 5성만 true (상시 5성·방랑자·4성 제외)', () => {
    expect(isLimitedFiveStar(char('jiyan'))).toBe(true)
    expect(isLimitedFiveStar(char('shorekeeper'))).toBe(true)
    for (const id of ['verina', 'encore', 'calcharo', 'lingyang', 'jianxin', 'rover-havoc', 'sanhua']) {
      expect(isLimitedFiveStar(char(id)), id).toBe(false)
    }
  })
})

describe('특수 회로 파티 수 제한', () => {
  it(`보드 전체에서 ${MAX_SPECIAL_CIRCUIT_SQUADS}개 파티까지`, () => {
    const rows = [specialRow([]), specialRow([]), row([]), row([], NORMAL)]
    expect(countSpecialCircuitSquads(rows)).toBe(2)
    expect(canUseSpecialCircuit(rows, 2)).toBe(false) // 다른 두 파티가 이미 사용
    expect(canUseSpecialCircuit(rows, 0)).toBe(true) // 이미 쓰는 파티는 다시 골라도 됨
    expect(canUseSpecialCircuit([specialRow([]), row([])], 1)).toBe(true)
  })

  it('피로도 소진 공명자는 파티당 3명, 보드 전체 최대 6명', () => {
    expect(MAX_SPECIAL_CIRCUIT_SQUADS * CONSUMED_SLOT_COUNT).toBe(6)
    const rows = [
      specialRow([], ['jiyan', 'camellya', 'jinhsi']),
      specialRow([], ['changli', 'carlotta', 'zhezhi']),
      row([])
    ]
    expect(getConsumedIds(rows).size).toBe(6)
    // 세 번째 파티는 특수 회로를 고를 수 없으니 7번째 소진도 불가
    expect(canUseSpecialCircuit(rows, 2)).toBe(false)
    expect(getConsumeError(rows, char('yinlin'), 2)).toBe('not-special')
  })
})

describe('피로도 소진 공명자 지정 규칙', () => {
  const rows = [specialRow(['jinhsi'], ['jiyan']), specialRow([]), row(['changli'], NORMAL)]

  it('특수 회로를 고른 파티만 지정 가능', () => {
    expect(getConsumeError(rows, char('camellya'), 2)).toBe('not-special')
  })

  it('한정 5성만 지정 가능', () => {
    expect(getConsumeError(rows, char('verina'), 1)).toBe('not-limited')
    expect(getConsumeError(rows, char('sanhua'), 1)).toBe('not-limited')
  })

  it('파티에 편성된 공명자는 피로도 소진 불가', () => {
    expect(getConsumeError(rows, char('jinhsi'), 1)).toBe('deployed')
    expect(getConsumeError(rows, char('changli'), 1)).toBe('deployed')
  })

  it('2회 출전 공명자(순수 힐러)도 1회라도 편성하면 피로도가 가득 차지 않아 불가', () => {
    const healerRows = [specialRow([]), row(['lucielle'], NORMAL)]
    expect(getConsumeError(healerRows, char('lucielle'), 0)).toBe('deployed')
    expect(getConsumeError([specialRow([]), row([], NORMAL)], char('lucielle'), 0)).toBeNull()
  })

  it('다른 파티에서 피로도를 소진시킨 공명자는 불가, 같은 파티 안에서는 칸 이동', () => {
    expect(getConsumeError(rows, char('jiyan'), 1)).toBe('consumed-elsewhere')
    expect(getConsumeError(rows, char('jiyan'), 0)).toBeNull()
    expect(getConsumeError(rows, char('camellya'), 1)).toBeNull()
  })

  it('후보는 규칙을 통과한 공명자만', () => {
    const ids = getConsumeCandidates(rows, 1, ['jiyan', 'jinhsi', 'camellya', 'verina', 'sanhua'].map(char)).map(c => c.id)
    expect(ids).toEqual(['camellya'])
  })
})

describe('피로도 소진 칸 편집', () => {
  it('지정·칸 이동·해제', () => {
    let rows = [specialRow([])]
    rows = setConsumedCharacter(rows, 0, 0, char('jiyan'))
    rows = setConsumedCharacter(rows, 0, 2, char('camellya'))
    expect(getConsumedSlots(rows[0]).map(c => c?.id ?? null)).toEqual(['jiyan', null, 'camellya'])
    expect(findEmptyConsumedSlot(rows[0])).toBe(1)

    rows = setConsumedCharacter(rows, 0, 1, char('jiyan')) // 같은 파티 안 이동
    expect(getConsumedSlots(rows[0]).map(c => c?.id ?? null)).toEqual([null, 'jiyan', 'camellya'])

    rows = setConsumedCharacter(rows, 0, 1, null)
    expect(getConsumedSlots(rows[0]).map(c => c?.id ?? null)).toEqual([null, null, 'camellya'])
    expect([...getConsumedIds(rows)]).toEqual(['camellya'])
  })

  it('일반 회로로 바꾸거나 해제하면 피로도 소진 공명자도 해제, 특수 회로 유지 시 그대로', () => {
    const rows = [specialRow([], ['jiyan'])]
    expect(setSquadCircuit(rows, 0, NORMAL)[0].consumedCharacters).toBeUndefined()
    expect(setSquadCircuit(rows, 0, null)[0].consumedCharacters).toBeUndefined()
    expect(getConsumedSlots(setSquadCircuit(rows, 0, SPECIAL)[0])[0]?.id).toBe('jiyan')
  })

  it('피로도 소진 칸 드롭 ID 왕복', () => {
    expect(parseConsumedSlotId(consumedSlotId(3, 2))).toEqual({ squadIdx: 3, slotIdx: 2 })
    expect(parseConsumedSlotId('party-1-slot-0')).toBeNull()
  })
})
