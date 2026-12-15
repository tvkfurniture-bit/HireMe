import React, { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Clock, AlertOctagon } from 'lucide-react';
import {
  JOB_STAGE_META,
  ORDERED_LIFECYCLE_STAGES,
} from '../../config/constants';
import type { JobStage, JobStageHistoryItem } from '../../types/hireme';
import { Card, StageBadge } from './Primitives';

interface StageLifecyclePanelProps {
  currentStage: JobStage;
  history?: JobStageHistoryItem[];
  compact?: boolean;
}

const MILESTONE_GROUPS: Array<{
  key: 'Discovery' | 'Booking' | 'Execution' | 'Settlement';
  title: string;
  rangeLabel: string;
}> = [
  { key: 'Discovery', title: 'Discovery & Quotes', rangeLabel: 'Stages 1–4' },
  { key: 'Booking', title: 'Selection & Booking', rangeLabel: 'Stages 5–6' },
  { key: 'Execution', title: 'On-Site Execution', rangeLabel: 'Stages 7–10' },
  { key: 'Settlement', title: 'Inspection & Payout', rangeLabel: 'Stages 11–15' },
];

export const StageLifecyclePanel: React.FC<StageLifecyclePanelProps> = ({
  currentStage,
  history = [],
  compact = false,
}) => {
  const [showAllStages, setShowAllStages] = useState(!compact);
  const currentMeta = JOB_STAGE_META[currentStage] || JOB_STAGE_META['02_SUBMITTED'];
  const currentStep = currentMeta.stepNumber;
  const isException = currentStage === 'CANCELLED' || currentStage === 'DISPUTED';

  return (
    <Card padding="md" className="bg-white">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-charcoal-muted">
            15-Stage Job Lifecycle
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-2.5">
            <h3 className="font-display text-lg font-bold text-charcoal">
              {currentMeta.label}
            </h3>
            <StageBadge stage={currentStage} />
          </div>
          <p className="mt-1 text-sm text-charcoal-muted">
            {currentMeta.description}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAllStages((v) => !v)}
          className="inline-flex min-h-[40px] items-center gap-1.5 self-start rounded-lg border border-sand-dark bg-ivory px-3 py-1.5 text-xs font-medium text-charcoal hover:bg-sand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta sm:self-center"
        >
          {showAllStages ? (
            <>
              Hide 15-Stage Detail
              <ChevronUp className="h-4 w-4" />
            </>
          ) : (
            <>
              View All 15 Stages
              <ChevronDown className="h-4 w-4" />
            </>
          )}
        </button>
      </div>

      {/* Exception Banner for Cancelled / Disputed */}
      {isException && (
        <div
          className={`mt-4 flex items-start gap-3 rounded-lg border p-3.5 ${
            currentStage === 'DISPUTED'
              ? 'border-status-danger/30 bg-status-dangerTint text-status-danger'
              : 'border-sand-dark bg-sand text-charcoal'
          }`}
        >
          <AlertOctagon className="mt-0.5 h-5 w-5 shrink-0" />
          <div className="text-sm">
            <p className="font-semibold">{currentMeta.label}</p>
            <p className="mt-0.5 text-xs opacity-90">{currentMeta.description}</p>
          </div>
        </div>
      )}

      {/* 4 Human Milestone Progress Bar */}
      <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {MILESTONE_GROUPS.map((grp) => {
          const groupStages = ORDERED_LIFECYCLE_STAGES.filter(
            (s) => JOB_STAGE_META[s].milestone === grp.key
          );
          const minStep = JOB_STAGE_META[groupStages[0]].stepNumber;
          const maxStep =
            JOB_STAGE_META[groupStages[groupStages.length - 1]].stepNumber;

          const isDone = !isException && currentStep > maxStep;
          const isActive =
            !isException && currentStep >= minStep && currentStep <= maxStep;

          return (
            <div
              key={grp.key}
              className={`rounded-lg border p-3 transition-colors ${
                isDone
                  ? 'border-forest/30 bg-forest-tint'
                  : isActive
                  ? 'border-terracotta bg-terracotta-tint'
                  : 'border-sand-border bg-ivory'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-charcoal-muted">
                  {grp.rangeLabel}
                </span>
                {isDone ? (
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-forest text-white">
                    <Check className="h-3 w-3" />
                  </span>
                ) : isActive ? (
                  <span className="h-2.5 w-2.5 rounded-full bg-terracotta-dark" />
                ) : (
                  <span className="h-2.5 w-2.5 rounded-full bg-sand-dark" />
                )}
              </div>
              <p className="mt-1 font-display text-xs font-bold text-charcoal sm:text-sm">
                {grp.title}
              </p>
            </div>
          );
        })}
      </div>

      {/* Detailed 15-Stage Grid */}
      {showAllStages && (
        <div className="mt-5 border-t border-sand pt-4">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-charcoal-muted">
            Stage-by-Stage Operational Tracker
          </p>
          <ol className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {ORDERED_LIFECYCLE_STAGES.map((stageCode) => {
              const meta = JOB_STAGE_META[stageCode];
              const done = !isException && currentStep > meta.stepNumber;
              const active = !isException && currentStep === meta.stepNumber;
              return (
                <li
                  key={stageCode}
                  className={`flex items-start gap-2 rounded-lg border px-2.5 py-2 text-xs ${
                    done
                      ? 'border-forest/25 bg-forest-tint/70 text-charcoal'
                      : active
                      ? 'border-terracotta bg-terracotta-tint font-semibold text-charcoal'
                      : 'border-sand-border bg-ivory/60 text-charcoal-muted'
                  }`}
                >
                  <span
                    className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold tabular-nums ${
                      done
                        ? 'bg-forest text-white'
                        : active
                        ? 'bg-terracotta-dark text-white'
                        : 'bg-sand text-charcoal-muted'
                    }`}
                  >
                    {done ? <Check className="h-3 w-3" /> : meta.stepNumber}
                  </span>
                  <span className="leading-snug">{meta.label}</span>
                </li>
              );
            })}
          </ol>

          {/* Stage Audit History */}
          {history.length > 0 && (
            <div className="mt-5 border-t border-sand pt-4">
              <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-charcoal-muted">
                Verified Stage History
              </p>
              <ul className="space-y-2">
                {history.map((item) => (
                  <li
                    key={item.historyId}
                    className="flex flex-col justify-between gap-1 rounded-lg bg-ivory px-3 py-2 text-xs sm:flex-row sm:items-center"
                  >
                    <div className="flex items-center gap-2">
                      <Clock className="h-3.5 w-3.5 shrink-0 text-charcoal-muted" />
                      <span className="font-semibold text-charcoal">
                        {JOB_STAGE_META[item.toStage as JobStage]?.label ||
                          item.toStage}
                      </span>
                      {item.notes && (
                        <span className="text-charcoal-muted">
                          — {item.notes}
                        </span>
                      )}
                    </div>
                    <span className="shrink-0 tabular-nums text-charcoal-muted">
                      {new Date(item.timestamp).toLocaleString()}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </Card>
  );
};
