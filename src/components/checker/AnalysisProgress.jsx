import { Circle, CircleCheck, LoaderCircle } from 'lucide-react';
import { ANALYSIS_STAGES } from '../../hooks/useContentAnalysis.js';

export function AnalysisProgress({ stage, ruleCount }) {
  const current = Math.max(0, ANALYSIS_STAGES.findIndex((s) => s.id === stage));
  return (
    <section aria-label="Analysis progress" className="rounded-xl border border-line bg-surface px-5 py-5">
      <p className="sr-only" aria-live="polite">
        {ANALYSIS_STAGES[current].label}
      </p>
      <ol className="grid gap-4 sm:grid-cols-3">
        {ANALYSIS_STAGES.map((s, i) => {
          const state = i < current ? 'done' : i === current ? 'active' : 'pending';
          const Icon = state === 'done' ? CircleCheck : state === 'active' ? LoaderCircle : Circle;
          return (
            <li key={s.id} className="flex items-start gap-3">
              <Icon
                className={`mt-0.5 size-5 shrink-0 ${state === 'done' ? 'text-navy-800' : state === 'active' ? 'animate-spin text-navy-800' : 'text-line-strong'}`}
                aria-hidden="true"
              />
              <div>
                <p className={`text-sm font-semibold ${state === 'pending' ? 'text-subtle' : 'text-ink'}`}>{s.label}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-subtle">
                  {s.id === 'rules' ? `Running ${ruleCount} active rules against the content` : s.detail}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
