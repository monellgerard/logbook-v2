'use client'

import { useState, useEffect, useRef } from 'react'

export type DiveMapCoords = {
  lat: number
  lon: number
  label?: string
}

type TileEntry = {
  img: HTMLImageElement
  loadedAt: number | null
}

const TILE_SIZE = 256
const TILE_FADE_MS = 180
const tileStore = new Map<string, TileEntry>()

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

export default function DiveLocationMap({
  coords,
  onSelectCoords,
  interactive = true,
  hintText,
  openOsmLabel = 'OpenStreetMap',
}: {
  coords: DiveMapCoords
  onSelectCoords?: (lat: number, lon: number) => void
  interactive?: boolean
  hintText?: string
  openOsmLabel?: string
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)

  const [zoom, setZoom] = useState<number>(15)
  const [center, setCenter] = useState<{ lat: number; lon: number }>({
    lat: coords.lat,
    lon: coords.lon,
  })
  const [size, setSize] = useState<{ width: number; height: number }>({
    width: 640,
    height: 260,
  })
  const [dragging, setDragging] = useState(false)
  const [moved, setMoved] = useState(false)
  const [centeringTick, setCenteringTick] = useState(0)

  const currentCenterRef = useRef<{ lat: number; lon: number }>({
    lat: coords.lat,
    lon: coords.lon,
  })
  const targetCenterRef = useRef<{ lat: number; lon: number }>({
    lat: coords.lat,
    lon: coords.lon,
  })
  const dragStartRef = useRef<{ x: number; y: number; lat: number; lon: number }>({
    x: 0,
    y: 0,
    lat: coords.lat,
    lon: coords.lon,
  })

  useEffect(() => {
    targetCenterRef.current = { lat: coords.lat, lon: coords.lon }
    setCenteringTick((t) => (t + 1) % 1000000)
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
    if (dragging) return
    let rafId = 0

    const step = () => {
      let activeAnim = false

      const cur = currentCenterRef.current
      const tgt = targetCenterRef.current
      const dLat = tgt.lat - cur.lat
      const dLon = tgt.lon - cur.lon

      if (Math.abs(dLat) > 1e-6 || Math.abs(dLon) > 1e-6) {
        cur.lat += dLat * 0.22
        cur.lon += dLon * 0.22
        activeAnim = true
      } else {
        cur.lat = tgt.lat
        cur.lon = tgt.lon
      }

      const now = performance.now()
      tileStore.forEach((entry) => {
        if (entry.loadedAt !== null && now - entry.loadedAt < TILE_FADE_MS) {
          activeAnim = true
        }
      })

      setCenter({ lat: cur.lat, lon: cur.lon })

      if (activeAnim) {
        rafId = requestAnimationFrame(step)
      }
    }

    rafId = requestAnimationFrame(step)
    return () => cancelAnimationFrame(rafId)
  }, [dragging, coords.lat, coords.lon, zoom, centeringTick])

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
    ctx.fillStyle = '#0c2230'
    ctx.fillRect(0, 0, size.width, size.height)

    const numTiles = Math.pow(2, zoom)
    const centerWorld = latLonToWorldPixel(center.lat, center.lon, zoom)
    const topLeftWorldX = centerWorld.x - size.width / 2
    const topLeftWorldY = centerWorld.y - size.height / 2

    const startTileX = Math.floor(topLeftWorldX / TILE_SIZE)
    const endTileX = Math.floor((topLeftWorldX + size.width) / TILE_SIZE)
    const startTileY = Math.max(0, Math.floor(topLeftWorldY / TILE_SIZE))
    const endTileY = Math.min(numTiles - 1, Math.floor((topLeftWorldY + size.height) / TILE_SIZE))

    const now = performance.now()

    for (let tx = startTileX; tx <= endTileX; tx++) {
      const wrappedTx = ((tx % numTiles) + numTiles) % numTiles
      for (let ty = startTileY; ty <= endTileY; ty++) {
        const key = `${zoom}/${wrappedTx}/${ty}`
        const drawX = Math.round(tx * TILE_SIZE - topLeftWorldX)
        const drawY = Math.round(ty * TILE_SIZE - topLeftWorldY)

        ctx.fillStyle = '#112c3d'
        ctx.fillRect(drawX, drawY, TILE_SIZE, TILE_SIZE)
        ctx.strokeStyle = 'rgba(138, 232, 220, 0.06)'
        ctx.strokeRect(drawX, drawY, TILE_SIZE, TILE_SIZE)

        let entry = tileStore.get(key)
        if (!entry) {
          const img = new Image()
          img.crossOrigin = 'anonymous'
          const newEntry: TileEntry = { img, loadedAt: null }
          img.onload = () => {
            newEntry.loadedAt = performance.now()
            setCenteringTick((t) => (t + 1) % 1000000)
          }
          img.src = `https://tile.openstreetmap.org/${zoom}/${wrappedTx}/${ty}.png`
          tileStore.set(key, newEntry)
          entry = newEntry
        }

        if (entry.img.complete && entry.img.naturalWidth > 0) {
          const elapsed = entry.loadedAt !== null ? now - entry.loadedAt : TILE_FADE_MS
          const alpha = Math.max(0, Math.min(1, elapsed / TILE_FADE_MS))
          ctx.save()
          ctx.globalAlpha = alpha
          ctx.drawImage(entry.img, drawX, drawY, TILE_SIZE, TILE_SIZE)
          ctx.restore()
        }
      }
    }

    const markerWorld = latLonToWorldPixel(coords.lat, coords.lon, zoom)
    const markerX = markerWorld.x - topLeftWorldX
    const markerY = markerWorld.y - topLeftWorldY

    if (
      markerX >= -48 &&
      markerX <= size.width + 48 &&
      markerY >= -48 &&
      markerY <= size.height + 48
    ) {
      ctx.save()

      // Halo suave en el suelo
      ctx.beginPath()
      ctx.arc(markerX, markerY, 22, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(13, 140, 129, 0.16)'
      ctx.fill()

      ctx.beginPath()
      ctx.arc(markerX, markerY, 9, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(13, 140, 129, 0.30)'
      ctx.fill()

      // Punto exacto de anclaje
      ctx.beginPath()
      ctx.arc(markerX, markerY, 3.2, 0, Math.PI * 2)
      ctx.fillStyle = '#096960'
      ctx.fill()
      ctx.lineWidth = 1.5
      ctx.strokeStyle = '#ffffff'
      ctx.stroke()

      // Tallo del pin con contorno de contraste
      ctx.beginPath()
      ctx.moveTo(markerX, markerY - 3)
      ctx.lineTo(markerX, markerY - 23)
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)'
      ctx.lineWidth = 5
      ctx.lineCap = 'round'
      ctx.stroke()

      ctx.beginPath()
      ctx.moveTo(markerX, markerY - 3)
      ctx.lineTo(markerX, markerY - 23)
      ctx.strokeStyle = '#0d8c81'
      ctx.lineWidth = 3
      ctx.lineCap = 'round'
      ctx.stroke()

      // Cabeza del pin
      ctx.beginPath()
      ctx.arc(markerX, markerY - 27, 9.5, 0, Math.PI * 2)
      ctx.fillStyle = '#0d8c81'
      ctx.fill()
      ctx.lineWidth = 2.5
      ctx.strokeStyle = '#ffffff'
      ctx.stroke()

      ctx.beginPath()
      ctx.arc(markerX, markerY - 27, 3.3, 0, Math.PI * 2)
      ctx.fillStyle = '#ffffff'
      ctx.fill()

      ctx.restore()
    }

    ctx.restore()
  }, [center, coords.lat, coords.lon, size.height, size.width, zoom])

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    setMoved(false)
    setDragging(true)
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      lat: currentCenterRef.current.lat,
      lon: currentCenterRef.current.lon,
    }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragging) return
    const dx = e.clientX - dragStartRef.current.x
    const dy = e.clientY - dragStartRef.current.y
    if (Math.hypot(dx, dy) > 4) {
      setMoved(true)
    }
    const startWorld = latLonToWorldPixel(
      dragStartRef.current.lat,
      dragStartRef.current.lon,
      zoom
    )
    const nextLatLon = worldPixelToLatLon(startWorld.x - dx, startWorld.y - dy, zoom)
    currentCenterRef.current = nextLatLon
    targetCenterRef.current = nextLatLon
    setCenter(nextLatLon)
  }

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragging) return
    setDragging(false)
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }

    if (!moved && interactive && onSelectCoords) {
      const rect = e.currentTarget.getBoundingClientRect()
      const clickX = e.clientX - rect.left
      const clickY = e.clientY - rect.top
      const centerWorld = latLonToWorldPixel(
        currentCenterRef.current.lat,
        currentCenterRef.current.lon,
        zoom
      )
      const worldX = centerWorld.x - rect.width / 2 + clickX
      const worldY = centerWorld.y - rect.height / 2 + clickY
      const clickedLatLon = worldPixelToLatLon(worldX, worldY, zoom)
      onSelectCoords(clickedLatLon.lat, clickedLatLon.lon)
    }
  }

  return (
    <div className="transition-all duration-300 ease-out">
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
            dragging ? 'cursor-grabbing' : interactive ? 'cursor-crosshair' : 'cursor-grab'
          }`}
        />

        <div className="absolute right-3 top-3 flex flex-col divide-y divide-[var(--line)] overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--card-solid)]/95 shadow-lg backdrop-blur-md">
          <button
            type="button"
            aria-label="Zoom +"
            onClick={() => setZoom((z) => Math.min(18, z + 1))}
            className="flex h-8 w-8 items-center justify-center text-sm font-bold text-[var(--fg)] transition duration-150 hover:bg-[var(--tint)] hover:text-[var(--accent-strong)] active:scale-95"
          >
            +
          </button>
          <button
            type="button"
            aria-label="Zoom -"
            onClick={() => setZoom((z) => Math.max(3, z - 1))}
            className="flex h-8 w-8 items-center justify-center text-sm font-bold text-[var(--fg)] transition duration-150 hover:bg-[var(--tint)] hover:text-[var(--accent-strong)] active:scale-95"
          >
            −
          </button>
          <button
            type="button"
            aria-label="Center"
            onClick={() => {
              targetCenterRef.current = { lat: coords.lat, lon: coords.lon }
              setCenteringTick((t) => (t + 1) % 1000000)
            }}
            className="flex h-8 w-8 items-center justify-center text-xs font-bold text-[var(--fg)] transition duration-150 hover:bg-[var(--tint)] hover:text-[var(--accent-strong)] active:scale-95"
          >
            ◎
          </button>
        </div>

        <div className="pointer-events-none absolute bottom-2 left-3 rounded-md bg-slate-950/75 px-2 py-0.5 text-[10px] font-medium text-slate-200/90 backdrop-blur-sm">
          © OpenStreetMap
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--line)] bg-[var(--tint)]/45 px-4 py-2 text-xs text-[var(--muted)]">
        <span className="min-w-0 truncate">
          {hintText ?? `${coords.lat.toFixed(6)}, ${coords.lon.toFixed(6)}`}
        </span>
        <a
          href={`https://www.openstreetmap.org/?mlat=${coords.lat}&mlon=${coords.lon}#map=16/${coords.lat}/${coords.lon}`}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 font-semibold text-[var(--accent-strong)] transition hover:underline"
        >
          {openOsmLabel} ↗
        </a>
      </div>
    </div>
  )
}

