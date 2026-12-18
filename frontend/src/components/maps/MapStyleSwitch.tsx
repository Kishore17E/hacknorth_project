import clsx from 'clsx'
import { useSettings } from '../../context/SettingsContext'

/** Basemap switcher: colourful streets, dark or light (auto follows the theme). */
export function MapStyleSwitch() {
  const { settings, update } = useSettings()
  return (
    <div className="panel-solid flex gap-1 p-1 shadow-card" role="group" aria-label="Map style">
      {(['streets', 'dark', 'light', 'auto'] as const).map((s) => (
        <button key={s} onClick={() => update({ mapStyle: s })} aria-pressed={settings.mapStyle === s}
          className={clsx('rounded-lg px-2.5 py-1.5 text-xs capitalize', settings.mapStyle === s ? 'bg-cyan/15 text-fg' : 'text-muted hover:text-fg')}>{s}</button>
      ))}
    </div>
  )
}
