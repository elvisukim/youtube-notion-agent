import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { parseVideoId, isValidYouTubeUrl } from '@/lib/youtube/parser';
import { fetchTranscript } from '@/lib/youtube/transcript';
import { chunkSegments } from '@/lib/ai/chunker';
import { analyzeTranscript } from '@/lib/ai/analyzer';
import { saveToNotion } from '@/lib/notion/client';

export const maxDuration = 60;

const Schema = z.object({
  youtubeUrl: z.string().url(),
  outputLang: z.enum(['ko', 'en']).default('ko'),
});

function getNotionConfig() {
  const token    = process.env.NOTION_TOKEN;
  const targetId = process.env.NOTION_TARGET_ID;
  if (!token || !targetId) throw new Error('NOTION_TOKEN 또는 NOTION_TARGET_ID 환경변수가 설정되지 않았습니다.');
  return { token, targetId };
}

export async function POST(req: NextRequest) {
  const parsed = Schema.safeParse(await req.json());
  if (!parsed.success)
    return NextResponse.json({ error: '잘못된 요청 형식입니다.' }, { status: 400 });

  const { youtubeUrl, outputLang } = parsed.data;

  if (!isValidYouTubeUrl(youtubeUrl))
    return NextResponse.json({ error: '올바른 유튜브 URL을 입력하세요.' }, { status: 400 });

  let notionToken: string, notionTargetId: string;
  try {
    ({ token: notionToken, targetId: notionTargetId } = getNotionConfig());
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }

  const videoId = parseVideoId(youtubeUrl)!;

  // 자막 추출
  let transcript;
  try {
    transcript = await fetchTranscript(videoId, outputLang);
  } catch {
    return NextResponse.json(
      { error: '자막을 가져올 수 없습니다. 자막이 없는 영상이거나 비공개 영상입니다.' },
      { status: 422 }
    );
  }

  // 메타데이터
  const metaRes = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(youtubeUrl)}&format=json`).catch(() => null);
  const meta = metaRes?.ok ? await metaRes.json() as { title: string; author_name: string; thumbnail_url: string } : null;
  const videoTitle  = meta?.title       ?? videoId;
  const channel     = meta?.author_name ?? '알 수 없음';
  const thumbnailUrl = meta?.thumbnail_url ?? `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;

  // AI 분석
  let analysis;
  try {
    const chunks = chunkSegments(transcript.segments);
    analysis = await analyzeTranscript(chunks, videoTitle, outputLang);
  } catch (err) {
    return NextResponse.json({ error: `AI 분석 중 오류: ${(err as Error).message}` }, { status: 500 });
  }

  // Notion 저장
  let notionPageUrl: string;
  try {
    notionPageUrl = await saveToNotion(notionToken, notionTargetId, {
      title: videoTitle,
      youtubeUrl,
      channel,
      durationSeconds: transcript.segments.reduce((acc, s) => Math.max(acc, s.start + s.duration), 0),
      thumbnailUrl,
      keywords: analysis.keywords,
      transcriptSource: transcript.source,
      analysis,
    });
  } catch (err) {
    return NextResponse.json({ error: `Notion 저장 중 오류: ${(err as Error).message}` }, { status: 500 });
  }

  return NextResponse.json({ videoId, videoTitle, channel, thumbnailUrl, analysis, notionPageUrl, transcriptSource: transcript.source });
}
