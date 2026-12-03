'use client'

import { useState, useEffect, useRef, useActionState } from 'react'
import Link from 'next/link'
import { saveDive } from './actions'
import { OPT, OPT_LABELS } from '@/lib/dive-schema'

type D = Record<string, any>
type Language = 'ca' | 'es' | 'en'

type GeoSuggestion = {
  display_name: string
  lat: string
  lon: string
}

type CoordsState = {
  lat: number
  lon: number
  label: string
}

const translations = {
  ca: {
    activity: 'Registre d’activitat',
    title: 'Dades de la immersió',
    description: 'Completa les dades de la teva immersió. Els camps amb * són obligatoris.',
    newRecord: 'Registre nou',
    saveError: 'No s’ha pogut desar la immersió',
    select: 'Selecciona...',
    specify: 'Especificar',
    writeHere: 'Escriu aquí...',
    searchingLocation: 'Cercant localització...',
    locationFound: 'Localització seleccionada',
    mapHint: 'Fes clic o arrossega al mapa per marcar el punt exacte de la immersió.',
    clearLocation: 'Esborrar ubicació',
    openOsm: 'Obrir a OpenStreetMap',
    sections: [
      ['Dades generals', 'Informació principal de la immersió'],
      ['Condicions ambientals', 'Característiques de l’entorn i de l’aigua'],
      ['Equipament', 'Material i configuració utilitzada'],
      ['Control de pressions', 'Pressió de l’ampolla a l’inici i al final'],
      ['Equip i feina', 'Personal, tasques i incidències'],
      ['Valoració personal', 'Puntua l’experiència d’aquesta immersió'],
    ],
    fields: {
      dive_number: 'Núm. d’immersió (buit = automàtic)',
      site: 'Lloc *',
      date: 'Data *',
      start_time: 'Hora d’inici',
      max_depth_m: 'Profunditat màxima (m) *',
      duration_min: 'Temps d’immersió (min) *',
      water_temp_c: 'Temperatura de l’aigua (°C)',
      visibility: 'Visibilitat',
      swell: 'Onatge',
      current: 'Corrent',
      suit_type: 'Vestit',
      weight_kg: 'Llast (kg)',
      tank_material: 'Material de l’ampolla',
      tank_capacity_l: 'Capacitat de l’ampolla',
      gas_mix: 'Barreja / sistema respiratori',
      pressure_start_bar: 'Pressió inicial (bar)',
      pressure_end_bar: 'Pressió final (bar)',
      team_leader: 'Cap d’equip',
      buddy: 'Company/a d’immersió',
      work_task: 'Feina que cal fer',
      incidents: 'Incidències',
      tools: 'Eines utilitzades',
    },
    placeholders: {
      site: 'Ex. Cala Montjoi',
      automatic: 'Automàtic',
      depth: 'Ex. 18.5',
      duration: 'Ex. 45',
      temperature: 'Ex. 16.5',
      weight: 'Ex. 6',
      pressure: 'Ex. 200',
      pressureEnd: 'Ex. 50',
      leader: 'Nom del responsable',
      buddy: 'Nom del company',
      work_task: 'Descriu les tasques realitzades...',
      incidents: 'Registra qualsevol incidència...',
      tools: 'Material i eines utilitzades...',
    },
    pressureWarning: 'La pressió final és superior a la inicial. Revisa les dades. Pots desar-les igualment.',
    pressureConsumption: 'Consum de pressió',
    ratingSelect: 'Selecciona una puntuació de l’1 al 10. És opcional.',
    ratingChosen: 'Valoració seleccionada',
    ratingRemove: 'Prem de nou per eliminar-la.',
    unsaved: 'Hi ha canvis sense desar. Vols sortir sense desar?',
    cancel: 'Cancel·lar',
    saving: 'Desant la immersió...',
    save: 'Desar la immersió',
  },
  es: {
    activity: 'Registro de actividad',
    title: 'Datos de la inmersión',
    description: 'Completa los datos de tu inmersión. Los campos con * son obligatorios.',
    newRecord: 'Nuevo registro',
    saveError: 'No se ha podido guardar la inmersión',
    select: 'Seleccionar...',
    specify: 'Especificar',
    writeHere: 'Escribe aquí...',
    searchingLocation: 'Buscando localización...',
    locationFound: 'Localización seleccionada',
    mapHint: 'Haz clic o arrastra en el mapa para marcar el punto exacto de la inmersión.',
    clearLocation: 'Borrar ubicación',
    openOsm: 'Abrir en OpenStreetMap',
    sections: [
      ['Datos generales', 'Información principal de la inmersión'],
      ['Condiciones ambientales', 'Características del entorno y del agua'],
      ['Equipamiento', 'Material y configuración utilizada'],
      ['Control de presiones', 'Presión de botella al inicio y al finalizar'],
      ['Equipo y trabajo', 'Personal, tareas e incidencias'],
      ['Valoración personal', 'Puntúa la experiencia de esta inmersión'],
    ],
    fields: {
      dive_number: 'N.º de inmersión (vacío = automático)',
      site: 'Lugar *',
      date: 'Fecha *',
      start_time: 'Hora de inicio',
      max_depth_m: 'Profundidad máxima (m) *',
      duration_min: 'Tiempo de inmersión (min) *',
      water_temp_c: 'Temperatura del agua (°C)',
      visibility: 'Visibilidad',
      swell: 'Oleaje',
      current: 'Corriente',
      suit_type: 'Traje',
      weight_kg: 'Lastre (kg)',
      tank_material: 'Material de la botella',
      tank_capacity_l: 'Capacidad de la botella',
      gas_mix: 'Mezcla / sistema respiratorio',
      pressure_start_bar: 'Presión inicial (bar)',
      pressure_end_bar: 'Presión final (bar)',
      team_leader: 'Jefe de equipo',
      buddy: 'Pareja de inmersión',
      work_task: 'Trabajo a realizar',
      incidents: 'Incidencias',
      tools: 'Herramientas utilizadas',
    },
    placeholders: {
      site: 'Ej. Cala Montjoi',
      automatic: 'Automático',
      depth: 'Ej. 18.5',
      duration: 'Ej. 45',
      temperature: 'Ej. 16.5',
      weight: 'Ej. 6',
      pressure: 'Ej. 200',
      pressureEnd: 'Ej. 50',
      leader: 'Nombre del responsable',
      buddy: 'Nombre del compañero',
      work_task: 'Describe las tareas realizadas...',
      incidents: 'Registra cualquier incidencia...',
      tools: 'Material y herramientas empleadas...',
    },
    pressureWarning: 'La presión final es mayor que la inicial. Revisa los datos. Puedes guardar igualmente.',
    pressureConsumption: 'Consumo de presión',
    ratingSelect: 'Selecciona una puntuación del 1 al 10. Es opcional.',
    ratingChosen: 'Valoración seleccionada',
    ratingRemove: 'Pulsa de nuevo para quitarla.',
    unsaved: 'Hay cambios sin guardar. ¿Salir sin guardar?',
    cancel: 'Cancelar',
    saving: 'Guardando inmersión...',
    save: 'Guardar inmersión',
  },
  en: {
    activity: 'Activity log',
    title: 'Dive details',
    description: 'Complete your dive details. Fields marked with * are required.',
    newRecord: 'New record',
    saveError: 'The dive could not be saved',
    select: 'Select...',
    specify: 'Specify',
    writeHere: 'Write here...',
    searchingLocation: 'Searching location...',
    locationFound: 'Selected location',
    mapHint: 'Click or drag on the map to set the exact dive spot.',
    clearLocation: 'Clear location',
    openOsm: 'Open in OpenStreetMap',
    sections: [
      ['General information', 'Main dive information'],
      ['Environmental conditions', 'Water and environmental conditions'],
      ['Equipment', 'Equipment and configuration used'],
      ['Pressure control', 'Tank pressure at the beginning and end'],
      ['Team and work', 'Personnel, tasks and incidents'],
      ['Personal rating', 'Rate your experience on this dive'],
    ],
    fields: {
      dive_number: 'Dive number (blank = automatic)',
      site: 'Location *',
      date: 'Date *',
      start_time: 'Start time',
      max_depth_m: 'Maximum depth (m) *',
      duration_min: 'Dive duration (min) *',
      water_temp_c: 'Water temperature (°C)',
      visibility: 'Visibility',
      swell: 'Waves',
      current: 'Current',
      suit_type: 'Exposure suit',
      weight_kg: 'Weight (kg)',
      tank_material: 'Tank material',
      tank_capacity_l: 'Tank capacity',
      gas_mix: 'Gas mix / breathing system',
      pressure_start_bar: 'Starting pressure (bar)',
      pressure_end_bar: 'Ending pressure (bar)',
      team_leader: 'Team leader',
      buddy: 'Dive buddy',
      work_task: 'Work to be carried out',
      incidents: 'Incidents',
      tools: 'Tools used',
    },
    placeholders: {
      site: 'E.g. Cala Montjoi',
      automatic: 'Automatic',
      depth: 'E.g. 18.5',
      duration: 'E.g. 45',
      temperature: 'E.g. 16.5',
      weight: 'E.g. 6',
      pressure: 'E.g. 200',
      pressureEnd: 'E.g. 50',
      leader: 'Name of the person in charge',
      buddy: 'Buddy’s name',
      work_task: 'Describe the tasks carried out...',
      incidents: 'Record any incidents...',
      tools: 'Equipment and tools used...',
    },
    pressureWarning: 'Ending pressure is higher than starting pressure. Check the data. You can still save it.',
    pressureConsumption: 'Pressure consumption',
    ratingSelect: 'Select a rating from 1 to 10. Optional.',
    ratingChosen: 'Selected rating',
    ratingRemove: 'Click again to remove it.',
    unsaved: 'You have unsaved changes. Leave without saving?',
    cancel: 'Cancel',
    saving: 'Saving dive...',
    save: 'Save dive',
  },
}

