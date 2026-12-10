import { SMS_INTENT_CATEGORIES, type SmsIntentCategory } from '../types.ts';
import { SMS_TRAINING_CORPUS, type SmsTrainingExample } from './corpus.ts';
import {
  CHAR_HASH_BUCKETS,
  extractFeatureBundle,
  type ExtractedFeatureBundle,
} from './features.ts';

export interface TrainedSmsModelArtifact {
  modelName: string;
  modelVersion: string;
  trainedAt: string;
  charHashBuckets: number;
  vocab: string[];
  idf: number[];
  behavioralKeys: string[];
  behavioralLabels: Record<string, string>;
  binaryClassifier: {
    bias: number;
    vocabWeights: number[];
    charWeights: number[];
    behavioralWeights: number[];
  };
  intentClassifier: {
    classes: SmsIntentCategory[];
    biases: number[];
    vocabWeights: number[][];
    charWeights: number[][];
    behavioralWeights: number[][];
  };
  evaluationMetrics: {
    corpusSize: number;
    scamCount: number;
    legitCount: number;
    cvFolds: number;
    cvAccuracy: number;
    cvPrecision: number;
    cvRecall: number;
    cvF1: number;
    intentCvAccuracy: number;
  };
}

export interface VectorizedSample {
  vocabIndices: number[];
  vocabValues: number[];
  charIndices: number[];
  charValues: number[];
  behavioralValues: number[];
}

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

export function vectorizeBundle(
  bundle: ExtractedFeatureBundle,
  vocabIndexMap: Map<string, number>,
  idf: number[],
  behavioralKeys: string[],
): VectorizedSample {
  const rawIndices: number[] = [];
  const rawValues: number[] = [];
  let normSq = 0;

  for (const [term, tf] of bundle.termCounts.entries()) {
    const idx = vocabIndexMap.get(term);
    if (idx === undefined) continue;
    const weight = (1 + Math.log(tf)) * idf[idx];
    rawIndices.push(idx);
    rawValues.push(weight);
    normSq += weight * weight;
  }

  const vocabNorm = Math.sqrt(normSq) || 1;
  const vocabValues = rawValues.map((v) => v / vocabNorm);

  const charIndices: number[] = [];
  const charRaw: number[] = [];
  let charSq = 0;
  for (const [bucket, val] of bundle.charNgramBuckets.entries()) {
    if (val === 0) continue;
    charIndices.push(bucket);
    charRaw.push(val);
    charSq += val * val;
  }
  const charNorm = Math.sqrt(charSq) || 1;
  const charValues = charRaw.map((v) => (v / charNorm) * 0.55);

  const behMap = new Map(bundle.behavioral.map((b) => [b.key, b.value]));
  const behavioralValues = behavioralKeys.map((k) => behMap.get(k) ?? 0);

  return {
    vocabIndices: rawIndices,
    vocabValues,
    charIndices,
    charValues,
    behavioralValues,
  };
}

function buildVocabAndIdf(
  bundles: ExtractedFeatureBundle[],
  minDocFreq = 2,
): { vocab: string[]; idf: number[]; vocabMap: Map<string, number> } {
  const dfMap = new Map<string, number>();
  for (const b of bundles) {
    for (const term of b.termCounts.keys()) {
      dfMap.set(term, (dfMap.get(term) ?? 0) + 1);
    }
  }

  const vocab: string[] = [];
  for (const [term, df] of dfMap.entries()) {
    if (df >= minDocFreq) {
      vocab.push(term);
    }
  }
  vocab.sort();

  const n = bundles.length;
  const vocabMap = new Map<string, number>();
  const idf = vocab.map((term, idx) => {
    vocabMap.set(term, idx);
    const df = dfMap.get(term) ?? 1;
    return Math.log((n + 1) / (df + 1)) + 1;
  });

  return { vocab, idf, vocabMap };
}

