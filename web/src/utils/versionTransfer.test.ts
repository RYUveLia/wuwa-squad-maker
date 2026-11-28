import { describe, expect, it } from 'vitest'
import {
  getAllowedVersions,
  getCircuitVersions,
  hasAnyMember,
  inferSetVersion,
  isBoardEmpty,
  sanitizeSquadsForVersion,
  suggestVersion,
  toVersionedCircuitKey
} from './versionTransfer'
import { char, row, summarize } from '../test/fixtures'
import { GAME_VERSIONS, LIVE_VERSION, versionToNumber } from '../constants/versions'
import { SPECIAL_CIRCUIT_SINCE } from '../constants/circuitBuffs'

describe('버전 후보 계산', () => {
  it('공명자가 모두 출시된 버전', () => {
    // 청초는 3.6 출시 → 3.6 이상 모든 버전
    expect(getAllowedVersions([char('qingxiao'), char('verina'), null])).toEqual(GAME_VERSIONS.filter(v => v >= '3.6'))
  })

  it('회로 아이콘이 존재하는 버전', () => {
    expect(getCircuitVersions('T_IconpropertyLuokekeBuff1_UI')).toEqual(['3.5', '3.6'])
    expect(getCircuitVersions('T_Iconpropertyredice_UI')).toEqual(['3.6', '3.8'])
    expect(getCircuitVersions('3.7:T_Iconpropertyredmine_UI')).toEqual(['3.7'])
    expect(getCircuitVersions(null)).toEqual([])
  })

  it('대상 버전 회로 키로 변환 (없으면 null)', () => {
    expect(toVersionedCircuitKey('T_Iconpropertyredcrit_UI', '3.5')).toBe('3.5:T_Iconpropertyredcrit_UI')
    expect(toVersionedCircuitKey('T_Iconpropertyredmine_UI', '3.6')).toBeNull()
    expect(toVersionedCircuitKey('3.6:T_Iconpropertyredcrit_UI', '3.7')).toBeNull()
  })

  it('회로 없는 파티는 최신 라이브 버전 추천', () => {
    expect(suggestVersion(row(['verina'])).version).toBe(LIVE_VERSION)
  })
})

describe('sanitizeSquadsForVersion', () => {
  it('미출시 공명자 제외 + 회로 초기화', () => {
    const r = sanitizeSquadsForVersion([row(['verina', 'qingxiao'], '3.6:T_Iconpropertyredcrit_UI')], '3.5', { resetCircuits: true })
    expect(summarize(r.rows)).toEqual(['verina|-'])
    expect(r.removedUnavailable).toBe(1)
  })

  it('출전 한도 초과분은 앞 파티 우선으로 제외', () => {
    const rows = [row(['denia', 'verina']), row(['denia', 'mornye'])]
    expect(summarize(sanitizeSquadsForVersion(rows, '3.6', { resetCircuits: false }).rows)).toEqual(['denia+verina|-', 'denia+mornye|-'])
    const r37 = sanitizeSquadsForVersion(rows, '3.7', { resetCircuits: false })
    expect(summarize(r37.rows)).toEqual(['denia+verina|-', 'mornye|-'])
    expect(r37.removedOverLimit).toBe(1)
  })

  it('방랑자는 한 명만 남긴다', () => {
    const r = sanitizeSquadsForVersion([row(['rover-havoc', 'verina']), row(['rover-aero', 'mornye'])], '3.7', { resetCircuits: false })
    expect(summarize(r.rows)).toEqual(['rover-havoc+verina|-', 'mornye|-'])
  })

  it('회로 유지 시 대상 버전에 없는 회로만 초기화', () => {
    const r = sanitizeSquadsForVersion(
      [row(['verina'], 'T_Iconpropertyredcrit_UI'), row(['mornye'], 'T_Iconpropertyredmine_UI')],
      '3.6',
      { resetCircuits: false }
    )
    expect(summarize(r.rows)).toEqual(['verina|3.6:T_Iconpropertyredcrit_UI', 'mornye|-'])
    expect(r.clearedCircuits).toBe(1)
  })

  it('공명자가 모두 빠진 파티는 회로가 남아도 삭제', () => {
    const r = sanitizeSquadsForVersion([row(['hsin'], 'T_Iconpropertyredcrit_UI'), row(['verina'])], '3.5', { resetCircuits: false })
    expect(summarize(r.rows)).toEqual(['verina|-'])
    expect(r.droppedRows).toBe(1)
  })

  it('전부 빠지면 빈 파티 1개만 남긴다', () => {
    const r = sanitizeSquadsForVersion([row(['hsin']), row(['suoming'])], '3.5', { resetCircuits: true })
    expect(summarize(r.rows)).toEqual(['|-'])
    expect(hasAnyMember(r.rows)).toBe(false)
    expect(isBoardEmpty(r.rows)).toBe(true)
  })
})

