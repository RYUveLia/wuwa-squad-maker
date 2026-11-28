import { ALL_CHARACTERS, getCharacterById } from './character'
import type { Character } from '../types'

export interface SquadExportInput {
  characters: (Character | null)[]
  circuitBuffId?: string | null
  consumedCharacters?: (Character | null)[]
}

export interface DecodedSquadResult {
  characters: (Character | null)[]
  circuitBuffId: string | null
  /** 특수 회로 피로도 초기화 공명자 (v3 코드의 `x`, 없으면 생략) */
  consumedCharacters?: (Character | null)[]
}

const toSlotIds = (chars: (Character | null)[]) => chars.map(char => (char ? char.id : null))

/** ID 배열 → 공명자 3칸 */
function toSlots(ids: unknown): (Character | null)[] {
  const list: unknown[] = Array.isArray(ids) ? ids : []
  return [0, 1, 2].map(i => (typeof list[i] === 'string' ? getCharacterById(list[i] as string) : null))
}

/** 디코딩 결과: version은 v3 코드에만 존재 (이전 코드는 null) */
export interface DecodedSquadsWithVersion {
  version: string | null
  squads: DecodedSquadResult[]
}

const EMPTY_SLOT = 0xFF
const CODE_VERSION = 1

/** 레거시 Base64 바이너리 코드 문자열 디코딩 */
function decodeSquadsLegacy(code: string): (Character | null)[][] | null {
  try {
    const binary = atob(code)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i)
    }

    const version = bytes[0]
    if (version !== CODE_VERSION) return null

    const numSquads = bytes[1]
    if (bytes.length < 2 + numSquads * 3) return null

    const squads: (Character | null)[][] = []
    let offset = 2
    for (let s = 0; s < numSquads; s++) {
      const squad: (Character | null)[] = []
      for (let i = 0; i < 3; i++) {
        const idx = bytes[offset++]
        if (idx === EMPTY_SLOT || idx >= ALL_CHARACTERS.length) {
          squad.push(null)
        } else {
          squad.push(ALL_CHARACTERS[idx])
        }
      }
      squads.push(squad)
    }
    return squads
  } catch {
    return null
  }
}

/** 파티 배열 (공명자 + 회로 버프) → Base64 코드 문자열 (v3: 보드 버전 포함) */
export function encodeSquads(squads: SquadExportInput[] | (Character | null)[][], version?: string): string {
  const normalized = squads
    .map(item => {
      if (Array.isArray(item)) {
        return { c: toSlotIds(item), b: null }
      }
      const consumed = item.consumedCharacters?.some(Boolean) ? { x: toSlotIds(item.consumedCharacters) } : {}
      return {
        c: toSlotIds(item.characters),
        b: item.circuitBuffId || null,
        ...consumed
      }
    })
    .filter(item => item.c.some(id => id !== null) || item.b !== null)

  const payload = version ? { v: 3, ver: version, s: normalized } : { v: 2, s: normalized }
  return btoa(JSON.stringify(payload))
}

/** Base64 코드 문자열 → 파티 배열 (v2 객체 포맷, v1 2D 배열 포맷, 레거시 바이너리 하위 호환) */
export function decodeSquads(code: string): DecodedSquadResult[] | null {
  try {
    const jsonStr = atob(code)
    if (!jsonStr.startsWith('{') && !jsonStr.startsWith('[')) {
      const legacy = decodeSquadsLegacy(code)
      if (!legacy) return null
      return legacy.map(s => ({ characters: s, circuitBuffId: null }))
    }

    const parsed = JSON.parse(jsonStr)

    // v3 형식: { v: 3, ver: '3.7', s: [...] } / v2 형식: { v: 2, s: [ { c: [...], b: '...' } ] }
    if (parsed && typeof parsed === 'object' && Array.isArray(parsed.s)) {
      // v3 코드의 `x`(특수 회로 피로도 초기화 공명자)는 선택 필드라 이전 버전 앱에서도 무시하고 읽힌다
      return parsed.s.map((item: { c: (string | null)[]; b?: string | null; x?: (string | null)[] }) => {
        const chars: (Character | null)[] = Array.isArray(item.c)
          ? item.c.map(id => getCharacterById(id))
          : [null, null, null]
        while (chars.length < 3) chars.push(null)
        if (chars.length > 3) chars.length = 3
        const consumed = toSlots(item.x)
        return {
          characters: chars,
          circuitBuffId: typeof item.b === 'string' ? item.b : null,
          ...(consumed.some(Boolean) ? { consumedCharacters: consumed } : {})
        }
      })
    }

    // v1 형식: (string | null)[][]
    if (Array.isArray(parsed)) {
      const results: DecodedSquadResult[] = []
      for (const squad of parsed) {
        if (!Array.isArray(squad)) return null
        const restoredSquad = squad.map(id => getCharacterById(id))
        while (restoredSquad.length < 3) restoredSquad.push(null)
        if (restoredSquad.length > 3) restoredSquad.length = 3
        results.push({
          characters: restoredSquad,
          circuitBuffId: null
        })
      }
      return results
    }

    return null
  } catch {
    const legacy = decodeSquadsLegacy(code)
    if (!legacy) return null
    return legacy.map(s => ({ characters: s, circuitBuffId: null }))
  }
}

/** 코드에 담긴 보드 버전 추출 (v3 코드만, 그 외 null) */
function decodeVersion(code: string): string | null {
  try {
    const parsed = JSON.parse(atob(code))
    return parsed && typeof parsed === 'object' && typeof parsed.ver === 'string' ? parsed.ver : null
  } catch {
    return null
  }
}

/** 전체 내보내기 텍스트 생성 (순수 Base64 코드만 반환) */
export function generateExportText(squads: SquadExportInput[] | (Character | null)[][], version?: string): string {
  return encodeSquads(squads, version)
}

/** 불러오기 텍스트에서 Base64 코드만 추출하여 디코딩 */
export function parseImportText(text: string): DecodedSquadsWithVersion | null {
  const lines = text.trim().split('\n')
  const codeLine = lines.find(line => {
    const trimmed = line.trim()
    return trimmed.length > 0 && !trimmed.startsWith('#')
  })
  if (!codeLine) return null
  const code = codeLine.trim()
  const squads = decodeSquads(code)
  if (!squads) return null
  return { version: decodeVersion(code), squads }
}
