import {
  API_VERSION,
  type AnalysisResponse,
  type CombinedVerdict,
  type MlAnalysisResult,
  type RiskLevel,
  type SafetyActionItem,
  type ScamDnaItem,
  type SenderAnalysis,
  type TraiHeaderType,
  type UrlIntelligenceItem,
} from '../../shared/types.ts';
import { STANDARD_DISCLAIMER } from '../../shared/schemas.ts';
import { detectSenderFromRawPaste } from '../../shared/ml/features.ts';
import { analyzeSmsWithMl, buildMlNarrative } from '../../shared/ml/inference.ts';

export { detectSenderFromRawPaste };

export function runInstantClientMlPreview(sender: string, message: string): MlAnalysisResult | null {
  if (!message.trim()) return null;
  return analyzeSmsWithMl(sender, message);
}

function classifySenderLocally(rawSender: string, brands: string[]): SenderAnalysis {
  const sender = rawSender.trim();
  if (!sender) {
    return {
      rawSender: '',
      headerType: 'Not Provided',
      suffixCode: null,
      notes: ['No sender ID or number supplied. Paste or enter the sender for TRAI header checks.'],
      riskIndicators: [],
    };
  }

  const compact = sender.replace(/[\s()-]/g, '');
  const isIndianMobile = /^(?:\+?91|0)?[6-9]\d{9}$/.test(compact);
  const isIntl = /^\+(?!91)\d{7,15}$/.test(compact);
  const traiMatch = sender.toUpperCase().match(/^([A-Z]{2})-([A-Z0-9]{3,11})-(S|T|P|G)$/);

  let headerType: TraiHeaderType = 'Alphanumeric (No TRAI Suffix)';
  let suffixCode: '-S' | '-T' | '-P' | '-G' | null = null;
  const notes: string[] = [];
  const riskIndicators: string[] = [];

  if (isIndianMobile) {
    headerType = 'Personal 10-Digit Mobile';
    notes.push('Sender matches a personal 10-digit Indian mobile number rather than a registered TRAI header.');
    if (brands.length > 0) {
      riskIndicators.push('Personal mobile number claiming a bank, utility, brand, or campus authority.');
    }
  } else if (isIntl) {
    headerType = 'International / Non-Indian Number';
    notes.push('Sender is an international mobile number.');
    if (brands.length > 0) {
      riskIndicators.push('International number impersonating a domestic bank, courier, or service.');
    }
  } else if (traiMatch) {
    suffixCode = `-${traiMatch[3]}` as '-S' | '-T' | '-P' | '-G';
    if (traiMatch[3] === 'T') {
      headerType = 'Transactional (-T)';
      notes.push('Registered TRAI Transactional (-T) entity header.');
    } else if (traiMatch[3] === 'S') {
      headerType = 'Service (-S)';
      notes.push('Registered TRAI Service (-S) entity header.');
    } else if (traiMatch[3] === 'G') {
      headerType = 'Government (-G)';
      notes.push('Registered TRAI Government (-G) entity header.');
    } else {
      headerType = 'Promotional (-P)';
      notes.push('Registered TRAI Promotional (-P) marketing header.');
      if (brands.length > 0) {
        riskIndicators.push('Promotional (-P) header carrying urgent institutional/account alerts.');
      }
    }
  } else {
    notes.push('Alphanumeric header without a standard Indian TRAI -S/-T/-P/-G suffix.');
  }

  return { rawSender: sender, headerType, suffixCode, notes, riskIndicators };
}

