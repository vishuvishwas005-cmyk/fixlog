// Small words that say nothing about the bug.
const COMMON_WORDS = new Set([
  'and', 'are', 'but', 'does', 'for', 'from', 'has', 'not', 'the', 'this', 'when', 'with',
]);

// "Add to cart shows 404" becomes ['add', 'cart', 'shows', '404']
function getWords(text) {
  const words = text.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
  return [...new Set(words)].filter((word) => word.length > 2 && !COMMON_WORDS.has(word));
}

// "cart" also matches "carts"
function isSameWord(a, b) {
  if (a === b) return true;
  return Math.min(a.length, b.length) >= 4 && (a.startsWith(b) || b.startsWith(a));
}

// Returns 0 (nothing in common) to 1 (every word of the shorter title matches).
export function getSimilarity(titleA, titleB) {
  const wordsA = getWords(titleA);
  const wordsB = getWords(titleB);
  if (wordsA.length === 0 || wordsB.length === 0) return 0;

  const [shorter, longer] =
    wordsA.length <= wordsB.length ? [wordsA, wordsB] : [wordsB, wordsA];
  const shared = shorter.filter((word) => longer.some((other) => isSameWord(word, other)));
  return shared.length / shorter.length;
}