const TILE_SIZE = 256

function latLonToWorldPixel(lat: number, lon: number, zoom: number) {
  const clampedLat = Math.max(-85.05112878, Math.min(85.05112878, lat))
  const scale = TILE_SIZE * Math.pow(2, zoom)
  const x = ((lon + 180) / 360) * scale
  const sinLat = Math.sin((clampedLat * Math.PI) / 180)
  const y =
    (0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI)) * scale
  return { x, y }
}

function worldPixelToLatLon(x: number, y: number, zoom: number) {
  const scale = TILE_SIZE * Math.pow(2, zoom)
  const lon = (x / scale) * 360 - 180
  const n = Math.PI - (2 * Math.PI * y) / scale
  const lat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)))
  return { lat, lon }
}

function InteractiveLocationMap({
  coords,
  onSelectCoords,
  hintText,
}: {
  coords: CoordsState
  onSelectCoords: (lat: number, lon: number) => void
  hintText: string
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const tileCacheRef = useRef>(new Map())

  const [zoom, setZoom] = useState<number>(14)
  const [center, setCenter] = useState<{ lat: number; lon: number }>({
    lat: coords.lat,
    lon: coords.lon,
  })
  const [size, setSize] = useState<{ width: number; height: number }>({
    width: 640,
    height: 260,
  })
  const [dragging, setDragging] = useState(false)
  const dragMovedRef = useRef<boolean>(false)
  const dragStartRef = useRef<{ x: number; y: number; lat: number; lon: number }>({
    x: 0,
    y: 0,
    lat: coords.lat,
    lon: coords.lon,
  })
  const [, setTileTick] = useState(0)

  useEffect(() => {
    setCenter({ lat: coords.lat, lon: coords.lon })
  }, [coords.lat, coords.lon])

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const updateSize = () => {
      const rect = el.getBoundingClientRect()
      if (rect.width > 0 && rect.height > 0) {
        setSize({
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        })
      }
    }
    updateSize()
    const observer = new ResizeObserver(updateSize)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1
    canvas.width = Math.max(1, Math.floor(size.width * dpr))
    canvas.height = Math.max(1, Math.floor(size.height * dpr))

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.save()
    ctx.scale(dpr, dpr)
    ctx.clearRect(0, 0, size.width, size.height)
    ctx.fillStyle = '#0f293a'
    ctx.fillRect(0, 0, size.width, size.height)

    const numTiles = Math.pow(2, zoom)
    const centerWorld = latLonToWorldPixel(center.lat, center.lon, zoom)
    const topLeftWorldX = centerWorld.x - size.width / 2
    const topLeftWorldY = centerWorld.y - size.height / 2

    const startTileX = Math.floor(topLeftWorldX / TILE_SIZE)
    const endTileX = Math.floor((topLeftWorldX + size.width) / TILE_SIZE)
    const startTileY = Math.max(0, Math.floor(topLeftWorldY / TILE_SIZE))
    const endTileY = Math.min(numTiles - 1, Math.floor((topLeftWorldY + size.height) / TILE_SIZE))

    const cache = tileCacheRef.current
    for (let tx = startTileX; tx <= endTileX; tx++) {
      const wrappedTx = ((tx % numTiles) + numTiles) % numTiles
      for (let ty = startTileY; ty <= endTileY; ty++) {
        const key = `${zoom}/${wrappedTx}/${ty}`
        const drawX = Math.round(tx * TILE_SIZE - topLeftWorldX)
        const drawY = Math.round(ty * TILE_SIZE - topLeftWorldY)

        const cached = cache.get(key)
        if (cached && cached.complete && cached.naturalWidth > 0) {
          ctx.drawImage(cached, drawX, drawY, TILE_SIZE, TILE_SIZE)
        } else {
          ctx.fillStyle = '#133144'
          ctx.fillRect(drawX, drawY, TILE_SIZE, TILE_SIZE)
          ctx.strokeStyle = 'rgba(138, 232, 220, 0.08)'
          ctx.strokeRect(drawX, drawY, TILE_SIZE, TILE_SIZE)

          if (!cached) {
            const img = new Image()
            img.crossOrigin = 'anonymous'
            img.src = `https://tile.openstreetmap.org/${zoom}/${wrappedTx}/${ty}.png`
            img.onload = () => {
              setTileTick((t) => t + 1)
            }
            cache.set(key, img)
          }
        }
      }
    }

    const markerWorld = latLonToWorldPixel(coords.lat, coords.lon, zoom)
    const markerX = markerWorld.x - topLeftWorldX
    const markerY = markerWorld.y - topLeftWorldY

    if (
      markerX >= -40 &&
      markerX <= size.width + 40 &&
      markerY >= -40 &&
      markerY <= size.height + 40
    ) {
      ctx.beginPath()
      ctx.arc(markerX, markerY, 18, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(13, 140, 129, 0.22)'
      ctx.fill()

      ctx.beginPath()
      ctx.moveTo(markerX, markerY)
      ctx.lineTo(markerX, markerY - 22)
      ctx.strokeStyle = '#0d8c81'
      ctx.lineWidth = 3
      ctx.stroke()

      ctx.beginPath()
      ctx.arc(markerX, markerY - 26, 9, 0, Math.PI * 2)
      ctx.fillStyle = '#0d8c81'
      ctx.fill()
      ctx.lineWidth = 2.5
      ctx.strokeStyle = '#ffffff'
      ctx.stroke()

      ctx.beginPath()
      ctx.arc(markerX, markerY - 26, 3.2, 0, Math.PI * 2)
      ctx.fillStyle = '#ffffff'
      ctx.fill()
    }

    ctx.restore()
  }, [center, coords.lat, coords.lon, size.height, size.width, zoom])

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragMovedRef.current = false
    setDragging(true)
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      lat: center.lat,
      lon: center.lon,
    }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragging) return
    const dx = e.clientX - dragStartRef.current.x
    const dy = e.clientY - dragStartRef.current.y
    if (Math.hypot(dx, dy) > 4) {
      dragMovedRef.current = true
    }
    const startWorld = latLonToWorldPixel(
      dragStartRef.current.lat,
      dragStartRef.current.lon,
      zoom
    )
    const nextLatLon = worldPixelToLatLon(startWorld.x - dx, startWorld.y - dy, zoom)
    setCenter(nextLatLon)
  }

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragging) return
    setDragging(false)
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }

    if (!dragMovedRef.current) {
      const rect = e.currentTarget.getBoundingClientRect()
      const clickX = e.clientX - rect.left
      const clickY = e.clientY - rect.top
      const centerWorld = latLonToWorldPixel(center.lat, center.lon, zoom)
      const worldX = centerWorld.x - rect.width / 2 + clickX
      const worldY = centerWorld.y - rect.height / 2 + clickY
      const clickedLatLon = worldPixelToLatLon(worldX, worldY, zoom)
      setCenter(clickedLatLon)
      onSelectCoords(clickedLatLon.lat, clickedLatLon.lon)
    }
  }

  return (
    <div className="relative">
      <div
        ref={containerRef}
        className="relative h-60 w-full overflow-hidden select-none sm:h-64"
      >
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onWheel={(e) => {
            e.preventDefault()
            setZoom((z) => Math.max(3, Math.min(18, z + (e.deltaY < 0 ? 1 : -1))))
          }}
          className={`h-full w-full touch-none ${
            dragging ? 'cursor-grabbing' : 'cursor-crosshair'
          }`}
        />

        <div className="absolute right-3 top-3 flex flex-col gap-1.5">
          <button
            type="button"
            aria-label="Zoom +"
            onClick={() => setZoom((z) => Math.min(18, z + 1))}
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--card-solid)]/95 text-sm font-bold text-[var(--fg)] shadow-md hover:border-[var(--accent-strong)]"
          >
            +
          </button>
          <button
            type="button"
            aria-label="Zoom -"
            onClick={() => setZoom((z) => Math.max(3, z - 1))}
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--card-solid)]/95 text-sm font-bold text-[var(--fg)] shadow-md hover:border-[var(--accent-strong)]"
          >
            −
          </button>
        </div>
      </div>

      <div className="border-t border-[var(--line)] bg-[var(--tint)]/50 px-4 py-2 text-xs text-[var(--muted)]">
        {hintText}
      </div>
    </div>
  )
}

