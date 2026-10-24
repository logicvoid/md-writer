const CJK = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu;
const LATIN_WORD = /[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g;

/** Each CJK character counts as one; latin text counts by word. Markdown symbols are ignored. */
export function countWords(text: string): number {
  return (text.match(CJK)?.length ?? 0) + (text.match(LATIN_WORD)?.length ?? 0);
}
