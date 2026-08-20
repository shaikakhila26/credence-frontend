import {
  Check,
  XCircle,
  CheckCircle2,
} from 'lucide-react';

import {
  STAGES,
  stageIndex,
} from '../lib/stages';

const TERMINAL_STAGES = [
  'approved',
  'rejected',
  'disbursed',
];

export default function StageTimeline({
  currentStage,
  closedFromStage,
}) {
  const isClosed =
    currentStage === 'closed';

  const isTerminal =
    TERMINAL_STAGES.includes(
      currentStage
    );

  let completedCount = 0;

  if (isTerminal) {
    completedCount =
      STAGES.length;
  } else if (isClosed) {
    const closedIndex =
      stageIndex(
        closedFromStage
      );

    completedCount =
      Math.max(
        closedIndex,
        0
      );
  } else if (
    currentStage ===
    'under_review'
  ) {
    /*
     * All six customer steps are complete
     * and the application has entered review.
     */
    completedCount =
      STAGES.length;
  } else {
    completedCount =
      Math.max(
        stageIndex(currentStage),
        0
      );
  }

  return (
    <div className="card">
      <div className="flex items-center justify-between gap-3 mb-4">
        <h3 className="text-sm font-semibold text-muted uppercase tracking-wide">
          Your application
        </h3>

        <span className="text-xs font-medium text-navy">
          {completedCount} /{' '}
          {STAGES.length}
        </span>
      </div>

      <ul className="space-y-3">
        {STAGES.map(
          (stage, index) => {
            const isDone =
              isTerminal ||
              (
                currentStage ===
                  'under_review' &&
                stage.key !==
                  'under_review'
              ) ||
              (
                isClosed &&
                index <
                  completedCount
              ) ||
              (
                !isClosed &&
                !isTerminal &&
                currentStage !==
                  'under_review' &&
                index <
                  stageIndex(
                    currentStage
                  )
              );

            const isCurrent =
              !isTerminal &&
              !isClosed &&
              currentStage !==
                'under_review' &&
              index ===
                stageIndex(
                  currentStage
                );

            return (
              <li
                key={stage.key}
                className="flex items-center gap-3"
              >
                <span
                  className={`
                    flex items-center justify-center
                    w-6 h-6 rounded-full shrink-0
                    text-xs
                    ${
                      isDone
                        ? 'bg-success text-white'
                        : isCurrent
                          ? 'bg-navy-deep text-white'
                          : 'bg-white border border-border text-muted'
                    }
                  `}
                >
                  {isDone ? (
                    <Check size={14} />
                  ) : isCurrent ? (
                    <span className="w-2 h-2 rounded-full bg-white" />
                  ) : null}
                </span>

                <span
                  className={`
                    text-sm
                    ${
                      isCurrent
                        ? 'text-navy font-medium'
                        : isDone
                          ? 'text-ink'
                          : 'text-muted'
                    }
                  `}
                >
                  {stage.label}
                </span>
              </li>
            );
          }
        )}
      </ul>

      {currentStage ===
        'under_review' && (
        <div className="mt-4 rounded-xl bg-teal/5 border border-teal/20 px-3 py-3 text-xs text-teal">
          All customer steps are complete.
          Your application is waiting for
          admin review.
        </div>
      )}

      {currentStage ===
        'closed' && (
        <div className="mt-4 rounded-xl bg-border/50 border border-border px-3 py-3 text-xs text-muted">
          You closed this application.
          It remains available in your
          application history.
        </div>
      )}

      {currentStage ===
        'approved' && (
        <div className="mt-4 rounded-xl bg-success/5 border border-success/20 px-3 py-3 text-xs text-success flex items-center gap-2">
          <CheckCircle2 size={14} />
          Approved — awaiting disbursement.
        </div>
      )}

      {currentStage ===
        'disbursed' && (
        <div className="mt-4 rounded-xl bg-success/5 border border-success/20 px-3 py-3 text-xs text-success flex items-center gap-2">
          <CheckCircle2 size={14} />
          Application completed and
          marked disbursed.
        </div>
      )}

      {currentStage ===
        'rejected' && (
        <div className="mt-4 rounded-xl bg-error/5 border border-error/20 px-3 py-3 text-xs text-error flex items-center gap-2">
          <XCircle size={14} />
          This application was not approved.
        </div>
      )}

      <div className="mt-4 h-2 rounded-full bg-border overflow-hidden">
        <div
          className="h-full bg-teal transition-all duration-500"
          style={{
            width: `${
              (
                completedCount /
                STAGES.length
              ) * 100
            }%`,
          }}
        />
      </div>

      <p className="text-xs text-muted mt-2">
        {completedCount} /{' '}
        {STAGES.length} steps completed
      </p>
    </div>
  );
}