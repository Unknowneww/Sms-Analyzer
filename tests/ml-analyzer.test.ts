import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { TRAINED_SMS_MODEL } from '../shared/ml/trainedModel.ts';
import { analyzeSmsWithMl } from '../shared/ml/inference.ts';
import { detectSenderFromRawPaste } from '../shared/ml/features.ts';
import { runHybridAnalysisPipeline } from '../server/lib/analyzePipeline.ts';
import { buildOfflineMlAnalysisResponse } from '../src/lib/mlClient.ts';

describe('CampusShield-SmishNet ML SMS Analyzer', () => {
  it('bundles a trained model with strong 5-fold cross-validation metrics', () => {
    assert.ok(TRAINED_SMS_MODEL.vocab.length >= 200);
    assert.ok(TRAINED_SMS_MODEL.evaluationMetrics.corpusSize >= 100);
    assert.ok(TRAINED_SMS_MODEL.evaluationMetrics.cvAccuracy >= 0.9);
    assert.ok(TRAINED_SMS_MODEL.evaluationMetrics.cvF1 >= 0.9);
    assert.equal(TRAINED_SMS_MODEL.intentClassifier.classes.length, 8);
  });

  it('detects unseen real-life smishing messages across categories without relying on hardcoded API keys', () => {
    const unseenScams = [
      {
        label: 'Unseen electricity disconnection SMS',
        sender: '+91 9811009988',
        message:
          'Dear power consumer, your home electricity connection will be cut tonight at 9.30 PM because your last month bill was not updated in system. Contact electricity officer 9811009988 immediately.',
      },
      {
        label: 'Unseen courier customs hold SMS',
        sender: '+91 9123450987',
        message:
          'BlueDart Courier: Parcel held at warehouse due to incomplete address. Re-submit address & pay Rs 35 redelivery fee within 12 hrs at http://parcel-upd.xyz/track',
      },
      {
        label: 'Unseen obfuscated KYC leetspeak SMS',
        sender: '+91 9988776655',
        message:
          'URGENT k.y.c notice: Your HDFC netbanking will be suspended today. Ver1fy PAN details now at bit.ly/hdfc-upd8',
      },
    ];

    for (const tc of unseenScams) {
      const ml = analyzeSmsWithMl(tc.sender, tc.message);
      assert.ok(
        ml.scamPercentage >= 65,
        `Expected >= 65% scam prob for "${tc.label}", got ${ml.scamPercentage}%`,
      );
      assert.ok(ml.topRiskDrivers.length >= 1);
      assert.ok(ml.predictedIntent !== 'Legitimate OTP & Banking Alert');
    }
  });

  it('avoids false positives on unseen legitimate real-life OTPs, bank debit alerts, and casual texts', () => {
    const unseenSafe = [
      {
        label: 'Legitimate banking OTP',
        sender: 'AX-HDFCBK-T',
        message:
          '592014 is your OTP for online purchase of Rs 780.00 at Zomato. Do not share this OTP with anyone. Valid for 10 mins.',
      },
      {
        label: 'Legitimate UPI debit alert',
        sender: 'VM-SBIUPI-T',
        message:
          'Dear UPI user A/c XX7120 debited by Rs 340.00 on 10-Dec-26 trf to METRO RAIL. Avl Bal Rs 9,412.20. If not you? call 1800111109.',
      },
      {
        label: 'Casual student SMS',
        sender: '+91 9845001122',
        message:
          'Hey, did you reach hostel? Bringing the algorithms notes and charger in 15 mins.',
      },
    ];

    for (const tc of unseenSafe) {
      const ml = analyzeSmsWithMl(tc.sender, tc.message);
      assert.ok(
        ml.scamPercentage < 35,
        `Expected < 35% scam prob for "${tc.label}", got ${ml.scamPercentage}%`,
      );
    }
  });

  it('produces exact character-offset token spans and extracts real-life entities cleanly', () => {
    const msg =
      'URGENT: Pay Rs 499 fee to fakehr@okaxis or tap http://bit.ly/job99 and WhatsApp +91 9820411920';
    const ml = analyzeSmsWithMl('+91 9820411920', msg);

    for (const span of ml.tokenSpans) {
      assert.equal(msg.slice(span.start, span.end), span.text);
    }

    assert.ok(ml.entities.urls.includes('http://bit.ly/job99'));
    assert.ok(ml.entities.upiIds.includes('fakehr@okaxis'));
    assert.ok(ml.entities.amounts.length >= 1);
    assert.ok(ml.entities.phoneNumbers.length >= 1);
  });

  it('extracts sender header from multi-line raw pasted SMS and completes pipeline with zero Gemini key', async () => {
    const rawPaste = 'From: +91 9876501234\nYour electricity will be disconnected tonight at 9.30 PM. Call 9876501234.';
    const parsed = detectSenderFromRawPaste(rawPaste);
    assert.equal(parsed.detectedSender, '+91 9876501234');
    assert.ok(parsed.cleanedBody.startsWith('Your electricity'));

    const prevKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    try {
      const pipelineResult = await runHybridAnalysisPipeline({
        sender: parsed.detectedSender ?? '',
        message: parsed.cleanedBody,
        verifyUrls: false,
      });
      assert.equal(pipelineResult.source, 'live_hybrid');
      assert.ok(pipelineResult.mlAnalysis);
      assert.equal(pipelineResult.riskLevel, 'High Risk');

      const offlineResult = buildOfflineMlAnalysisResponse(
        parsed.detectedSender ?? '',
        parsed.cleanedBody,
      );
      assert.equal(offlineResult.source, 'ml_offline');
      assert.equal(offlineResult.riskLevel, 'High Risk');
    } finally {
      if (prevKey !== undefined) process.env.GEMINI_API_KEY = prevKey;
    }
  });
});
