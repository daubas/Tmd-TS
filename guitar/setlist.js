/** The songs before and after `id` in the set's own order; ids the book lacks are skipped. */
export function setNeighbors(setIds, songs, id) {
  const set = (setIds ?? []).map((setId) => songs.find((s) => s.id === setId)).filter(Boolean);
  const at = set.findIndex((s) => s.id === id);
  return at < 0 ? { prev: null, next: null } : { prev: set[at - 1] ?? null, next: set[at + 1] ?? null };
}