function fitBinaryLogisticRegression(
  samples: VectorizedSample[],
  labels: Array<0 | 1>,
  vocabSize: number,
  behSize: number,
  epochs = 320,
  learningRate = 0.45,
  l2Lambda = 0.001,
) {
  let bias = 0;
  const vocabWeights = new Array<number>(vocabSize).fill(0);
  const charWeights = new Array<number>(CHAR_HASH_BUCKETS).fill(0);
  const behavioralWeights = new Array<number>(behSize).fill(0);
  const n = samples.length || 1;

  for (let epoch = 0; epoch < epochs; epoch++) {
    const lr = learningRate / (1 + epoch * 0.008);
    let gradBias = 0;
    const gradVocab = new Array<number>(vocabSize).fill(0);
    const gradChar = new Array<number>(CHAR_HASH_BUCKETS).fill(0);
    const gradBeh = new Array<number>(behSize).fill(0);

    for (let i = 0; i < samples.length; i++) {
      const s = samples[i];
      let z = bias;
      for (let j = 0; j < s.vocabIndices.length; j++) {
        z += vocabWeights[s.vocabIndices[j]] * s.vocabValues[j];
      }
      for (let j = 0; j < s.charIndices.length; j++) {
        z += charWeights[s.charIndices[j]] * s.charValues[j];
      }
      for (let j = 0; j < behSize; j++) {
        z += behavioralWeights[j] * s.behavioralValues[j];
      }

      const err = sigmoid(z) - labels[i];
      gradBias += err;
      for (let j = 0; j < s.vocabIndices.length; j++) {
        gradVocab[s.vocabIndices[j]] += err * s.vocabValues[j];
      }
      for (let j = 0; j < s.charIndices.length; j++) {
        gradChar[s.charIndices[j]] += err * s.charValues[j];
      }
      for (let j = 0; j < behSize; j++) {
        gradBeh[j] += err * s.behavioralValues[j];
      }
    }

    bias -= lr * (gradBias / n);
    for (let j = 0; j < vocabSize; j++) {
      vocabWeights[j] -= lr * (gradVocab[j] / n + l2Lambda * vocabWeights[j]);
    }
    for (let j = 0; j < CHAR_HASH_BUCKETS; j++) {
      charWeights[j] -= lr * (gradChar[j] / n + l2Lambda * charWeights[j]);
    }
    for (let j = 0; j < behSize; j++) {
      behavioralWeights[j] -= lr * (gradBeh[j] / n + l2Lambda * 0.5 * behavioralWeights[j]);
    }
  }

  return { bias, vocabWeights, charWeights, behavioralWeights };
}

function predictBinaryScore(
  s: VectorizedSample,
  model: {
    bias: number;
    vocabWeights: number[];
    charWeights: number[];
    behavioralWeights: number[];
  },
): number {
  let z = model.bias;
  for (let j = 0; j < s.vocabIndices.length; j++) {
    z += model.vocabWeights[s.vocabIndices[j]] * s.vocabValues[j];
  }
  for (let j = 0; j < s.charIndices.length; j++) {
    z += model.charWeights[s.charIndices[j]] * s.charValues[j];
  }
  for (let j = 0; j < s.behavioralValues.length; j++) {
    z += model.behavioralWeights[j] * s.behavioralValues[j];
  }
  return sigmoid(z);
}

