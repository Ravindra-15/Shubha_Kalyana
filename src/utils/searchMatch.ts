// Search matching for dropdown lists: case, dots and spaces are ignored,
// so "msc", "M.Sc" and "m sc" all find "M.Sc".
const normalize = (text: string) =>
  String(text ?? '').toLowerCase().replace(/[^a-z0-9\u0080-\uffff]+/g, '');

export const matchesSearch = (label: string, search: string) => {
  const raw = String(search ?? '').trim().toLowerCase();
  if (!raw) return true;
  const needle = normalize(raw);
  // A search of only symbols (e.g. ".") falls back to plain matching.
  return needle ? normalize(label).includes(needle) : String(label ?? '').toLowerCase().includes(raw);
};
