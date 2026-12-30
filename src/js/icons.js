// Icon, màu của 6 topic và vòng tròn tiến độ.

const I = {
  test: '<rect x="4" y="3.5" width="16" height="17" rx="4"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.6 2.3c-.8.4-1.2.9-1.2 1.7M12 16.6v.1"/>',
  topics: '<path d="M4 5h4v15H4zM8 5h4v15H8zM13 6.2l3.8-1.1L20.8 19 17 20z"/>',
  progress: '<path d="M5 20v-7M10 20V8M15 20v-9M20 20V4"/>',
  profile:
    '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="10" r="3"/><path d="M6.6 18.6a6 6 0 0 1 10.8 0"/>',
  play: '<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>',
  bolt: '<path d="M13 2.5L5 13.5h6l-1 8 8-11h-6z" fill="currentColor"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.2 2"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  right: '<path d="M9 5l7 7-7 7"/>',
  left: '<path d="M15 5l-7 7 7 7"/>',
  mark: '<path d="M6.5 3.5h11V20L12 16l-5.5 4z"/>',
  flame:
    '<path d="M12 21a6.5 6.5 0 0 0 6.5-6.5c0-4-3-5.500-3.500-9C12 6.500 11 9 11 11c-1.200-.500-1.700-1.500-1.700-2.700C7 10 5.500 12 5.500 14.500A6.500 6.500 0 0 0 12 21z"/>',
  pie: '<path d="M12 3.500V12h8.500A8.500 8.500 0 1 1 12 3.500z"/><path d="M15.500 3.500a8.500 8.500 0 0 1 5 5h-5z"/>',
  layers:
    '<path d="M12 3.500l8.500 4.500-8.500 4.500L3.500 8zM3.500 12l8.500 4.500 8.500-4.500M3.500 16l8.500 4.500 8.500-4.500"/>',
  brief:
    '<rect x="3.500" y="7.500" width="17" height="12" rx="2.500"/><path d="M9 7.500V5h6v2.500M3.500 12.500h17"/>',
  swap: '<path d="M4 8.500h15M15 4.500l4 4-4 4M20 15.500H5M9 11.500l-4 4 4 4"/>',
  gauge: '<path d="M4 17a8.500 8.500 0 1 1 16 0M12 15l4-5"/><circle cx="12" cy="15.500" r="1.300"/>',
  scale: '<path d="M12 3.500v16.500M7.500 20h9M5 7h14M5 7l-2.500 6h5zM19 7l-2.500 6h5z"/>',
  home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',
  bank: '<path d="M5 4h14v16H5zM9 9h6M9 13h6"/>',
  mocks: '<circle cx="12" cy="13" r="7.5"/><path d="M12 9v4l2.5 2M9.5 2.5h5"/>',
  notes: '<path d="M6 3h9l4 4v14H6zM9 12h7M9 16h7"/>',
  review: '<path d="M4 12a8 8 0 1 0 2.5-5.8M4 4v4h4"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  data: '<path d="M12 3v11M8 10l4 4 4-4M4 19h16"/>',
  moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/>',
  ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  no: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h14v15H6a2 2 0 0 0-2 2zM4 20a2 2 0 0 0 2 1h14v-3"/>',
};
export const ic = (k) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
export const chev = `<svg class="ic chev" viewBox="0 0 24 24">${I.right}</svg>`;
export const TOP = [
  ['pie', '47,111,214', 'Capital market expectations, asset allocation'],
  ['layers', '14,143,166', 'Equity, fixed income, alternatives, private wealth, institutions'],
  ['brief', '124,77,204', 'Index và active equity, liability-driven, credit, trading'],
  ['swap', '217,119,6', 'Options, swaps, forwards, futures, currency'],
  ['gauge', '34,136,74', 'Evaluation, manager selection, GIPS'],
  ['scale', '196,64,122', 'Code, Standards I to VII, Asset Manager Code'],
];
export const tile = (i, c) => `<span class="tile" style="--c:${c}">${ic(i)}</span>`;
export const ring = (v, t, sub) => {
  const C = 2 * Math.PI * 44;
  return `<div class="ringw">
    <svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44"/>${v ? `<circle class="v" cx="50" cy="50" r="44" stroke-dasharray="${v * C} ${C}"/>` : ''}</svg>
    <div>
      <b>${t}</b>${sub ? `<span class="sm">${sub}</span>` : ''}</div>
  </div>`;
};
