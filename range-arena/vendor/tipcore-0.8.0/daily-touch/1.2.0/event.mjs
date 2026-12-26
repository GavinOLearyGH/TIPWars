import {clockMs, instantMs, participationDate} from './calendar.mjs';
import {DAILY_TOUCH_VERSION} from './version.mjs';
export {DAILY_TOUCH_VERSION};
// Explicit versioned eligibility. Registry membership alone never qualifies.
export const LEGACY_DAILY_TOUCH_VERSION = '1.0.0';
export const QUALIFYING_ACTIVITIES = Object.freeze({
  tippuzzle: 'daily-puzzle-completed',
  tipdots: 'hole-completed',
  tip7: 'guided-session-completed',
  tiplinks: 'hole-completed',
  tipdaily: 'daily-challenge-hole-completed',
  tipwars: 'campaign-day-completed',
  'tipwars-arena': 'match-completed',
  tipcoach: Object.freeze(['drill-completed','coaching-journal-entry']),
  tip9: 'practice-session-completed'
});
const pilotIds = Object.freeze(['tippuzzle','tipdots','tip7']);
export const contractVersionFor = productId => !Object.hasOwn(QUALIFYING_ACTIVITIES,productId)?undefined:pilotIds.includes(productId)?LEGACY_DAILY_TOUCH_VERSION:productId==='tipwars-arena'?DAILY_TOUCH_VERSION:'1.1.0';
export const activityTypesFor = productId => Object.hasOwn(QUALIFYING_ACTIVITIES,productId)?[].concat(QUALIFYING_ACTIVITIES[productId]):[];
const fields = Object.freeze(['contractVersion','eventId','productId','pillarId','activityType','completedAt','participationDate']);
// Contract-owned historical identities, not discovery policy. Never retire an event identity with a launcher.
const pillars = Object.freeze({tiplinks:'golf',tipdaily:'golf',tipwars:'games','tipwars-arena':'games',tipdots:'games',tippuzzle:'games',tipcoach:'tipos',tip7:'tipos',tip9:'tipos'});
const idPattern = /^[a-z][a-z0-9-]{0,63}:[a-f0-9]{64}$/;
function qualifies(productId, activityType) {
  return typeof productId==='string' && Object.hasOwn(QUALIFYING_ACTIVITIES,productId) && Object.hasOwn(pillars,productId) && activityTypesFor(productId).includes(activityType);
}
export function validateEvent(event, now = Date.now()) {
  try {
    clockMs(now);
    if (!event || Object.getPrototypeOf(event)!==Object.prototype ||
        Reflect.ownKeys(event).length!==fields.length || !fields.every(k=>{const d=Object.getOwnPropertyDescriptor(event,k);return d?.enumerable===true && Object.hasOwn(d,'value');})) return false;
    if (event.contractVersion!==contractVersionFor(event.productId) || !qualifies(event.productId,event.activityType)) return false;
    if (event.pillarId!==pillars[event.productId]) return false;
    if (typeof event.eventId!=='string' || idPattern.exec(event.eventId)?.[0]!==event.eventId || !event.eventId.startsWith(event.productId+':')) return false;
    const completed = instantMs(event.completedAt);
    return completed<=now && event.participationDate===participationDate(completed);
  } catch { return false; }
}
export function canonicalEvent(event, now = Date.now()) {
  if (!validateEvent(event,now)) throw new TypeError('Invalid Daily Touch event');
  return Object.freeze(Object.fromEntries(fields.map(k=>[k,event[k]])));
}
export function sameEvent(a,b) { return fields.every(k=>a[k]===b[k]); }
// Caller supplies a stable, product-owned ID for ONE genuine completion, not an
// account, save, score, board, health detail, clock or event notification ID.
// The key is never persisted/sent by TIPCore. SHA-256 is deduplication, not proof.
export async function createEvent({productId,activityType,completionKey,completedAt}, {now=Date.now(), crypto=globalThis.crypto}={}) {
  clockMs(now);
  if (!qualifies(productId,activityType) || typeof completionKey!=='string' ||
      completionKey.length<1 || completionKey.length>180 || /^[a-zA-Z0-9._:-]+$/.exec(completionKey)?.[0]!==completionKey) throw new TypeError('Invalid completion identity');
  const completed=instantMs(completedAt);
  if (completed>now) throw new TypeError('Future completion');
  if (!crypto?.subtle) throw new Error('Daily Touch requires a secure cryptographic context');
  const bytes = new TextEncoder().encode(JSON.stringify(['tipcore.daily-touch.v1',productId,activityType,completionKey]));
  const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  return canonicalEvent({contractVersion:contractVersionFor(productId),eventId:productId+':'+hash,
    productId,pillarId:pillars[productId],activityType,completedAt,
    participationDate:participationDate(completed)},now);
}
export const dailyTouchRegistryVersion = '2.1.0';
export const orderedProductIds = Object.freeze(['tiplinks','tipdaily','tipwars','tipwars-arena','tipdots','tippuzzle','tipstudio','tipcoach','tip7','tip9']);
export const orderedPillarIds = Object.freeze(['golf','games','studio','tipos']);
