import { TranscriptSegment } from '../youtube/transcript';

export interface Chunk {
  text: string;
  startTime: number;
  endTime: number;
  index: number;
}

const APPROX_CHARS_PER_TOKEN = 3;
const MAX_TOKENS = 3000;
const OVERLAP_TOKENS = 200;
const MAX_CHUNK_CHARS = MAX_TOKENS * APPROX_CHARS_PER_TOKEN;
const OVERLAP_CHARS = OVERLAP_TOKENS * APPROX_CHARS_PER_TOKEN;

export function chunkSegments(segments: TranscriptSegment[]): Chunk[] {
  if (!segments.length) return [];

  const chunks: Chunk[] = [];
  let currentText = '';
  let currentStart = segments[0].start;
  let chunkIndex = 0;

  for (const seg of segments) {
    if (currentText.length + seg.text.length > MAX_CHUNK_CHARS && currentText.length > 0) {
      const endTime = seg.start;
      chunks.push({ text: currentText.trim(), startTime: currentStart, endTime, index: chunkIndex++ });
      // 오버랩: 마지막 OVERLAP_CHARS 만큼 다음 청크에 포함
      const overlapStart = Math.max(0, currentText.length - OVERLAP_CHARS);
      currentText = currentText.slice(overlapStart) + ' ' + seg.text;
      currentStart = endTime;
    } else {
      currentText += (currentText ? ' ' : '') + seg.text;
    }
  }

  if (currentText.trim()) {
    const last = segments[segments.length - 1];
    chunks.push({
      text: currentText.trim(),
      startTime: currentStart,
      endTime: last.start + last.duration,
      index: chunkIndex,
    });
  }

  return chunks;
}