function fitSoftmaxIntentClassifier(
  samples: VectorizedSample[],
  intentIndices: number[],
  numClasses: number,
  vocabSize: number,
  behSize: number,
  epochs = 180,
  learningRate = 0.04,
  l2Lambda = 0.0005,
) {
  const biases = new Array<number>(numClasses).fill(0);
  const vocabWeights = Array.from({ length: numClasses }, () => new Array<number>(vocabSize).fill(0));
  const charWeights = Array.from(
    { length: numClasses },
    () => new Array<number>(CHAR_HASH_BUCKETS).fill(0),
  );
  const behavioralWeights = Array.from({ length: numClasses }, () => new Array<number>(behSize).fill(0));

  // Adam state for fast, stable convergence on sparse TF-IDF multi-class NLP features
  const mBias = new Array<number>(numClasses).fill(0);
  const vBias = new Array<number>(numClasses).fill(0);
  const mVocab = Array.from({ length: numClasses }, () => new Array<number>(vocabSize).fill(0));
  const vVocab = Array.from({ length: numClasses }, () => new Array<number>(vocabSize).fill(0));
  const mChar = Array.from({ length: numClasses }, () => new Array<number>(CHAR_HASH_BUCKETS).fill(0));
  const vChar = Array.from({ length: numClasses }, () => new Array<number>(CHAR_HASH_BUCKETS).fill(0));
  const mBeh = Array.from({ length: numClasses }, () => new Array<number>(behSize).fill(0));
  const vBeh = Array.from({ length: numClasses }, () => new Array<number>(behSize).fill(0));

  const beta1 = 0.9;
  const beta2 = 0.999;
  const eps = 1e-8;
  const n = samples.length || 1;

  for (let epoch = 1; epoch <= epochs; epoch++) {
    const gradBiases = new Array<number>(numClasses).fill(0);
    const gradVocab = Array.from({ length: numClasses }, () => new Array<number>(vocabSize).fill(0));
    const gradChar = Array.from(
      { length: numClasses },
      () => new Array<number>(CHAR_HASH_BUCKETS).fill(0),
    );
    const gradBeh = Array.from({ length: numClasses }, () => new Array<number>(behSize).fill(0));

    for (let i = 0; i < samples.length; i++) {
      const s = samples[i];
      const logits = new Array<number>(numClasses).fill(0);
      for (let c = 0; c < numClasses; c++) {
        let z = biases[c];
        for (let j = 0; j < s.vocabIndices.length; j++) {
          z += vocabWeights[c][s.vocabIndices[j]] * s.vocabValues[j];
        }
        for (let j = 0; j < s.charIndices.length; j++) {
          z += charWeights[c][s.charIndices[j]] * s.charValues[j] * 0.15;
        }
        for (let j = 0; j < behSize; j++) {
          z += behavioralWeights[c][j] * s.behavioralValues[j];
        }
        logits[c] = z;
      }

      const probs = softmax(logits);
      const targetClass = intentIndices[i];
      for (let c = 0; c < numClasses; c++) {
        const err = probs[c] - (c === targetClass ? 1 : 0);
        gradBiases[c] += err;
        for (let j = 0; j < s.vocabIndices.length; j++) {
          gradVocab[c][s.vocabIndices[j]] += err * s.vocabValues[j];
        }
        for (let j = 0; j < s.charIndices.length; j++) {
          gradChar[c][s.charIndices[j]] += err * s.charValues[j] * 0.15;
        }
        for (let j = 0; j < behSize; j++) {
          gradBeh[c][j] += err * s.behavioralValues[j];
        }
      }
    }

    const bc1 = 1 - Math.pow(beta1, epoch);
    const bc2 = 1 - Math.pow(beta2, epoch);

    for (let c = 0; c < numClasses; c++) {
      const gb = gradBiases[c] / n;
      mBias[c] = beta1 * mBias[c] + (1 - beta1) * gb;
      vBias[c] = beta2 * vBias[c] + (1 - beta2) * gb * gb;
      biases[c] -= learningRate * ((mBias[c] / bc1) / (Math.sqrt(vBias[c] / bc2) + eps));

      for (let j = 0; j < vocabSize; j++) {
        const g = gradVocab[c][j] / n + l2Lambda * vocabWeights[c][j];
        mVocab[c][j] = beta1 * mVocab[c][j] + (1 - beta1) * g;
        vVocab[c][j] = beta2 * vVocab[c][j] + (1 - beta2) * g * g;
        vocabWeights[c][j] -= learningRate * ((mVocab[c][j] / bc1) / (Math.sqrt(vVocab[c][j] / bc2) + eps));
      }
      for (let j = 0; j < CHAR_HASH_BUCKETS; j++) {
        const g = gradChar[c][j] / n + l2Lambda * 2 * charWeights[c][j];
        mChar[c][j] = beta1 * mChar[c][j] + (1 - beta1) * g;
        vChar[c][j] = beta2 * vChar[c][j] + (1 - beta2) * g * g;
        charWeights[c][j] -= learningRate * ((mChar[c][j] / bc1) / (Math.sqrt(vChar[c][j] / bc2) + eps));
      }
      for (let j = 0; j < behSize; j++) {
        const g = gradBeh[c][j] / n + l2Lambda * 0.5 * behavioralWeights[c][j];
        mBeh[c][j] = beta1 * mBeh[c][j] + (1 - beta1) * g;
        vBeh[c][j] = beta2 * vBeh[c][j] + (1 - beta2) * g * g;
        behavioralWeights[c][j] -= learningRate * ((mBeh[c][j] / bc1) / (Math.sqrt(vBeh[c][j] / bc2) + eps));
      }
    }
  }

  return { biases, vocabWeights, charWeights, behavioralWeights };
}

