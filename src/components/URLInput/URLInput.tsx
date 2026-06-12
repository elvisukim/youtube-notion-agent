'use client';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { isValidYouTubeUrl } from '@/utils/validators';
import clsx from 'clsx';

interface Props {
  onAnalyze: (opts: { youtubeUrl: string; outputLang: 'ko' | 'en' }) => void;
  disabled?: boolean;
}

export default function URLInput({ onAnalyze, disabled }: Props) {
  const [url, setUrl] = useState('');
  const [lang, setLang] = useState<'ko' | 'en'>('ko');
  const [touched, setTouched] = useState(false);

  const urlValid = isValidYouTubeUrl(url);
  const showError = touched && url.length > 0 && !urlValid;
  const canSubmit = urlValid && !disabled;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (canSubmit) onAnalyze({ youtubeUrl: url.trim(), outputLang: lang });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 w-full">
      {/* URL 입력 */}
      <div className="relative">
        <input
          type="text"
          value={url}
          onChange={(e) => { setUrl(e.target.value); setTouched(true); }}
          placeholder="YouTube URL을 붙여넣으세요"
          disabled={disabled}
          className={clsx(
            'apple-input',
            showError && '!border-red-500 !bg-red-50',
            urlValid && url && '!border-green-500',
            disabled && 'opacity-50 cursor-not-allowed'
          )}
        />
        {touched && url && (
          <span className={clsx(
            'absolute right-4 top-1/2 -translate-y-1/2 text-sm',
            urlValid ? 'text-green-600' : 'text-red-500'
          )}>
            {urlValid ? '✓' : '올바른 URL을 입력하세요'}
          </span>
        )}
      </div>

      {/* 언어 선택 + 버튼 */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1 p-1 bg-apple-light-gray rounded-full">
          {(['ko', 'en'] as const).map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setLang(l)}
              className={clsx(
                'px-4 py-1.5 rounded-full text-sm font-medium transition-all duration-200',
                lang === l
                  ? 'bg-white text-apple-dark shadow-apple-sm'
                  : 'text-apple-gray hover:text-apple-dark'
              )}
            >
              {l === 'ko' ? '한국어' : 'English'}
            </button>
          ))}
        </div>

        <motion.button
          type="submit"
          disabled={!canSubmit}
          whileTap={{ scale: canSubmit ? 0.97 : 1 }}
          className="apple-btn-primary flex-1"
        >
          분석하기
        </motion.button>
      </div>
    </form>
  );
}
