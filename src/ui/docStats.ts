import { segmentText } from '../core/segment';
import type { DocProgress, ImitatioDoc } from '../core/types';

/** Share of a document's sentences practised at least once (any mode). */
export function docCompletion(doc: ImitatioDoc, progress?: DocProgress): { done: number; total: number; ratio: number } {
  const segs = segmentText(doc.text, progress?.level ?? 'sentence', doc.lang);
  const practiced = new Set(progress?.practiced ?? []);
  const done = segs.filter((s) => practiced.has(s.id)).length;
  return { done, total: segs.length, ratio: segs.length ? done / segs.length : 0 };
}
