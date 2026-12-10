import { useState } from 'react';
import {
  Activity,
  BrainCircuit,
  CheckCircle2,
  Cpu,
  Flame,
  MessageSquare,
  Phone,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Tag,
  Wallet,
} from 'lucide-react';
import type { MlAnalysisResult, MlTokenSpan, SenderAnalysis } from '../../shared/types.ts';

interface MlForensicsPanelProps {
  sender: string;
  message: string;
  senderAnalysis: SenderAnalysis;
  ml: MlAnalysisResult;
}

interface HeatmapSegment {
  text: string;
  span?: MlTokenSpan;
}

function buildHeatmapSegments(message: string, tokenSpans: MlTokenSpan[]): HeatmapSegment[] {
  if (!message) return [];
  const sorted = [...tokenSpans]
    .filter((s) => s.start >= 0 && s.end <= message.length && s.end > s.start)
    .sort((a, b) => a.start - b.start);

  const segments: HeatmapSegment[] = [];
  let cursor = 0;
  for (const span of sorted) {
    if (span.start < cursor) continue;
    if (span.start > cursor) {
      segments.push({ text: message.slice(cursor, span.start) });
    }
    segments.push({ text: message.slice(span.start, span.end), span });
    cursor = span.end;
  }
  if (cursor < message.length) {
    segments.push({ text: message.slice(cursor) });
  }
  return segments;
}

function getTokenHighlightClass(span: MlTokenSpan | undefined): string {
  if (!span || span.polarity === 'neutral') return '';
  if (span.polarity === 'risk') {
    return span.weight >= 0.32
      ? 'rounded bg-rose-500/30 px-1 py-0.5 text-rose-100 ring-1 ring-rose-400/50 cursor-help'
      : 'rounded bg-amber-400/25 px-1 py-0.5 text-amber-100 ring-1 ring-amber-400/40 cursor-help';
  }
  return 'rounded bg-emerald-500/25 px-1 py-0.5 text-emerald-100 ring-1 ring-emerald-400/40 cursor-help';
}

