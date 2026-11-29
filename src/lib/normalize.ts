// Search normalisation shared by the build and the browser. The original catalogue spells the same
// word several ways (كرسى / كرسي, اطقم / أطقم), so both the index and the query are folded the same way.
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/[ً-ٰٟـ]/g, '') // tashkeel and tatweel
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

/** Every query word must appear somewhere in the haystack (in any order). */
export function matches(haystack: string, query: string): boolean {
  const q = normalize(query);
  if (!q) return true;
  return q.split(' ').every(w => haystack.includes(w));
}
