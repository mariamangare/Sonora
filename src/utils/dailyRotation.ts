import { MusicChart, Track } from '../types';

export function getTodayKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getIsoWeekKey(date: Date = new Date()): string {
  const tmp = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = tmp.getUTCDay() || 7;
  tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((tmp.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${tmp.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function seededHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

/**
 * Deterministic daily/weekly rotation so the same catalog presents
 * fresh featured songs and cover imagery each new day.
 */
export function rotateListBySeed<T>(items: T[], seed: string): T[] {
  if (items.length <= 1) return [...items];
  const offset = seededHash(seed) % items.length;
  return [...items.slice(offset), ...items.slice(0, offset)];
}

export function scoreTracksForPeriod(
  tracks: Track[],
  period: 'daily' | 'weekly',
  seedKey: string
): { track: Track; score: number }[] {
  return tracks
    .map((track) => {
      const basePopularity = Math.min(4000, Math.round((track.playsCount || 0) * (period === 'daily' ? 0.08 : 0.25)));
      const likesBonus = Math.min(2000, (track.likesCount || 0) * (period === 'daily' ? 3 : 5));
      const freshRotation = seededHash(`${period}:${seedKey}:${track.id}`) % 950;
      return {
        track,
        score: Math.max(100, basePopularity + likesBonus + freshRotation),
      };
    })
    .sort((a, b) => b.score - a.score);
}

export function buildAutoRenewedChart(
  tracks: Track[],
  period: 'daily' | 'weekly',
  agentLabel = 'Agent Classement Sonora'
): Omit<MusicChart, 'updatedAt'> {
  const isDaily = period === 'daily';
  const seedKey = isDaily ? getTodayKey() : getIsoWeekKey();
  const ranked = scoreTracksForPeriod(tracks, period, seedKey).slice(0, 10);
  const winner = ranked[0]?.track;

  return {
    id: isDaily ? 'chart_top_jour' : 'chart_top_semaine',
    category: isDaily ? 'Top du Jour' : 'Top de la Semaine',
    chartTitle: isDaily
      ? `Top du Jour · Édition du ${seedKey}`
      : `Top de la Semaine · ${seedKey}`,
    editorialSummary: isDaily
      ? `Classement quotidien renouvelé automatiquement le ${seedKey} à partir des écoutes, des likes et de la rotation éditoriale du jour.`
      : `Sélection hebdomadaire ${seedKey} mise à jour automatiquement avec les titres les plus engagés de la semaine.`,
    voiceAnnouncement: winner
      ? isDaily
        ? `Bonjour à tous ! Voici le Top du Jour du ${seedKey}. Numéro un aujourd’hui : ${winner.title} par ${winner.artistName}.`
        : `Voici le Top de la Semaine ${seedKey} sur Sonora. En tête cette semaine : ${winner.title} de ${winner.artistName}.`
      : 'Classement en attente de titres disponibles.',
    winnerTrackId: winner?.id || '',
    winnerReason: winner
      ? isDaily
        ? `Leader de la rotation du ${seedKey} avec ${winner.playsCount.toLocaleString('fr-FR')} écoutes cumulées.`
        : `Titre phare de la semaine ${seedKey} (${winner.playsCount.toLocaleString('fr-FR')} écoutes, ${winner.likesCount} likes).`
      : '',
    agentType: agentLabel.slice(0, 40),
    entries: ranked.map((r, idx) => {
      const delta = (seededHash(`${seedKey}:${r.track.id}:d`) % 5) - 2;
      const movement = delta > 0 ? `+${delta}` : delta < 0 ? `${delta}` : '=';
      const label = isDaily
        ? `Rotation quotidienne ${seedKey} · ${r.track.genre || 'Sonora'}`
        : `Performance semaine ${seedKey} · ${r.track.genre || 'Sonora'}`;
      return {
        rank: idx + 1,
        trackId: r.track.id,
        score: r.score,
        movement,
        comment: label,
        detailedReason: `${label} (${r.track.playsCount.toLocaleString('fr-FR')} écoutes, ${r.track.likesCount} likes).`,
      };
    }),
  };
}
