export interface TranscriptSegment {
  start: number;
  duration: number;
  text: string;
}

export interface TranscriptResult {
  segments: TranscriptSegment[];
  fullText: string;
  language: string;
  source: 'youtube' | 'whisper';
}

// ─── InnerTube 방식 (로컬 / Railway 등 비데이터센터 IP에서 동작) ────────────

const INNERTUBE_API_URL = 'https://www.youtube.com/youtubei/v1/player?prettyPrint=false';
const INNERTUBE_CLIENT_VERSION = '20.10.38';
const INNERTUBE_USER_AGENT = `com.google.android.youtube/${INNERTUBE_CLIENT_VERSION} (Linux; U; Android 14)`;

type CaptionTrack = { baseUrl: string; languageCode: string; kind?: string };

function decodeHtml(s: string) {
  return s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
          .replace(/&quot;/g, '"').replace(/&#39;/g, "'");
}

function parseXml(xml: string): TranscriptSegment[] {
  const segments: TranscriptSegment[] = [];

  // 형식 1: <text start="..." dur="...">...</text>  (구형/영어 자막)
  const reText = /<text start="([^"]*)" dur="([^"]*)">([^<]*)<\/text>/g;
  let m;
  while ((m = reText.exec(xml)) !== null) {
    const text = decodeHtml(m[3]).trim();
    if (text) segments.push({ start: parseFloat(m[1]), duration: parseFloat(m[2]), text });
  }
  if (segments.length) return segments;

  // 형식 2: <p t="ms" d="ms"><s>...</s>...</p>  (ASR 한국어 등)
  const reP = /<p t="(\d+)" d="(\d+)"[^>]*>([\s\S]*?)<\/p>/g;
  const reS = /<s[^>]*>([^<]*)<\/s>/g;
  while ((m = reP.exec(xml)) !== null) {
    const tMs = parseInt(m[1], 10);
    const dMs = parseInt(m[2], 10);
    let words = '';
    let ws;
    reS.lastIndex = 0;
    while ((ws = reS.exec(m[3])) !== null) words += ws[1];
    const text = decodeHtml(words).trim();
    if (text) segments.push({ start: tMs / 1000, duration: dMs / 1000, text });
  }
  return segments;
}

async function getTracksViaInnerTube(videoId: string): Promise<CaptionTrack[]> {
  const res = await fetch(INNERTUBE_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': INNERTUBE_USER_AGENT,
    },
    body: JSON.stringify({
      context: { client: { clientName: 'ANDROID', clientVersion: INNERTUBE_CLIENT_VERSION } },
      videoId,
    }),
  });
  if (!res.ok) throw new Error(`InnerTube API 오류: ${res.status}`);
  const data = await res.json() as {
    captions?: { playerCaptionsTracklistRenderer?: { captionTracks?: CaptionTrack[] } };
  };
  return data?.captions?.playerCaptionsTracklistRenderer?.captionTracks ?? [];
}

async function fetchViaInnerTube(videoId: string, preferredLang: string): Promise<TranscriptResult> {
  const tracks = await getTracksViaInnerTube(videoId);
  if (!tracks.length) throw new Error('CLOUD_IP_BLOCKED');

  const pick =
    tracks.find((t) => t.languageCode === preferredLang && !t.kind) ??
    tracks.find((t) => t.languageCode === preferredLang) ??
    tracks.find((t) => t.languageCode === 'en' && !t.kind) ??
    tracks.find((t) => t.languageCode === 'en') ??
    tracks[0];

  const xmlRes = await fetch(pick.baseUrl, {
    headers: { 'User-Agent': INNERTUBE_USER_AGENT },
  });
  if (!xmlRes.ok) throw new Error(`자막 XML 로드 실패: ${xmlRes.status}`);
  const xml = await xmlRes.text();

  const segments = parseXml(xml);
  if (!segments.length) throw new Error('자막 파싱 결과가 비어 있습니다.');

  return {
    segments,
    fullText: segments.map((s) => s.text).join(' '),
    language: pick.languageCode,
    source: 'youtube',
  };
}

// ─── Supadata.ai 방식 (Vercel/클라우드 환경에서 SUPADATA_API_KEY 설정 시) ───
// 무료 플랜: 100건/일 | https://supadata.ai

interface SupadataSegment {
  text: string;
  start: number;  // seconds
  duration: number;
}

interface SupadataResponse {
  content: SupadataSegment[];
  lang?: string;
}

async function fetchViaSupadata(videoId: string, lang: string): Promise<TranscriptResult> {
  const apiKey = process.env.SUPADATA_API_KEY!;
  const url = `https://api.supadata.ai/v1/youtube/transcript?url=https://www.youtube.com/watch?v=${videoId}&lang=${lang}&text=false`;

  const res = await fetch(url, {
    headers: { 'x-api-key': apiKey },
  });

  if (!res.ok) {
    // lang 없이 재시도 (언어가 없는 경우 기본 언어 반환)
    const retry = await fetch(
      `https://api.supadata.ai/v1/youtube/transcript?url=https://www.youtube.com/watch?v=${videoId}&text=false`,
      { headers: { 'x-api-key': apiKey } }
    );
    if (!retry.ok) throw new Error(`Supadata API 오류: ${retry.status}`);
    const data = await retry.json() as SupadataResponse;
    return buildResult(data, 'unknown');
  }

  const data = await res.json() as SupadataResponse;
  return buildResult(data, data.lang ?? lang);
}

function buildResult(data: SupadataResponse, lang: string): TranscriptResult {
  const segments: TranscriptSegment[] = (data.content ?? []).map((s) => ({
    start: s.start,
    duration: s.duration,
    text: s.text,
  }));
  if (!segments.length) throw new Error('이 영상에는 자막이 없습니다.');
  return {
    segments,
    fullText: segments.map((s) => s.text).join(' '),
    language: lang,
    source: 'youtube',
  };
}

// ─── 공개 진입점 ──────────────────────────────────────────────────────────────

export async function fetchTranscript(
  videoId: string,
  preferredLang = 'ko'
): Promise<TranscriptResult> {
  // Supadata API 키가 있으면 무조건 Supadata 사용 (클라우드 IP 차단 우회)
  if (process.env.SUPADATA_API_KEY) {
    return fetchViaSupadata(videoId, preferredLang);
  }

  // 없으면 InnerTube 직접 호출 (로컬/Railway 등 비데이터센터 환경)
  try {
    return await fetchViaInnerTube(videoId, preferredLang);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg === 'CLOUD_IP_BLOCKED') {
      throw new Error(
        '클라우드 서버(Vercel/AWS)에서 YouTube 자막을 직접 가져올 수 없습니다. ' +
        'SUPADATA_API_KEY 환경 변수를 설정하거나 Railway에 배포하세요.'
      );
    }
    throw err;
  }
}
