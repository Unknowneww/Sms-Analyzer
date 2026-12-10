import { API_VERSION, type AnalysisResponse, type ScamDnaItem } from '../../shared/types.ts';
import { STANDARD_DISCLAIMER, type AnalyzeRequestInput } from '../../shared/schemas.ts';
import { analyzeSmsWithMl, buildMlNarrative } from '../../shared/ml/inference.ts';
import { runDeterministicAnalysis } from './deterministic.ts';
import {
  analyzeWithGemini,
  GeminiProviderError,
  type GeminiCallerFn,
  type SanitizedModelAnalysis,
} from './gemini.ts';
import { inspectUrls, type InspectUrlOptions } from './urlIntel.ts';
import { buildCombinedVerdict } from './verdict.ts';
import {
  isProviderInCooldown,
  setProviderCooldown,
  type RedisStoreOptions,
} from './redisStore.ts';
import { logServerEvent } from './security.ts';

const GEMINI_RATE_LIMIT_COOLDOWN_SECONDS = 60;
const GEMINI_OUTAGE_COOLDOWN_SECONDS = 30;

export interface PipelineDependencies {
  geminiCaller?: GeminiCallerFn;
  urlOptions?: InspectUrlOptions;
  redisOptions?: RedisStoreOptions;
  geminiTimeoutMs?: number;
  geminiMaxRetries?: number;
  geminiBaseBackoffMs?: number;
  disableGeminiFallback?: boolean;
  enableOptionalGemini?: boolean;
}

function mergeScamDna(...lists: ScamDnaItem[][]): ScamDnaItem[] {
  const merged: ScamDnaItem[] = [];
  const seen = new Set<string>();
  for (const list of lists) {
    for (const item of list) {
      if (!seen.has(item.technique)) {
        seen.add(item.technique);
        merged.push(item);
      }
    }
  }
  return merged;
}

function isFallbackEligibleGeminiError(err: unknown): err is GeminiProviderError {
  if (!(err instanceof GeminiProviderError)) return false;
  // Configuration/credential errors must surface cleanly (HTTP 503) when Gemini is explicitly invoked
  return (
    err.code === 'GEMINI_RATE_LIMITED' ||
    err.code === 'GEMINI_TIMEOUT' ||
    err.code === 'GEMINI_PROVIDER_ERROR' ||
    err.code === 'GEMINI_INVALID_OUTPUT'
  );
}

