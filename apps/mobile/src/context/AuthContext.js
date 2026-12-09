import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as SecureStore from '../utils/secureStore';

import { demoLogin, getMe, login, setToken, setUnauthorizedHandler } from '../services/ApiService';
import { logFailure } from '../utils/log';

const TOKEN_KEY = 'avela.session';
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [status, setStatus] = useState('loading'); // loading | signedOut | signedIn
  const [account, setAccount] = useState(null);

  const signOut = useCallback(async () => {
    setToken(null);
    setAccount(null);
    setStatus('signedOut');
    await SecureStore.deleteItemAsync(TOKEN_KEY).catch((e) => logFailure('deleting the session token', e));
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      signOut();
    });
    (async () => {
      const saved = await SecureStore.getItemAsync(TOKEN_KEY).catch((e) => logFailure('reading the session token', e));
      if (!saved) return setStatus('signedOut');
      setToken(saved);
      try {
        setAccount(await getMe());
        setStatus('signedIn');
      } catch (e) {
        // An expired session or no connection at start: show the signed-out app, which still works.
        logFailure('restoring the session', e);
        setToken(null);
        setStatus('signedOut');
      }
    })();
  }, [signOut]);

  const finishSignIn = useCallback(async ({ accessToken }) => {
    setToken(accessToken);
    const me = await getMe();
    // A storage failure only costs the saved session; the resident stays signed in until the app closes.
    await SecureStore.setItemAsync(TOKEN_KEY, accessToken).catch((e) => logFailure('saving the session token', e));
    setAccount(me);
    setStatus('signedIn');
    return me;
  }, []);
  const signIn = useCallback(async (username, password) => finishSignIn(await login(username, password)), [finishSignIn]);
  const signInDemo = useCallback(async (username) => finishSignIn(await demoLogin(username)), [finishSignIn]);

  const value = useMemo(() => ({ status, account, signIn, signInDemo, signOut }),
    [status, account, signIn, signInDemo, signOut]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