const Sec = ({
  t,
  subtitle,
  number,
  elevated = false,
  children,
}: {
  t: string
  subtitle: string
  number: string
  elevated?: boolean
  children: React.ReactNode
}) => (
  <section
    className={`relative overflow-visible rounded-[1.6rem] border border-[var(--line)] bg-[var(--surface)] shadow-[var(--shadow)] backdrop-blur-xl ${
      elevated ? 'z-30' : 'z-10'
    }`}
  >
    <div className="flex items-start gap-4 border-b border-[var(--line)] px-5 py-5 sm:px-6">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[1.1rem] border border-[var(--accent)]/35 bg-[var(--accent)]/15 text-sm font-bold text-[var(--accent-strong)]">
        {number}
      </div>
      <div className="min-w-0">
        <h2 className="font-semibold tracking-tight text-[var(--title)]">
          {t}
        </h2>
        <p className="mt-1 text-xs text-[var(--muted)]">{subtitle}</p>
      </div>
    </div>
    <div className="fit-grid grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 sm:p-6">
      {children}
    </div>
  </section>
)

const F = ({
  l,
  children,
  wide,
}: {
  l: string
  children: React.ReactNode
  wide?: boolean
}) => (
  <div className={`relative block min-w-0 text-sm ${wide ? 'fit-wide sm:col-span-2' : ''}`}>
    <span className="mb-2 block font-medium text-[var(--fg)]">{l}</span>
    {children}
  </div>
)