export function MlForensicsPanel({
  sender,
  message,
  senderAnalysis,
  ml,
}: MlForensicsPanelProps) {
  const [hoveredToken, setHoveredToken] = useState<MlTokenSpan | null>(null);
  const segments = buildHeatmapSegments(message, ml.tokenSpans);
  const topIntents = ml.intentDistribution.slice(0, 4);

  const probTone =
    ml.scamPercentage >= 65
      ? {
          ring: 'border-rose-500/40 bg-rose-500/12 text-rose-300',
          bar: 'bg-gradient-to-r from-rose-500 to-amber-500',
          label: 'High Smishing Probability',
        }
      : ml.scamPercentage >= 35
        ? {
            ring: 'border-amber-400/40 bg-amber-400/12 text-amber-200',
            bar: 'bg-gradient-to-r from-amber-400 to-orange-500',
            label: 'Uncertain / Suspicious Pattern',
          }
        : {
            ring: 'border-emerald-400/40 bg-emerald-500/12 text-emerald-300',
            bar: 'bg-gradient-to-r from-emerald-400 to-teal-500',
            label: 'Legitimate Message Pattern',
          };

  const maxDriverAbs = Math.max(
    0.35,
    ...ml.topRiskDrivers.map((d) => Math.abs(d.contribution)),
    ...ml.topSafetyDrivers.map((d) => Math.abs(d.contribution)),
  );

  const hasEntities =
    ml.entities.urls.length > 0 ||
    ml.entities.phoneNumbers.length > 0 ||
    ml.entities.upiIds.length > 0 ||
    ml.entities.amounts.length > 0 ||
    ml.entities.brands.length > 0;

  return (
    <section
      aria-labelledby="ml-forensics-heading"
      className="scroll-mt-24 overflow-hidden rounded-3xl border border-violet-400/25 bg-[#0D1122]/94 shadow-[0_20px_50px_-24px_rgba(2,4,18,0.85)] backdrop-blur-xl sm:scroll-mt-28"
    >
      {/* Top ML Engine Header */}
      <div className="flex flex-col gap-3 border-b border-slate-800/90 bg-gradient-to-r from-[#8B5CF6]/15 via-[#A855F7]/8 to-transparent px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-violet-400/35 bg-violet-500/20 text-violet-200">
            <BrainCircuit className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="ml-forensics-heading"
                className="font-display text-lg font-bold text-white sm:text-xl"
              >
                ML Forensics &amp; Token Attribution Lab
              </h2>
              <span className="rounded-md border border-violet-400/30 bg-violet-500/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-violet-200">
                v{ml.modelVersion} · {ml.inferenceTimeMs} ms
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              {ml.modelName} · 5-Fold CV Accuracy {(ml.evaluationMetrics.cvAccuracy * 100).toFixed(1)}%
              {' '}(F1 {(ml.evaluationMetrics.cvF1 * 100).toFixed(1)}% on {ml.evaluationMetrics.corpusSize}{' '}
              messages)
            </p>
          </div>
        </div>

        <div className={`inline-flex items-center gap-2 self-start rounded-xl border px-3 py-1.5 text-xs font-semibold sm:self-center ${probTone.ring}`}>
          <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {ml.scamPercentage}% Scam Prob · {ml.confidence}
          </span>
        </div>
      </div>

      <div className="space-y-6 p-4 sm:p-8">
        {/* Row 1: Realistic Phone SMS Bubble Heatmap + Softmax Intent Classifier */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Realistic Mobile SMS Preview with ML Token Heatmap */}
          <div className="lg:col-span-7 flex flex-col justify-between rounded-2xl border border-slate-700/70 bg-[#070B16] p-4 sm:p-5">
            <div>
              <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
                <div className="flex items-center gap-2">
                  <Smartphone className="h-4 w-4 text-violet-300" aria-hidden="true" />
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Realistic SMS Thread · ML Token Impact Heatmap
                  </span>
                </div>
                <span className="rounded-md border border-slate-700/80 bg-slate-900 px-2 py-0.5 font-mono text-[11px] text-slate-300">
                  {senderAnalysis.headerType}
                </span>
              </div>

              {/* Simulated Phone Bubble */}
              <div className="mt-4 rounded-2xl border border-slate-800 bg-[#0C1222] p-4">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-violet-500/20 text-violet-200 font-mono text-xs font-bold">
                      {(sender || 'SMS').slice(0, 2).toUpperCase()}
                    </span>
                    <div>
                      <p className="font-mono text-xs font-semibold text-white">
                        {sender || 'Unknown / No Sender Supplied'}
                      </p>
                      <p className="text-[11px] text-slate-400">SMS / Text Message</p>
                    </div>
                  </div>
                  <span className="font-mono text-[11px] text-slate-500">Live Scan</span>
                </div>

                <div className="mt-3 rounded-2xl rounded-tl-sm border border-slate-700/60 bg-slate-900/90 px-4 py-3 text-sm leading-relaxed text-slate-100 whitespace-pre-wrap break-words">
                  {segments.map((seg, idx) => {
                    if (!seg.span || seg.span.polarity === 'neutral') {
                      return <span key={idx}>{seg.text}</span>;
                    }
                    const sp = seg.span;
                    return (
                      <mark
                        key={idx}
                        tabIndex={0}
                        onMouseEnter={() => setHoveredToken(sp)}
                        onFocus={() => setHoveredToken(sp)}
                        onMouseLeave={() => setHoveredToken(null)}
                        title={`${sp.polarity === 'risk' ? '+' : ''}${sp.weight.toFixed(3)} log-odds`}
                        className={getTokenHighlightClass(sp)}
                      >
                        {seg.text}
                      </mark>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Interactive Token Legend / Inspector */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800/80 bg-slate-950/70 px-3 py-2 text-xs">
              <div className="flex flex-wrap items-center gap-3 text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-rose-500/70" />
                  <span>Pushes Scam (+log-odds)</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500/70" />
                  <span>Pushes Safe (-log-odds)</span>
                </span>
              </div>
              <span className="font-mono text-[11px] text-violet-200">
                {hoveredToken
                  ? `"${hoveredToken.text}": ${hoveredToken.weight >= 0 ? '+' : ''}${hoveredToken.weight.toFixed(3)} log-odds`
                  : 'Hover/focus highlighted words for ML weight'}
              </span>
            </div>
          </div>

          {/* Right: Predicted Intent Softmax + Manipulation Profile */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            {/* Softmax Intent Classifier */}
            <div className="rounded-2xl border border-slate-700/70 bg-[#070B16] p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Predicted SMS Intent (8-Class Softmax)
                </span>
                <Sparkles className="h-4 w-4 text-violet-300" aria-hidden="true" />
              </div>

              <p className="mt-2 font-display text-base font-bold text-white">
                {ml.predictedIntent}
              </p>
              <p className="mt-0.5 text-xs text-slate-400">{probTone.label}</p>

              <div className="mt-4 space-y-2.5">
                {topIntents.map((item) => {
                  const pct = Math.round(item.probability * 100);
                  return (
                    <div key={item.category}>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="truncate text-slate-200">{item.category}</span>
                        <span className="font-mono font-semibold text-slate-300 tabular-nums">
                          {pct}%
                        </span>
                      </div>
                      <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            item.isScamIntent
                              ? 'bg-gradient-to-r from-[#8B5CF6] to-[#F43F5E]'
                              : 'bg-gradient-to-r from-emerald-500 to-teal-400'
                          }`}
                          style={{ width: `${Math.max(3, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 5-Axis Manipulation Psychology Profile */}
            <div className="rounded-2xl border border-slate-700/70 bg-[#070B16] p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Social-Engineering Pressure Profile
                </span>
                <Activity className="h-4 w-4 text-fuchsia-300" aria-hidden="true" />
              </div>
              <div className="mt-3 space-y-2">
                {ml.manipulationProfile.map((m) => (
                  <div key={m.axis} className="flex items-center gap-3 text-xs">
                    <span className="w-32 shrink-0 text-slate-300">{m.axis}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className={`h-full rounded-full ${
                          m.score >= 60
                            ? 'bg-rose-500'
                            : m.score >= 25
                              ? 'bg-amber-400'
                              : 'bg-slate-600'
                        }`}
                        style={{ width: `${Math.max(4, m.score)}%` }}
                      />
                    </div>
                    <span className="w-9 text-right font-mono text-slate-400 tabular-nums">
                      {m.score}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Row 2: SHAP-Style Additive Log-Odds Feature Attribution */}
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-rose-500/25 bg-rose-500/[0.05] p-4 sm:p-5">
            <div className="flex items-center gap-2 text-sm font-bold text-rose-200">
              <Flame className="h-4 w-4 text-rose-400" aria-hidden="true" />
              <span>Top Risk-Increasing ML Signals (+Log-Odds)</span>
            </div>
            {ml.topRiskDrivers.length > 0 ? (
              <ul className="mt-3 space-y-2.5">
                {ml.topRiskDrivers.map((d) => {
                  const barPct = Math.min(100, Math.round((Math.abs(d.contribution) / maxDriverAbs) * 100));
                  return (
                    <li key={d.feature} className="space-y-1 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-slate-200">
                          {d.label}
                          {d.matchedText ? (
                            <span className="ml-1.5 font-mono text-[11px] text-rose-300">
                              [{d.matchedText}]
                            </span>
                          ) : null}
                        </span>
                        <span className="shrink-0 font-mono font-semibold text-rose-300 tabular-nums">
                          +{d.contribution.toFixed(2)}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800/90">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-amber-400 to-rose-500"
                          style={{ width: `${Math.max(6, barPct)}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-3 text-xs text-slate-400">
                No strong positive smishing weights triggered by the model.
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-emerald-400/25 bg-emerald-500/[0.05] p-4 sm:p-5">
            <div className="flex items-center gap-2 text-sm font-bold text-emerald-200">
              <ShieldCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              <span>Top Legitimacy / Trust ML Signals (-Log-Odds)</span>
            </div>
            {ml.topSafetyDrivers.length > 0 ? (
              <ul className="mt-3 space-y-2.5">
                {ml.topSafetyDrivers.map((d) => {
                  const barPct = Math.min(100, Math.round((Math.abs(d.contribution) / maxDriverAbs) * 100));
                  return (
                    <li key={d.feature} className="space-y-1 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-slate-200">
                          {d.label}
                          {d.matchedText ? (
                            <span className="ml-1.5 font-mono text-[11px] text-emerald-300">
                              [{d.matchedText}]
                            </span>
                          ) : null}
                        </span>
                        <span className="shrink-0 font-mono font-semibold text-emerald-300 tabular-nums">
                          {d.contribution.toFixed(2)}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800/90">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-teal-400 to-emerald-500"
                          style={{ width: `${Math.max(6, barPct)}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-3 text-xs text-slate-400">
                No strong defensive banking/OTP safety anchors were detected in this message.
              </p>
            )}
          </div>
        </div>

        {/* Row 3: Auto-Extracted Real-Life Forensic Entities */}
        {hasEntities && (
          <div className="rounded-2xl border border-slate-700/70 bg-[#070B16] p-4 sm:p-5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
              <Tag className="h-3.5 w-3.5 text-violet-300" aria-hidden="true" />
              <span>Extracted Real-Life SMS Entities (Safe Plain-Text Inspection)</span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {ml.entities.brands.map((brand) => (
                <span
                  key={`brand-${brand}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-violet-400/30 bg-violet-500/12 px-2.5 py-1 text-xs font-medium text-violet-200"
                >
                  <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                  <span>Claimed Entity: {brand}</span>
                </span>
              ))}
              {ml.entities.amounts.map((amt) => (
                <span
                  key={`amt-${amt}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/30 bg-amber-400/12 px-2.5 py-1 font-mono text-xs text-amber-200"
                >
                  <Wallet className="h-3 w-3" aria-hidden="true" />
                  <span>{amt}</span>
                </span>
              ))}
              {ml.entities.phoneNumbers.map((ph) => (
                <span
                  key={`ph-${ph}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-600/80 bg-slate-900 px-2.5 py-1 font-mono text-xs text-slate-200"
                >
                  <Phone className="h-3 w-3 text-slate-400" aria-hidden="true" />
                  <span>{ph}</span>
                </span>
              ))}
              {ml.entities.upiIds.map((upi) => (
                <span
                  key={`upi-${upi}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-400/30 bg-rose-500/12 px-2.5 py-1 font-mono text-xs text-rose-200"
                >
                  <MessageSquare className="h-3 w-3" aria-hidden="true" />
                  <span>UPI: {upi}</span>
                </span>
              ))}
              {ml.entities.urls.map((url) => (
                <span
                  key={`url-${url}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/30 bg-sky-500/12 px-2.5 py-1 font-mono text-xs text-sky-200 break-all"
                >
                  <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>{url}</span>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
