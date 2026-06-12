import { GoogleGenerativeAI } from '@google/generative-ai';
import { Chunk } from './chunker';

export interface ChunkSummary {
  summary: string;
  keywords: string[];
  actionItems: string[];
  timestampHighlights: Array<{ time: number; quote: string }>;
}

export interface AnalysisResult {
  executiveSummary: string;
  chapters: Array<{
    title: string;
    startTime: number;
    endTime: number;
    summary: string;
    keywords: string[];
  }>;
  keywords: string[];
  actionItems: string[];
}

const MODEL = process.env.GEMINI_MODEL ?? 'gemini-2.0-flash';

function getClient() {
  return new GoogleGenerativeAI(process.env.GEMINI_API_KEY!).getGenerativeModel({ model: MODEL });
}

async function ask(prompt: string): Promise<string> {
  const model = getClient();
  const result = await model.generateContent(prompt);
  return result.response.text();
}

function parseJson<T>(raw: string): T {
  const match = raw.match(/```json\s*([\s\S]*?)```/) ?? raw.match(/(\{[\s\S]*\})/);
  if (!match) throw new Error('JSON 파싱 실패: ' + raw.slice(0, 200));
  return JSON.parse(match[1]) as T;
}

function formatTime(seconds: number): string {
  const h = Math.floor(seconds / 3600), m = Math.floor((seconds % 3600) / 60), s = Math.floor(seconds % 60);
  return h > 0 ? `${h}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}` : `${m}:${String(s).padStart(2,'0')}`;
}

async function summarizeChunk(chunk: Chunk, outputLang: string): Promise<ChunkSummary> {
  const langNote = outputLang === 'ko' ? '반드시 한국어로 작성하세요.' : 'Write in English.';
  const raw = await ask(`당신은 영상 콘텐츠 분석 전문가입니다. ${langNote}

다음 자막 구간(${formatTime(chunk.startTime)} ~ ${formatTime(chunk.endTime)})을 분석하고 아래 JSON 형식으로만 응답하세요:
\`\`\`json
{
  "summary": "핵심 요약 (3문장 이내)",
  "keywords": ["키워드1", "키워드2", "키워드3"],
  "actionItems": ["액션아이템1"],
  "timestampHighlights": [{"time": 초단위숫자, "quote": "중요 발언"}]
}
\`\`\`

자막:
${chunk.text}`);

  return parseJson<ChunkSummary>(raw);
}

export async function analyzeTranscript(
  chunks: Chunk[],
  videoTitle: string,
  outputLang = 'ko'
): Promise<AnalysisResult> {
  const langNote = outputLang === 'ko' ? '반드시 한국어로 작성하세요.' : 'Write in English.';

  const chunkSummaries = await Promise.all(chunks.map((c) => summarizeChunk(c, outputLang)));

  const summaryPayload = chunkSummaries.map((s, i) => ({
    chunkIndex: i,
    startTime: chunks[i].startTime,
    endTime: chunks[i].endTime,
    ...s,
  }));

  const raw = await ask(`당신은 콘텐츠 큐레이터입니다. ${langNote}

영상 제목: "${videoTitle}"
청크별 분석 결과를 바탕으로 전체 영상의 최종 요약 문서를 아래 JSON 형식으로만 작성하세요:
\`\`\`json
{
  "executiveSummary": "전체 요약 (5문장 이내)",
  "chapters": [
    {
      "title": "챕터 제목",
      "startTime": 초단위숫자,
      "endTime": 초단위숫자,
      "summary": "챕터 요약",
      "keywords": ["키워드1", "키워드2"]
    }
  ],
  "keywords": ["전체 핵심 키워드 최대 10개"],
  "actionItems": ["통합 액션 아이템"]
}
\`\`\`

청크 분석 데이터:
${JSON.stringify(summaryPayload, null, 2)}`);

  return parseJson<AnalysisResult>(raw);
}
