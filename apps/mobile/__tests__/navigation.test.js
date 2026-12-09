import { tabsForRole } from '../src/navigation/RootNavigator';

test('residents and staff get separate tab sets', () => {
  expect(tabsForRole('staff')).toEqual(['Antrean', 'Akun']); // no resident form or report tabs (T-33)
  expect(tabsForRole('resident')).toEqual(['Beranda', 'Laporan', 'Fasilitas', 'Akun']);
  expect(tabsForRole(undefined)).toEqual(tabsForRole('resident'));
});

test('signed out, the app offers only sign-in and the emergency numbers', () => {
  const { stackScreensFor } = require('../src/navigation/RootNavigator');
  expect(stackScreensFor(false)).toEqual(['Masuk', 'Darurat']);
  expect(stackScreensFor(true)[0]).toBe('Tabs');
  expect(stackScreensFor(true)).not.toContain('Masuk'); // otherwise sign-in stays on top after switching accounts
});