export async function runHybridAnalysisPipeline(
  input: AnalyzeRequestInput,
  deps: PipelineDependencies = {},
): Promise<AnalysisResponse> {
  // Stage 1: Deterministic text, local Scam DNA, and TRAI sender/header checks
  const deterministic = runDeterministicAnalysis(input.sender, input.message);

  // Stage 2: Trained Machine Learning Classifier (TF-IDF + Char N-Grams + Behavioral LogReg & Softmax)
  const mlAnalysis = analyzeSmsWithMl(input.sender, input.message);
  const mlNarrative = buildMlNarrative(mlAnalysis, Boolean(input.sender.trim()));

  // Stage 3 starts immediately in parallel: SSRF-hardened URL intelligence
  const urlPromise = input.verifyUrls
    ? inspectUrls(deterministic.extractedUrls, {
        ...deps.urlOptions,
        redisOptions: deps.urlOptions?.redisOptions ?? deps.redisOptions,
      })
    : inspectUrls(deterministic.extractedUrls, {
        ...deps.urlOptions,
        redisOptions: deps.urlOptions?.redisOptions ?? deps.redisOptions,
        skipLiveLookups: true,
      });

  // Optional Stage 2b: External Gemini contextual enrichment (only when explicitly configured or injected)
  const shouldInvokeGemini =
    Boolean(deps.geminiCaller) ||
    Boolean(deps.enableOptionalGemini) ||
    Boolean(process.env.GEMINI_API_KEY?.trim());

  let modelResult: SanitizedModelAnalysis | null = null;
  let fallbackNotice: string | undefined;
  let geminiErroredToFallback = false;

  if (shouldInvokeGemini) {
    const geminiCooldown = !deps.disableGeminiFallback
      ? await isProviderInCooldown('gemini', deps.redisOptions)
      : { active: false };

    if (geminiCooldown.active) {
      geminiErroredToFallback = true;
      fallbackNotice =
        'External AI enrichment is temporarily cooling down. Showing CampusShield-SmishNet ML, deterministic Scam DNA, TRAI sender, and URL intelligence checks.';
      logServerEvent('info', 'gemini_fallback_cooldown_active', { reason: geminiCooldown.reason });
    } else {
      try {
        modelResult = await analyzeWithGemini(input.sender, input.message, {
          caller: deps.geminiCaller,
          timeoutMs: deps.geminiTimeoutMs,
          maxRetries: deps.geminiMaxRetries,
          baseBackoffMs: deps.geminiBaseBackoffMs,
        });
      } catch (err) {
        if (!deps.disableGeminiFallback && isFallbackEligibleGeminiError(err)) {
          await setProviderCooldown(
            'gemini',
            err.code === 'GEMINI_RATE_LIMITED'
              ? GEMINI_RATE_LIMIT_COOLDOWN_SECONDS
              : GEMINI_OUTAGE_COOLDOWN_SECONDS,
            err.code,
            deps.redisOptions,
          );
          geminiErroredToFallback = true;
          fallbackNotice =
            err.code === 'GEMINI_RATE_LIMITED'
              ? 'External AI temporarily reached its quota limit. Showing CampusShield-SmishNet ML, deterministic Scam DNA, TRAI sender, and URL intelligence results instead.'
              : 'External AI timed out or was temporarily unavailable. Showing CampusShield-SmishNet ML, deterministic Scam DNA, TRAI sender, and URL intelligence results instead.';

          logServerEvent('warn', 'gemini_transparent_local_fallback', { code: err.code });
        } else {
          throw err;
        }
      }
    }
  }

  const urlIntelligence = await urlPromise;
  const isLocalFallback = geminiErroredToFallback;
  const effectiveScamDna = mergeScamDna(
    modelResult?.scamDna ?? [],
    deterministic.localScamDna,
    mlNarrative.mlScamDna,
  );

  // Stage 4: Combined Investigation Verdict reconciling ML, deterministic, optional AI, and URL Intel
  const reconciled = buildCombinedVerdict(deterministic, modelResult, urlIntelligence, {
    isLocalFallback,
    mergedScamDna: effectiveScamDna,
    mlAnalysis,
    mlHighlightedPhrases: mlNarrative.highlightedPhrases,
    mlRedFlags: mlNarrative.redFlags,
  });

  const resolvedExplanation = modelResult
    ? modelResult.explanation
    : deterministic.triggers.length > 0 && mlAnalysis.scamPercentage < 35
      ? deterministic.localExplanation
      : mlNarrative.explanation;

  const resolvedSafeNextStep = modelResult ? modelResult.safeNextStep : mlNarrative.safeNextStep;

  return {
    apiVersion: API_VERSION,
    source: isLocalFallback ? 'local_fallback' : 'live_hybrid',
    ...(fallbackNotice ? { fallbackNotice } : {}),
    analyzedAt: new Date().toISOString(),
    sender: input.sender,
    message: input.message,
    riskLevel: reconciled.riskLevel,
    riskScore: reconciled.riskScore,
    highlightedPhrases: reconciled.mergedHighlightedPhrases,
    redFlags: reconciled.mergedRedFlags,
    explanation: resolvedExplanation,
    safeNextStep: resolvedSafeNextStep,
    senderAnalysis: deterministic.senderAnalysis,
    scamDna: effectiveScamDna,
    urlIntelligence,
    combinedVerdict: reconciled.combinedVerdict,
    safetyActions: reconciled.safetyActions,
    disclaimer: STANDARD_DISCLAIMER,
    mlAnalysis,
  };
}
