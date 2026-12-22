import Storage from 'expo-sqlite/kv-store';

export function readPreference(key) {
  return Storage.getItemSync('cixu.' + key);
}
export function writePreference(key, value) {
  if (value == null) Storage.removeItemSync('cixu.' + key);
  else Storage.setItemSync('cixu.' + key, value);
}
