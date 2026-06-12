'use client';
import { motion } from 'framer-motion';
import { Step } from '@/hooks/useAnalyze';
import clsx from 'clsx';

const STEPS: { key: Step; label: string; desc: string }[] = [
  { key: 'fetching',  label: '자막 추출',   desc: '영상 자막을 가져오는 중' },
  { key: 'analyzing', label: 'AI 분석',     desc: 'AI가 핵심 내용을 분석 중' },
  { key: 'saving',    label: 'Notion 저장', desc: 'Notion 페이지를 생성 중' },
  { key: 'done',      label: '완료',         desc: '저장이 완료되었습니다' },
];
const ORDER: Step[] = ['fetching', 'analyzing', 'saving', 'done'];

export default function ProgressIndicator({ step }: { step: Step }) {
  const currentIdx = ORDER.indexOf(step);
  const currentStep = STEPS.find((s) => s.key === step);

  return (
    <div className="w-full flex flex-col items-center gap-10 py-4">
      {/* 스텝 표시 */}
      <div className="w-full flex items-center justify-between relative max-w-sm mx-auto">
        {/* 배경 선 */}
        <div className="absolute top-4 left-4 right-4 h-px bg-apple-border" />
        {/* 진행 선 */}
        <motion.div
          className="absolute top-4 left-4 h-px bg-apple-blue origin-left"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: Math.max(0, currentIdx) / (STEPS.length - 1) }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          style={{ width: 'calc(100% - 32px)' }}
        />

        {STEPS.map((s, i) => {
          const done   = currentIdx > i;
          const active = currentIdx === i;
          return (
            <div key={s.key} className="flex flex-col items-center gap-2 z-10">
              <motion.div
                animate={active ? { scale: [1, 1.1, 1] } : {}}
                transition={{ repeat: active ? Infinity : 0, duration: 1.5, ease: 'easeInOut' }}
                className={clsx(
                  'w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-all duration-300',
                  done   ? 'bg-apple-blue text-white' :
                  active ? 'bg-apple-blue text-white ring-4 ring-blue-100' :
                           'bg-apple-border text-apple-gray'
                )}
              >
                {done ? '✓' : i + 1}
              </motion.div>
              <span className={clsx(
                'text-xs font-medium whitespace-nowrap',
                active ? 'text-apple-dark' : done ? 'text-apple-blue' : 'text-apple-gray'
              )}>
                {s.label}
              </span>
            </div>
          );
        })}
      </div>

      {/* 현재 상태 설명 */}
      <motion.div
        key={step}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center"
      >
        <p className="text-apple-gray text-sm">{currentStep?.desc}</p>
        {step !== 'done' && (
          <div className="mt-4 flex justify-center gap-1">
            {[0, 1, 2].map((i) => (
              <motion.div
                key={i}
                className="w-1.5 h-1.5 rounded-full bg-apple-blue"
                animate={{ opacity: [0.3, 1, 0.3] }}
                transition={{ repeat: Infinity, duration: 1.2, delay: i * 0.2 }}
              />
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
}
