import { useState, useMemo } from 'react'
import cronstrue from 'cronstrue'
import { CronExpressionParser } from 'cron-parser'
import { DateTime } from 'luxon'

const PRESETS: [string, string][] = [
  ['* * * * *', 'Every minute'],
  ['0 * * * *', 'Every hour'],
  ['0 0 * * *', 'Daily at midnight'],
  ['0 9 * * 1-5', 'Weekdays at 9 AM'],
  ['0 9 * * 1', 'Every Monday at 9 AM'],
  ['0 0 * * 0', 'Every Sunday at midnight'],
  ['0 0 1 * *', 'First of every month'],
  ['*/5 * * * *', 'Every 5 minutes'],
  ['0 */6 * * *', 'Every 6 hours'],
  ['30 4 * * *', 'Daily at 4:30 AM'],
]

const TIMEZONES = [
  'UTC',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Berlin',
  'Europe/Madrid',
  'Asia/Tokyo',
  'Asia/Shanghai',
  'Australia/Sydney',
]

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const HOURS = Array.from({ length: 24 }, (_, i) => i)

function getDescription(expr: string): string {
  try {
    return cronstrue.toString(expr, { use24HourTimeFormat: false })
  } catch {
    return ''
  }
}

function getNextRuns(expr: string, tz: string, count = 10): DateTime[] {
  try {
    const interval = CronExpressionParser.parse(expr, {
      tz,
      currentDate: new Date(),
    })
    const runs: DateTime[] = []
    for (let i = 0; i < count; i++) {
      const next = interval.next()
      runs.push(DateTime.fromJSDate(next.toDate()).setZone(tz))
    }
    return runs
  } catch {
    return []
  }
}

function buildHeatmap(expr: string, tz: string): number[][] {
  // 7 days x 24 hours, value = number of fires in that slot over 4 weeks
  const grid = Array.from({ length: 7 }, () => Array(24).fill(0))
  try {
    const interval = CronExpressionParser.parse(expr, {
      tz,
      currentDate: new Date(),
    })
    // Sample next ~4 weeks of runs
    for (let i = 0; i < 4 * 7 * 24 * 60; i++) {
      const next = interval.next()
      const dt = DateTime.fromJSDate(next.toDate()).setZone(tz)
      const dow = dt.weekday - 1 // 1=Mon → 0
      grid[dow][dt.hour]++
      // Stop after enough samples
      if (dt.diff(DateTime.now().setZone(tz), 'days').days > 28) break
    }
  } catch {
    // ignore
  }
  return grid
}

function HeatmapGrid({ grid }: { grid: number[][] }) {
  const max = Math.max(1, ...grid.flat())
  return (
    <div className="overflow-x-auto">
      <div className="inline-block min-w-[600px]">
        <div className="flex gap-0.5 mb-1 ml-12">
          {HOURS.map(h => (
            <div key={h} className="w-5 text-[10px] text-zinc-500 text-center">
              {h % 3 === 0 ? h : ''}
            </div>
          ))}
        </div>
        {DAYS.map((day, di) => (
          <div key={day} className="flex items-center gap-0.5 mb-0.5">
            <div className="w-10 text-xs text-zinc-400 text-right pr-1">{day}</div>
            {HOURS.map(h => {
              const v = grid[di][h]
              const intensity = v / max
              return (
                <div
                  key={h}
                  className="w-5 h-5 rounded-sm transition-colors"
                  style={{
                    backgroundColor: v === 0
                      ? 'rgb(39 39 42)' // zinc-800
                      : `rgba(168, 85, 247, ${0.2 + intensity * 0.8})`, // purple
                  }}
                  title={`${day} ${h}:00 — ${v} fires`}
                />
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}

export default function App() {
  const [expr, setExpr] = useState('0 9 * * 1-5')
  const [tz, setTz] = useState(Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC')

  const description = useMemo(() => getDescription(expr), [expr])
  const nextRuns = useMemo(() => getNextRuns(expr, tz), [expr, tz])
  const heatmap = useMemo(() => buildHeatmap(expr, tz), [expr, tz])
  const isValid = description !== ''

  return (
    <div className="min-h-screen p-4 md:p-8 max-w-4xl mx-auto">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-zinc-100">⏰ Cron Playground</h1>
        <p className="text-zinc-400 mt-1">Parse cron expressions, visualize schedules</p>
      </header>

      {/* Input */}
      <div className="space-y-4 mb-8">
        <div>
          <label className="block text-sm text-zinc-400 mb-1">Cron Expression</label>
          <input
            type="text"
            value={expr}
            onChange={e => setExpr(e.target.value)}
            className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-4 py-3 font-mono text-lg text-zinc-100 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
            placeholder="* * * * *"
            spellCheck={false}
          />
          <div className="flex gap-4 mt-1 text-xs text-zinc-500 font-mono">
            <span>minute</span><span>hour</span><span>day</span><span>month</span><span>weekday</span>
          </div>
        </div>

        {/* Timezone */}
        <div>
          <label className="block text-sm text-zinc-400 mb-1">Timezone</label>
          <select
            value={tz}
            onChange={e => setTz(e.target.value)}
            className="bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-100 focus:outline-none focus:border-purple-500"
          >
            {TIMEZONES.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>

        {/* Presets */}
        <div>
          <label className="block text-sm text-zinc-400 mb-2">Presets</label>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map(([cron, label]) => (
              <button
                key={cron}
                onClick={() => setExpr(cron)}
                className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                  expr === cron
                    ? 'bg-purple-600 text-white'
                    : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {isValid ? (
        <div className="space-y-6">
          {/* Description */}
          <div className="bg-zinc-900 rounded-xl p-5 border border-zinc-800">
            <h2 className="text-sm text-zinc-400 mb-1">Description</h2>
            <p className="text-xl text-purple-300">{description}</p>
          </div>

          {/* Next Runs */}
          <div className="bg-zinc-900 rounded-xl p-5 border border-zinc-800">
            <h2 className="text-sm text-zinc-400 mb-3">Next 10 Runs ({tz})</h2>
            <div className="grid gap-1">
              {nextRuns.map((dt, i) => (
                <div key={i} className="flex items-center gap-3 py-1">
                  <span className="text-zinc-500 text-sm w-6 text-right">{i + 1}.</span>
                  <span className="font-mono text-sm text-zinc-200">
                    {dt.toFormat('ccc, LLL dd yyyy HH:mm')}
                  </span>
                  <span className="text-zinc-500 text-xs">
                    {dt.toRelative()}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Heatmap */}
          <div className="bg-zinc-900 rounded-xl p-5 border border-zinc-800">
            <h2 className="text-sm text-zinc-400 mb-3">Weekly Schedule Heatmap (next 4 weeks)</h2>
            <HeatmapGrid grid={heatmap} />
          </div>
        </div>
      ) : (
        <div className="bg-zinc-900 rounded-xl p-5 border border-red-900/50">
          <p className="text-red-400">Invalid cron expression. Use 5-field format: minute hour day month weekday</p>
        </div>
      )}

      <footer className="mt-12 pt-6 border-t border-zinc-800 text-center text-zinc-500 text-sm">
        Built by <a href="https://github.com/obrera" className="text-purple-400 hover:underline">Obrera</a> 🐝
      </footer>
    </div>
  )
}
