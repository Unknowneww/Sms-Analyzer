import type {
  MlAnalysisResult,
  MlFeatureAttribution,
  MlIntentProbability,
  MlManipulationAxis,
  MlTokenSpan,
  ScamDnaItem,
  ScamDnaTechnique,
} from '../types.ts';
import {
  extractFeatureBundle,
  formatTermLabel,
  type ExtractedFeatureBundle,
} from './features.ts';
import { TRAINED_SMS_MODEL } from './trainedModel.ts';
import { vectorizeBundle } from './trainer.ts';

function sigmoid(z: number): number {
  if (z >= 35) return 1 - 1e-15;
  if (z <= -35) return 1e-15;
  return 1 / (1 + Math.exp(-z));
}

function softmax(logits: number[]): number[] {
  const maxLogit = Math.max(...logits);
  const exps = logits.map((l) => Math.exp(l - maxLogit));
  const sum = exps.reduce((a, b) => a + b, 0) || 1;
  return exps.map((e) => e / sum);
}

let cachedVocabMap: Map<string, number> | null = null;
function getVocabMap(): Map<string, number> {
  if (!cachedVocabMap) {
    cachedVocabMap = new Map(TRAINED_SMS_MODEL.vocab.map((term, idx) => [term, idx]));
  }
  return cachedVocabMap;
}

function nowMs(): number {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now();
  }
  return Date.now();
}

function computeManipulationProfile(
  bundle: ExtractedFeatureBundle,
  scamProb: number,
): MlManipulationAxis[] {
  const axisSums: Record<MlManipulationAxis['axis'], number[]> = {
    Urgency: [],
    'Fear / Penalty': [],
    'Financial / Greed': [],
    Authority: [],
    Obfuscation: [],
  };

  for (const b of bundle.behavioral) {
    if (b.axis) {
      axisSums[b.axis].push(b.value);
    }
  }

  return (Object.keys(axisSums) as Array<MlManipulationAxis['axis']>).map((axis) => {
    const vals = axisSums[axis];
    const maxVal = vals.length ? Math.max(...vals) : 0;
    const avgVal = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
    // Blend behavioral intensity with overall ML scam posterior so benign texts don't show inflated tactics
    const raw = (maxVal * 0.72 + avgVal * 0.28) * (0.35 + 0.65 * scamProb);
    return {
      axis,
      score: Math.min(100, Math.max(0, Math.round(raw * 100))),
    };
  });
}

function findMatchingSubstring(
  message: string,
  bundle: ExtractedFeatureBundle,
  featureKey: string,
): string | undefined {
  if (featureKey.startsWith('w:')) {
    const target = featureKey.slice(2);
    const hit = bundle.tokens.find((t) => t.normalized === target);
    return hit?.raw;
  }
  if (featureKey.startsWith('b:')) {
    const [a, b] = featureKey.slice(2).split('__');
    for (let i = 0; i < bundle.tokens.length - 1; i++) {
      if (
        bundle.tokens[i].normalized === a &&
        bundle.tokens[i + 1].normalized === b
      ) {
        return message.slice(bundle.tokens[i].start, bundle.tokens[i + 1].end);
      }
    }
  }
  return undefined;
}

