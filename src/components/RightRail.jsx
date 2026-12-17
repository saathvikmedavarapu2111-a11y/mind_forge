import React from 'react';
import { Flame, ShieldAlert, BookOpen, RotateCcw, Activity } from 'lucide-react';
import { getForgeRank } from '../engine/gate';

export default function RightRail({
  score,
  streakCount = 0,
  scoreDeltaToast,
  telemetryLog,
  mistakeJournal,
  sessionStats,
  onReviseMistake,
  onOpenJournal,
}) {
  const rank = getForgeRank(score);
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (Math.max(0, Math.min(100, score)) / 100) * circumference;

  return (
    <div className="flex flex-col gap-4">
      {/* Independence Score Ring + Forge Rank */}
      <div className="rounded-2xl border border-[#E7E2D8] bg-white p-4 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#57534E]">
            Independence Score
          </span>
          {scoreDeltaToast && (
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                scoreDeltaToast.delta >= 0
                  ? 'bg-[#0F766E]/10 text-[#0F766E]'
                  : 'bg-[#D97706]/15 text-[#D97706]'
              }`}
            >
              {scoreDeltaToast.delta >= 0 ? `+${scoreDeltaToast.delta}` : scoreDeltaToast.delta}{' '}
              {scoreDeltaToast.reason}
            </span>
          )}
        </div>

        <div className="flex items-center gap-4">
          <div className="relative h-20 w-20 shrink-0">
            <svg className="h-20 w-20 -rotate-90" viewBox="0 0 80 80">
              <circle
                cx="40"
                cy="40"
                r={radius}
                fill="none"
                stroke="#F3EFE6"
                strokeWidth="7"
              />
              <circle
                cx="40"
                cy="40"
                r={radius}
                fill="none"
                stroke="#0F766E"
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-all duration-500"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-xl font-bold text-[#1A1A18] leading-none">{score}</span>
              <span className="text-[10px] text-[#57534E]">/ 100</span>
            </div>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Flame className="h-4 w-4 text-[#D97706]" />
                <span className="text-sm font-semibold text-[#1A1A18]">{rank.name}</span>
              </div>
              <span
                data-testid="rail-streak-badge"
                className="inline-flex items-center gap-1 rounded-full bg-[#D97706]/10 px-2 py-0.5 text-[11px] font-semibold text-[#B45309]"
              >
                🔥 {streakCount}d
              </span>
            </div>
            {rank.next ? (
              <>
                <p className="mt-1 text-xs text-[#57534E]">
                  {rank.next.target - score} pts to {rank.next.name}
                </p>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#F3EFE6]">
                  <div
                    className="h-full rounded-full bg-[#0F766E] transition-all duration-500"
                    style={{ width: `${rank.progress}%` }}
                  />
                </div>
              </>
            ) : score >= 100 ? (
              <p className="mt-1 text-xs text-[#0F766E] font-medium">Max Forge Rank reached</p>
            ) : (
              <p className="mt-1 text-xs text-[#0F766E] font-medium">
                Blade rank · {100 - score} pts to 100
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Session Telemetry */}
      <div className="rounded-2xl border border-[#E7E2D8] bg-white p-4 shadow-xs">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-1.5 shrink-0">
            <Activity className="h-4 w-4 text-[#0F766E]" />
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#57534E] whitespace-nowrap">
              Telemetry
            </span>
          </div>
          <span className="text-[11px] text-[#57534E] whitespace-nowrap">
            {sessionStats.gatesCompleted} unlocked · {sessionStats.flawsCaught}{' '}
            {sessionStats.flawsCaught === 1 ? 'flaw' : 'flaws'}
          </span>
        </div>

        {telemetryLog.length === 0 ? (
          <p className="text-xs text-[#57534E] leading-relaxed">
            Transparent signals appear here (paste speed, drafting time, gate friction).
          </p>
        ) : (
          <ul className="space-y-2">
            {telemetryLog.slice(0, 8).map((item, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2 rounded-xl bg-[#FAF7F2] px-2.5 py-2 text-xs text-[#1A1A18]"
              >
                <ShieldAlert
                  className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                    item.kind === 'warn' ? 'text-[#D97706]' : 'text-[#0F766E]'
                  }`}
                />
                <span className="leading-snug">{item.label}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Mistake Journal Preview */}
      <div className="rounded-2xl border border-[#E7E2D8] bg-white p-4 shadow-xs">
        <div className="flex items-center justify-between mb-2.5">
          <div className="flex items-center gap-1.5">
            <BookOpen className="h-4 w-4 text-[#D97706]" />
            <span className="text-xs font-semibold uppercase tracking-wider text-[#57534E]">
              Mistake Journal
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenJournal}
            className="text-xs font-medium text-[#0F766E] hover:underline"
          >
            View all ({mistakeJournal.length})
          </button>
        </div>

        {mistakeJournal.length === 0 ? (
          <p className="text-xs text-[#57534E] leading-relaxed">
            Missed flaws and struggled concepts auto-save here for 1-tap Spot-the-Flaw revision.
          </p>
        ) : (
          <div className="space-y-2">
            {mistakeJournal.slice(0, 2).map((entry) => (
              <div
                key={entry.id}
                className="rounded-xl border border-[#E7E2D8] bg-[#FAF7F2] p-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#1A1A18] truncate">
                    {entry.subject}
                  </span>
                  <button
                    type="button"
                    onClick={() => onReviseMistake(entry)}
                    className="inline-flex items-center gap-1 rounded-full bg-white border border-[#E7E2D8] px-2 py-0.5 text-[11px] font-medium text-[#0F766E] hover:bg-[#0F766E]/5 shrink-0"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Revise
                  </button>
                </div>
                <p className="mt-1 text-[11px] text-[#57534E] line-clamp-2">{entry.flawType}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
