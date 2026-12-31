export function resolveGear(p, config, loadout) {
  const out = {};
  Object.entries(loadout || {}).forEach(([slot, uid]) => {
    const gi = p.gear.find((g) => g.uid === uid);
    const def = gi && config?.gear?.find((g) => g.id === gi.id);
    if (def && def.slot === slot) out[slot] = def;
  });
  return out;
}
export function holderOf(p, uid) {
  if (Object.values(p.loadout || {}).includes(uid)) return "Boss";
  const c = p.crew.find((x) => Object.values(x.loadout || {}).includes(uid));
  return c ? c.name : null;
}
export function holderIdOf(p, uid) {
  if (Object.values(p.loadout || {}).includes(uid)) return "boss";
  const c = p.crew.find((x) => Object.values(x.loadout || {}).includes(uid));
  return c ? c.id : null;
}
export function moodOf(p) {
  const now = Date.now() / 1000;
  const last = p.log?.[0];
  const recent = last && now - last.t < 900;
  if (recent && last.kind === "bad") return "angry";
  if (p.raid || p.heat >= 60) return "nervous";
  if (recent && last.kind === "good") return "happy";
  return "cocky";
}
export const MOOD_LABEL = { angry: "Vexed after a hit", nervous: "Sweating the heat", happy: "Feeling the payday", cocky: "Cool and cocky" };
