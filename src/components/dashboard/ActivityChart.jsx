import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BarChart3, Table2 } from 'lucide-react';
import { Panel } from '../common/ui.jsx';
import { STATUS_META } from '../common/status.js';
import { computeActivity } from './stats.js';

const SERIES = [
  { key: 'pass', status: 'PASS' },
  { key: 'warning', status: 'WARNING' },
  { key: 'issue', status: 'ISSUE' },
];
const RANGES = [7, 14, 30];

/** Stacked segment: 2px surface gap, 4px rounded top on whichever segment is highest that day. */
function Segment({ x, y, width, height, fill, payload, seriesKey }) {
  if (!height || height <= 0) return null;
  const top = [...SERIES].reverse().find((s) => payload[s.key] > 0)?.key === seriesKey;
  const gap = 2;
  const h = Math.max(0, height - gap);
  const yy = y + gap;
  if (!top) return <rect x={x} y={yy} width={width} height={h} fill={fill} />;
  const r = Math.min(4, width / 2, h);
  const d = `M${x},${yy + h} L${x},${yy + r} Q${x},${yy} ${x + r},${yy} L${x + width - r},${yy} Q${x + width},${yy} ${x + width},${yy + r} L${x + width},${yy + h} Z`;
  return <path d={d} fill={fill} />;
}

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="min-w-44 rounded-lg border border-line bg-surface px-3 py-2.5 text-sm shadow-[0_12px_28px_-10px_rgb(0_31_62/0.3)]">
      <p className="mb-1.5 font-semibold text-ink">{label}</p>
      {[...SERIES].reverse().map((s) => {
        const meta = STATUS_META[s.status];
        const Icon = meta.icon;
        return (
          <p key={s.key} className="flex items-center justify-between gap-4 py-0.5 text-ink-2">
            <span className="flex items-center gap-1.5">
              <Icon className="size-3.5" style={{ color: meta.color }} aria-hidden="true" />
              {meta.long}
            </span>
            <span className="num font-medium text-ink">{row[s.key]}</span>
          </p>
        );
      })}
      <p className="mt-1.5 flex justify-between border-t border-line pt-1.5 text-ink-2">
        Total <span className="num font-semibold text-ink">{row.total}</span>
      </p>
    </div>
  );
}

export function ActivityChart({ history }) {
  const [days, setDays] = useState(14);
  const [view, setView] = useState('chart');
  const data = useMemo(() => computeActivity(history, days), [history, days]);
  const inRange = data.reduce((s, d) => s + d.total, 0);

  return (
    <Panel
      title="Check activity"
      description={`${inRange} ${inRange === 1 ? 'check' : 'checks'} in the last ${days} days, by overall result`}
      bodyClassName="p-5 pt-4"
      actions={
        <>
          <div role="group" aria-label="Time range" className="flex rounded-lg border border-line-strong p-0.5">
            {RANGES.map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={days === r}
                onClick={() => setDays(r)}
                className={`num h-8 min-w-9 rounded-md px-2.5 text-xs font-semibold transition-colors pointer-coarse:h-11 pointer-coarse:min-w-11 ${
                  days === r ? 'bg-navy-800 text-white' : 'text-ink-2 hover:bg-navy-50'
                }`}
              >
                {r}D
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setView(view === 'chart' ? 'table' : 'chart')}
            aria-label={view === 'chart' ? 'Show data as table' : 'Show data as chart'}
            title={view === 'chart' ? 'Show as table' : 'Show as chart'}
            className="flex size-9 items-center justify-center rounded-lg border border-line-strong text-ink-2 hover:bg-navy-50 pointer-coarse:size-11"
          >
            {view === 'chart' ? <Table2 className="size-4" aria-hidden="true" /> : <BarChart3 className="size-4" aria-hidden="true" />}
          </button>
        </>
      }
    >
      <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-2" aria-label="Legend">
        {SERIES.map((s) => {
          const meta = STATUS_META[s.status];
          const Icon = meta.icon;
          return (
            <li key={s.key} className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm" style={{ background: meta.color }} aria-hidden="true" />
              <Icon className="size-3.5 text-subtle" aria-hidden="true" />
              {meta.long}
            </li>
          );
        })}
      </ul>

      {view === 'chart' ? (
        <div className="h-64" role="img" aria-label={`Stacked bar chart of checks per day for the last ${days} days. Use the table view for exact values.`}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: -24 }} barCategoryGap={days > 14 ? '22%' : '30%'}>
              <CartesianGrid vertical={false} stroke="#E5EAF0" />
              <XAxis
                dataKey="label"
                tickLine={false}
                axisLine={{ stroke: '#D2DAE4' }}
                tick={{ fill: '#68778A', fontSize: 11 }}
                interval="preserveStartEnd"
                minTickGap={16}
              />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: '#68778A', fontSize: 11 }} width={48} />
              <Tooltip cursor={{ fill: '#EAF1F8' }} content={<ChartTooltip />} />
              {SERIES.map((s) => (
                <Bar
                  key={s.key}
                  dataKey={s.key}
                  stackId="status"
                  fill={STATUS_META[s.status].color}
                  isAnimationActive={false}
                  shape={(props) => <Segment {...props} seriesKey={s.key} />}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="scroll-thin max-h-64 overflow-auto rounded-lg border border-line">
          <table className="w-full text-sm">
            <caption className="sr-only">Checks per day</caption>
            <thead className="sticky top-0 bg-canvas text-left text-xs text-muted">
              <tr>
                <th scope="col" className="px-3 py-2 font-medium">Date</th>
                <th scope="col" className="px-3 py-2 text-right font-medium">Pass</th>
                <th scope="col" className="px-3 py-2 text-right font-medium">Warning</th>
                <th scope="col" className="px-3 py-2 text-right font-medium">Issue</th>
                <th scope="col" className="px-3 py-2 text-right font-medium">Total</th>
              </tr>
            </thead>
            <tbody className="num divide-y divide-line">
              {[...data].reverse().map((d) => (
                <tr key={d.key}>
                  <th scope="row" className="px-3 py-2 text-left font-normal text-ink-2">{d.label}</th>
                  <td className="px-3 py-2 text-right">{d.pass}</td>
                  <td className="px-3 py-2 text-right">{d.warning}</td>
                  <td className="px-3 py-2 text-right">{d.issue}</td>
                  <td className="px-3 py-2 text-right font-semibold">{d.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}
