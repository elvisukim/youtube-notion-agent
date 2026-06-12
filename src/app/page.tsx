'use client';
import { motion, AnimatePresence } from 'framer-motion';
import URLInput from '@/components/URLInput/URLInput';
import ProgressIndicator from '@/components/ProgressIndicator/ProgressIndicator';
import ResultPreview from '@/components/ResultPreview/ResultPreview';
import { useAnalyze } from '@/hooks/useAnalyze';

const FEATURES = [
  { icon: '⚡️', title: '빠른 분석', desc: '60분 영상을 90초 안에 처리' },
  { icon: '🧠', title: 'AI 요약',   desc: '핵심 요약 · 키워드 · 액션 아이템 자동 추출' },
  { icon: '📝', title: 'Notion 저장', desc: '구조화된 페이지로 자동 저장' },
];

export default function HomePage() {
  const { step, result, error, analyze, reset } = useAnalyze();
  const isProcessing = ['fetching', 'analyzing', 'saving'].includes(step);

  return (
    <div className="min-h-screen bg-white">
      {/* 네비게이션 바 */}
      <nav className="border-b border-apple-border">
        <div className="max-w-4xl mx-auto px-6 h-14 flex items-center justify-between">
          <span className="text-apple-dark font-semibold text-sm tracking-tight">YouTube → Notion</span>
          <span className="text-xs text-apple-gray px-3 py-1 bg-apple-light-gray rounded-full">Beta</span>
        </div>
      </nav>

      <main className="max-w-2xl mx-auto px-6">
        {/* 히어로 섹션 */}
        <AnimatePresence mode="wait">
          {(step === 'idle' || step === 'error') && (
            <motion.div
              key="hero"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.5 }}
            >
              <div className="pt-20 pb-12 text-center">
                <h1 className="text-5xl font-bold text-apple-dark tracking-tight mb-4">
                  유튜브 영상을<br />
                  <span className="text-apple-blue">지식으로.</span>
                </h1>
                <p className="text-apple-gray text-xl leading-relaxed max-w-lg mx-auto">
                  링크 하나로 영상의 핵심 인사이트를 추출하고<br />Notion에 자동으로 저장합니다.
                </p>
              </div>

              {/* 입력 카드 */}
              <div className="apple-card mb-4">
                <URLInput onAnalyze={analyze} disabled={false} />
              </div>

              {error && (
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-4 px-5 py-4 rounded-apple-sm bg-red-50 border border-red-200 text-red-600 text-sm"
                >
                  {error}
                </motion.div>
              )}

              {/* 특징 3개 */}
              <div className="grid grid-cols-3 gap-3 mt-8 pb-20">
                {FEATURES.map((f) => (
                  <div key={f.title} className="bg-apple-light-gray rounded-apple-sm p-5 text-center">
                    <div className="text-2xl mb-2">{f.icon}</div>
                    <p className="font-semibold text-apple-dark text-sm mb-1">{f.title}</p>
                    <p className="text-apple-gray text-xs leading-relaxed">{f.desc}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {isProcessing && (
            <motion.div
              key="progress"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="pt-32 pb-20"
            >
              <div className="apple-card">
                <h2 className="text-xl font-semibold text-apple-dark text-center mb-8">분석 중...</h2>
                <ProgressIndicator step={step} />
              </div>
            </motion.div>
          )}

          {step === 'done' && result && (
            <motion.div
              key="result"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="pt-12 pb-20"
            >
              <ResultPreview result={result} onReset={reset} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