const detailLabels = {
  ca: {
    title: 'Ubicació guardada de la immersió',
    openOsm: 'Obrir a OpenStreetMap',
  },
  es: {
    title: 'Ubicación guardada de la inmersión',
    openOsm: 'Abrir en OpenStreetMap',
  },
  en: {
    title: 'Saved dive location',
    openOsm: 'Open in OpenStreetMap',
  },
}

export function DiveDetailMap({
  latitude,
  longitude,
  site,
  language = 'ca',
}: {
  latitude?: number | string | null
  longitude?: number | string | null
  site?: string | null
  language?: 'ca' | 'es' | 'en'
}) {
  const t = detailLabels[language] || detailLabels.ca

  const hasSavedCoords =
    latitude !== null &&
    latitude !== undefined &&
    String(latitude).trim() !== '' &&
    longitude !== null &&
    longitude !== undefined &&
    String(longitude).trim() !== '' &&
    !Number.isNaN(Number(latitude)) &&
    !Number.isNaN(Number(longitude))

  const savedCoords: DiveMapCoords | null = hasSavedCoords
    ? {
        lat: Number(latitude),
        lon: Number(longitude),
        label: site || undefined,
      }
    : null

  const [fallbackCoords, setFallbackCoords] = useState<DiveMapCoords | null>(null)

  useEffect(() => {
    if (savedCoords || !site || !site.trim()) {
      setFallbackCoords(null)
      return
    }

    let active = true
    const run = async () => {
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(
            site.trim()
          )}`,
          { headers: { Accept: 'application/json' } }
        )
        if (!res.ok || !active) return
        const data = await res.json()
        if (active && Array.isArray(data) && data.length > 0) {
          const lat = Number(data[0].lat)
          const lon = Number(data[0].lon)
          if (!Number.isNaN(lat) && !Number.isNaN(lon)) {
            setFallbackCoords({ lat, lon, label: site })
          }
        }
      } catch {
        // Sin coordenadas disponibles
      }
    }
    run()
    return () => {
      active = false
    }
  }, [savedCoords, site])

  const activeCoords = savedCoords ?? fallbackCoords
  if (!activeCoords) return null

  return (
    <div className="overflow-hidden rounded-[1.4rem] border border-[var(--line)] bg-[var(--card-solid)]/80 shadow-sm transition-all duration-300 ease-out">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] px-4 py-3 text-xs">
        <div className="min-w-0 flex-1">
          <span className="font-semibold text-[var(--accent-strong)]">{t.title}: </span>
          <span className="text-[var(--fg)]">{activeCoords.label || site}</span>
        </div>
        <span className="shrink-0 font-mono tabular-nums text-[var(--muted)]">
          {activeCoords.lat.toFixed(6)}, {activeCoords.lon.toFixed(6)}
        </span>
      </div>
      <DiveLocationMap
        coords={activeCoords}
        interactive={false}
        openOsmLabel={t.openOsm}
      />
    </div>
  )
}
