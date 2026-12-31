import { describe, expect, it } from 'vitest'
import {
  CIRCUIT_BUFFS_BY_VERSION,
  SPECIAL_CIRCUIT_BUFFS_BY_VERSION,
  SPECIAL_CIRCUIT_SINCE,
  resolveCircuitBuff,
  toCircuitBuffKey
} from './circuitBuffs'
import { GAME_VERSIONS, LEAK_VERSIONS, LIVE_VERSION, getLegacySearchOrder, versionToNumber } from './versions'

describe('회로 버프 데이터', () => {
  it('출시된 버전은 회로 4개씩, 유출 버전은 4개 또는 미공개(미등록)', () => {
    for (const v of GAME_VERSIONS) {
      if (LEAK_VERSIONS.includes(v) && !CIRCUIT_BUFFS_BY_VERSION[v]) continue
      expect(CIRCUIT_BUFFS_BY_VERSION[v], v).toHaveLength(4)
    }
  })

  // 새 버전(4.1 등)을 추가하면 SPECIAL_CIRCUIT_BUFFS_BY_VERSION에도 등록해야 이 테스트가 통과한다
  it(`특수 회로는 ${SPECIAL_CIRCUIT_SINCE}부터: 이전 버전엔 없고, 이후 버전엔 1개씩`, () => {
    for (const v of GAME_VERSIONS) {
      const specials = SPECIAL_CIRCUIT_BUFFS_BY_VERSION[v] ?? []
      if (versionToNumber(v) < versionToNumber(SPECIAL_CIRCUIT_SINCE)) expect(specials, v).toHaveLength(0)
      else {
        expect(specials, v).toHaveLength(1)
        expect(specials[0].special, v).toBe(true)
      }
    }
  })
})

describe('resolveCircuitBuff', () => {
  it('버전 키는 해당 버전 회로로 해석', () => {
    const r = resolveCircuitBuff(toCircuitBuffKey('3.8', 'T_Iconpropertyredcrit_UI'))
    expect(r?.version).toBe('3.8')
    expect(r?.buff.description).toBe(CIRCUIT_BUFFS_BY_VERSION['3.8'].find(b => b.id === 'T_Iconpropertyredcrit_UI')!.description)
  })

  it('해당 버전에 없는 회로 키는 null', () => {
    expect(resolveCircuitBuff('3.8:T_Iconpropertyredmine_UI')).toBeNull()
    expect(resolveCircuitBuff('9.9:x')).toBeNull()
    expect(resolveCircuitBuff(null)).toBeNull()
  })

  // 라이브 버전이 바뀌어도 깨지지 않도록 해석 순서(getLegacySearchOrder)에서 기대값을 구한다
  it('버전 없는 레거시 ID: 라이브 → 이전 버전(최신순) → 이후 버전 순으로 처음 찾은 버전', () => {
    const order = getLegacySearchOrder(GAME_VERSIONS, LIVE_VERSION)
    const allIds = new Set(GAME_VERSIONS.flatMap(v => (CIRCUIT_BUFFS_BY_VERSION[v] ?? []).map(b => b.id)))
    for (const id of allIds) {
      const expected = order.find(v => CIRCUIT_BUFFS_BY_VERSION[v]?.some(b => b.id === id))
      expect(resolveCircuitBuff(id)?.version, id).toBe(expected)
    }
    // 라이브 버전에 있는 아이콘은 항상 라이브 버전으로 해석
    for (const b of CIRCUIT_BUFFS_BY_VERSION[LIVE_VERSION]) expect(resolveCircuitBuff(b.id)?.version).toBe(LIVE_VERSION)
  })
})
