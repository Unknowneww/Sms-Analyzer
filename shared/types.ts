export const API_VERSION = '1.0' as const;

export const MAX_MESSAGE_LENGTH = 2000;
export const MAX_SENDER_LENGTH = 64;
export const MAX_URLS_PER_MESSAGE = 10;

export const RISK_LEVELS = ['High Risk', 'Medium Risk', 'Low Risk'] as const;
export type RiskLevel = (typeof RISK_LEVELS)[number];

export const SCAM_DNA_TECHNIQUES = [
  'Authority Impersonation',
  'Brand Impersonation',
  'False Urgency',
  'Financial Manipulation',
  'Credential Harvesting',
  'OTP / PIN Solicitation',
  'Upfront Payment Fraud',
  'Fake Internship Recruitment',
  'KYC / Account Suspension Threat',
  'Fake University Notification',
  'Prize / Reward Manipulation',
] as const;

export type ScamDnaTechnique = (typeof SCAM_DNA_TECHNIQUES)[number];

export const URL_THREAT_CLASSIFICATIONS = [
  'Malicious',
  'Suspicious',
  'Unverified',
  'No Known Threat Detected',
] as const;

export type UrlThreatClassification = (typeof URL_THREAT_CLASSIFICATIONS)[number];

export type UrlVerificationState =
  | 'verified'
  | 'unavailable'
  | 'not_configured'
  | 'blocked_ssrf';

export type RedirectStatus =
  | 'verified'
  | 'unverified'
  | 'blocked_ssrf'
  | 'not_applicable';

export type TraiHeaderType =
  | 'Service (-S)'
  | 'Transactional (-T)'
  | 'Promotional (-P)'
  | 'Government (-G)'
  | 'Personal 10-Digit Mobile'
  | 'International / Non-Indian Number'
  | 'Alphanumeric (No TRAI Suffix)'
  | 'Not Provided';

export interface SenderAnalysis {
  rawSender: string;
  headerType: TraiHeaderType;
  suffixCode: '-S' | '-T' | '-P' | '-G' | null;
  notes: string[];
  riskIndicators: string[];
}

export interface ScamDnaItem {
  technique: ScamDnaTechnique;
  status: 'Detected';
  supportingText: string;
  whySuspicious: string;
  potentialImpact: string;
}

export interface UrlIntelligenceItem {
  id: string;
  originalUrl: string;
  displayUrl: string;
  domain: string;
  protocol: string;
  structureSummary: string;
  isShortened: boolean;
  shortenerProvider: string | null;
  httpsAvailable: boolean;
  reputationResult: string;
  reputationProvider: string | null;
  brandImpersonationSignal: string | null;
  redirectDestination: string | null;
  redirectStatus: RedirectStatus;
  threatClassification: UrlThreatClassification;
  verificationState: UrlVerificationState;
  statusMessage: string;
  retryable: boolean;
  fromCache?: boolean;
  localSignals?: string[];
}

export interface CombinedVerdict {
  classification: RiskLevel;
  riskScore: number;
  keyReasons: string[];
  signalBreakdown: {
    deterministicIndicators: number;
    scamDnaTechniques: number;
    urlSignals: number;
    senderSignals: number;
    deduplicatedTriggers: number;
  };
  verificationLimitations: string[];
}

export interface SafetyActionItem {
  title: string;
  detail: string;
  category: 'immediate' | 'verification' | 'reporting';
}

export type AnalysisSource = 'preset_local' | 'live_hybrid' | 'local_fallback' | 'ml_offline';

export const SMS_INTENT_CATEGORIES = [
  'Banking & KYC Phishing',
  'Utility & Bill Disconnection Scam',
  'Job, Internship & Task Fraud',
  'Courier, Parcel & Customs Smishing',
  'Campus, Scholarship & Penalty Fraud',
  'Prize, Lottery & Loan Bait',
  'Legitimate OTP & Banking Alert',
  'Legitimate Notice, Delivery & Personal',
] as const;

export type SmsIntentCategory = (typeof SMS_INTENT_CATEGORIES)[number];

export interface MlFeatureAttribution {
  feature: string;
  label: string;
  kind: 'token' | 'bigram' | 'behavioral';
  contribution: number;
  direction: 'risk' | 'safe';
  matchedText?: string;
}

export interface MlTokenSpan {
  start: number;
  end: number;
  text: string;
  weight: number;
  polarity: 'risk' | 'safe' | 'neutral';
}

export interface MlManipulationAxis {
  axis: 'Urgency' | 'Fear / Penalty' | 'Financial / Greed' | 'Authority' | 'Obfuscation';
  score: number;
}

export interface MlExtractedEntities {
  urls: string[];
  phoneNumbers: string[];
  upiIds: string[];
  amounts: string[];
  brands: string[];
  detectedSenderHint: string | null;
}

export interface MlIntentProbability {
  category: SmsIntentCategory;
  probability: number;
  isScamIntent: boolean;
}

export interface MlAnalysisResult {
  modelName: string;
  modelVersion: string;
  inferenceTimeMs: number;
  scamProbability: number;
  scamPercentage: number;
  confidence: 'High Certainty' | 'Moderate Certainty' | 'Borderline';
  predictedIntent: SmsIntentCategory;
  intentDistribution: MlIntentProbability[];
  topRiskDrivers: MlFeatureAttribution[];
  topSafetyDrivers: MlFeatureAttribution[];
  tokenSpans: MlTokenSpan[];
  manipulationProfile: MlManipulationAxis[];
  entities: MlExtractedEntities;
  evaluationMetrics: {
    corpusSize: number;
    cvAccuracy: number;
    cvPrecision: number;
    cvRecall: number;
    cvF1: number;
  };
}

export interface AnalysisResponse {
  apiVersion: typeof API_VERSION;
  source: AnalysisSource;
  fallbackNotice?: string;
  analyzedAt: string;
  sender: string;
  message: string;
  riskLevel: RiskLevel;
  riskScore: number;
  highlightedPhrases: string[];
  redFlags: string[];
  explanation: string;
  safeNextStep: string;
  senderAnalysis: SenderAnalysis;
  scamDna: ScamDnaItem[];
  urlIntelligence: UrlIntelligenceItem[];
  combinedVerdict: CombinedVerdict;
  safetyActions: SafetyActionItem[];
  disclaimer: string;
  mlAnalysis?: MlAnalysisResult;
}

export interface ApiErrorResponse {
  apiVersion: typeof API_VERSION;
  error: {
    code: string;
    message: string;
    correlationId: string;
    retryable: boolean;
    retryAfterSeconds?: number;
  };
}

export interface LocalPreset {
  id: string;
  label: string;
  shortTag: string;
  sender: string;
  message: string;
  syntheticNote?: string;
  analysis: AnalysisResponse;
}

export type AppView = 'home' | 'analyzer' | 'messages' | 'mobile-web' | 'safety-guide';
