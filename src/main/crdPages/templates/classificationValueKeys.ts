// The server stores a key of at most 128 characters; the room left is for a `-2` style suffix.
const MAX_BASE_LENGTH = 120;

/** `Énergie & Été` -> `energie-ete`: accents folded, lower case, every other run of characters one hyphen. */
const slugify = (label: string): string =>
  label
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

/**
 * The key each classification value is saved under, in row order. A row that carries an id keeps it as typed.
 * A row without one gets a key derived from its label; a derived key that is already taken in the set gets
 * `-2`, `-3`, ... appended. A label with no Latin letters or digits has no slug and keeps the label as its key.
 */
export function classificationValueKeys(rows: { id?: string; label: string }[]): string[] {
  const taken = new Set(rows.map(row => row.id?.trim()).filter(Boolean));
  return rows.map(row => {
    const id = row.id?.trim();
    if (id) return id;
    const label = row.label.trim();
    const base = Array.from(slugify(label) || label)
      .slice(0, MAX_BASE_LENGTH)
      .join('')
      .replace(/-+$/, '');
    let key = base;
    for (let suffix = 2; taken.has(key); suffix++) key = `${base}-${suffix}`;
    taken.add(key);
    return key;
  });
}
