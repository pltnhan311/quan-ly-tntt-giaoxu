// Lower-case and strip accents so that "nguyen van a" finds "Nguyễn Văn A".
// Prepare the text once per list and compare with the normalized query.
export function normalizeForSearch(value: string): string {
  return value
    .normalize('NFD')
    .toLowerCase()
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}
