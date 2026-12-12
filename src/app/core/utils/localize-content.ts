import { MatchupPlan, MaybeboardCard } from '../models/sideboard.model';

export type ContentTranslationMap = Record<string, string>;

export function trContent(value: string | undefined, map: ContentTranslationMap): string | undefined {
  if (!value) return value;
  return map[value] ?? value;
}

export function localizeMatchups(matchups: MatchupPlan[], map: ContentTranslationMap): MatchupPlan[] {
  return matchups.map((m) => ({
    ...m,
    role: m.role ? (map[m.role] ?? m.role) : m.role,
    inCards: m.inCards.map((c) => ({
      ...c,
      reason: c.reason ? (map[c.reason] ?? c.reason) : c.reason
    })),
    outCards: m.outCards.map((c) => ({
      ...c,
      reason: c.reason ? (map[c.reason] ?? c.reason) : c.reason
    })),
    gameplayTips: m.gameplayTips.map((tip) => map[tip] ?? tip)
  }));
}

export function localizeMaybeboard(
  maybeboard: MaybeboardCard[] | undefined,
  map: ContentTranslationMap
): MaybeboardCard[] | undefined {
  if (!maybeboard) return maybeboard;
  return maybeboard.map((c) => ({
    ...c,
    note: map[c.note] ?? c.note
  }));
}

export function localizeTips(tips: string[] | undefined, map: ContentTranslationMap): string[] | undefined {
  if (!tips) return tips;
  return tips.map((t) => map[t] ?? t);
}
