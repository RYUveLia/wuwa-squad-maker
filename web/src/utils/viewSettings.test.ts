import { describe, expect, it } from 'vitest'
import {
  DEFAULT_VIEW_SETTINGS,
  boardGridClass,
  layoutWidthClass,
  panelWidthClasses,
  parseViewSettings,
  poolGridClass
} from './viewSettings'

describe('보기 설정 저장값 해석', () => {
  it('올바른 값은 그대로', () => {
    expect(parseViewSettings({ columns: '2', scale: 'tiny' })).toEqual({ columns: '2', scale: 'tiny' })
  })

  it('모르는 값·모양이 다른 값은 기본값', () => {
    expect(parseViewSettings(null)).toEqual(DEFAULT_VIEW_SETTINGS)
    expect(parseViewSettings('x')).toEqual(DEFAULT_VIEW_SETTINGS)
    expect(parseViewSettings([])).toEqual(DEFAULT_VIEW_SETTINGS)
    expect(parseViewSettings({ columns: '3', scale: 'huge' })).toEqual(DEFAULT_VIEW_SETTINGS)
    expect(parseViewSettings({ columns: '1' })).toEqual({ columns: '1', scale: DEFAULT_VIEW_SETTINGS.scale })
  })
})

describe('열 수에 따른 클래스', () => {
  it('모바일은 항상 1열, 2열은 lg 이상, 자동은 xl(1280px) 이상에서만 2열', () => {
    expect(boardGridClass('1')).toBe('grid-cols-1')
    expect(boardGridClass('2')).toContain('lg:grid-cols-2')
    expect(boardGridClass('auto')).toContain('xl:grid-cols-2')
    for (const c of ['1', '2', 'auto'] as const) expect(boardGridClass(c).startsWith('grid-cols-1')).toBe(true)
  })

  it('1열은 기존 레이아웃(최대 7xl, 43:57) 그대로', () => {
    expect(layoutWidthClass('1')).toBe('max-w-7xl')
    expect(panelWidthClasses('1')).toEqual({ pool: 'lg:w-[43%]', board: 'lg:w-[57%]' })
  })

  it('2열이 되는 화면에서는 레이아웃을 넓히고 파티 패널 비율을 키운다', () => {
    expect(layoutWidthClass('2')).toContain('lg:max-w-[1800px]')
    expect(panelWidthClasses('2').board).toBe('lg:w-[65%]')
    expect(layoutWidthClass('auto')).toContain('xl:max-w-[1800px]')
    expect(panelWidthClasses('auto').board).toContain('xl:w-[65%]')
  })
})

describe('크기 배율에 따른 도감 열 수', () => {
  it('작을수록 데스크톱 한 줄에 더 많이 (4 → 5 → 6)', () => {
    expect(poolGridClass('normal')).toContain('md:grid-cols-4')
    expect(poolGridClass('compact')).toContain('md:grid-cols-5')
    expect(poolGridClass('tiny')).toContain('md:grid-cols-6')
  })
})
