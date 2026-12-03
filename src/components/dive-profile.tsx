'use client'
import { useRef, useState } from 'react'
import { planDiveUsNavy, gasFo2, pamb, type Seg } from '@/lib/deco'

const COLOR: Record<Seg['kind'], string> = {
  descent: '#0284c7',
  bottom: '#0f766e',
  ascent: '#0d9488',
  stop: '#d97706',
  safety: '#059669',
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
      <section className="mb-4 max-w-4xl rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
        <h2 className="mb-1.5 text-base font-semibold tracking-tight text-slate-900">Perfil de la inmersión</h2>
        <p className="text-sm text-slate-500">
          El cálculo de descompresión solo está disponible para aire y EANx 32/36/40. Con trimix, rebreather u otras mezclas debes usar tu planificador u ordenador de buceo.
        </p>
      </section>
    )
  }

  const plan = planDiveUsNavy(D, T, fo2), tot = plan.total
  const W = 780, H = 340, ml = 54, mr = 22, mt = 26, mb = 44
  const dStep = D > 40 ? 10 : 5, dMax = Math.ceil((D * 1.14) / dStep) * dStep, tStep = tot <= 30 ? 5 : tot <= 60 ? 10 : tot <= 120 ? 15 : 30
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

  const kpis: [string, string][] = [
    ['Tiempo de fondo', `${T} min`],
    ['Ascenso', `${Math.round(plan.ascentMin)} min`],
    ['Total', `${Math.round(tot)} min`],
    ['Límite sin deco', `${plan.ndl} min`],
    [used !== null ? 'Consumo' : 'Gas', used !== null ? `${used} bar` : fo2 === 0.21 ? 'Aire' : `EANx ${Math.round(fo2 * 100)}`],
  ]

  return (
    <section className="mb-4 max-w-4xl rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm md:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-slate-900">Perfil de la inmersión y descompresión</h2>
          <p className="text-xs text-slate-500">Telemetría estimada · US Navy D-BC-01</p>
        </div>
        <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${plan.deco ? 'border-amber-200 bg-amber-50 text-amber-800' : 'border-teal-200 bg-teal-50/80 text-teal-800'}`}>
          <span className={`h-1.5 w-1.5 rounded-full ${plan.deco ? 'bg-amber-500' : 'bg-teal-600'}`} />
          {plan.deco ? 'Descompresión obligatoria' : 'Sin descompresión'}
        </span>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
        {kpis.map(([k, v]) => (
          <div key={k} className="rounded-xl border border-slate-200/80 bg-slate-50/50 px-3.5 py-2.5">
            <div className="text-[10.5px] font-medium uppercase tracking-wider text-slate-500">{k}</div>
            <div className="mt-0.5 text-lg font-semibold tabular-nums text-slate-900">{v}</div>
          </div>
        ))}
      </div>

      {plan.deco && (
        <p className="mb-3.5 rounded-xl border border-amber-200/80 bg-amber-50/70 px-3.5 py-2.5 text-sm text-amber-900">
          Con {D} m y {T} min de fondo se supera el límite sin descompresión de esta tabla ({plan.ndl} min a esa profundidad). El ascenso exige <b className="font-semibold">{stopMin} min</b> de paradas en {plan.stops.length} niveles.
        </p>
      )}

      {plan.ppo2 > 1.4 && (
        <p className="mb-3.5 rounded-xl border border-red-200/80 bg-red-50/80 px-3.5 py-2.5 text-sm text-red-800">
          <b className="font-semibold">PO₂ elevada:</b> {n2(plan.ppo2)} bar a {D} m supera el máximo de 1,4 bar (profundidad máxima operativa de esta mezcla: {Math.floor(plan.mod)} m).
        </p>
      )}

      <div className="relative overflow-hidden rounded-xl border border-slate-200/80 bg-slate-50/40 p-2">
        <svg
          ref={ref}
          viewBox={`0 0 ${W} ${H}`}
          className="h-auto w-full touch-pan-y select-none text-slate-500"
          role="img"
          aria-label={`Perfil de inmersión a ${D} m con ${plan.stops.length} paradas`}
          onPointerMove={move}
          onPointerDown={move}
          onPointerLeave={() => setH(null)}
        >
          <defs>
            <linearGradient id="dp-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#0284c7" stopOpacity=".04" />
              <stop offset="0.65" stopColor="#0d9488" stopOpacity=".14" />
              <stop offset="1" stopColor="#0f766e" stopOpacity=".24" />
            </linearGradient>
          </defs>

          <rect x={ml} y={mt} width={W - ml - mr} height={H - mt - mb} fill="#ffffff" rx="6" />

          {yt.map((d) => (
            <g key={d}>
              <line
                x1={ml}
                x2={W - mr}
                y1={y(d)}
                y2={y(d)}
                stroke={d === 0 ? '#64748b' : '#cbd5e1'}
                strokeWidth={d === 0 ? 1.2 : 1}
                strokeDasharray={d === 0 ? undefined : '2 4'}
              />
              <text x={ml - 9} y={y(d) + 3.5} textAnchor="end" fontSize="10.5" fontWeight="500" fill="#64748b">
                {d}
              </text>
            </g>
          ))}

          {xt.map((m) => (
            <g key={m}>
              <line x1={x(m)} x2={x(m)} y1={mt} y2={H - mb} stroke="#e2e8f0" strokeWidth="1" />
              <text x={x(m)} y={H - mb + 17} textAnchor="middle" fontSize="10.5" fontWeight="500" fill="#64748b">
                {m}
              </text>
            </g>
          ))}

          <text x={ml - 9} y={14} textAnchor="end" fontSize="10.5" fontWeight="600" fill="#475569">
            m
          </text>
          <text x={W - mr} y={H - 7} textAnchor="end" fontSize="10.5" fontWeight="600" fill="#475569">
            tiempo (min)
          </text>

          <path d={area} fill="url(#dp-grad)" className="fade-in" />

          {plan.segs.map((s, i) => (
            <line
              key={i}
              x1={x(s.t0)}
              y1={y(s.d0)}
              x2={x(s.t1)}
              y2={y(s.d1)}
              stroke={COLOR[s.kind]}
              strokeWidth={s.kind === 'stop' || s.kind === 'safety' ? 6.5 : 2.75}
              strokeLinecap="round"
              pathLength={1}
              className="draw"
              style={{ animationDelay: `${i * 0.14}s` }}
            />
          ))}

          <line x1={ml} x2={W - mr} y1={y(D)} y2={y(D)} stroke="#0f766e" strokeWidth="1.2" strokeDasharray="4 4" opacity=".65" />
          <g transform={`translate(${W - mr - 86} ${y(D) - 23})`}>
            <rect width="84" height="19" rx="6" fill="#0f172a" opacity=".9" />
            <text x="42" y="13" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#f8fafc">
              máx. {D} m
            </text>
          </g>

          {plan.stops.length <= 7 &&
            plan.stops.map((s) => (
              <g key={s.depth} transform={`translate(${x(s.start + s.min / 2)} ${y(s.depth) - 18})`}>
                <rect x="-32" y="-10" width="64" height="17" rx="5" fill="#fffbeb" stroke={plan.deco ? '#f59e0b' : '#10b981'} strokeWidth="1" />
                <text x="0" y="2" textAnchor="middle" fontSize="10" fontWeight="600" fill={plan.deco ? '#b45309' : '#047857'}>
                  {s.depth}m · {s.min}′
                </text>
              </g>
            ))}

          {tip && (
            <g pointerEvents="none">
              <line x1={tip.px} x2={tip.px} y1={mt} y2={H - mb} stroke="#334155" strokeWidth="1.2" strokeDasharray="3 3" opacity=".6" />
              <circle cx={tip.px} cy={tip.py} r="7.5" fill={tip.color} opacity=".2" />
              <circle cx={tip.px} cy={tip.py} r="4.2" fill={tip.color} stroke="#ffffff" strokeWidth="2" />
            </g>
          )}
        </svg>

        {tip && (
          <div
            className="pointer-events-none absolute z-10 w-60 rounded-xl border border-slate-200 bg-white/95 p-3 text-xs shadow-lg backdrop-blur-xs"
            style={{
              left: `${tip.left}%`,
              top: `${tip.top}%`,
              transform: `translate(${tip.left > 62 ? 'calc(-100% - 14px)' : '14px'}, ${tip.top > 55 ? '-105%' : '12px'})`,
            }}
          >
            <div className="mb-2 flex items-center gap-2 border-b border-slate-100 pb-1.5 font-semibold text-slate-900">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: tip.color }} />
              <span className="truncate">{tip.title}</span>
            </div>
            <dl className="space-y-1 tabular-nums">
              {tip.rows.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3">
                  <dt className="text-slate-500">{k}</dt>
                  <dd className="font-medium text-slate-800">{v}</dd>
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
            <span key={k} className="inline-flex items-center gap-1.5">
              <span className="h-2 w-3.5 rounded-full" style={{ background: COLOR[k] }} />
              {NAME[k]}
            </span>
          ))}
      </div>

      {plan.stops.length > 0 && (
        <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200/80">
          <table className="w-full text-left text-sm tabular-nums">
            <thead className="border-b border-slate-200/80 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-3 py-2 font-medium">{plan.deco ? 'Parada de descompresión' : 'Parada de seguridad'}</th>
                <th className="px-3 py-2 font-medium">Duración</th>
                <th className="px-3 py-2 font-medium">Inicio</th>
                <th className="px-3 py-2 font-medium">Fin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {plan.stops.map((s) => (
                <tr key={s.depth} className="hover:bg-slate-50/60">
                  <td className="px-3 py-2 font-semibold text-slate-900">{s.depth} m</td>
                  <td className="px-3 py-2">{s.min} min</td>
                  <td className="px-3 py-2">{fmt(s.start)}</td>
                  <td className="px-3 py-2">{fmt(s.start + s.min)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="mt-3.5 text-xs leading-relaxed text-slate-500">
        Cálculo orientativo con tablas US Navy (D-BC-01, buceo con aire), ascenso a 9 m/min, mezcla {fo2 === 0.21 ? 'aire' : `EANx ${Math.round(fo2 * 100)}`}. Considera el tiempo registrado como tiempo de fondo (desde que sales de la superficie hasta que empiezas a subir) y una primera inmersión del día, sin nitrógeno residual. <b className="font-medium text-slate-700">No es el registro de tu ordenador ni sirve para planificar inmersiones</b>: usa siempre tus tablas oficiales o tu ordenador.
      </p>
    </section>
  )
}
