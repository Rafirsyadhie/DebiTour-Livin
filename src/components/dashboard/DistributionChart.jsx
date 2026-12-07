import { useState } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { Panel } from '../common/ui.jsx';
import { STATUS_META } from '../common/status.js';

function SliceTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  const Icon = d.meta.icon;
  return (
    <div className="rounded-lg border border-line bg-surface px-3 py-2 text-sm shadow-[0_12px_28px_-10px_rgb(0_31_62/0.3)]">
      <p className="flex items-center gap-1.5 font-semibold text-ink">
        <Icon className="size-3.5" style={{ color: d.meta.color }} aria-hidden="true" />
        {d.meta.long}
      </p>
      <p className="num text-ink-2">
        {d.value} {d.value === 1 ? 'check' : 'checks'} · {d.share}%
      </p>
    </div>
  );
}

/**
 * Donut requested by the brief. Because the warning yellow has low contrast on
 * white, every slice is repeated as a labelled row with count and share, so
 * nothing depends on reading the color.
 */
export function DistributionChart({ totals }) {
  const [active, setActive] = useState(null);
  const rows = [
    { key: 'PASS', value: totals.pass },
    { key: 'WARNING', value: totals.warning },
    { key: 'ISSUE', value: totals.issue },
  ].map((r) => ({
    ...r,
    meta: STATUS_META[r.key],
    share: totals.total ? Math.round((r.value / totals.total) * 100) : 0,
  }));
  const data = rows.filter((r) => r.value > 0);

  return (
    <Panel title="Result distribution" description="Overall status of every saved check" className="flex flex-col" bodyClassName="flex flex-1 flex-col p-5">
      <div className="relative mx-auto h-44 w-44" role="img" aria-label={rows.map((r) => `${r.meta.long} ${r.value}`).join(', ')}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="key"
              innerRadius="70%"
              outerRadius="100%"
              startAngle={90}
              endAngle={-270}
              stroke="#FFFFFF"
              strokeWidth={2}
              isAnimationActive={false}
              onMouseEnter={(_, i) => setActive(data[i]?.key)}
              onMouseLeave={() => setActive(null)}
            >
              {data.map((d) => (
                <Cell key={d.key} fill={d.meta.color} opacity={active && active !== d.key ? 0.45 : 1} />
              ))}
            </Pie>
            <Tooltip content={<SliceTooltip />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="num text-3xl font-semibold leading-none text-ink">{totals.total}</span>
          <span className="mt-1 text-xs text-subtle">{totals.total === 1 ? 'check' : 'checks'}</span>
        </div>
      </div>

      <ul className="mt-5 divide-y divide-line">
        {rows.map((r) => {
          const Icon = r.meta.icon;
          return (
            <li
              key={r.key}
              onMouseEnter={() => setActive(r.key)}
              onMouseLeave={() => setActive(null)}
              className="flex items-center gap-3 py-2.5 text-sm"
            >
              <span className="size-2.5 shrink-0 rounded-sm" style={{ background: r.meta.color }} aria-hidden="true" />
              <Icon className="size-4 shrink-0 text-subtle" aria-hidden="true" />
              <span className="flex-1 text-ink-2">{r.meta.long}</span>
              <span className="num w-8 text-right font-semibold text-ink">{r.value}</span>
              <span className="num w-11 text-right text-subtle">{r.share}%</span>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