function RoundedSelect({
  name,
  value,
  onChange,
  placeholder,
  options,
  onOpenChange,
}: {
  name: string
  value: string
  onChange: (val: string) => void
  placeholder: string
  options: { value: string; label: string }[]
  onOpenChange?: (open: boolean) => void
}) {
  const [open, setOpen] = useState(false)
  const boxRef = useRef<HTMLDivElement | null>(null)

  const setMenuOpen = (next: boolean) => {
    setOpen(next)
    onOpenChange?.(next)
  }

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('mousedown', onDocClick)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onDocClick)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  const selected = options.find((o) => o.value === value)

  return (
    <div ref={boxRef} className={`relative ${open ? 'z-50' : 'z-10'}`}>
      <input type="hidden" name={name} value={value} />

      <button
        type="button"
        aria-expanded={open}
        onClick={() => setMenuOpen(!open)}
        className={`flex w-full items-center justify-between gap-2 rounded-[1.25rem] border bg-[var(--input)] px-4 py-3 text-left text-[0.95rem] font-medium shadow-[inset_0_1px_0_var(--hl)] backdrop-blur-md transition-all duration-200 hover:border-[var(--accent-strong)]/60 ${
          open
            ? 'border-[var(--accent-strong)] ring-4 ring-[var(--accent)]/25'
            : 'border-[var(--line)]'
        }`}
      >
        <span className={`truncate ${selected ? 'text-[var(--fg)]' : 'text-[var(--muted)]'}`}>
          {selected ? selected.label : placeholder}
        </span>
        <svg
          className={`h-4 w-4 shrink-0 text-[var(--muted)] transition-transform duration-200 ${
            open ? 'rotate-180 text-[var(--accent-strong)]' : ''
          }`}
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          aria-hidden="true"
        >
          <path d="M5 7.5L10 12.5L15 7.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute left-0 right-0 z-[100] mt-2 max-h-60 overflow-y-auto rounded-[1.25rem] border border-[var(--line)] bg-[var(--card-solid)] p-1.5 shadow-2xl"
        >
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault()
              onChange('')
              setMenuOpen(false)
            }}
            className={`flex w-full items-center rounded-[0.95rem] px-3.5 py-2.5 text-left text-sm transition ${
              value === ''
                ? 'bg-[var(--tint)] font-semibold text-[var(--accent-strong)]'
                : 'text-[var(--muted)] hover:bg-[var(--tint)] hover:text-[var(--fg)]'
            }`}
          >
            {placeholder}
          </button>

          {options.map((opt) => {
            const active = opt.value === value
            return (
              <button
                type="button"
                key={opt.value}
                onMouseDown={(e) => {
                  e.preventDefault()
                  onChange(opt.value)
                  setMenuOpen(false)
                }}
                className={`mt-0.5 flex w-full items-center justify-between rounded-[0.95rem] px-3.5 py-2.5 text-left text-sm transition ${
                  active
                    ? 'bg-[var(--primary)] font-bold text-[var(--primary-fg)]'
                    : 'text-[var(--fg)] hover:bg-[var(--tint)]'
                }`}
              >
                <span className="truncate">{opt.label}</span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default function DiveForm({
  dive,
  language = 'ca',
}: {
  dive?: D
  language?: Language
}) {
  const t = translations[language] || translations.ca

  const [state, action, pending] = useActionState(
    saveDive.bind(null, dive?.id ?? null),
    {} as { error?: string }
  )

  const [dirty, setDirty] = useState(false)
  const [openSection, setOpenSection] = useState<number | null>(null)

  const [site, setSite] = useState<string>(dive?.site ?? '')
  const [coords, setCoords] = useState<CoordsState | null>(
    dive?.latitude != null && dive?.longitude != null
      ? {
          lat: Number(dive.latitude),
          lon: Number(dive.longitude),
          label: dive.site ?? '',
        }
      : null
  )
  const [suggestions, setSuggestions] = useState<GeoSuggestion[]>([])
  const [loadingGeo, setLoadingGeo] = useState(false)
  const [showSuggestions, setShowSuggestions] = useState(false)
  const siteBoxRef = useRef<HTMLDivElement | null>(null)

  const [selects, setSelects] = useState<Record<string, string>>({
    visibility: dive?.visibility ?? '',
    swell: dive?.swell ?? '',
    current: dive?.current ?? '',
    suit_type: dive?.suit_type ?? '',
    tank_material: dive?.tank_material ?? '',
    tank_capacity_l: dive?.tank_capacity_l ?? '',
    gas_mix: dive?.gas_mix ?? '',
  })

  const [p1, setP1] = useState(dive?.pressure_start_bar ?? '')
  const [p2, setP2] = useState(dive?.pressure_end_bar ?? '')
  const [rating, setRating] = useState<number | null>(dive?.rating ?? null)

  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault()
    }

    window.addEventListener('beforeunload', h)
    return () => window.removeEventListener('beforeunload', h)
  }, [dirty])

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (siteBoxRef.current && !siteBoxRef.current.contains(e.target as Node)) {
        setShowSuggestions(false)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  useEffect(() => {
    const query = site.trim()
    if (query.length < 3) {
      setSuggestions([])
      setLoadingGeo(false)
      return
    }

    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        setLoadingGeo(true)
        const url = `https://nominatim.openstreetmap.org/search?format=json&limit=5&addressdetails=0&q=${encodeURIComponent(
          query
        )}`
        const res = await fetch(url, {
          signal: controller.signal,
          headers: {
            Accept: 'application/json',
          },
        })
        if (!res.ok) return
        const data: GeoSuggestion[] = await res.json()
        setSuggestions(Array.isArray(data) ? data : [])
        if (Array.isArray(data) && data.length > 0) {
          setShowSuggestions(true)
          const first = data[0]
          const lat = Number(first.lat)
          const lon = Number(first.lon)
          if (!Number.isNaN(lat) && !Number.isNaN(lon)) {
            setCoords((prev) =>
              prev && prev.label === first.display_name
                ? prev
                : { lat, lon, label: first.display_name }
            )
          }
        }
      } catch (err: any) {
        if (err?.name !== 'AbortError') {
          setSuggestions([])
        }
      } finally {
        setLoadingGeo(false)
      }
    }, 450)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [site])

  const v = (k: string) => dive?.[k] ?? ''

  const setField = (k: string, val: string) => {
    setSelects((prev) => ({ ...prev, [k]: val }))
    setDirty(true)
  }

  const sel = (k: string, sectionIndex: number) => {
    const options = OPT[k as keyof typeof OPT].map(([a, b]) => ({
      value: a,
      label: OPT_LABELS[language][k as keyof typeof OPT][a] ?? b,
    }))

    return (
      <RoundedSelect
        name={k}
        value={selects[k] ?? ''}
        onChange={(val) => setField(k, val)}
        placeholder={t.select}
        options={options}
        onOpenChange={(isOpen) => {
          setOpenSection(isOpen ? sectionIndex : null)
        }}
      />
    )
  }

  const otro = (k: string, show: boolean) =>
    show && (
      <F l={t.specify} wide>
        <input
          name={k}
          defaultValue={v(k)}
          placeholder={t.writeHere}
          className="input"
        />
      </F>
    )

  const placeholders: Record<string, string> = {
    site: t.placeholders.site,
    max_depth_m: t.placeholders.depth,
    duration_min: t.placeholders.duration,
    water_temp_c: t.placeholders.temperature,
    weight_kg: t.placeholders.weight,
    pressure_start_bar: t.placeholders.pressure,
    pressure_end_bar: t.placeholders.pressureEnd,
    team_leader: t.placeholders.leader,
    buddy: t.placeholders.buddy,
  }

  const section = (index: number) => t.sections[index]

  return (
    <form
      action={action}
      onChange={() => setDirty(true)}
      onSubmit={() => setDirty(false)}
      className="w-full space-y-5 pb-8"
    >
      <div className="rounded-[1.6rem] border border-[var(--line)] bg-[var(--surface)] p-5 shadow-[var(--shadow)] backdrop-blur-xl sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--accent-strong)]">
              {t.activity}
            </p>
            <h2 className="mt-2 text-xl font-bold tracking-tight text-[var(--title)]">
              {t.title}
            </h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              {t.description}
            </p>
          </div>
          <div className="flex items-center gap-2 self-start rounded-full border border-[var(--line)] bg-[var(--tint)] px-3.5 py-2 text-xs font-medium text-[var(--muted)]">
            <span className="h-2 w-2 rounded-full bg-[var(--accent-strong)]" />
            {t.newRecord}
          </div>
        </div>
      </div>

      {state.error && (
        <div
          role="alert"
          className="rounded-[1.25rem] border border-red-400/30 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300"
        >
          <p className="font-semibold">{t.saveError}</p>
          <p className="mt-1">{state.error}</p>
        </div>
      )}

      <Sec number="01" t={section(0)[0]} subtitle={section(0)[1]} elevated={openSection === 0}>
        <F l={t.fields.dive_number}>
          <input
            name="dive_number"
            type="number"
            min={1}
            placeholder={t.placeholders.automatic}
            defaultValue={v('dive_number')}
            className="input"
          />
        </F>

        <F l={t.fields.site}>
          <div ref={siteBoxRef} className="relative">
            <input
              name="site"
              required
              autoComplete="off"
              placeholder={placeholders.site}
              value={site}
              onFocus={() => {
                if (suggestions.length > 0) setShowSuggestions(true)
              }}
              onChange={(e) => {
                setSite(e.target.value)
                if (!e.target.value.trim()) {
                  setCoords(null)
                }
              }}
              className="input"
            />
            <input type="hidden" name="latitude" value={coords ? String(coords.lat) : ''} />
            <input type="hidden" name="longitude" value={coords ? String(coords.lon) : ''} />

            {loadingGeo && (
              <p className="mt-1.5 text-xs text-[var(--muted)]">
                {t.searchingLocation}
              </p>
            )}

            {showSuggestions && suggestions.length > 0 && (
              <div
                role="listbox"
                className="absolute left-0 right-0 z-[100] mt-2 max-h-60 overflow-y-auto rounded-[1.25rem] border border-[var(--line)] bg-[var(--card-solid)] p-1.5 shadow-2xl"
              >
                {suggestions.map((item, idx) => (
                  <button
                    type="button"
                    key={`${item.lat}-${item.lon}-${idx}`}
                    onMouseDown={(e) => {
                      e.preventDefault()
                      const lat = Number(item.lat)
                      const lon = Number(item.lon)
                      setCoords({ lat, lon, label: item.display_name })
                      setShowSuggestions(false)
                      setDirty(true)
                    }}
                    className="flex w-full flex-col items-start rounded-[0.95rem] px-3.5 py-2.5 text-left text-sm text-[var(--fg)] transition hover:bg-[var(--tint)]"
                  >
                    <span className="line-clamp-2 font-medium">{item.display_name}</span>
                    <span className="mt-0.5 text-xs text-[var(--muted)]">
                      {Number(item.lat).toFixed(4)}, {Number(item.lon).toFixed(4)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </F>

        {coords && (
          <div className="fit-wide overflow-hidden rounded-[1.4rem] border border-[var(--line)] bg-[var(--card-solid)]/80 sm:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] px-4 py-3 text-xs">
              <div className="min-w-0">
                <span className="font-semibold text-[var(--accent-strong)]">
                  {t.locationFound}:{' '}
                </span>
                <span className="text-[var(--fg)]">{coords.label || site}</span>
                <span className="ml-2 font-mono text-[var(--muted)]">
                  ({coords.lat.toFixed(5)}, {coords.lon.toFixed(5)})
                </span>
              </div>
              <div className="flex items-center gap-3">
                <a
                  href={`https://www.openstreetmap.org/?mlat=${coords.lat}&mlon=${coords.lon}#map=15/${coords.lat}/${coords.lon}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[var(--accent-strong)] hover:underline"
                >
                  {t.openOsm} ↗
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setCoords(null)
                    setSuggestions([])
                  }}
                  className="text-[var(--muted)] hover:text-[var(--fg)]"
                >
                  {t.clearLocation}
                </button>
              </div>
            </div>

            <InteractiveLocationMap
              coords={coords}
              hintText={t.mapHint}
              onSelectCoords={(lat, lon) => {
                setCoords((prev) => ({
                  lat,
                  lon,
                  label: site.trim() || prev?.label || `${lat.toFixed(5)}, ${lon.toFixed(5)}`,
                }))
                setDirty(true)
              }}
            />
          </div>
        )}

        <F l={t.fields.date}>
          <input
            name="dive_date"
            type="date"
            required
            defaultValue={v('dive_date') || new Date().toISOString().slice(0, 10)}
            className="input"
          />
        </F>

        <F l={t.fields.start_time}>
          <input
            name="start_time"
            type="time"
            defaultValue={String(v('start_time')).slice(0, 5)}
            className="input"
          />
        </F>

        <F l={t.fields.max_depth_m}>
          <input
            name="max_depth_m"
            type="number"
            step="0.1"
            min={0}
            required
            placeholder={placeholders.max_depth_m}
            defaultValue={v('max_depth_m')}
            className="input"
          />
        </F>

        <F l={t.fields.duration_min}>
          <input
            name="duration_min"
            type="number"
            min={1}
            required
            placeholder={placeholders.duration_min}
            defaultValue={v('duration_min')}
            className="input"
          />
        </F>
      </Sec>

      <Sec number="02" t={section(1)[0]} subtitle={section(1)[1]} elevated={openSection === 1}>
        <F l={t.fields.water_temp_c}>
          <input
            name="water_temp_c"
            type="number"
            step="0.1"
            placeholder={placeholders.water_temp_c}
            defaultValue={v('water_temp_c')}
            className="input"
          />
        </F>

        <F l={t.fields.visibility}>{sel('visibility', 1)}</F>
        <F l={t.fields.swell}>{sel('swell', 1)}</F>
        <F l={t.fields.current}>{sel('current', 1)}</F>
      </Sec>

      <Sec number="03" t={section(2)[0]} subtitle={section(2)[1]} elevated={openSection === 2}>
        <F l={t.fields.suit_type}>{sel('suit_type', 2)}</F>

        <F l={t.fields.weight_kg}>
          <input
            name="weight_kg"
            type="number"
            step="0.5"
            min={0}
            placeholder={placeholders.weight_kg}
            defaultValue={v('weight_kg')}
            className="input"
          />
        </F>

        <F l={t.fields.tank_material}>{sel('tank_material', 2)}</F>
        {otro('tank_material_other', selects.tank_material === 'otros')}

        <F l={t.fields.tank_capacity_l}>{sel('tank_capacity_l', 2)}</F>
        {otro('tank_capacity_other', selects.tank_capacity_l === 'otros')}

        <F l={t.fields.gas_mix}>{sel('gas_mix', 2)}</F>
        {otro('gas_mix_other', selects.gas_mix === 'otros')}
      </Sec>

      <Sec number="04" t={section(3)[0]} subtitle={section(3)[1]} elevated={openSection === 3}>
        <F l={t.fields.pressure_start_bar}>
          <input
            name="pressure_start_bar"
            type="number"
            min={0}
            placeholder={placeholders.pressure_start_bar}
            value={p1}
            onChange={(e) => setP1(e.target.value)}
            className="input"
          />
        </F>

        <F l={t.fields.pressure_end_bar}>
          <input
            name="pressure_end_bar"
            type="number"
            min={0}
            placeholder={placeholders.pressure_end_bar}
            value={p2}
            onChange={(e) => setP2(e.target.value)}
            className="input"
          />
        </F>

        {p1 !== '' && p2 !== '' && Number(p2) > Number(p1) && (
          <p className="fit-wide rounded-[1.25rem] border border-amber-400/30 bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-200 sm:col-span-2">
            ⚠ {t.pressureWarning}
          </p>
        )}

        {p1 !== '' && p2 !== '' && Number(p1) >= Number(p2) && (
          <div className="fit-wide rounded-[1.25rem] border border-[var(--line)] bg-[var(--tint)] p-3 sm:col-span-2">
            <p className="text-xs text-[var(--muted)]">{t.pressureConsumption}</p>
            <p className="mt-1 text-lg font-bold text-[var(--title)]">
              {Number(p1) - Number(p2)} bar
            </p>
          </div>
        )}
      </Sec>

      <Sec number="05" t={section(4)[0]} subtitle={section(4)[1]} elevated={openSection === 4}>
        <F l={t.fields.team_leader}>
          <input
            name="team_leader"
            placeholder={placeholders.team_leader}
            defaultValue={v('team_leader')}
            className="input"
          />
        </F>

        <F l={t.fields.buddy}>
          <input
            name="buddy"
            placeholder={placeholders.buddy}
            defaultValue={v('buddy')}
            className="input"
          />
        </F>

        {([
          ['work_task', t.fields.work_task, t.placeholders.work_task],
          ['incidents', t.fields.incidents, t.placeholders.incidents],
          ['tools', t.fields.tools, t.placeholders.tools],
        ] as const).map(([k, label, placeholder]) => (
          <F key={k} l={label} wide>
            <textarea
              name={k}
              rows={3}
              placeholder={placeholder}
              defaultValue={v(k)}
              className="input min-h-24 resize-y"
            />
          </F>
        ))}
      </Sec>

      <Sec number="06" t={section(5)[0]} subtitle={section(5)[1]} elevated={openSection === 5}>
        <div className="fit-wide sm:col-span-2">
          <input type="hidden" name="rating" value={rating ?? ''} />

          <div className="flex flex-wrap items-center gap-2">
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
              <button
                type="button"
                key={n}
                onClick={() => {
                  setRating(rating === n ? null : n)
                  setDirty(true)
                }}
                aria-pressed={rating === n}
                className={`flex h-11 w-11 items-center justify-center rounded-[1.1rem] border text-sm font-semibold transition-all ${
                  rating !== null && n <= rating
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--primary-fg)] shadow-md'
                    : 'border-[var(--line)] bg-[var(--input)] text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--title)]'
                }`}
              >
                {n}
              </button>
            ))}
          </div>

          <p className="mt-3 text-xs text-[var(--muted)]">
            {rating === null
              ? t.ratingSelect
              : `${t.ratingChosen}: ${rating}/10. ${t.ratingRemove}`}
          </p>
        </div>
      </Sec>

      <div className="sticky bottom-3 z-20 rounded-[1.6rem] border border-[var(--line)] bg-[var(--card-solid)]/90 p-3 shadow-xl backdrop-blur-xl sm:p-4">
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Link
            href="/dives"
            onClick={(e) => {
              if (dirty && !confirm(t.unsaved)) {
                e.preventDefault()
              }
            }}
            className="inline-flex items-center justify-center rounded-full border border-[var(--line)] px-5 py-3 text-sm font-medium text-[var(--fg)] transition hover:bg-[var(--tint)]"
          >
            {t.cancel}
          </Link>

          <button
            type="submit"
            disabled={pending}
            className="btn inline-flex items-center justify-center gap-2 px-6 py-3 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending ? t.saving : t.save}
            {!pending && <span aria-hidden="true">→</span>}
          </button>
        </div>
      </div>
    </form>
  )
}
