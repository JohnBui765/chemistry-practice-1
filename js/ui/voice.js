/* Reading names aloud with the device's own voices (Web Speech API: nothing is fetched by the app).
   Ranked as in Drill: Premium, then Enhanced, then Standard; British first among the natural ones; novelty voices left out;
   voices that need internet skipped when offline. */
const SPEECH = typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance === 'function';
const NOVELTY = /^(albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|ralph|kathy|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)\b/i;
function quality(v) {
  const uri = String(v.voiceURI || '').toLowerCase(), name = String(v.name || ''), both = uri + ' ' + name.toLowerCase();
  if (uri.indexOf('eloquence') > -1 || NOVELTY.test(name)) return 0;
  if (/\bpremium\b|\.premium\.|neural|\(natural\)|\bnatural\b/.test(both)) return 3;
  if (/enhanced|siri/.test(both) || /^google /i.test(name) || /ttsbundle\..*-premium/.test(uri)) return 2;
  return 1;
}
function score(v) {
  const q = quality(v), gb = /^en[-_]GB/i.test(v.lang || '') ? 50 : 0;
  return (q >= 2 ? 200 + gb + q * 10 : q * 100 + gb) + (v.localService === false ? 0 : 3);
}
export function bestVoice() {
  if (!SPEECH) return null;
  const vs = (speechSynthesis.getVoices() || []).filter(v => /^en([-_]|$)/i.test(v.lang || '') && quality(v) > 0)
    .filter(v => v.localService !== false || navigator.onLine !== false);
  vs.sort((a, b) => score(b) - score(a));
  return vs[0] || null;
}
export const canSpeak = () => SPEECH;
export function speak(text) {
  if (!SPEECH) return false;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text), v = bestVoice();
  if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-GB';
  u.rate = .9;
  speechSynthesis.speak(u);
  return true;
}
export function init() { if (SPEECH) { speechSynthesis.getVoices(); speechSynthesis.addEventListener && speechSynthesis.addEventListener('voiceschanged', () => {}); } }
