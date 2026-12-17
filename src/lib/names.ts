// Vietnamese class lists are ordered by given name (the last word), like a paper roll:
// "Nguyễn Văn An" comes before "Bùi Thị Bình". Ties fall back to the rest of the name.
const collator = new Intl.Collator('vi', { sensitivity: 'base', numeric: true });

function splitName(fullName: string): { given: string; rest: string } {
  const words = fullName.trim().split(/\s+/).filter(Boolean);
  const given = words.pop() ?? '';
  return { given, rest: words.join(' ') };
}

export function compareByGivenName(a: string | null | undefined, b: string | null | undefined): number {
  const left = splitName(a ?? '');
  const right = splitName(b ?? '');
  return collator.compare(left.given, right.given) || collator.compare(left.rest, right.rest);
}