describe('inferSetVersion (세트 단위 추천)', () => {
  it('3.6 전용 회로 + 데니아 2회 세트 → 3.6', () => {
    const set = [
      row(['galbrena', 'brant', 'lupa'], 'T_Iconpropertyredattack_UI'),
      row(['luuk-herssen', 'denia', 'mornye'], 'T_Iconpropertyredcrit_UI'),
      row(['hiyuki', 'lucilla', 'suisui'], 'T_Iconpropertyredice_UI'),
      row(['sigrika', 'qiuyuan', 'shorekeeper'], 'T_IconpropertyLuokekeBuff1_UI'),
      row(['jingran', 'iuno', 'shorekeeper'], 'T_Iconpropertyredattack_UI'),
      row(['qingxiao', 'denia', 'mornye'], 'T_Iconpropertyredcrit_UI')
    ]
    expect(inferSetVersion(set)).toEqual({ version: '3.6', candidates: ['3.6'] })
  })

  it('세트 전체가 맞는 버전이 없으면 null', () => {
    expect(inferSetVersion([row(['hsin'], 'T_IconpropertyLuokekeBuff1_UI')])).toBeNull()
  })

  it('후보가 여럿이면 라이브 버전 우선', () => {
    expect(inferSetVersion([row(['verina'], 'T_Iconpropertyredcrit_UI')])?.version).toBe(LIVE_VERSION)
  })

  it('빈 세트는 null', () => {
    expect(inferSetVersion([row([])])).toBeNull()
  })
})

describe('sanitizeSquadsForVersion: 특수 회로', () => {
  const SPECIAL = '4.0:special-enhance'
  const withConsumed = (ids: string[], consumed: (string | null)[]) => ({
    ...row(ids, SPECIAL),
    consumedCharacters: consumed.map(id => (id ? char(id) : null))
  })
  const consumedIds = (r: { consumedCharacters?: ({ id: string } | null)[] }) => (r.consumedCharacters ?? []).map(c => c?.id ?? null)

  it('같은 버전이면 피로도 초기화 공명자 유지', () => {
    const result = sanitizeSquadsForVersion([withConsumed(['jinhsi'], ['jiyan', 'camellya', null])], '4.0', { resetCircuits: false })
    expect(consumedIds(result.rows[0])).toEqual(['jiyan', 'camellya', null])
    expect(result.removedOverLimit).toBe(0)
  })

  it('회로 초기화 시 피로도 초기화 공명자도 사라지고 제외 수로 세지 않는다', () => {
    const result = sanitizeSquadsForVersion([withConsumed(['jinhsi'], ['jiyan'])], '4.0', { resetCircuits: true })
    expect(result.rows[0].consumedCharacters).toBeUndefined()
    expect(result.removedOverLimit).toBe(0)
  })

  it('편성된 공명자·중복·상시 5성 초기화는 제외', () => {
    const result = sanitizeSquadsForVersion(
      [withConsumed(['jinhsi'], ['jinhsi', 'verina', 'jiyan']), withConsumed(['changli'], ['jiyan', 'camellya', null])],
      '4.0',
      { resetCircuits: false }
    )
    expect(consumedIds(result.rows[0])).toEqual([null, null, 'jiyan'])
    expect(consumedIds(result.rows[1])).toEqual([null, 'camellya', null])
    expect(result.removedOverLimit).toBe(3)
  })

  it('특수 회로는 앞쪽 2개 파티만 유지', () => {
    const result = sanitizeSquadsForVersion(
      [withConsumed(['jinhsi'], []), withConsumed(['changli'], []), withConsumed(['camellya'], ['jiyan'])],
      '4.0',
      { resetCircuits: false }
    )
    expect(result.rows.map(r => r.circuitBuffId)).toEqual([SPECIAL, SPECIAL, null])
    expect(result.rows[2].consumedCharacters).toBeUndefined()
    expect(result.clearedCircuits).toBe(1)
  })
})

describe('특수 회로: 4.0 이전 버전(3.5~3.8) ↔ 4.0 이동', () => {
  const SPECIAL = '4.0:special-enhance'
  const special = () => ({ ...row(['changli', 'jinhsi'], SPECIAL), consumedCharacters: [char('jiyan'), char('camellya'), null] })
  const before40 = GAME_VERSIONS.filter(v => versionToNumber(v) < versionToNumber(SPECIAL_CIRCUIT_SINCE))

  it('검사 대상: 3.5부터 4.0 이전 모든 버전', () => {
    expect(before40).toEqual(GAME_VERSIONS.slice(0, GAME_VERSIONS.indexOf(SPECIAL_CIRCUIT_SINCE)))
    expect(before40[0]).toBe('3.5')
  })

  for (const v of ['3.5', '3.6', '3.7', '3.8']) {
    it(`4.0 → ${v}: 회로를 유지하려 해도 특수 회로·피로도 초기화 공명자는 빠진다`, () => {
      for (const resetCircuits of [true, false]) {
        const result = sanitizeSquadsForVersion([special()], v, { resetCircuits })
        expect(result.rows[0].circuitBuffId).toBeNull()
        expect(result.rows[0].consumedCharacters).toBeUndefined()
        expect(summarize(result.rows)).toEqual(['changli+jinhsi|-'])
      }
    })

    it(`${v} → 4.0: 회로 초기화, 특수 회로 없이 들어간다`, () => {
      const result = sanitizeSquadsForVersion([row(['changli', 'jinhsi'], `${v}:T_Iconpropertyredcrit_UI`)], '4.0', { resetCircuits: true })
      expect(summarize(result.rows)).toEqual(['changli+jinhsi|-'])
      expect(result.rows[0].consumedCharacters).toBeUndefined()
    })
  }
})
