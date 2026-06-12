import { AnalysisResult } from '../ai/analyzer';

export interface NotionPageInput {
  title: string;
  youtubeUrl: string;
  channel: string;
  durationSeconds: number;
  thumbnailUrl: string;
  keywords: string[];
  transcriptSource: 'youtube' | 'whisper';
  analysis: AnalysisResult;
}

function formatTime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  return h > 0
    ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
    : `${m}:${String(s).padStart(2, '0')}`;
}

// 제목 속성만 사용 — DB 컬럼 구조에 무관하게 동작
export function buildPageProperties(input: NotionPageInput) {
  return {
    title: [{ text: { content: input.title } }],
  };
}

export function buildPageBlocks(input: NotionPageInput) {
  const { analysis, youtubeUrl, thumbnailUrl, channel, durationSeconds, transcriptSource, keywords } = input;
  const blocks: object[] = [];

  // 영상 메타 정보
  blocks.push(
    {
      object: 'block', type: 'callout',
      callout: {
        icon: { emoji: '🎬' },
        rich_text: [{ text: { content: `채널: ${channel}  |  길이: ${formatTime(durationSeconds)}  |  자막: ${transcriptSource === 'youtube' ? '유튜브 자막' : 'Whisper 변환'}` } }],
      },
    },
    { object: 'block', type: 'bookmark', bookmark: { url: youtubeUrl } }
  );

  if (thumbnailUrl) {
    blocks.push({ object: 'block', type: 'image', image: { type: 'external', external: { url: thumbnailUrl } } });
  }

  blocks.push({ object: 'block', type: 'divider', divider: {} });

  // Executive Summary
  blocks.push(
    { object: 'block', type: 'heading_2', heading_2: { rich_text: [{ text: { content: '📌 핵심 요약' } }] } },
    { object: 'block', type: 'paragraph', paragraph: { rich_text: [{ text: { content: analysis.executiveSummary } }] } },
    { object: 'block', type: 'divider', divider: {} }
  );

  // Keywords
  blocks.push(
    { object: 'block', type: 'heading_2', heading_2: { rich_text: [{ text: { content: '🔑 핵심 키워드' } }] } },
    {
      object: 'block', type: 'callout',
      callout: {
        icon: { emoji: '🏷️' },
        rich_text: [{ text: { content: keywords.join('  ·  ') } }],
      },
    },
    { object: 'block', type: 'divider', divider: {} }
  );

  // Action Items
  if (analysis.actionItems.length > 0) {
    blocks.push({
      object: 'block', type: 'heading_2',
      heading_2: { rich_text: [{ text: { content: '✅ 액션 아이템' } }] },
    });
    for (const item of analysis.actionItems) {
      blocks.push({
        object: 'block', type: 'to_do',
        to_do: { rich_text: [{ text: { content: item } }], checked: false },
      });
    }
    blocks.push({ object: 'block', type: 'divider', divider: {} });
  }

  // Chapters
  if (analysis.chapters.length > 0) {
    blocks.push({
      object: 'block', type: 'heading_2',
      heading_2: { rich_text: [{ text: { content: '📚 챕터별 상세 내용' } }] },
    });
    for (const ch of analysis.chapters) {
      blocks.push(
        {
          object: 'block', type: 'heading_3',
          heading_3: { rich_text: [{ text: { content: `${ch.title}  [${formatTime(ch.startTime)} ~ ${formatTime(ch.endTime)}]` } }] },
        },
        { object: 'block', type: 'paragraph', paragraph: { rich_text: [{ text: { content: ch.summary } }] } },
        {
          object: 'block', type: 'callout',
          callout: {
            icon: { emoji: '🔑' },
            rich_text: [{ text: { content: '키워드: ' + ch.keywords.join(', ') } }],
          },
        }
      );
    }
  }

  return blocks;
}
