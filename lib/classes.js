export const CLASS_NUMBERS = Object.freeze(Array.from({ length: 10 }, (_, i) => String(i + 1)));
export function normalizeClass(value) {
  const match=String(value??'').trim().match(/^(?:(?:class|grade)\s*)?(10|[1-9])$/i);
  return match?match[1]:null;
}
export function classLabel(value){const grade=normalizeClass(value);return grade?`Class ${grade}`:'Class not selected';}
