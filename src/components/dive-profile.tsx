'use client'
import { useRef, useState } from 'react'
import { planDiveUsNavy, gasFo2, pamb, type Seg } from '@/lib/deco'

const COLOR: Record<Seg['kind'], string> = {
  descent: '#38bdf8',
  bottom: '#06b6d4',
  ascent: '#2dd4bf',
  stop: '#f59e0b',
  safety: '#10b981',
}

const NAME: Record<Seg['kind'], string> = {
  descent: 'Descenso',
  bottom: 'Tiempo de fondo',
  ascent: 'Ascenso',
  stop: 'Parada de descompresión',
  safety: 'Parada de seguridad',
}

const fmt = (m: number) => {
  let s = Math.round(m * 60)
  const mm = Math.floor(s / 60)
  s -= mm * 60
  return `${mm}:${String(s).padStart(2, '0')}`
}

const n1 = (v: number) => v.toFixed(1).replace('.', ',')
const n2 = (v: number) => v.toFixed(2).replace('.', ',')

// Perfil calculado con tablas US Navy (D-BC-01). Pasa el cursor (o el dedo) por la gráfica para ver el detalle de cada tramo y parada.
export default function DiveProfile({
  depth,
  minutes,
  gasMix,
  startBar,
  endBar,
}: {
  depth: number | string
  minutes: number | string
  gasMix?: string | null
  startBar?: number | null
  endBar?: number | null
}) {
  const ref = useRef<SVGSVGElement>(null)
  const [h, setH] = useState<number | null>(null)
  const D = Number(depth), T = Number(minutes), fo2 = gasFo2(gasMix)
  if (!(D > 0) || !(T > 0)) return null
  if (fo2 === null) {
    return (
      <section className="mb-4 max-w-4xl rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-cyan-700">Planificador de perfil</p>
            <h2 className="text-base font-semibold tracking-tight text-slate-900">Perfil de la inmersión</h2>
          </div>
        </div>
        <p className="mt-3 text-sm text-slate-500">
          El cálculo de descompresión solo está disponible para aire y EANx 32/36/40. Con trimix, rebreather u otras mezclas debes usar tu planificador u ordenador de buceo.
        </p>
      </section>
    )
  }

  const plan = planDiveUsNavy(D, T, fo2), tot = plan.total
  const W = 800, H = 350, ml = 56, mr = 24, mt = 28, mb = 44
  const dStep = D > 40 ? 10 : 5, dMax = Math.ceil((D * 1.15) / dStep) * dStep, tStep = tot <= 30 ? 5 : tot <= 60 ? 10 : tot <= 120 ? 15 : 30
  const x = (m: number) => ml + (m / tot) * (W - ml - mr), y = (d: number) => mt + (d / dMax) * (H - mt - mb)
  const line = plan.pts.map(([m, d], i) => `${i ? 'L' : 'M'}${x(m).toFixed(1)} ${y(d).toFixed(1)}`).join(' ')
  const area = `${line} L${x(tot).toFixed(1)} ${y(0).toFixed(1)} L${x(0).toFixed(1)} ${y(0).toFixed(1)}Z`
  const yt = Array.from({ length: dMax / dStep + 1 }, (_, i) => i * dStep), xt = Array.from({ length: Math.floor(tot / tStep) + 1 }, (_, i) => i * tStep)
  const used = startBar != null && endBar != null && startBar >= endBar ? startBar - endBar : null
  const stopMin = plan.stops.reduce((s, p) => s + p.min, 0)
  const move = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = ref.current!.getBoundingClientRect()
    setH(Math.min(tot, Math.max(0, ((((e.clientX - r.left) / r.width) * W - ml) / (W - ml - mr)) * tot)))
  }

  let tip: { left: number; top: number; title: string; color: string; rows: [string, string][]; px: number; py: number } | null = null
  if (h !== null) {
    const seg = plan.segs.find((s) => h >= s.t0 && h <= s.t1) ?? plan.segs[plan.segs.length - 1]
    const dur = seg.t1 - seg.t0, d = dur > 0 ? seg.d0 + (seg.d1 - seg.d0) * ((h - seg.t0) / dur) : seg.d1, rate = dur > 0 ? (seg.d1 - seg.d0) / dur : 0
    const stop = seg.kind === 'stop' || seg.kind === 'safety' ? plan.stops.find((s) => Math.abs(s.start - seg.t0) < 1e-6) : undefined
    const po2 = fo2 * pamb(d)
    const rows: [string, string][] = [['Tiempo', `${fmt(h)} min`], ['Profundidad', `${n1(d)} m`]]
    if (stop) {
      const i = plan.stops.indexOf(stop), nx = plan.stops[i + 1]
      rows.push(['Duración de la parada', `${stop.min} min`], ['Intervalo', `${fmt(stop.start)} – ${fmt(stop.start + stop.min)}`], ['Después', nx ? `sube a ${nx.depth} m` : 'sube a superficie'])
    } else if (seg.kind === 'bottom') {
      rows.push(['Tiempo en el fondo', `${fmt(h - seg.t0)} min`])
    } else {
      rows.push(['Velocidad vertical', `${Math.abs(rate).toFixed(0)} m/min ${rate > 0 ? '↓' : '↑'}`])
    }
    rows.push(['Presión ambiente', `${n2(pamb(d))} bar`], ['PO₂ respirada', `${n2(po2)} bar${po2 > 1.4 ? ' ⚠' : ''}`])
    const px = x(h), py = y(d)
    tip = { left: (px / W) * 100, top: (py / H) * 100, title: NAME[seg.kind] + (stop ? ` · ${stop.depth} m` : ''), color: COLOR[seg.kind], rows, px, py }
  }

  const kpis: { label: string; value: string; accent?: string }[] = [
    { label: 'Fondo', value: `${T} min` },
    { label: 'Ascenso', value: `${Math.round(plan.ascentMin)} min` },
    { label: 'Tiempo total', value: `${Math.round(tot)} min`, accent: 'text-cyan-700' },
    { label: 'Límite NDL', value: `${plan.ndl} min` },
    { label: used !== null ? 'Consumo' : 'Mezcla', value: used !== null ? `${used} bar` : fo2 === 0.21 ? 'Aire' : `EANx ${Math.round(fo2 * 100)}` },
  ]

  return (
    <section className="mb-4 max-w-4xl overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 bg-slate-900 px-5 py-4 text-white md:px-6">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-cyan-400">
            <span>US Navy D-BC-01</span>
            <span className="text-slate-600">•</span>
            <span className="text-slate-300">Prof. máx. {n1(D)} m</span>
          </div>
          <h2 className="mt-0.5 text-base font-semibold tracking-tight text-white">Perfil de la inmersión y descompresión</h2>
        </div>
        <span
          className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold tracking-wide ${
            plan.deco
              ? 'border border-amber-400/40 bg-amber-500/15 text-amber-300'
              : 'border border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
          }`}
        >
          <span className={`h-2 w-2 rounded-full ${plan.deco ? 'bg-amber-400' : 'bg-emerald-400'}`} />
          {plan.deco ? 'Descompresión obligatoria' : 'Sin descompresión'}
        </span>
      </div>

      <div className="p-5 md:p-6">
        <div className="mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
          {kpis.map((item) => (
            <div key={item.label} className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5">
              <div className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">{item.label}</div>
              <div className={`mt-0.5 text-lg font-bold tabular-nums ${item.accent ?? 'text-slate-900'}`}>{item.value}</div>
            </div>
          ))}
        </div>

        {plan.deco && (
          <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-sm text-amber-950">
            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-amber-500" />
            <p>
              Con <b>{n1(D)} m</b> y <b>{T} min</b> de fondo se supera el límite sin descompresión de la tabla (<b>{plan.ndl} min</b>). Requiere <b>{stopMin} min</b> totales de parada en <b>{plan.stops.length}</b> {plan.stops.length === 1 ? 'nivel' : 'niveles'}.
            </p>
          </div>
        )}

        {plan.ppo2 > 1.4 && (
          <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50/80 px-4 py-3 text-sm text-red-900">
            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-red-500" />
            <p>
              <b>PO₂ elevada:</b> {n2(plan.ppo2)} bar a {n1(D)} m supera el límite de 1,40 bar (MOD máxima: <b>{Math.floor(plan.mod)} m</b>).
            </p>
          </div>
        )}

        <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-950 p-2 sm:p-3">
          <svg
            ref={ref}
            viewBox={`0 0 ${W} ${H}`}
            className="h-auto w-full touch-pan-y select-none"
            role="img"
            aria-label={`Perfil de inmersión a ${D} m con ${plan.stops.length} paradas`}
            onPointerMove={move}
            onPointerDown={move}
            onPointerLeave={() => setH(null)}
          >
            <defs>
              <linearGradient id="dp-grad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.06" />
                <stop offset="55%" stopColor="#06b6d4" stopOpacity="0.18" />
                <stop offset="100%" stopColor="#0f766e" stopOpacity="0.34" />
              </linearGradient>
            </defs>

            <rect x={ml} y={mt} width={W - ml - mr} height={H - mt - mb} fill="#0b1220" rx="8" stroke="#1e293b" strokeWidth="1" />

            {yt.map((d) => (
              <g key={d}>
                <line
                  x1={ml}
                  x2={W - mr}
                  y1={y(d)}
                  y2={y(d)}
                  stroke={d === 0 ? '#475569' : '#1e293b'}
                  strokeWidth={d === 0 ? 1.25 : 1}
                  strokeDasharray={d === 0 ? undefined : '3 4'}
                />
                <text x={ml - 10} y={y(d) + 3.5} textAnchor="end" fontSize="10.5" fontWeight="500" fill="#94a3b8">
                  {d}
                </text>
              </g>
            ))}

            {xt.map((m) => (
              <g key={m}>
                <line x1={x(m)} x2={x(m)} y1={mt} y2={H - mb} stroke="#162033" strokeWidth="1" />
                <text x={x(m)} y={H - mb + 18} textAnchor="middle" fontSize="10.5" fontWeight="500" fill="#94a3b8">
                  {m}
                </text>
              </g>
            ))}

            <text x={ml - 10} y={15} textAnchor="end" fontSize="10.5" fontWeight="600" fill="#64748b">
              m
            </text>
            <text x={W - mr} y={H - 7} textAnchor="end" fontSize="10.5" fontWeight="600" fill="#64748b">
              tiempo (min)
            </text>

            <path d={area} fill="url(#dp-grad)" className="fade-in" />

            <line x1={ml} x2={W - mr} y1={y(D)} y2={y(D)} stroke="#38bdf8" strokeWidth="1" strokeDasharray="4 4" opacity="0.45" />
            <g transform={`translate(${W - mr - 92} ${y(D) - 24})`}>
              <rect width="88" height="19" rx="6" fill="#0f172a" stroke="#334155" strokeWidth="1" />
              <text x="44" y="13" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#e2e8f0">
                máx. {n1(D)} m
              </text>
            </g>

            {plan.segs.map((s, i) => (
              <line
                key={i}
                x1={x(s.t0)}
                y1={y(s.d0)}
                x2={x(s.t1)}
                y2={y(s.d1)}
                stroke={COLOR[s.kind]}
                strokeWidth={s.kind === 'stop' || s.kind === 'safety' ? 7 : 2.8}
                strokeLinecap="round"
                pathLength={1}
                className="draw"
                style={{ animationDelay: `${i * 0.14}s` }}
              />
            ))}

            {plan.stops.length <= 7 &&
              plan.stops.map((s) => {
                const cx = x(s.start + s.min / 2)
                const cy = y(s.depth)
                const isDeco = plan.deco
                return (
                  <g key={s.depth}>
                    <circle cx={cx} cy={cy} r="3.5" fill={isDeco ? '#f59e0b' : '#10b981'} />
                    <g transform={`translate(${cx} ${cy - 19})`}>
                      <rect
                        x="-34"
                        y="-10"
                        width="68"
                        height="17"
                        rx="5"
                        fill="#0f172a"
                        stroke={isDeco ? '#d97706' : '#059669'}
                        strokeWidth="1"
                      />
                      <text x="0" y="2" textAnchor="middle" fontSize="10" fontWeight="600" fill={isDeco ? '#fbbf24' : '#34d399'}>
                        {s.depth}m · {s.min}′
                      </text>
                    </g>
                  </g>
                )
              })}

            {tip && (
              <g pointerEvents="none">
                <line x1={tip.px} x2={tip.px} y1={mt} y2={H - mb} stroke="#94a3b8" strokeWidth="1.1" strokeDasharray="3 3" opacity="0.65" />
                <circle cx={tip.px} cy={tip.py} r="8" fill={tip.color} opacity="0.22" />
                <circle cx={tip.px} cy={tip.py} r="4.2" fill={tip.color} stroke="#0f172a" strokeWidth="2" />
              </g>
            )}
          </svg>

          {tip && (
            <div
              className="pointer-events-none absolute z-10 w-60 rounded-xl border border-slate-700 bg-slate-900/95 p-3 text-xs text-slate-100 shadow-xl backdrop-blur-xs"
              style={{
                left: `${tip.left}%`,
                top: `${tip.top}%`,
                transform: `translate(${tip.left > 62 ? 'calc(-100% - 14px)' : '14px'}, ${tip.top > 55 ? '-105%' : '12px'})`,
              }}
            >
              <div className="mb-2 flex items-center gap-2 border-b border-slate-800 pb-1.5 font-semibold text-white">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: tip.color }} />
                <span className="truncate">{tip.title}</span>
              </div>
              <dl className="space-y-1 tabular-nums">
                {tip.rows.map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-3">
                    <dt className="text-slate-400">{k}</dt>
                    <dd className="font-medium text-slate-100">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>

        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-600">
          {(Object.keys(NAME) as Seg['kind'][])
            .filter((k) => k !== (plan.deco ? 'safety' : 'stop'))
            .map((k) => (
              <span key={k} className="inline-flex items-center gap-1.5 font-medium">
                <span className="h-2 w-3.5 rounded-full" style={{ background: COLOR[k] }} />
                {NAME[k]}
              </span>
            ))}
        </div>

        {plan.stops.length > 0 && (
          <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200/80">
            <table className="w-full text-left text-sm tabular-nums">
              <thead className="border-b border-slate-200/80 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-3.5 py-2.5">{plan.deco ? 'Parada de descompresión' : 'Parada de seguridad'}</th>
                  <th className="px-3.5 py-2.5">Duración</th>
                  <th className="px-3.5 py-2.5">Inicio</th>
                  <th className="px-3.5 py-2.5">Fin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {plan.stops.map((s) => (
                  <tr key={s.depth} className="transition-colors hover:bg-slate-50/80">
                    <td className="px-3.5 py-2.5 font-semibold text-slate-900">{s.depth} m</td>
                    <td className="px-3.5 py-2.5">{s.min} min</td>
                    <td className="px-3.5 py-2.5">{fmt(s.start)}</td>
                    <td className="px-3.5 py-2.5">{fmt(s.start + s.min)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <p className="mt-3.5 text-xs leading-relaxed text-slate-500">
          Cálculo orientativo con tablas US Navy (D-BC-01, buceo con aire), ascenso a 9 m/min, mezcla {fo2 === 0.21 ? 'aire' : `EANx ${Math.round(fo2 * 100)}`}. Considera el tiempo registrado como tiempo de fondo (desde que sales de la superficie hasta que empiezas a subir) y una primera inmersión del día, sin nitrógeno residual. <b className="font-semibold text-slate-700">No es el registro de tu ordenador ni sirve para planificar inmersiones</b>: usa siempre tus tablas oficiales o tu ordenador.
        </p>
      </div>
    </section>
  )
}
