// shortcut: localStorage is not secure storage; the web build is only for testing flows on a laptop, never shipped.
export const getItemAsync = async (key) => window.localStorage.getItem(key);
export const setItemAsync = async (key, value) => window.localStorage.setItem(key, value);
export const deleteItemAsync = async (key) => window.localStorage.removeItem(key);