export function analyzeSmsWithMl(sender: string, message: string): MlAnalysisResult {
  const started = nowMs();
  const model = TRAINED_SMS_MODEL;
  const vocabMap = getVocabMap();

  const bundle = extractFeatureBundle(sender, message);
  const vec = vectorizeBundle(bundle, vocabMap, model.idf, model.behavioralKeys);

  // 1. Binary Logistic Regression inference + exact additive log-odds attributions
  let z = model.binaryClassifier.bias;
  const termContributionByKey = new Map<string, number>();

  for (let j = 0; j < vec.vocabIndices.length; j++) {
    const idx = vec.vocabIndices[j];
    const contrib = model.binaryClassifier.vocabWeights[idx] * vec.vocabValues[j];
    z += contrib;
    termContributionByKey.set(model.vocab[idx], contrib);
  }

  for (let j = 0; j < vec.charIndices.length; j++) {
    z += model.binaryClassifier.charWeights[vec.charIndices[j]] * vec.charValues[j];
  }

  const allAttributions: MlFeatureAttribution[] = [];
  for (const [term, contrib] of termContributionByKey.entries()) {
    if (Math.abs(contrib) < 0.03) continue;
    allAttributions.push({
      feature: term,
      label: formatTermLabel(term),
      kind: term.startsWith('b:') ? 'bigram' : 'token',
      contribution: Number(contrib.toFixed(3)),
      direction: contrib >= 0 ? 'risk' : 'safe',
      matchedText: findMatchingSubstring(message, bundle, term),
    });
  }

  for (let j = 0; j < vec.behavioralValues.length; j++) {
    const val = vec.behavioralValues[j];
    if (val <= 0) continue;
    const contrib = model.binaryClassifier.behavioralWeights[j] * val;
    z += contrib;
    if (Math.abs(contrib) < 0.03) continue;
    const key = model.behavioralKeys[j];
    allAttributions.push({
      feature: key,
      label: model.behavioralLabels[key] ?? key,
      kind: 'behavioral',
      contribution: Number(contrib.toFixed(3)),
      direction: contrib >= 0 ? 'risk' : 'safe',
    });
  }

  const scamProbability = Number(sigmoid(z).toFixed(4));
  const scamPercentage = Math.round(scamProbability * 100);
  const margin = Math.abs(scamProbability - 0.5);
  const confidence: MlAnalysisResult['confidence'] =
    margin >= 0.28 ? 'High Certainty' : margin >= 0.12 ? 'Moderate Certainty' : 'Borderline';

  // 2. Multi-class Softmax Intent Classifier
  const numClasses = model.intentClassifier.classes.length;
  const logits = new Array<number>(numClasses).fill(0);
  for (let c = 0; c < numClasses; c++) {
    let cz = model.intentClassifier.biases[c];
    for (let j = 0; j < vec.vocabIndices.length; j++) {
      cz += model.intentClassifier.vocabWeights[c][vec.vocabIndices[j]] * vec.vocabValues[j];
    }
    for (let j = 0; j < vec.charIndices.length; j++) {
      cz += model.intentClassifier.charWeights[c][vec.charIndices[j]] * vec.charValues[j] * 0.15;
    }
    for (let j = 0; j < vec.behavioralValues.length; j++) {
      cz += model.intentClassifier.behavioralWeights[c][j] * vec.behavioralValues[j];
    }
    logits[c] = cz;
  }

  const intentProbs = softmax(logits);
  const intentDistribution: MlIntentProbability[] = model.intentClassifier.classes
    .map((category, idx) => ({
      category,
      probability: Number(intentProbs[idx].toFixed(4)),
      isScamIntent: !category.startsWith('Legitimate'),
    }))
    .sort((a, b) => b.probability - a.probability);

  const predictedIntent = intentDistribution[0].category;

  // 3. Separate SHAP-style risk vs safety drivers
  const topRiskDrivers = allAttributions
    .filter((a) => a.direction === 'risk')
    .sort((a, b) => b.contribution - a.contribution)
    .slice(0, 7);

  const topSafetyDrivers = allAttributions
    .filter((a) => a.direction === 'safe')
    .sort((a, b) => a.contribution - b.contribution)
    .slice(0, 5);

  // 4. Token-level impact spans across the original pasted SMS
  const tokenWeights = new Array<number>(bundle.tokens.length).fill(0);
  for (let i = 0; i < bundle.tokens.length; i++) {
    const uKey = `w:${bundle.tokens[i].normalized}`;
    tokenWeights[i] += termContributionByKey.get(uKey) ?? 0;
    if (i < bundle.tokens.length - 1) {
      const bKey = `b:${bundle.tokens[i].normalized}__${bundle.tokens[i + 1].normalized}`;
      const bWeight = termContributionByKey.get(bKey) ?? 0;
      tokenWeights[i] += bWeight * 0.5;
      tokenWeights[i + 1] += bWeight * 0.5;
    }
  }

  const tokenSpans: MlTokenSpan[] = bundle.tokens.map((tok, i) => {
    const w = Number(tokenWeights[i].toFixed(3));
    const polarity: MlTokenSpan['polarity'] =
      w >= 0.08 ? 'risk' : w <= -0.08 ? 'safe' : 'neutral';
    return {
      start: tok.start,
      end: tok.end,
      text: tok.raw,
      weight: w,
      polarity,
    };
  });

  const manipulationProfile = computeManipulationProfile(bundle, scamProbability);
  const elapsed = Math.max(0.1, Number((nowMs() - started).toFixed(2)));

  return {
    modelName: model.modelName,
    modelVersion: model.modelVersion,
    inferenceTimeMs: elapsed,
    scamProbability,
    scamPercentage,
    confidence,
    predictedIntent,
    intentDistribution,
    topRiskDrivers,
    topSafetyDrivers,
    tokenSpans,
    manipulationProfile,
    entities: bundle.entities,
    evaluationMetrics: {
      corpusSize: model.evaluationMetrics.corpusSize,
      cvAccuracy: model.evaluationMetrics.cvAccuracy,
      cvPrecision: model.evaluationMetrics.cvPrecision,
      cvRecall: model.evaluationMetrics.cvRecall,
      cvF1: model.evaluationMetrics.cvF1,
    },
  };
}

