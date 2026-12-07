import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Info, ScanText } from 'lucide-react';
import { useAppData } from '../context/AppDataContext.jsx';
import { EmptyState, PageHeader } from '../components/common/ui.jsx';
import { ConfirmDialog } from '../components/common/ConfirmDialog.jsx';
import { useToast } from '../components/common/Toast.jsx';
import { SummaryStrip } from '../components/dashboard/SummaryStrip.jsx';
import { ActivityChart } from '../components/dashboard/ActivityChart.jsx';
import { DistributionChart } from '../components/dashboard/DistributionChart.jsx';
import { QuickActions, RecentActivity, TopRules } from '../components/dashboard/DashboardLists.jsx';
import { computeTopRules, computeTotals } from '../components/dashboard/stats.js';

function CheckButton() {
  return (
    <Link
      to="/checker"
      className="inline-flex h-11 items-center gap-2 rounded-lg bg-navy-800 px-4 text-sm font-semibold text-white transition-[background-color,transform] duration-150 hover:bg-navy-700 active:scale-[0.97]"
    >
      <ScanText className="size-4" aria-hidden="true" />
      Check new content
    </Link>
  );
}

export default function Dashboard() {
  const { history, rules, detection, clearSampleHistory } = useAppData();
  const toast = useToast();
  const [confirmSamples, setConfirmSamples] = useState(false);
  const totals = useMemo(() => computeTotals(history), [history]);
  const topRules = useMemo(() => computeTopRules(history), [history]);

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Compliance overview built from the checks saved in this browser."
        actions={<CheckButton />}
      />

      {totals.samples > 0 && (
        <div className="mb-5 flex flex-wrap items-start gap-x-3 gap-y-2 rounded-xl border border-navy-100 bg-navy-50 px-4 py-3 text-sm text-navy-900 sm:flex-nowrap sm:items-center">
          <Info className="mt-0.5 size-4 shrink-0 text-navy-800 sm:mt-0" aria-hidden="true" />
          <p className="min-w-0 flex-1 basis-[calc(100%-1.75rem)] leading-snug sm:basis-auto">
            {totals.samples} of {totals.total} checks are sample content analysed by the engine on first launch, so the
            dashboard has data to show.
          </p>
          <button
            type="button"
            onClick={() => setConfirmSamples(true)}
            className="h-9 shrink-0 rounded-lg px-3 font-semibold text-navy-800 hover:bg-white max-sm:ml-4 pointer-coarse:h-11"
          >
            Remove sample data
          </button>
        </div>
      )}

      {totals.total === 0 ? (
        <div className="rounded-xl border border-line bg-surface">
          <EmptyState
            icon={ScanText}
            title="No checks yet"
            description="Run your first check and the compliance rate, charts and activity will appear here."
            action={<CheckButton />}
          />
        </div>
      ) : (
        <div className="space-y-5">
          <SummaryStrip totals={totals} />
          <div className="grid gap-5 lg:grid-cols-3">
            <div className="min-w-0 lg:col-span-2">
              <ActivityChart history={history} />
            </div>
            <DistributionChart totals={totals} />
          </div>
          <div className="grid gap-5 lg:grid-cols-3">
            <div className="min-w-0 lg:col-span-2">
              <RecentActivity history={history} />
            </div>
            <div className="space-y-5">
              <QuickActions rules={rules} detection={detection} />
              <TopRules rows={topRules} totalChecks={totals.total} />
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmSamples}
        title="Remove sample data?"
        message={`This deletes the ${totals.samples} sample checks from history. Checks you ran yourself are kept.`}
        confirmLabel="Remove samples"
        onCancel={() => setConfirmSamples(false)}
        onConfirm={() => {
          clearSampleHistory();
          setConfirmSamples(false);
          toast('Sample checks removed.');
        }}
      />
    </>
  );
}
