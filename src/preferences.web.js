export function readPreference(key) {
  return globalThis.localStorage?.getItem('cixu.' + key);
}
export function writePreference(key, value) {
  if (value == null) globalThis.localStorage?.removeItem('cixu.' + key);
  else globalThis.localStorage?.setItem('cixu.' + key, value);
}
