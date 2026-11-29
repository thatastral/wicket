/** "Ada Mensah" → "Ada", "R. Halloway" → "Halloway". The name people would actually say. */
export function shortName(full: string) {
  const parts = full.trim().split(/\s+/);
  const first = parts[0] ?? full;
  return first.replace(/\./g, "").length <= 1 && parts.length > 1 ? parts[parts.length - 1] : first;
}

/** "Ada's", "James'" */
export function doorOf(full: string) {
  const n = shortName(full);
  return /s$/i.test(n) ? `${n}'` : `${n}'s`;
}