function predictIntentClass(
  s: VectorizedSample,
  numClasses: number,
  model: {
    biases: number[];
    vocabWeights: number[][];
    charWeights: number[][];
    behavioralWeights: number[][];
  },
): number {
  const logits = new Array<number>(numClasses).fill(0);
  for (let c = 0; c < numClasses; c++) {
    let z = model.biases[c];
    for (let j = 0; j < s.vocabIndices.length; j++) {
      z += model.vocabWeights[c][s.vocabIndices[j]] * s.vocabValues[j];
    }
    for (let j = 0; j < s.charIndices.length; j++) {
      z += model.charWeights[c][s.charIndices[j]] * s.charValues[j] * 0.15;
    }
    for (let j = 0; j < s.behavioralValues.length; j++) {
      z += model.behavioralWeights[c][j] * s.behavioralValues[j];
    }
    logits[c] = z;
  }
  let best = 0;
  for (let c = 1; c < numClasses; c++) {
    if (logits[c] > logits[best]) best = c;
  }
  return best;
}

export function trainSmsMlModels(
  corpus: SmsTrainingExample[] = SMS_TRAINING_CORPUS,
): TrainedSmsModelArtifact {
  const classes = [...SMS_INTENT_CATEGORIES];
  const classIndexMap = new Map(classes.map((c, idx) => [c, idx]));

  const allBundles = corpus.map((item) => extractFeatureBundle(item.sender, item.message));
  const behavioralKeys = allBundles[0].behavioral.map((b) => b.key);
  const behavioralLabels: Record<string, string> = {};
  for (const b of allBundles[0].behavioral) {
    behavioralLabels[b.key] = b.label;
  }

  // 5-Fold Stratified Evaluation (strictly refitting TF-IDF vocab inside each fold to prevent leakage)
  const folds = 5;
  const byIntent = new Map<SmsIntentCategory, number[]>();
  corpus.forEach((ex, i) => {
    const arr = byIntent.get(ex.intent) ?? [];
    arr.push(i);
    byIntent.set(ex.intent, arr);
  });

  const foldAssignments = new Array<number>(corpus.length).fill(0);
  for (const indices of byIntent.values()) {
    indices.forEach((idx, pos) => {
      foldAssignments[idx] = pos % folds;
    });
  }

  let tp = 0;
  let fp = 0;
  let fn = 0;
  let tn = 0;
  let intentCorrect = 0;

  for (let f = 0; f < folds; f++) {
    const trainIndices: number[] = [];
    const valIndices: number[] = [];
    for (let i = 0; i < corpus.length; i++) {
      if (foldAssignments[i] === f) valIndices.push(i);
      else trainIndices.push(i);
    }

    const trainBundles = trainIndices.map((i) => allBundles[i]);
    const foldVocab = buildVocabAndIdf(trainBundles, 2);

    const trainVecs = trainBundles.map((b) =>
      vectorizeBundle(b, foldVocab.vocabMap, foldVocab.idf, behavioralKeys),
    );
    const trainLabels = trainIndices.map((i) => corpus[i].isScam);
    const trainIntents = trainIndices.map((i) => classIndexMap.get(corpus[i].intent) ?? 0);

    const foldBinary = fitBinaryLogisticRegression(
      trainVecs,
      trainLabels,
      foldVocab.vocab.length,
      behavioralKeys.length,
    );
    const foldIntent = fitSoftmaxIntentClassifier(
      trainVecs,
      trainIntents,
      classes.length,
      foldVocab.vocab.length,
      behavioralKeys.length,
    );

    for (const vi of valIndices) {
      const vec = vectorizeBundle(
        allBundles[vi],
        foldVocab.vocabMap,
        foldVocab.idf,
        behavioralKeys,
      );
      const prob = predictBinaryScore(vec, foldBinary);
      const pred = prob >= 0.5 ? 1 : 0;
      const actual = corpus[vi].isScam;
      if (pred === 1 && actual === 1) tp++;
      else if (pred === 1 && actual === 0) fp++;
      else if (pred === 0 && actual === 1) fn++;
      else tn++;

      const predIntent = predictIntentClass(vec, classes.length, foldIntent);
      if (predIntent === (classIndexMap.get(corpus[vi].intent) ?? 0)) {
        intentCorrect++;
      }
    }
  }

  const cvAccuracy = Number(((tp + tn) / corpus.length).toFixed(4));
  const cvPrecision = Number((tp / Math.max(1, tp + fp)).toFixed(4));
  const cvRecall = Number((tp / Math.max(1, tp + fn)).toFixed(4));
  const cvF1 = Number(
    ((2 * cvPrecision * cvRecall) / Math.max(1e-9, cvPrecision + cvRecall)).toFixed(4),
  );
  const intentCvAccuracy = Number((intentCorrect / corpus.length).toFixed(4));

  // Train final production model on full corpus
  const fullVocab = buildVocabAndIdf(allBundles, 2);
  const fullVecs = allBundles.map((b) =>
    vectorizeBundle(b, fullVocab.vocabMap, fullVocab.idf, behavioralKeys),
  );
  const fullLabels = corpus.map((c) => c.isScam);
  const fullIntents = corpus.map((c) => classIndexMap.get(c.intent) ?? 0);

  const binaryClassifier = fitBinaryLogisticRegression(
    fullVecs,
    fullLabels,
    fullVocab.vocab.length,
    behavioralKeys.length,
  );
  const intentClassifier = fitSoftmaxIntentClassifier(
    fullVecs,
    fullIntents,
    classes.length,
    fullVocab.vocab.length,
    behavioralKeys.length,
  );

  // Round weights cleanly for compact serialized artifact
  const roundArr = (arr: number[]) => arr.map((v) => Number(v.toFixed(5)));
  const roundMat = (mat: number[][]) => mat.map((row) => roundArr(row));

  return {
    modelName: 'CampusShield-SmishNet (TF-IDF + CharNGram + Behavioral LogReg/Softmax)',
    modelVersion: '2.0.0',
    trainedAt: new Date().toISOString(),
    charHashBuckets: CHAR_HASH_BUCKETS,
    vocab: fullVocab.vocab,
    idf: roundArr(fullVocab.idf),
    behavioralKeys,
    behavioralLabels,
    binaryClassifier: {
      bias: Number(binaryClassifier.bias.toFixed(5)),
      vocabWeights: roundArr(binaryClassifier.vocabWeights),
      charWeights: roundArr(binaryClassifier.charWeights),
      behavioralWeights: roundArr(binaryClassifier.behavioralWeights),
    },
    intentClassifier: {
      classes,
      biases: roundArr(intentClassifier.biases),
      vocabWeights: roundMat(intentClassifier.vocabWeights),
      charWeights: roundMat(intentClassifier.charWeights),
      behavioralWeights: roundMat(intentClassifier.behavioralWeights),
    },
    evaluationMetrics: {
      corpusSize: corpus.length,
      scamCount: corpus.filter((c) => c.isScam === 1).length,
      legitCount: corpus.filter((c) => c.isScam === 0).length,
      cvFolds: folds,
      cvAccuracy,
      cvPrecision,
      cvRecall,
      cvF1,
      intentCvAccuracy,
    },
  };
}
