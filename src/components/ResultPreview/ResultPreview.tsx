'use client';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { AnalysisResult } from '@/hooks/useAnalyze';
import clsx from 'clsx';

interface Props { result: AnalysisResult; onReset: () => void }

function formatTime(s: number) {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = Math.floor(s % 60);
  return h > 0 ? `${h}:${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}` : `${m}:${String(sec).padStart(2,'0')}`;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-apple-border pt-8">
      <h3 className="text-lg font-semibold text-apple-dark mb-4">{title}</h3>
      {children}
    </div>
  );
}

export default function ResultPreview({ result, onReset }: Props) {
  const [openChapter, setOpenChapter] = useState<number | null>(0);
  const { analysis } = result;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="w-full flex flex-col gap-8"
    >
      {/* 영상 헤더 */}
      <div className="flex items-start gap-5">
        {result.thumbnailUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={result.thumbnailUrl}
            alt="thumbnail"
            className="w-32 h-20 object-cover rounded-apple-sm shadow-apple-sm shrink-0"
          />
        )}
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-apple-dark text-lg leading-snug">{result.videoTitle}</p>
          <p className="text-apple-gray text-sm mt-1">{result.channel}</p>
          <div className="flex items-center gap-2 mt-3">
            <span className="apple-tag">
              {result.transcriptSource === 'youtube' ? '유튜브 자막' : 'Whisper 변환'}
            </span>
            <a
              href={result.notionPageUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="apple-btn-primary !py-1.5 !px-5 !text-sm"
            >
              Notion에서 보기 ↗
            </a>
          </div>
        </div>
      </div>

      {/* 핵심 요약 */}
      <Section title="핵심 요약">
        <p className="text-apple-gray leading-relaxed text-[15px]">{analysis.executiveSummary}</p>
      </Section>

      {/* 키워드 */}
      <Section title="핵심 키워드">
        <div className="flex flex-wrap gap-2">
          {analysis.keywords.map((k) => (
            <span key={k} className="apple-tag">{k}</span>
          ))}
        </div>
      </Section>

      {/* 액션 아이템 */}
      {analysis.actionItems.length > 0 && (
        <Section title="액션 아이템">
          <ul className="flex flex-col gap-3">
            {analysis.actionItems.map((item, i) => (
              <li key={i} className="flex items-start gap-3 text-[15px] text-apple-gray">
                <span className="mt-0.5 w-5 h-5 rounded border-2 border-apple-border shrink-0" />
                {item}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {/* 챕터 */}
      {analysis.chapters.length > 0 && (
        <Section title="챕터별 내용">
          <div className="flex flex-col gap-2">
            {analysis.chapters.map((ch, i) => (
              <div key={i} className="rounded-apple-sm border border-apple-border overflow-hidden">
                <button
                  onClick={() => setOpenChapter(openChapter === i ? null : i)}
                  className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-apple-light-gray transition-colors duration-150"
                >
                  <span className="font-medium text-apple-dark text-sm">{ch.title}</span>
                  <span className="text-apple-gray text-xs ml-3 shrink-0">
                    {formatTime(ch.startTime)} – {formatTime(ch.endTime)}
                    <span className="ml-2">{openChapter === i ? '▲' : '▼'}</span>
                  </span>
                </button>
                {openChapter === i && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="px-5 pb-5 border-t border-apple-border bg-apple-light-gray"
                  >
                    <p className="text-[14px] text-apple-gray leading-relaxed mt-4 mb-3">{ch.summary}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {ch.keywords.map((k) => (
                        <span key={k} className="apple-tag !text-xs">{k}</span>
                      ))}
                    </div>
                  </motion.div>
                )}
              </div>
            ))}
          </div>
        </Section>
      )}

      {/* 새 분석 버튼 */}
      <button
        onClick={onReset}
        className="w-full py-3 rounded-full border border-apple-border text-apple-gray text-sm font-medium hover:border-apple-dark hover:text-apple-dark transition-colors duration-200"
      >
        새 영상 분석하기
      </button>
    </motion.div>
  );
}
