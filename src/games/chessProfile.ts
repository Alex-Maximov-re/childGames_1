const defaults = { effects:true, voice:true, moves:true, danger:false, coords:true, motion:true }
export type Preferences = typeof defaults
type Profile = { world:number, lessons:number[], prefs:Preferences }

export function chessProfile(raw?:Partial<Profile>):Profile {
  const prefs = {...defaults}
  for (const key of Object.keys(defaults) as (keyof Preferences)[]) {
    const value = raw?.prefs?.[key]
    if (typeof value === 'boolean') prefs[key] = value
  }
  return {
    world: [0,1,2,3].includes(raw?.world ?? -1) ? raw?.world ?? 0 : 0,
    lessons: Array.isArray(raw?.lessons) ? [...new Set(raw.lessons.filter(n => Number.isInteger(n) && n>=0 && n<12))] : [],
    prefs,
  }
}
