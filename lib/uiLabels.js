// Strip only known legacy decorative book prefixes at display time. Do not
// mutate persisted curriculum or strip meaningful emoji from user content.
export function curriculumLabel(value) {
  return typeof value === 'string' ? value.replace(/^(?:\u{1F4D8}|\u{1F4D9})\uFE0F?\s*/u, '') : '';
}
export function isBookGroup(value) {
  return /^(?:\u{1F4D8}|\u{1F4D9})\uFE0F?\s*|^Book\s+\d+\b/u.test(String(value || ''));
}
