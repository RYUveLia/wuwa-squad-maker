import { useState } from 'react'
import { loadViewSettings, saveViewSettings } from '../utils/squadStorage'
import type { SquadColumns, ViewScale, ViewSettings } from '../utils/viewSettings'

/** 보기 설정 (파티 열 수, 크기 배율). 브라우저에 저장해 다음 방문에도 유지 */
export function useViewSettings() {
  const [settings, setSettings] = useState<ViewSettings>(loadViewSettings)

  const update = (patch: Partial<ViewSettings>) =>
    setSettings(prev => {
      const next = { ...prev, ...patch }
      saveViewSettings(next)
      return next
    })

  return {
    columns: settings.columns,
    scale: settings.scale,
    setColumns: (columns: SquadColumns) => update({ columns }),
    setScale: (scale: ViewScale) => update({ scale })
  }
}

export type ViewSettingsApi = ReturnType<typeof useViewSettings>
