'use client';
import { useState } from 'react';

const API = ''; // 상대 경로 — 로컬·Vercel 모두 동일하게 동작

export type Step = 'idle' | 'fetching' | 'analyzing' | 'saving' | 'done' | 'error';

export interface AnalysisResult {
  videoId: string;
  videoTitle: string;
  channel: string;
  thumbnailUrl: string;
  notionPageUrl: string;
  transcriptSource: 'youtube' | 'whisper';
  analysis: {
    executiveSummary: string;
    chapters: Array<{ title: string; startTime: number; endTime: number; summary: string; keywords: string[] }>;
    keywords: string[];
    actionItems: string[];
  };
}

export interface AnalyzeOptions {
  youtubeUrl: string;
  outputLang: 'ko' | 'en';
}

export function useAnalyze() {
  const [step, setStep] = useState<Step>('idle');
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const analyze = async (opts: AnalyzeOptions) => {
    setStep('fetching');
    setError(null);
    setResult(null);

    try {
      await delay(400);
      setStep('analyzing');

      const res = await fetch(`${API}/api/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(opts),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error ?? '분석 중 오류가 발생했습니다.');
      }

      setStep('saving');
      await delay(300);
      setStep('done');
      setResult(data as AnalysisResult);
    } catch (err) {
      setStep('error');
      setError(err instanceof Error ? err.message : '알 수 없는 오류가 발생했습니다.');
    }
  };

  const reset = () => {
    setStep('idle');
    setResult(null);
    setError(null);
  };

  return { step, result, error, analyze, reset };
}

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));
