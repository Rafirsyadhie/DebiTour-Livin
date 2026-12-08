import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft, FileQuestion, Info, Trash2 } from 'lucide-react';
import { useAppData } from '../context/AppDataContext.jsx';
import { Button } from '../components/common/Button.jsx';
import { ConfirmDialog } from '../components/common/ConfirmDialog.jsx';
import { EmptyState, PageHeader } from '../components/common/ui.jsx';
import { useToast } from '../components/common/Toast.jsx';
import { ResultView } from '../components/results/ResultView.jsx';
import { ReviewPanel } from '../components/history/ReviewPanel.jsx';
import { applyFindingVerdict, applyReviewUpdate, FINDING_VERDICT_LABEL, REVIEW_LABEL, reviewOf } from '../utils/review.js';
import { formatDateTime } from '../utils/format.js';

function BackLink() {
  return (
    <Link
      to="/history"
      className="mb-3 -ml-2 inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-navy-800 transition-colors duration-150 hover:bg-navy-50"
    >
      <ArrowLeft className="size-4" aria-hidden="true" />
      Check History
    </Link>
  );
}

export default function HistoryDetail() {
  const { id } = useParams();
  const { history, deleteHistory, updateHistory, app } = useAppData();
  const navigate = useNavigate();
  const toast = useToast();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [removed, setRemoved] = useState(false);
  const entry = history.find((h) => h.id === id);

  // Render nothing while leaving after a delete, instead of flashing "not found".
  if (removed) return null;

  if (!entry) {
    return (
      <>
        <BackLink />
        <section className="rounded-xl border border-line bg-surface">
          <EmptyState
            icon={FileQuestion}
            title={`Check ${id} was not found`}
            description="It may have been deleted, removed by the history limit, or stored in another browser."
            action={
              <Link to="/history" className="inline-flex h-11 items-center rounded-lg bg-navy-800 px-4 text-sm font-semibold text-white hover:bg-navy-700">
                Back to Check History
              </Link>
            }
          />
        </section>
      </>
    );
  }

  return (
    <>
      <BackLink />
      <PageHeader
        title={entry.id}
        description={`Checked ${formatDateTime(entry.createdAt)}. The result is shown as it was at that time; rules changed since then are not applied.`}
        actions={
          <Button variant="danger-ghost" icon={Trash2} onClick={() => setConfirmDelete(true)}>
            Delete check
          </Button>
        }
      />
      {entry.sample && (
        <p className="mb-4 flex items-start gap-2.5 rounded-xl border border-line bg-surface px-4 py-3 text-sm text-muted">
          <Info className="mt-0.5 size-4 shrink-0 text-navy-800" aria-hidden="true" />
          Sample check created on first use so the dashboard has data. It was analysed by the same engine with the default rules.
        </p>
      )}
      <ReviewPanel
        key={entry.id}
        entry={entry}
        author={app.profileName}
        onSave={(update) => {
          const changed = update.status !== reviewOf(entry).status;
          updateHistory(entry.id, (e) => applyReviewUpdate(e, update));
          toast(changed ? `Review saved: ${REVIEW_LABEL[update.status]}.` : 'Note added to the review.');
        }}
      />
      <ResultView
        entry={entry}
        findingReview={{
          verdicts: reviewOf(entry).findings,
          onSave: (finding, rule, { verdict, note }) => {
            updateHistory(entry.id, (e) =>
              applyFindingVerdict(e, { findingId: finding.id, findingTitle: `${rule.ruleName}: ${finding.title}`, verdict, note, author: app.profileName }),
            );
            toast(`Finding marked ${FINDING_VERDICT_LABEL[verdict]}.`);
          },
        }}
        onCheckAgain={() => navigate('/checker', { state: { text: entry.text, autoRun: true } })}
        checkAgainDisabled={!entry.text}
        checkAgainTitle={entry.text ? 'Check this text again with the current rules' : 'The full text was not stored, so it cannot be checked again'}
      />
      <ConfirmDialog
        open={confirmDelete}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          setRemoved(true);
          deleteHistory(entry.id);
          toast(`${entry.id} deleted.`);
          navigate('/history', { replace: true });
        }}
        title="Delete this check?"
        message={`${entry.id} and its results will be removed from this browser. This cannot be undone.`}
      />
    </>
  );
}
