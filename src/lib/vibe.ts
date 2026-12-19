// Likes, dislikes and the vibe check used in onboarding, profiles and matching.
export const LIKES = ['sunrise', 'street_food', 'cafes', 'music', 'photo', 'camping', 'heritage', 'wildlife', 'road_trips', 'beaches', 'stars', 'markets'] as const
export const DISLIKES = ['early', 'long_drives', 'crowds', 'party', 'strict_plan', 'dorms', 'cold', 'smoking'] as const

export const VIBE_QS = [
  { k: 'clock', a: ['early', 'late'] },
  { k: 'plan', a: ['planned', 'flow'] },
  { k: 'stay', a: ['dorm', 'room', 'tent'] },
  { k: 'social', a: ['chatty', 'quiet'] },
  { k: 'pace', a: ['packed', 'slow'] },
  { k: 'spend', a: ['budget', 'mid', 'comfort'] },
] as const

export type VibeAnswers = Partial<Record<(typeof VIBE_QS)[number]['k'], string>>
export type Taste = { travel_styles?: string[]; likes?: string[]; dislikes?: string[]; vibe?: VibeAnswers | null }

const jac = (a: string[] = [], b: string[] = []) => { if (!a.length || !b.length) return null; const A = new Set(a); const both = b.filter((x) => A.has(x)).length; return both / new Set([...a, ...b]).size }

/** 0 to 100. Answers to the vibe check count most, then shared likes and styles. A like of one person that the other avoids lowers the score. */
export function vibeMatch(a: Taste, b: Taste): number | null {
  const parts: [number, number][] = []
  const va = a.vibe ?? {}, vb = b.vibe ?? {}
  const shared = VIBE_QS.filter((q) => va[q.k] && vb[q.k])
  if (shared.length) parts.push([shared.filter((q) => va[q.k] === vb[q.k]).length / shared.length, 0.5])
  const l = jac(a.likes, b.likes); if (l != null) parts.push([Math.min(1, l * 2), 0.25])
  const s = jac(a.travel_styles, b.travel_styles); if (s != null) parts.push([Math.min(1, s * 2), 0.25])
  if (!parts.length) return null
  const w = parts.reduce((x, [, y]) => x + y, 0)
  let score = parts.reduce((x, [v, y]) => x + v * y, 0) / w
  const clash = (a.likes ?? []).some((x) => (b.dislikes ?? []).includes(LIKE_CLASH[x] ?? '')) || (b.likes ?? []).some((x) => (a.dislikes ?? []).includes(LIKE_CLASH[x] ?? ''))
  if (clash) score -= 0.1
  return Math.max(5, Math.min(99, Math.round(35 + score * 64)))
}
// a like that sits badly with a dislike
const LIKE_CLASH: Record<string, string> = { sunrise: 'early', road_trips: 'long_drives', music: 'crowds', camping: 'cold' }

/** how complete a profile is, 0 to 100, plus the next thing to add */
export function completion(p: { name?: string; avatar_url?: string | null; bio?: string; home_city?: string; travel_styles?: string[]; likes?: string[]; dislikes?: string[]; vibe?: VibeAnswers | null; free_weekends?: string[]; prompts?: unknown[] }, emergency?: boolean) {
  const checks: [boolean, string][] = [
    [!!p.name, 'name'], [!!p.avatar_url, 'photo'], [!!p.bio, 'bio'], [!!p.home_city, 'city'],
    [(p.travel_styles ?? []).length > 0, 'styles'], [(p.likes ?? []).length > 0, 'likes'], [(p.dislikes ?? []).length > 0, 'dislikes'],
    [Object.keys(p.vibe ?? {}).length >= 4, 'vibe'], [(p.free_weekends ?? []).length > 0, 'weekends'], [!!emergency, 'emergency'],
  ]
  const done = checks.filter(([x]) => x).length
  return { pct: Math.round((done / checks.length) * 100), next: checks.find(([x]) => !x)?.[1] ?? null }
}

export const TASTE_COPY = {
  en: {
    l_sunrise: 'Sunrise hikes', l_street_food: 'Street food', l_cafes: 'Cafe hopping', l_music: 'Live music', l_photo: 'Photography', l_camping: 'Camping',
    l_heritage: 'Temples and heritage', l_wildlife: 'Wildlife', l_road_trips: 'Road trips', l_beaches: 'Beaches', l_stars: 'Stargazing', l_markets: 'Local markets',
    d_early: 'Very early starts', d_long_drives: 'Long drives', d_crowds: 'Crowded places', d_party: 'Party trips', d_strict_plan: 'Fixed itineraries', d_dorms: 'Dorm beds', d_cold: 'Very cold weather', d_smoking: 'Smoking in the group',
    q_clock: 'On a trip you are', clock_early: 'Up for sunrise', clock_late: 'Up for the stars',
    q_plan: 'Your ideal day is', plan_planned: 'Planned by the hour', plan_flow: 'Made up as you go',
    q_stay: 'You sleep best in', stay_dorm: 'A hostel dorm', stay_room: 'A private room', stay_tent: 'A tent',
    q_social: 'In a new group you are', social_chatty: 'The one who starts the chat', social_quiet: 'Quiet until you warm up',
    q_pace: 'Your pace is', pace_packed: 'See everything', pace_slow: 'Slow and easy',
    q_spend: 'You usually spend', spend_budget: 'As little as possible', spend_mid: 'Sensibly', spend_comfort: 'For comfort',
  },
  hi: {
    l_sunrise: 'सूर्योदय ट्रेक', l_street_food: 'स्ट्रीट फ़ूड', l_cafes: 'कैफ़े', l_music: 'लाइव म्यूज़िक', l_photo: 'फ़ोटोग्राफ़ी', l_camping: 'कैंपिंग',
    l_heritage: 'मंदिर और विरासत', l_wildlife: 'वन्यजीव', l_road_trips: 'रोड ट्रिप', l_beaches: 'समुद्र तट', l_stars: 'तारे देखना', l_markets: 'स्थानीय बाज़ार',
    d_early: 'बहुत जल्दी उठना', d_long_drives: 'लंबी ड्राइव', d_crowds: 'भीड़', d_party: 'पार्टी ट्रिप', d_strict_plan: 'तय कार्यक्रम', d_dorms: 'डॉर्म बेड', d_cold: 'बहुत ठंड', d_smoking: 'ग्रुप में धूम्रपान',
    q_clock: 'ट्रिप पर आप', clock_early: 'सूर्योदय वाले', clock_late: 'तारों वाले',
    q_plan: 'आपका आदर्श दिन', plan_planned: 'घंटे-घंटे की योजना', plan_flow: 'जैसा मन करे',
    q_stay: 'आपको नींद आती है', stay_dorm: 'हॉस्टल डॉर्म में', stay_room: 'अपने कमरे में', stay_tent: 'टेंट में',
    q_social: 'नए ग्रुप में आप', social_chatty: 'बात शुरू करने वाले', social_quiet: 'धीरे-धीरे खुलने वाले',
    q_pace: 'आपकी रफ़्तार', pace_packed: 'सब कुछ देखना', pace_slow: 'आराम से',
    q_spend: 'आप आमतौर पर खर्च करते हैं', spend_budget: 'कम से कम', spend_mid: 'समझदारी से', spend_comfort: 'आराम के लिए',
  },
} as const
export function tasteLabel(lang: 'en' | 'hi', key: string) { return (TASTE_COPY[lang] as Record<string, string>)[key] ?? (TASTE_COPY.en as Record<string, string>)[key] ?? key }
