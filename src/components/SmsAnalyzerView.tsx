import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  BrainCircuit,
  Briefcase,
  ChevronUp,
  ClipboardPaste,
  Cpu,
  Eraser,
  GraduationCap,
  Landmark,
  Lock,
  QrCode,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Wand2,
  WifiOff,
  Zap,
} from 'lucide-react';
import {
  MAX_MESSAGE_LENGTH,
  MAX_SENDER_LENGTH,
  type AnalysisResponse,
  type AppView,
  type LocalPreset,
  type UrlIntelligenceItem,
} from '../../shared/types.ts';
import { LOCAL_PRESETS } from '../data/presets.ts';
import {
  analyzeSmsMessage,
  ClientApiError,
  reconcileAnalysisAfterUrlRetry,
  verifySingleUrlApi,
} from '../lib/apiClient.ts';
import {
  buildOfflineMlAnalysisResponse,
  detectSenderFromRawPaste,
  runInstantClientMlPreview,
} from '../lib/mlClient.ts';
import { AnalysisReport } from './AnalysisReport.tsx';
import { scrollElementBelowStickyHeader } from '../lib/scroll.ts';
import type { ToastTone } from './ToastContainer.tsx';

interface SmsAnalyzerViewProps {
  sender: string;
  message: string;
  onSenderChange: (value: string) => void;
  onMessageChange: (value: string) => void;
  analysisResult: AnalysisResponse | null;
  onAnalysisResultChange: (result: AnalysisResponse | null) => void;
  onAnalysisRecorded?: (result: AnalysisResponse) => void;
  onNavigate?: (view: AppView) => void;
  onOpenQrModal?: () => void;
  onNotify?: (title: string, description?: string, tone?: ToastTone) => void;
  scrollToReportNonce?: number;
}

const REAL_LIFE_QUICK_TESTS: Array<{
  id: string;
  label: string;
  tag: 'Scam' | 'Safe';
  sender: string;
  message: string;
}> = [
  {
    id: 'real-electricity',
    label: 'Electricity Cutoff Tonight',
    tag: 'Scam',
    sender: '+91 9876501234',
    message:
      'Dear Consumer, your electricity power will be disconnected tonight at 9.30 PM from electricity office because your previous month bill was not updated. Please immediately contact our officer 9876501234.',
  },
  {
    id: 'real-indiapost',
    label: 'India Post Parcel Hold',
    tag: 'Scam',
    sender: '+91 8234567890',
    message:
      'India Post: Your parcel could not be delivered due to incomplete address. Please update your address within 24 hours at https://indiapost-track.xyz/resubmit or package will be returned.',
  },
  {
    id: 'real-telegram-job',
    label: 'Telegram Part-Time Task',
    tag: 'Scam',
    sender: '+91 9900887766',
    message:
      'Part-time Work From Home Job! Earn Rs 3,000 to Rs 8,000 daily by liking YouTube videos and rating products. No experience needed. Message HR on Telegram t.me/hr_task99',
  },
  {
    id: 'real-bank-debit',
    label: 'Legitimate Bank UPI Alert',
    tag: 'Safe',
    sender: 'VM-ICICIB-T',
    message:
      'Your ICICI Bank Acct XX482 debited for Rs 450.00 on 10-Dec-26; UPI Ref 634512987612. Avl Bal Rs 14,290.50. If not done by you, call 18002662.',
  },
  {
    id: 'real-delivery-otp',
    label: 'Legitimate Delivery OTP',
    tag: 'Safe',
    sender: 'AX-AMZNIN-T',
    message:
      'Out for delivery: Your Amazon package (Order #402-918273) will arrive today by 7 PM. Share OTP 6814 with the delivery associate only upon receiving the parcel.',
  },
];

const PRESET_METADATA: Record<
  string,
  {
    description: string;
    Icon: typeof Landmark;
    iconSurface: string;
    riskBadgeClass: string;
  }
