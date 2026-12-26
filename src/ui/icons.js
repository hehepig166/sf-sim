const shapes = {
  play:'M6 4v16l14-8z', pause:'M6 5h4v14H6zM14 5h4v14h-4z',
  step:'M5 5v14l10-7zM18 5h1v14h-1z', stop:'M5 5h14v14H5z',
  expand:'M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4',
  shrink:'M4 8h4V4m8 0v4h4M4 16h4v4m8 0v-4h4',
  reset:'M4 10a8.2 8.2 0 1 1 .7 6M4 4v6h6',
  keyboard:'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2zM6 9h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M6 12h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M9 15.5h6',
  book:'M12 6q-5-3-10-1v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  mute:'M11 4 6 9H3v6h3l5 5zM16 10l5 5m0-5-5 5',
  sound:'M11 4 6 9H3v6h3l5 5zM15 9q3 3 0 6m3-9q6 6 0 12',
  settings:'M10 2h4l.7 2.7 2.1 1.2 2.7-.7 2 3.5-2 2v2.6l2 2-2 3.5-2.7-.7-2.1 1.2L14 22h-4l-.7-2.7-2.1-1.2-2.7.7-2-3.5 2-2v-2.6l-2-2 2-3.5 2.7.7 2.1-1.2zM15.2 12a3.2 3.2 0 1 1-6.4 0 3.2 3.2 0 1 1 6.4 0',
  down:'M6 9l6 6 6-6',left:'M15 6l-6 6 6 6',right:'M9 6l6 6-6 6',close:'M6 6l12 12M6 18 18 6',
  check:'M5 12l5 5 9-10', trash:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
  history:'M4 6h.5m4 0H20M4 12h.5m4 0H20M4 18h.5m4 0H20',
  meter:'M3 6h18v12H3zM8 6v12m4-12v12m4-12v12',
  pad:'M6 6h12q3 0 4 10 0 5-5 0l-1-1H8l-1 1q-5 5-5 0Q3 6 6 6zM8 9v4m-2-2h4m5 1h.1m2.4-2h.1',
  target:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M12 1v3m0 16v3M1 12h3m16 0h3',
  arrow:'M12 20V4m-7 7 7-7 7 7'
}
export function icon(key, rotation = 0) {
  const fill = ['pause','play','step','stop'].includes(key) ? 'currentColor' : 'none'
  return `<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="${fill}" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85"><path transform="rotate(${rotation} 12 12)" d="${shapes[key]}"/></svg>`
}
