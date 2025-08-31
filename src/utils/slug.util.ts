// Utility to generate URL-friendly slugs from a string
export function generateSlug(input: string): string {
  return (input || '')
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function ensureUniqueSlug(base: string, existingSlugs: Set<string>): string {
  if (!existingSlugs.has(base)) return base;
  let counter = 1;
  let candidate = `${base}-${counter}`;
  while (existingSlugs.has(candidate)) {
    counter++;
    candidate = `${base}-${counter}`;
  }
  return candidate;
}