> = {
  'bank-kyc-scam': {
    description: 'Personal mobile number impersonating SBI YONO with an urgent HTTP shortener.',
    Icon: Landmark,
    iconSurface: 'border border-rose-500/30 bg-rose-500/15 text-rose-300',
    riskBadgeClass: 'border border-rose-500/30 bg-rose-500/12 text-rose-300',
  },
  'fake-internship-offer': {
    description: 'High-stipend internship lure demanding an upfront Rs 499 fee within 2 hours.',
    Icon: Briefcase,
    iconSurface: 'border border-rose-500/30 bg-rose-500/15 text-rose-300',
    riskBadgeClass: 'border border-rose-500/30 bg-rose-500/12 text-rose-300',
  },
  'fake-campus-fee-alert': {
    description: 'Promotional -P header threatening exam hall-ticket hold over a Rs 350 fine.',
    Icon: GraduationCap,
    iconSurface: 'border border-amber-400/30 bg-amber-400/15 text-amber-300',
    riskBadgeClass: 'border border-rose-500/30 bg-rose-500/12 text-rose-300',
  },
  'legitimate-bank-otp': {
    description: 'Synthetic transactional -T banking OTP with zero links and clear safety notice.',
    Icon: ShieldCheck,
    iconSurface: 'border border-emerald-400/30 bg-emerald-400/15 text-emerald-300',
    riskBadgeClass: 'border border-emerald-400/30 bg-emerald-400/12 text-emerald-300',
  },
};