export function buildMlNarrative(
  ml: MlAnalysisResult,
  senderProvided: boolean,
): {
  explanation: string;
  safeNextStep: string;
  highlightedPhrases: string[];
  redFlags: string[];
  mlScamDna: ScamDnaItem[];
} {
  const highlightedPhrases = Array.from(
    new Set(
      ml.tokenSpans
        .filter((s) => s.polarity === 'risk' && s.text.length >= 2)
        .sort((a, b) => b.weight - a.weight)
        .slice(0, 8)
        .map((s) => s.text),
    ),
  );

  const redFlags = ml.topRiskDrivers
    .slice(0, 5)
    .map((d) =>
      d.matchedText
        ? `${d.label} (+${d.contribution.toFixed(2)} log-odds) on "${d.matchedText}"`
        : `${d.label} (+${d.contribution.toFixed(2)} log-odds)`,
    );

  const mlScamDna: ScamDnaItem[] = [];
  if (ml.scamPercentage >= 40) {
    const intentToTechnique: Partial<Record<MlAnalysisResult['predictedIntent'], ScamDnaTechnique>> = {
      'Banking & KYC Phishing': 'KYC / Account Suspension Threat',
      'Utility & Bill Disconnection Scam': 'Authority Impersonation',
      'Job, Internship & Task Fraud': 'Fake Internship Recruitment',
      'Courier, Parcel & Customs Smishing': 'Brand Impersonation',
      'Campus, Scholarship & Penalty Fraud': 'Fake University Notification',
      'Prize, Lottery & Loan Bait': 'Prize / Reward Manipulation',
    };

    const mappedTechnique = intentToTechnique[ml.predictedIntent];
    const bestQuote =
      ml.topRiskDrivers.find((d) => d.matchedText)?.matchedText ??
      highlightedPhrases[0];

    if (mappedTechnique && bestQuote) {
      mlScamDna.push({
        technique: mappedTechnique,
        status: 'Detected',
        supportingText: bestQuote,
        whySuspicious: `ML classifier (${ml.scamPercentage}% scam probability) categorized this text under "${ml.predictedIntent}" driven by ${ml.topRiskDrivers[0]?.label ?? 'suspicious phrasing'}.`,
        potentialImpact:
          'Social engineering pattern commonly used to steal banking credentials, UPI PINs, OTPs, or upfront fees.',
      });
    }
  }

  let explanation: string;
  let safeNextStep: string;

  if (ml.scamPercentage >= 65) {
    const topSignals = ml.topRiskDrivers
      .slice(0, 2)
      .map((d) => d.matchedText || d.label)
      .join(' and ');
    explanation = `CampusShield-SmishNet predicts a ${ml.scamPercentage}% scam probability (${ml.confidence}), classifying this message as "${ml.predictedIntent}". Key ML risk drivers include ${topSignals || 'multiple smishing indicators'}${ml.entities.urls.length ? ` alongside ${ml.entities.urls.length} embedded link(s)` : ''}.`;
    safeNextStep =
      'Do not click any link, call back numbers inside the SMS, or share OTP/UPI PINs. Verify independently using your bank, utility, or university’s official app or helpline (1930 for cyber fraud).';
  } else if (ml.scamPercentage >= 35) {
    explanation = `The ML classifier flagged moderate smishing likelihood (${ml.scamPercentage}%, intent: "${ml.predictedIntent}"). Some behavioral or lexical features overlap with known scams, so independent verification is recommended.`;
    safeNextStep =
      senderProvided
        ? 'Confirm the sender via an official website or app before taking any payment or credential action.'
        : 'Add the sender ID/phone number if available and verify the claim through an official portal before replying or clicking links.';
  } else {
    const safeSignals = ml.topSafetyDrivers
      .slice(0, 2)
      .map((d) => d.matchedText || d.label)
      .join(' and ');
    explanation = `CampusShield-SmishNet predicts low scam risk (${ml.scamPercentage}% scam probability, "${ml.predictedIntent}").${safeSignals ? ` Strong legitimacy signals observed (${safeSignals}).` : ''} Always remain cautious if unexpected money or OTP requests appear.`;
    safeNextStep =
      'No strong smishing pattern was detected by the ML model. Only act on OTPs or notices you initiated yourself, and never share OTPs with third parties.';
  }

  return {
    explanation,
    safeNextStep,
    highlightedPhrases,
    redFlags,
    mlScamDna,
  };
}
