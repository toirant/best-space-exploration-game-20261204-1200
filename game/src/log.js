// VOIDLIGHT — the discovery log.
// Every find the survey makes is written here with its ship time, and the
// log panel on screen is the game's memory of what was found.

export function makeLog() {
  const entries = [];
  return {
    entries,
    add(text, kind) {
      entries.push({ text, kind: kind || 'info', at: entries.length });
      if (entries.length > 40) entries.shift();
    },
    // The most recent entries, newest first, for the on-screen panel.
    recent(count) {
      return entries.slice(-count).reverse();
    },
    countByKind(kind) {
      return entries.filter((e) => e.kind === kind).length;
    },
  };
}

// Formats the ship clock as MM:SS of survey time remaining.
export function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}
