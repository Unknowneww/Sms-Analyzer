import type { MlExtractedEntities } from '../types.ts';

export const CHAR_HASH_BUCKETS = 512;

export interface TokenWithSpan {
  raw: string;
  normalized: string;
  start: number;
  end: number;
}

export interface BehavioralFeatureSpec {
  key: string;
  label: string;
  value: number;
  axis: 'Urgency' | 'Fear / Penalty' | 'Financial / Greed' | 'Authority' | 'Obfuscation' | null;
}

export interface ExtractedFeatureBundle {
  entities: MlExtractedEntities;
  tokens: TokenWithSpan[];
  unigrams: string[];
  bigrams: string[];
  charNgramBuckets: Map<number, number>;
  behavioral: BehavioralFeatureSpec[];
  termCounts: Map<string, number>;
}

const URL_REGEX = /\bhttps?:\/\/[^\s<>"'`)\]}]+|\b(?:bit\.ly|tinyurl\.com|cutt\.ly|rb\.gy|t\.me|wa\.me|goo\.gl|is\.gd|ow\.ly)\/[^\s<>"'`)\]}]+/gi;
const SHORTENER_HOST_REGEX = /(?:^|\.)(bit\.ly|tinyurl\.com|cutt\.ly|rb\.gy|t\.co|goo\.gl|is\.gd|ow\.ly|wa\.me|t\.me)$/i;
const SUSPICIOUS_TLD_OR_IP_REGEX = /(?:\.(?:xyz|top|click|info|online|site|icu|cc|tk|ml|ga|cf|live|club|shop|vip)\b|^\d{1,3}(?:\.\d{1,3}){3}$|xn--)/i;
const PHONE_REGEX = /(?:\+?\d{1,3}[\s-]?)?(?:\(?[6-9]\d{9}\)?|\b1800[\s-]?\d{3,4}[\s-]?\d{3,4}\b|\b\d{5}[\s-]?\d{5}\b)/g;
const UPI_REGEX = /\b[a-zA-Z0-9._-]{2,}@(?:okaxis|okicici|okhdfcbank|oksbi|ybl|ibl|axl|paytm|upi|apl|icici|sbi|hdfcbank)\b/gi;
const MONEY_REGEX = /(?:(?:rs\.?|inr|₹|\$|usd)\s*\d[\d,]*(?:\.\d{1,2})?|\b\d[\d,]*(?:\.\d{1,2})?\s*(?:rs\.?|inr|rupees|dollars)\b)/gi;
const BRAND_REGEX = /\b(sbi|yono|hdfc|icici|axis|kotak|pnb|bob|rbi|npci|paytm|phonepe|gpay|google\s*pay|amazon|flipkart|india\s*post|bluedart|dtdc|fedex|dhl|bescom|msedcl|tata\s*power|bses|uidai|aadhaar|income\s*tax|aicte|ugc|epfo|irctc|jio|airtel|vi|netflix|google|microsoft)\b/gi;
const APK_REGEX = /\b[\w.-]+\.apk\b|\bdownload\s+(?:the\s+)?apk\b|\binstall\s+apk\b/i;

const URGENCY_PATTERN =
  /\b(urgent|immediately|right\s*now|today\s*only|tonight|within\s+\d+\s*(?:hrs?|hours?|mins?|minutes?|days?)|last\s*chance|final\s*(?:notice|warning|reminder)|act\s*now|expire[sd]?\s*(?:today|soon|tonight)|avoid\s+(?:block|suspension|disconnection|debarment|penalty)|hurry)\b/gi;
const FEAR_PENALTY_PATTERN =
  /\b(suspend(?:ed)?|block(?:ed)?|frozen|deactivat(?:ed?|ion)|disconnect(?:ed|ion)?|terminat(?:ed?|ion)|debar(?:red|ment)?|legal\s+action|police|cyber\s*cell|court\s+notice|arrest|warrant|penalty|fine\s+(?:due|overdue)|hall\s+ticket\s+(?:on\s+)?hold|customs\s+hold|seized)\b/gi;
const CREDENTIAL_SOLICIT_PATTERN =
  /\b(share\s+(?:your\s+)?(?:otp|pin|cvv|password|mpin|upi\s*pin)|send\s+(?:your\s+)?(?:otp|pin|cvv|password)|enter\s+(?:your\s+)?(?:otp|pin|upi\s*pin|cvv|bank\s+details|card\s+details|netbanking)|update\s+(?:your\s+)?(?:pan\s*)?kyc|verify\s+(?:your\s+)?(?:kyc|pan|aadhaar|account|card|address)|click\s+(?:here|below|link)|re-?submit\s+address)\b/gi;
const DEFENSIVE_OTP_PATTERN =
  /\b(do\s+not\s+share|don['’]t\s+share|never\s+share|nobody\s+from\s+\w+\s+will\s+ask|valid\s+for\s+\d+\s*(?:min|minute|minutes|sec)|not\s+you\?\s*call|if\s+not\s+done\s+by\s+you|avl\.?\s*bal(?:ance)?|available\s+bal(?:ance)?|debited\s+(?:by|for|with)\s+(?:rs|inr|₹)|credited\s+(?:by|with)\s+(?:rs|inr|₹)|out\s+for\s+delivery|delivery\s+partner|share\s+(?:this\s+)?otp\s+(?:only\s+)?with\s+delivery)\b/gi;
const REWARD_FEE_PATTERN =
  /\b(congratulations|you\s+(?:have\s+)?won|lucky\s+draw|winner|free\s+(?:iphone|laptop|gift)|cashback|claim\s+(?:your\s+)?(?:prize|reward|scholarship|refund)|registration\s+fee|processing\s+fee|training\s+fee|kit\s+fee|security\s+deposit|refundable|guaranteed\s+(?:job|placement|income)|earn\s+(?:up\s+to\s+)?(?:rs\.?|inr|₹)?\s*\d[\d,]*(?:\s*-\s*\d[\d,]*)?\s*(?:per|\/|a)?\s*(?:day|daily|week|weekly|hour)|work\s+from\s+home|part[- ]time\s+(?:job|task))\b/gi;
const CONTACT_REDIRECT_PATTERN = /\b(?:wa\.me|t\.me|whatsapp|telegram)\b/gi;

function fnv1a32(str: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function uniqueMatches(text: string, regex: RegExp, limit = 8): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  const cloned = new RegExp(regex.source, regex.flags);
  let m: RegExpExecArray | null;
  while ((m = cloned.exec(text)) !== null) {
    const val = m[0].trim().replace(/[.,;:!?]+$/, '');
    if (val && !seen.has(val.toLowerCase())) {
      seen.add(val.toLowerCase());
      out.push(val);
    }
    if (out.length >= limit) break;
    if (m[0].length === 0) cloned.lastIndex += 1;
  }
  return out;
}

function countMatches(text: string, regex: RegExp): number {
  const cloned = new RegExp(regex.source, regex.flags);
  let count = 0;
  let m: RegExpExecArray | null;
  while ((m = cloned.exec(text)) !== null) {
    count += 1;
    if (m[0].length === 0) cloned.lastIndex += 1;
  }
  return count;
}

function normalizeUrlForHost(raw: string): URL | null {
  try {
    const candidate = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    return new URL(candidate);
  } catch {
    return null;
  }
}

export function detectSenderFromRawPaste(rawText: string): {
  detectedSender: string | null;
  cleanedBody: string;
} {
  const lines = rawText.split(/\r?\n/);
  if (lines.length >= 2) {
    const first = lines[0].trim();
    const headerLabelMatch = first.match(/^(?:from|sender)\s*[:\-]\s*(.+)$/i);
    if (headerLabelMatch) {
      const candidate = headerLabelMatch[1].trim();
      if (candidate.length >= 3 && candidate.length <= 40) {
        return {
          detectedSender: candidate,
          cleanedBody: lines.slice(1).join('\n').trim(),
        };
      }
    }
    const bareHeaderMatch = first.match(
      /^(?:[A-Z]{2}-[A-Z0-9]{3,11}(?:-[STPG])?|\+?\d[\d\s()-]{7,18})$/i,
    );
    if (bareHeaderMatch && lines.slice(1).join('\n').trim().length >= 10) {
      return {
        detectedSender: first,
        cleanedBody: lines.slice(1).join('\n').trim(),
      };
    }
  }
  return { detectedSender: null, cleanedBody: rawText };
}

export function extractEntities(message: string): MlExtractedEntities {
  const urls = uniqueMatches(message, URL_REGEX);
  const phoneNumbers = uniqueMatches(message, PHONE_REGEX).filter(
    (p) => p.replace(/\D/g, '').length >= 10,
  );
  const upiIds = uniqueMatches(message, UPI_REGEX);
  const amounts = uniqueMatches(message, MONEY_REGEX);
  const brands = uniqueMatches(message, BRAND_REGEX);
  const { detectedSender } = detectSenderFromRawPaste(message);

  return {
    urls,
    phoneNumbers,
    upiIds,
    amounts,
    brands,
    detectedSenderHint: detectedSender,
  };
}

function normalizeTokenText(raw: string): string {
  const lower = raw.toLowerCase();
  if (/^https?:\/\//i.test(raw) || /^(?:bit\.ly|tinyurl\.com|cutt\.ly|rb\.gy|wa\.me|t\.me)\//i.test(raw)) {
    const parsed = normalizeUrlForHost(raw);
    if (parsed && SHORTENER_HOST_REGEX.test(parsed.hostname)) {
      return '<SHORT_URL>';
    }
    if (parsed && SUSPICIOUS_TLD_OR_IP_REGEX.test(parsed.hostname)) {
      return '<SUSPICIOUS_URL>';
    }
    return '<URL>';
  }
  if (/^\S+\.apk$/i.test(raw)) return '<APK_FILE>';
  if (UPI_REGEX.test(raw)) {
    UPI_REGEX.lastIndex = 0;
    return '<UPI_ID>';
  }
  if (/^(?:rs\.?|inr|₹|\$)\d+/i.test(lower) || /^\d[\d,]*(?:\.\d{1,2})?$/.test(lower)) {
    if (lower.length === 4 || lower.length === 6) return '<CODE_NUM>';
    if (lower.length >= 10) return '<LONG_NUM>';
    return '<NUM>';
  }
  // Collapse simple leetspeak/punctuation evasion inside words (e.g., k.y.c -> kyc, ver1fy -> verify)
  const deobfuscated = lower
    .replace(/([a-z])\.([a-z])/g, '$1$2')
    .replace(/[^a-z0-9_<>-]/g, '');
  if (!deobfuscated) return '';
  // Normalize common leetspeak digits inside alpha tokens
  if (/[a-z]/.test(deobfuscated) && /\d/.test(deobfuscated) && !/^(?:24|48|72|12|10|5g|4g|3g|1930)$/.test(deobfuscated)) {
    return deobfuscated
      .replace(/0/g, 'o')
      .replace(/1/g, 'i')
      .replace(/3/g, 'e')
      .replace(/4/g, 'a')
      .replace(/5/g, 's')
      .replace(/@/g, 'a');
  }
  return deobfuscated;
}

export function tokenizeWithSpans(message: string): TokenWithSpan[] {
  const tokens: TokenWithSpan[] = [];
  // Match URLs, UPI IDs, currency+digits, or word-like spans
  const spanRegex =
    /https?:\/\/[^\s<>"'`)\]}]+|(?:bit\.ly|tinyurl\.com|cutt\.ly|rb\.gy|wa\.me|t\.me)\/[^\s<>"'`)\]}]+|[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+|(?:rs\.?|inr|₹|\$)\s*\d[\d,]*(?:\.\d{1,2})?|[a-zA-Z0-9][a-zA-Z0-9._'-]*[a-zA-Z0-9]|[a-zA-Z0-9]+/gi;

  let m: RegExpExecArray | null;
  while ((m = spanRegex.exec(message)) !== null) {
    const raw = m[0];
    const start = m.index;
    const end = start + raw.length;
    if (/^(?:rs\.?|inr|₹|\$)\s*\d/i.test(raw)) {
      tokens.push({ raw, normalized: '<MONEY>', start, end });
      continue;
    }
    const normalized = normalizeTokenText(raw);
    if (normalized) {
      tokens.push({ raw, normalized, start, end });
    }
  }
  return tokens;
}

function shannonEntropy(text: string): number {
  if (!text) return 0;
  const freq = new Map<string, number>();
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    freq.set(ch, (freq.get(ch) ?? 0) + 1);
  }
  let entropy = 0;
  for (const count of freq.values()) {
    const p = count / text.length;
    entropy -= p * Math.log2(p);
  }
  return entropy;
}

export function extractFeatureBundle(sender: string, message: string): ExtractedFeatureBundle {
  const entities = extractEntities(message);
  const tokens = tokenizeWithSpans(message);
  const unigrams = tokens.map((t) => t.normalized);
  const bigrams: string[] = [];
  for (let i = 0; i < unigrams.length - 1; i++) {
    bigrams.push(`${unigrams[i]}__${unigrams[i + 1]}`);
  }

  // Character n-grams (3..5) hashed into fixed bucket space to handle obfuscation/typos
  const charNgramBuckets = new Map<number, number>();
  const compactLower = message.toLowerCase().replace(/\s+/g, ' ').trim();
  const capped = compactLower.slice(0, 600);
  for (const n of [3, 4, 5]) {
    for (let i = 0; i <= capped.length - n; i++) {
      const gram = capped.slice(i, i + n);
      if (gram.trim().length < 2) continue;
      const h = fnv1a32(`${n}:${gram}`);
      const bucket = h % CHAR_HASH_BUCKETS;
      const sign = (h & 1) === 0 ? 1 : -1;
      charNgramBuckets.set(bucket, (charNgramBuckets.get(bucket) ?? 0) + sign);
    }
  }

  // Sender analysis indicators
  const trimmedSender = sender.trim();
  const compactSender = trimmedSender.replace(/[\s()-]/g, '');
  const senderIsPersonalMobile = /^(?:\+?91|0)?[6-9]\d{9}$/.test(compactSender) ? 1 : 0;
  const senderIsIntl = /^\+(?!91)\d{7,15}$/.test(compactSender) ? 1 : 0;
  const traiMatch = trimmedSender.toUpperCase().match(/^([A-Z]{2})-([A-Z0-9]{3,11})-(S|T|P|G)$/);
  const senderIsPromoHeader = traiMatch?.[3] === 'P' ? 1 : 0;
  const senderIsTransactionalOrGov =
    traiMatch?.[3] === 'T' || traiMatch?.[3] === 'G' || traiMatch?.[3] === 'S' ? 1 : 0;
  const senderBrandMismatch =
    (senderIsPersonalMobile || senderIsIntl || senderIsPromoHeader) && entities.brands.length > 0
      ? 1
      : 0;

  // URL signals
  let hasShortener = 0;
  let hasHttpOnly = 0;
  let hasSuspiciousHost = 0;
  for (const rawUrl of entities.urls) {
    if (/^http:\/\//i.test(rawUrl)) hasHttpOnly = 1;
    const parsed = normalizeUrlForHost(rawUrl);
    if (parsed) {
      if (SHORTENER_HOST_REGEX.test(parsed.hostname)) hasShortener = 1;
      if (SUSPICIOUS_TLD_OR_IP_REGEX.test(parsed.hostname)) hasSuspiciousHost = 1;
    }
  }

  const hasApk = APK_REGEX.test(message) ? 1 : 0;
  const urgencyCount = countMatches(message, URGENCY_PATTERN);
  const fearCount = countMatches(message, FEAR_PENALTY_PATTERN);
  const credCount = countMatches(message, CREDENTIAL_SOLICIT_PATTERN);
  const defensiveCount = countMatches(message, DEFENSIVE_OTP_PATTERN);
  const rewardFeeCount = countMatches(message, REWARD_FEE_PATTERN);
  const contactRedirectCount = countMatches(message, CONTACT_REDIRECT_PATTERN);

  const letters = message.replace(/[^A-Za-z]/g, '');
  const uppercaseCount = letters.replace(/[^A-Z]/g, '').length;
  const uppercaseRatio = letters.length >= 12 ? uppercaseCount / letters.length : 0;
  const exclamCount = (message.match(/!/g) ?? []).length;
  const digitCount = (message.match(/\d/g) ?? []).length;
  const digitDensity = message.length > 0 ? digitCount / message.length : 0;
  const entropyNorm = Math.min(1, shannonEntropy(message) / 5.2);

  // Check if message contains a bare 10-digit callback mobile number (excluding toll-free 1800)
  const hasCallbackMobile = entities.phoneNumbers.some((p) => !/^1800/.test(p.replace(/\D/g, '')))
    ? 1
    : 0;

  const behavioral: BehavioralFeatureSpec[] = [
    {
      key: 'feat:url_present',
      label: 'Contains clickable URL link',
      value: Math.min(1, entities.urls.length / 2),
      axis: 'Obfuscation',
    },
    {
      key: 'feat:short_url',
      label: 'Uses URL shortener (hides destination)',
      value: hasShortener,
      axis: 'Obfuscation',
    },
    {
      key: 'feat:http_only',
      label: 'Uses unencrypted HTTP link',
      value: hasHttpOnly,
      axis: 'Obfuscation',
    },
    {
      key: 'feat:suspicious_host',
      label: 'Suspicious domain TLD, raw IP, or Punycode',
      value: hasSuspiciousHost,
      axis: 'Obfuscation',
    },
    {
      key: 'feat:apk_download',
      label: 'Mentions APK app download/install',
      value: hasApk,
      axis: 'Obfuscation',
    },
    {
      key: 'feat:urgency',
      label: 'Time-pressure / urgency language',
      value: Math.min(1, urgencyCount / 2),
      axis: 'Urgency',
    },
    {
      key: 'feat:fear_penalty',
      label: 'Account block, disconnection, or legal threat',
      value: Math.min(1, fearCount / 2),
      axis: 'Fear / Penalty',
    },
    {
      key: 'feat:cred_solicit',
      label: 'Prompts to verify KYC, click link, or share credentials',
      value: Math.min(1, credCount / 2),
      axis: 'Authority',
    },
    {
      key: 'feat:defensive_notice',
      label: 'Legitimate security notice / banking balance alert pattern',
      value: Math.min(1, defensiveCount / 2),
      axis: null,
    },
    {
      key: 'feat:reward_or_fee',
      label: 'Lottery/cashback lure or upfront fee demand',
      value: Math.min(1, rewardFeeCount / 2),
      axis: 'Financial / Greed',
    },
    {
      key: 'feat:money_present',
      label: 'Contains monetary amount',
      value: entities.amounts.length > 0 ? 1 : 0,
      axis: 'Financial / Greed',
    },
    {
      key: 'feat:contact_redirect',
      label: 'Redirects to WhatsApp / Telegram',
      value: Math.min(1, contactRedirectCount),
      axis: 'Obfuscation',
    },
    {
      key: 'feat:callback_mobile',
      label: 'Includes personal 10-digit callback number',
      value: hasCallbackMobile,
      axis: 'Authority',
    },
    {
      key: 'feat:sender_personal',
      label: 'Sent from personal 10-digit or international number',
      value: senderIsPersonalMobile || senderIsIntl ? 1 : 0,
      axis: 'Authority',
    },
    {
      key: 'feat:sender_promo',
      label: 'Sent from promotional (-P) TRAI header',
      value: senderIsPromoHeader,
      axis: 'Authority',
    },
    {
      key: 'feat:sender_trai_verified',
      label: 'Sent from registered TRAI -T/-S/-G entity header',
      value: senderIsTransactionalOrGov && !senderBrandMismatch ? 1 : 0,
      axis: null,
    },
    {
      key: 'feat:sender_brand_mismatch',
      label: 'Personal/promo sender claiming bank, utility, or campus authority',
      value: senderBrandMismatch,
      axis: 'Authority',
    },
    {
      key: 'feat:caps_and_exclaim',
      label: 'High uppercase ratio or exclamation burst',
      value: Math.min(1, (uppercaseRatio > 0.45 ? 0.6 : 0) + Math.min(0.4, exclamCount * 0.15)),
      axis: 'Urgency',
    },
    {
      key: 'feat:digit_entropy',
      label: 'Digit density & character entropy',
      value: Number(((digitDensity * 0.5 + entropyNorm * 0.5) * 0.7).toFixed(4)),
      axis: null,
    },
  ];

  const termCounts = new Map<string, number>();
  for (const u of unigrams) {
    termCounts.set(`w:${u}`, (termCounts.get(`w:${u}`) ?? 0) + 1);
  }
  for (const b of bigrams) {
    termCounts.set(`b:${b}`, (termCounts.get(`b:${b}`) ?? 0) + 1);
  }

  return {
    entities,
    tokens,
    unigrams,
    bigrams,
    charNgramBuckets,
    behavioral,
    termCounts,
  };
}

export function formatTermLabel(featureKey: string): string {
  if (featureKey.startsWith('w:')) {
    return `"${featureKey.slice(2)}"`;
  }
  if (featureKey.startsWith('b:')) {
    return `"${featureKey.slice(2).replace('__', ' ')}"`;
  }
  return featureKey;
}