function buildOfflineUrlSummary(urls: string[]): UrlIntelligenceItem[] {
  return urls.slice(0, 10).map((rawUrl, idx) => {
    let parsed: URL | null = null;
    try {
      parsed = new URL(/^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`);
    } catch {
      parsed = null;
    }
    const domain = parsed?.hostname.toLowerCase() ?? rawUrl;
    const protocol = parsed?.protocol ?? 'http:';
    const isShortened = /^(?:bit\.ly|tinyurl\.com|cutt\.ly|rb\.gy|wa\.me|t\.me|goo\.gl|is\.gd)$/i.test(domain);
    const hasSuspiciousTld = /\.(?:xyz|top|click|info|online|site|icu|cc|tk|ml)$/i.test(domain);
    const httpsAvailable = /^https:\/\//i.test(rawUrl);

    return {
      id: `ml-offline-url-${idx + 1}`,
      originalUrl: rawUrl,
      displayUrl: rawUrl,
      domain,
      protocol,
      structureSummary: `${httpsAvailable ? 'HTTPS' : 'HTTP (unencrypted)'} · Host ${domain}`,
      isShortened,
      shortenerProvider: isShortened ? domain : null,
      httpsAvailable,
      reputationResult: 'Offline Browser ML mode — live threat-intelligence lookup not executed',
      reputationProvider: null,
      brandImpersonationSignal: hasSuspiciousTld
        ? `Domain ${domain} uses a high-abuse top-level domain often observed in SMS phishing.`
        : null,
      redirectDestination: null,
      redirectStatus: 'unverified',
      threatClassification: isShortened || hasSuspiciousTld || !httpsAvailable ? 'Suspicious' : 'Unverified',
      verificationState: 'unavailable',
      statusMessage: 'URL verification currently unavailable. This link has not been verified.',
      retryable: true,
    };
  });
}

function scoreToRiskLevel(score: number): RiskLevel {
  if (score >= 65) return 'High Risk';
  if (score >= 35) return 'Medium Risk';
  return 'Low Risk';
}

export function buildOfflineMlAnalysisResponse(sender: string, message: string): AnalysisResponse {
  const ml = analyzeSmsWithMl(sender, message);
  const narrative = buildMlNarrative(ml, Boolean(sender.trim()));
  const senderAnalysis = classifySenderLocally(sender, ml.entities.brands);
  const urlIntelligence = buildOfflineUrlSummary(ml.entities.urls);

  const riskScore = ml.scamPercentage;
  const riskLevel = scoreToRiskLevel(riskScore);

  const scamDna: ScamDnaItem[] = narrative.mlScamDna;
  const keyReasons = ml.topRiskDrivers.slice(0, 4).map((d) =>
    d.matchedText ? `${d.label} (+${d.contribution.toFixed(2)}) on "${d.matchedText}"` : `${d.label} (+${d.contribution.toFixed(2)})`,
  );
  if (keyReasons.length === 0) {
    keyReasons.push('No strong smishing features detected by CampusShield-SmishNet ML.');
  }

  const combinedVerdict: CombinedVerdict = {
    classification: riskLevel,
    riskScore,
    keyReasons,
    signalBreakdown: {
      deterministicIndicators: senderAnalysis.riskIndicators.length,
      scamDnaTechniques: scamDna.length,
      urlSignals: urlIntelligence.filter((u) => u.threatClassification !== 'Unverified').length,
      senderSignals: senderAnalysis.riskIndicators.length,
      deduplicatedTriggers: ml.topRiskDrivers.length,
    },
    verificationLimitations: [
      `Analyzed directly in-browser via ${ml.modelName} (${ml.inferenceTimeMs} ms) with zero external API calls.`,
      ...(urlIntelligence.length > 0
        ? ['Live server-side SSRF-protected URL reputation checks were skipped in offline ML mode.']
        : []),
    ],
  };

  const safetyActions: SafetyActionItem[] = [
    {
      title:
        riskLevel === 'Low Risk'
          ? 'Verify sender context before sharing any code'
          : 'Do not tap links, call callback numbers, or reply',
      detail: narrative.safeNextStep,
      category: 'immediate',
    },
    {
      title: 'Never share OTPs, passwords, CVV, or UPI PINs',
      detail: 'Entering a UPI PIN always authorizes outgoing payment, never receiving funds or refunds.',
      category: 'verification',
    },
    {
      title: 'Report suspected scam SMS in India (1930 & Sanchar Saathi Chakshu)',
      detail: 'Report cyber fraud at https://cybercrime.gov.in or call 1930; report scam SMS headers at https://sancharsaathi.gov.in.',
      category: 'reporting',
    },
  ];

  return {
    apiVersion: API_VERSION,
    source: 'ml_offline',
    analyzedAt: new Date().toISOString(),
    sender: sender.trim(),
    message: message.trim(),
    riskLevel,
    riskScore,
    highlightedPhrases: narrative.highlightedPhrases,
    redFlags: narrative.redFlags,
    explanation: narrative.explanation,
    safeNextStep: narrative.safeNextStep,
    senderAnalysis,
    scamDna,
    urlIntelligence,
    combinedVerdict,
    safetyActions,
    disclaimer: STANDARD_DISCLAIMER,
    mlAnalysis: ml,
  };
}