export function SmsAnalyzerView({
  sender,
  message,
  onSenderChange,
  onMessageChange,
  analysisResult,
  onAnalysisResultChange,
  onAnalysisRecorded,
  onNavigate,
  onOpenQrModal,
  onNotify,
  scrollToReportNonce = 0,
}: SmsAnalyzerViewProps) {
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [demoExpanded, setDemoExpanded] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<ClientApiError | null>(null);
  const [clipboardNotice, setClipboardNotice] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(
    typeof navigator === 'undefined' ? true : navigator.onLine,
  );
  const [retryingUrlIds, setRetryingUrlIds] = useState<Record<string, boolean>>({});
  const [urlRetryErrors, setUrlRetryErrors] = useState<Record<string, string>>({});

  const activeAbortRef = useRef<AbortController | null>(null);
  const activeRequestIdRef = useRef(0);
  const workspaceRef = useRef<HTMLElement | null>(null);
  const messageTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const reportAnchorRef = useRef<HTMLDivElement | null>(null);

  // Instant real-time in-browser ML preview (<5ms) for any pasted SMS
  const liveMlPreview = useMemo(() => {
    return runInstantClientMlPreview(sender, message);
  }, [sender, message]);

  // Smart sender auto-detection if user pastes raw multi-line SMS with header
  const rawPasteHeader = useMemo(() => {
    if (sender.trim() || !message.trim()) return null;
    const detected = detectSenderFromRawPaste(message);
    return detected.detectedSender ? detected : null;
  }, [sender, message]);

  const cancelInFlightAnalysis = () => {
    activeRequestIdRef.current += 1;
    if (activeAbortRef.current) {
      activeAbortRef.current.abort();
      activeAbortRef.current = null;
    }
    setIsAnalyzing(false);
  };

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      activeAbortRef.current?.abort();
    };
  }, []);

  const scrollToElement = (el: HTMLElement | null) => {
    scrollElementBelowStickyHeader(el, { extraGapPx: 16 });
  };

  useEffect(() => {
    if (!scrollToReportNonce || !analysisResult) return;
    const timer = window.setTimeout(() => {
      scrollElementBelowStickyHeader(reportAnchorRef.current, { extraGapPx: 16 });
    }, 260);
    return () => window.clearTimeout(timer);
  }, [scrollToReportNonce, analysisResult]);

  const handleSenderInput = (next: string) => {
    cancelInFlightAnalysis();
    setActivePresetId(null);
    setValidationError(null);
    setApiError(null);
    onSenderChange(next);
    if (analysisResult) {
      onAnalysisResultChange(null);
    }
  };

  const handleMessageInput = (next: string) => {
    cancelInFlightAnalysis();
    setActivePresetId(null);
    setValidationError(null);
    setApiError(null);
    onMessageChange(next);
    if (analysisResult) {
      onAnalysisResultChange(null);
    }
  };

  const handleApplyDetectedSender = () => {
    if (!rawPasteHeader?.detectedSender) return;
    onSenderChange(rawPasteHeader.detectedSender.slice(0, MAX_SENDER_LENGTH));
    onMessageChange(rawPasteHeader.cleanedBody.slice(0, MAX_MESSAGE_LENGTH));
    onAnalysisResultChange(null);
    onNotify?.(
      'Sender header extracted',
      `Moved "${rawPasteHeader.detectedSender}" into Sender ID field.`,
      'info',
    );
  };

  const handleSelectPreset = (preset: LocalPreset) => {
    cancelInFlightAnalysis();
    setValidationError(null);
    setApiError(null);
    setClipboardNotice(null);
    setUrlRetryErrors({});
    setActivePresetId(preset.id);
    onSenderChange(preset.sender);
    onMessageChange(preset.message);
    onAnalysisResultChange(preset.analysis);
    onAnalysisRecorded?.(preset.analysis);
    onNotify?.(
      `${preset.label} loaded`,
      'Displayed with local deterministic + in-browser ML forensics.',
      'info',
    );
    setTimeout(() => scrollToElement(reportAnchorRef.current), 120);
  };

  const runInstantBrowserMl = () => {
    const trimmedMsg = message.trim();
    const trimmedSender = sender.trim();
    if (!trimmedMsg) {
      setValidationError('Please paste an SMS or chat message to analyze.');
      messageTextareaRef.current?.focus();
      return;
    }
    setValidationError(null);
    setApiError(null);
    const offlineReport = buildOfflineMlAnalysisResponse(trimmedSender, trimmedMsg);
    onAnalysisResultChange(offlineReport);
    onAnalysisRecorded?.(offlineReport);
    onNotify?.(
      `Browser ML complete · ${offlineReport.riskLevel}`,
      `Predicted "${offlineReport.mlAnalysis?.predictedIntent}" in ${offlineReport.mlAnalysis?.inferenceTimeMs} ms.`,
      offlineReport.riskLevel === 'High Risk' ? 'warning' : 'success',
    );
    setTimeout(() => scrollToElement(reportAnchorRef.current), 120);
  };

  const handleRunQuickTest = (sample: (typeof REAL_LIFE_QUICK_TESTS)[number]) => {
    cancelInFlightAnalysis();
    setValidationError(null);
    setApiError(null);
    setClipboardNotice(null);
    setActivePresetId(null);
    onSenderChange(sample.sender);
    onMessageChange(sample.message);
    const instant = buildOfflineMlAnalysisResponse(sample.sender, sample.message);
    onAnalysisResultChange(instant);
    onAnalysisRecorded?.(instant);
    onNotify?.(
      `ML analyzed "${sample.label}"`,
      `${instant.mlAnalysis?.scamPercentage}% scam probability · ${instant.mlAnalysis?.predictedIntent}`,
      instant.riskLevel === 'High Risk' ? 'warning' : 'success',
    );
    setTimeout(() => scrollToElement(reportAnchorRef.current), 120);
  };

  const handleClear = () => {
    cancelInFlightAnalysis();
    setActivePresetId(null);
    setValidationError(null);
    setApiError(null);
    setClipboardNotice(null);
    setUrlRetryErrors({});
    onSenderChange('');
    onMessageChange('');
    onAnalysisResultChange(null);
  };

  const handlePasteClipboard = async () => {
    setClipboardNotice(null);
    if (!navigator.clipboard || typeof navigator.clipboard.readText !== 'function') {
      setClipboardNotice(
        'Direct clipboard read is not supported in this browser. Click inside the message box and press Ctrl+V (or long-press Paste on mobile).',
      );
      return;
    }

    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        setClipboardNotice('Your clipboard is empty. Copy an SMS text first, then paste here.');
        return;
      }
      handleMessageInput(text.slice(0, MAX_MESSAGE_LENGTH));
      setClipboardNotice(
        'Pasted from clipboard — live ML triage updated below. Click Analyze Message for full URL & forensic report.',
      );
      onNotify?.(
        'Message pasted from clipboard',
        'Live ML triage scored the message instantly.',
        'info',
      );
    } catch {
      setClipboardNotice(
        'Clipboard access was blocked by browser permissions. Click in the message field below and press Ctrl+V / Cmd+V to paste manually.',
      );
    }
  };

  const runLiveAnalysis = async () => {
    if (isAnalyzing) return;

    const trimmedMsg = message.trim();
    const trimmedSender = sender.trim();

    if (!trimmedMsg) {
      setValidationError('Please enter or paste an SMS or chat message to analyze.');
      messageTextareaRef.current?.focus();
      return;
    }
    if (trimmedMsg.length > MAX_MESSAGE_LENGTH) {
      setValidationError(`Message exceeds the maximum limit of ${MAX_MESSAGE_LENGTH} characters.`);
      return;
    }
    if (trimmedSender.length > MAX_SENDER_LENGTH) {
      setValidationError(`Sender ID exceeds the maximum limit of ${MAX_SENDER_LENGTH} characters.`);
      return;
    }

    // If offline, run full in-browser ML analyzer seamlessly instead of blocking the user
    if (!isOnline) {
      runInstantBrowserMl();
      return;
    }

    const requestId = activeRequestIdRef.current + 1;
    activeRequestIdRef.current = requestId;
    const controller = new AbortController();
    activeAbortRef.current = controller;

    setValidationError(null);
    setApiError(null);
    setActivePresetId(null);
    setUrlRetryErrors({});
    onAnalysisResultChange(null);
    setIsAnalyzing(true);

    try {
      const result = await analyzeSmsMessage(
        {
          sender: trimmedSender,
          message: trimmedMsg,
          verifyUrls: true,
        },
        { signal: controller.signal },
      );
      if (activeRequestIdRef.current !== requestId) return;
      onAnalysisResultChange(result);
      onAnalysisRecorded?.(result);
      onNotify?.(
        `ML Investigation complete · ${result.riskLevel}`,
        result.mlAnalysis
          ? `${result.mlAnalysis.scamPercentage}% ML scam probability · ${result.mlAnalysis.predictedIntent}`
          : 'Threat report is ready below.',
        result.riskLevel === 'High Risk' ? 'warning' : 'success',
      );
      setTimeout(() => scrollToElement(reportAnchorRef.current), 140);
    } catch (err) {
      if (activeRequestIdRef.current !== requestId) return;
      if (err instanceof ClientApiError && err.code === 'CLIENT_ABORTED') return;

      // Graceful client-side ML fallback if server endpoint is unreachable or rate-limited
      const offlineFallback = buildOfflineMlAnalysisResponse(trimmedSender, trimmedMsg);
      onAnalysisResultChange(offlineFallback);
      onAnalysisRecorded?.(offlineFallback);
      if (err instanceof ClientApiError) {
        setApiError(err);
      }
      onNotify?.(
        `Completed via Browser ML · ${offlineFallback.riskLevel}`,
        'Server API was unavailable; analyzed locally using CampusShield-SmishNet ML.',
        'warning',
      );
      setTimeout(() => scrollToElement(reportAnchorRef.current), 140);
    } finally {
      if (activeRequestIdRef.current === requestId) {
        activeAbortRef.current = null;
        setIsAnalyzing(false);
      }
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    void runLiveAnalysis();
  };

  const handleRetryUrl = async (urlItem: UrlIntelligenceItem) => {
    if (!analysisResult || retryingUrlIds[urlItem.id]) return;

    const snapshotAnalyzedAt = analysisResult.analyzedAt;
    const snapshotMessage = analysisResult.message;
    setRetryingUrlIds((prev) => ({ ...prev, [urlItem.id]: true }));
    setUrlRetryErrors((prev) => {
      const copy = { ...prev };
      delete copy[urlItem.id];
      return copy;
    });

    try {
      const updated = await verifySingleUrlApi(urlItem.originalUrl);
      if (
        analysisResult.analyzedAt === snapshotAnalyzedAt &&
        analysisResult.message === snapshotMessage
      ) {
        const reconciled = reconcileAnalysisAfterUrlRetry(analysisResult, {
          ...updated,
          id: urlItem.id,
        });
        onAnalysisResultChange(reconciled);
        onNotify?.(
          'URL check updated',
          `${updated.domain}: ${updated.threatClassification}`,
          updated.verificationState === 'verified' ? 'success' : 'warning',
        );
      }
    } catch (err) {
      const msg =
        err instanceof ClientApiError
          ? err.message
          : 'URL verification currently unavailable. This link has not been verified.';
      setUrlRetryErrors((prev) => ({ ...prev, [urlItem.id]: msg }));
    } finally {
      setRetryingUrlIds((prev) => ({ ...prev, [urlItem.id]: false }));
    }
  };

  const activePreset = LOCAL_PRESETS.find((p) => p.id === activePresetId) ?? null;

  return (
    <div className="min-w-0 space-y-5 sm:space-y-6">
      {/* Header Bar */}
      <section
        aria-label="ML SMS Forensics Header"
        className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"
      >
        <div className="min-w-0">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-300">
            <BrainCircuit className="h-3.5 w-3.5 text-[#D946EF]" aria-hidden="true" />
            <span>CampusShield-SmishNet ML · TF-IDF + Char N-Grams + LogReg/Softmax</span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            ML Real-Life SMS Forensics Lab
          </h1>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#A5A3C7] sm:text-sm">
            Paste any real-life SMS, WhatsApp forward, or bank alert. Our trained Machine Learning
            pipeline computes scam probability, 8-class intent, token-level SHAP heatmap weights,
            and SSRF-safe URL intelligence — with zero API keys required.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onOpenQrModal && (
            <button
              type="button"
              onClick={onOpenQrModal}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-700/70 bg-slate-900/70 px-3.5 py-1.5 text-xs font-semibold text-slate-100 transition-colors hover:border-violet-400/45 hover:bg-slate-800/80 whitespace-nowrap"
            >
              <QrCode className="h-3.5 w-3.5 text-violet-300" aria-hidden="true" />
              <span>Scan on Phone</span>
            </button>
          )}
          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('safety-guide')}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-700/70 bg-slate-900/70 px-3.5 py-1.5 text-xs font-semibold text-slate-300 transition-colors hover:border-violet-400/45 hover:bg-slate-800/80 hover:text-white whitespace-nowrap"
            >
              <BookOpen className="h-3.5 w-3.5 text-violet-300" aria-hidden="true" />
              <span>Safety Guide</span>
            </button>
          )}
        </div>
      </section>

      {/* Offline Banner */}
      {!isOnline && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-amber-400/35 bg-amber-400/10 px-5 py-4 text-sm text-amber-200"
        >
          <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
          <div>
            <p className="font-semibold text-white">Offline Mode — Browser ML Still Active</p>
            <p className="mt-0.5 text-amber-200/90">
              You can still paste and analyze any real-life SMS right now using our in-browser
              trained ML engine (only external URL reputation checks require internet).
            </p>
          </div>
        </div>
      )}

      {/* Real-Life SMS Quick-Test Strip */}
      <section
        aria-label="Real-Life SMS Quick Tests"
        className="rounded-2xl border border-slate-700/60 bg-[#0D1122]/90 p-4 backdrop-blur-xl sm:px-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-fuchsia-300" aria-hidden="true" />
            <h2 className="font-display text-sm font-bold text-white">
              Try Real-Life SMS Scenarios (Instant ML)
            </h2>
          </div>
          <span className="font-mono text-[11px] text-slate-400">
            Click any pill to load &amp; run ML forensics
          </span>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {REAL_LIFE_QUICK_TESTS.map((sample) => (
            <button
              key={sample.id}
              type="button"
              onClick={() => handleRunQuickTest(sample)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700/80 bg-[#070B16] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-violet-400/50 hover:bg-violet-500/15 hover:text-white"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  sample.tag === 'Scam' ? 'bg-rose-400' : 'bg-emerald-400'
                }`}
                aria-hidden="true"
              />
              <span>{sample.label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Main ML Investigation Workspace Form */}
      <section
        ref={workspaceRef}
        aria-label="SMS Message Investigation Workspace"
        className="scroll-mt-24 rounded-3xl border border-slate-700/55 bg-[#0D1122]/92 p-4 shadow-[0_20px_50px_-24px_rgba(2,4,18,0.85)] backdrop-blur-xl sm:scroll-mt-28 sm:p-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/90 pb-4">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-violet-300" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-white">
              Paste Any Real-Life SMS
            </h2>
          </div>
          <span className="text-xs font-medium text-slate-400">
            Zero message storage · Instant ML triage as you type
          </span>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-5">
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <label htmlFor="sms-sender-input" className="text-sm font-semibold text-white">
                Sender ID or Phone Number{' '}
                <span className="font-normal text-[#A5A3C7]">(optional)</span>
              </label>
              <span className="font-mono text-xs text-[#A5A3C7] tabular-nums">
                {sender.length} / {MAX_SENDER_LENGTH}
              </span>
            </div>
            <input
              id="sms-sender-input"
              name="sender"
              type="text"
              maxLength={MAX_SENDER_LENGTH}
              value={sender}
              onChange={(e) => handleSenderInput(e.target.value)}
              placeholder="e.g. +91 9876501234, VM-EDUINF-P, or AX-HDFCBK-T"
              className="mt-1.5 block w-full rounded-xl border border-slate-700/80 bg-[#070B16] px-4 py-2.5 font-mono text-sm text-white transition-colors placeholder:font-sans placeholder:text-slate-500 focus:border-[#A855F7] focus:bg-[#090E1C] focus:outline-none focus:ring-3 focus:ring-[#8B5CF6]/25"
            />
          </div>

          <div>
            <div className="flex items-baseline justify-between gap-2">
              <label htmlFor="sms-message-input" className="text-sm font-semibold text-white">
                SMS or Chat Message Content
              </label>
              <span className="font-mono text-xs text-slate-400 tabular-nums">
                {message.length} / {MAX_MESSAGE_LENGTH}
              </span>
            </div>
            <textarea
              ref={messageTextareaRef}
              id="sms-message-input"
              name="message"
              rows={5}
              maxLength={MAX_MESSAGE_LENGTH}
              value={message}
              onChange={(e) => handleMessageInput(e.target.value)}
              placeholder="Paste any real-life SMS here (banking alert, delivery message, job offer, electricity bill notice, OTP, etc.)..."
              className="mt-1.5 block w-full rounded-xl border border-slate-700/80 bg-[#070B16] px-4 py-3 text-sm leading-relaxed text-white transition-colors placeholder:text-slate-500 focus:border-[#A855F7] focus:bg-[#090E1C] focus:outline-none focus:ring-3 focus:ring-[#8B5CF6]/25"
            />

            {/* Smart Header Split Prompt */}
            {rawPasteHeader?.detectedSender && (
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-violet-400/35 bg-violet-500/12 px-3.5 py-2 text-xs text-violet-100">
                <span>
                  Detected sender line{' '}
                  <code className="font-mono text-violet-200">{rawPasteHeader.detectedSender}</code>{' '}
                  inside pasted SMS.
                </span>
                <button
                  type="button"
                  onClick={handleApplyDetectedSender}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-violet-400/40 bg-violet-500/25 px-2.5 py-1 font-semibold text-white hover:bg-violet-500/40"
                >
                  <Wand2 className="h-3 w-3" aria-hidden="true" />
                  <span>Extract Sender &amp; Body</span>
                </button>
              </div>
            )}

            {/* Live Instant ML Triage Telemetry Bar */}
            {liveMlPreview && (
              <div
                aria-label="Live Machine Learning Triage"
                className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-700/80 bg-[#070B16]/90 px-4 py-2.5 text-xs"
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-0.5 font-mono font-bold ${
                      liveMlPreview.scamPercentage >= 65
                        ? 'bg-rose-500/20 text-rose-300 ring-1 ring-rose-500/40'
                        : liveMlPreview.scamPercentage >= 35
                          ? 'bg-amber-400/20 text-amber-200 ring-1 ring-amber-400/40'
                          : 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40'
                    }`}
                  >
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    <span>Live ML Triage: {liveMlPreview.scamPercentage}% Scam</span>
                  </span>
                  <span className="font-semibold text-white">{liveMlPreview.predictedIntent}</span>
                  <span className="text-slate-400">({liveMlPreview.confidence})</span>
                </div>
                <div className="flex items-center gap-2 font-mono text-[11px] text-slate-400">
                  {liveMlPreview.topRiskDrivers[0] && (
                    <span className="text-rose-300">
                      Top driver: {liveMlPreview.topRiskDrivers[0].label}
                    </span>
                  )}
                  <span>· {liveMlPreview.inferenceTimeMs} ms</span>
                </div>
              </div>
            )}

            <div className="mt-2.5 flex items-start gap-2 text-xs text-slate-400">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
              <p>
                <strong className="text-slate-200">Privacy notice:</strong> Never submit real
                passwords or active PINs. Messages are analyzed locally/transiently and never stored
                in any database.
              </p>
            </div>
          </div>

          {clipboardNotice && (
            <div
              role="status"
              className="rounded-xl border border-violet-300/20 bg-violet-500/10 px-4 py-3 text-xs text-violet-100"
            >
              {clipboardNotice}
            </div>
          )}

          {validationError && (
            <div
              role="alert"
              className="flex items-center gap-2.5 rounded-xl border border-rose-500/35 bg-rose-500/15 px-4 py-3 text-sm font-medium text-rose-200"
            >
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-300" aria-hidden="true" />
              <span>{validationError}</span>
            </div>
          )}

          <div className="flex flex-col gap-3 border-t border-violet-200/12 pt-5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
              <button
                type="submit"
                disabled={isAnalyzing}
                className="btn-cyber-primary inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D946EF] whitespace-nowrap shrink-0"
              >
                {isAnalyzing ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Running ML &amp; URL Forensics...</span>
                  </>
                ) : (
                  <>
                    <BrainCircuit className="h-4 w-4" aria-hidden="true" />
                    <span>Analyze Message</span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={isAnalyzing}
                onClick={runInstantBrowserMl}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-violet-400/35 bg-violet-500/12 px-4 py-2.5 text-sm font-medium text-violet-100 transition-colors hover:border-violet-300/60 hover:bg-violet-500/22 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <Zap className="h-4 w-4 text-fuchsia-300" aria-hidden="true" />
                <span>Instant Browser ML</span>
              </button>

              <button
                type="button"
                disabled={isAnalyzing}
                onClick={handlePasteClipboard}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-violet-200/20 bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:border-violet-300/40 hover:bg-white/[0.09] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A855F7] whitespace-nowrap shrink-0"
              >
                <ClipboardPaste className="h-4 w-4 text-violet-300" aria-hidden="true" />
                <span>Paste</span>
              </button>
            </div>

            <button
              type="button"
              disabled={isAnalyzing || (!sender && !message && !analysisResult)}
              onClick={handleClear}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-violet-200/16 bg-white/[0.03] px-4 py-2 text-sm font-medium text-[#A5A3C7] transition-colors hover:border-violet-300/35 hover:bg-white/[0.08] hover:text-white disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A855F7] whitespace-nowrap shrink-0"
            >
              <Eraser className="h-4 w-4" aria-hidden="true" />
              <span>Clear</span>
            </button>
          </div>
        </form>
      </section>

      {/* Collapsible Pre-Cached Local Demo Scenarios */}
      <section
        aria-labelledby="presets-heading"
        className="overflow-hidden rounded-2xl border border-slate-700/55 bg-[#0D1122]/90 backdrop-blur-xl"
      >
        <button
          type="button"
          aria-expanded={demoExpanded}
          aria-controls="interactive-demo-scenarios-panel"
          onClick={() => setDemoExpanded((prev) => !prev)}
          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-white/[0.03] focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#A855F7] sm:px-6"
        >
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="presets-heading" className="font-display text-sm font-bold text-white sm:text-base">
                Campus Demo Scenarios (Pre-Cached + ML)
              </h2>
              <span className="rounded-md border border-slate-700/70 bg-slate-800/80 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-300">
                {LOCAL_PRESETS.length} Examples
              </span>
              {activePreset && !demoExpanded && (
                <span className="rounded-md border border-violet-400/30 bg-violet-500/15 px-2 py-0.5 text-[11px] font-semibold text-violet-200">
                  Active: {activePreset.label}
                </span>
              )}
            </div>
          </div>

          <span className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-800/70 px-3 py-1 text-xs font-semibold text-slate-100">
            <span>{demoExpanded ? 'Retract' : 'Expand'}</span>
            <ChevronUp
              className={`h-4 w-4 text-violet-300 transition-transform duration-200 ${
                demoExpanded ? 'rotate-0' : 'rotate-180'
              }`}
              aria-hidden="true"
            />
          </span>
        </button>

        {demoExpanded && (
          <div
            id="interactive-demo-scenarios-panel"
            className="border-t border-violet-200/12 px-4 py-5 sm:px-8 sm:py-6"
          >
            <div
              role="group"
              aria-label="Demo SMS Presets"
              className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
            >
              {LOCAL_PRESETS.map((preset) => {
                const isSelected = activePresetId === preset.id;
                const meta = PRESET_METADATA[preset.id] ?? {
                  description: 'Inspect pre-cached threat report for this sample message.',
                  Icon: ShieldAlert,
                  iconSurface: 'border border-violet-300/20 bg-violet-500/15 text-violet-200',
                  riskBadgeClass: 'border border-violet-300/20 bg-violet-500/12 text-violet-200',
                };
                const PresetIcon = meta.Icon;

                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleSelectPreset(preset)}
                    className={`group flex flex-col justify-between rounded-2xl border p-5 text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A855F7] ${
                      isSelected
                        ? 'border-[#A855F7] bg-[#181340]/90 ring-2 ring-[#A855F7]/25 shadow-[0_14px_34px_-14px_rgba(168,85,247,0.55)]'
                        : 'border-violet-200/14 bg-[#0B0920]/80 hover:-translate-y-0.5 hover:border-violet-300/35 hover:bg-[#17133A]/90'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${meta.iconSurface}`}
                        >
                          <PresetIcon className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <span
                          className={`rounded-lg px-2 py-0.5 text-[11px] font-semibold ${meta.riskBadgeClass}`}
                        >
                          {preset.shortTag}
                        </span>
                      </div>

                      <h3 className="mt-4 font-display text-base font-bold text-white group-hover:text-violet-200">
                        {preset.label}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#A5A3C7]">
                        {meta.description}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-violet-200/10 pt-3">
                      <span className="truncate font-mono text-xs text-[#A5A3C7]">
                        {preset.sender}
                      </span>
                      <span className="text-xs font-semibold text-violet-300 whitespace-nowrap group-hover:text-[#D946EF]">
                        {isSelected ? 'Selected' : 'Inspect'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {activePreset?.syntheticNote && (
              <p className="mt-4 text-xs text-[#A5A3C7]">{activePreset.syntheticNote}</p>
            )}
          </div>
        )}
      </section>

      {/* Investigation Output Anchor */}
      <div
        id="analysis-results"
        ref={reportAnchorRef}
        className="scroll-mt-24 pt-2 sm:scroll-mt-28 sm:pt-0"
      >
        {isAnalyzing && (
          <div
            aria-busy="true"
            aria-label="Running ML SMS forensic investigation"
            className="glass-panel overflow-hidden rounded-3xl"
          >
            <div className="h-1 w-full overflow-hidden bg-violet-950/80">
              <div className="animate-indeterminate h-full w-1/3 rounded-full bg-gradient-to-r from-[#8B5CF6] via-[#A855F7] to-[#D946EF]" />
            </div>
            <div className="space-y-6 p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-2.5">
                  <div className="h-3.5 w-44 animate-pulse rounded bg-violet-300/15" />
                  <div className="h-7 w-64 animate-pulse rounded bg-violet-300/20" />
                </div>
                <div className="h-16 w-16 animate-pulse rounded-full bg-violet-300/15" />
              </div>
              <p className="text-xs font-medium text-violet-200/85">
                Running CampusShield-SmishNet TF-IDF + Char N-Gram ML classifier, SHAP log-odds
                attributions, TRAI header checks, and SSRF-safe URL intelligence...
              </p>
            </div>
          </div>
        )}

        {analysisResult && !isAnalyzing && (
          <AnalysisReport
            result={analysisResult}
            onRetryUrl={handleRetryUrl}
            onRetryFullAnalysis={() => void runLiveAnalysis()}
            retryingUrlIds={retryingUrlIds}
            urlRetryErrors={urlRetryErrors}
            onNotify={onNotify}
          />
        )}

        {!analysisResult && !isAnalyzing && !apiError && (
          <div className="rounded-3xl border border-dashed border-violet-300/22 bg-[#100D2A]/55 p-8 text-center backdrop-blur-md">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-violet-400/30 bg-violet-500/15 text-violet-300">
              <Search className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="mt-4 font-display text-lg font-bold text-white">
              Paste Any Real-Life SMS for ML Forensic Analysis
            </h2>
            <p className="mx-auto mt-2 max-w-2xl text-sm leading-relaxed text-[#A5A3C7]">
              Try one of the real-life scenario buttons above, or paste your own SMS text and click{' '}
              <strong className="text-white">Analyze Message</strong>. You’ll see a realistic SMS
              heatmap, ML scam probability, 8-class intent prediction, SHAP-style feature drivers,
              and SSRF-safe URL intelligence.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
