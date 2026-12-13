export interface DeckName {
  readonly title: string;
  readonly subtitle: string;
}

/** "Irelia, Blade Dancer" y "Irelia (Blade Dancer)" → nombre + sobrenombre. */
export function splitDeckName(fullName: string): DeckName {
  const match = /^(.+?)(?:,\s*(.+)|\s*\((.+)\))$/.exec(fullName);
  return match
    ? { title: match[1], subtitle: match[2] ?? match[3] }
    : { title: fullName, subtitle: '' };
}
