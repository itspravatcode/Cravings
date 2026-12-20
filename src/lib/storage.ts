import Storage from 'expo-sqlite/kv-store';

/** Key-value storage for larger, non-secret data (secrets go in SecureStore, see session.ts). */
export const storage = {
  getItem: (key: string) => Storage.getItem(key),
  setItem: (key: string, value: string) => Storage.setItem(key, value),
  removeItem: (key: string) => Storage.removeItem(key).then(() => undefined),
};
