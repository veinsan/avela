import { useRef, useState } from 'react';
import { Image, View } from 'react-native';
import { LogIn, Stethoscope, UserRound } from 'lucide-react-native';

import { Button, ErrorView, PageHeader, Row, RowList, Screen, Section, SimulationLabel, SunMark, TextField }
  from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { validateLogin } from '../utils/format';
import { colors, gutter, spacing } from '../theme';

// Seeded synthetic accounts (services/core/app/seed.py) for one-tap sign-in during the class demo.
export const DEMO_ACCOUNTS = [
  { username: 'warga1', name: 'Warga Fiktif Satu', detail: 'Warga', icon: UserRound },
  { username: 'warga2', name: 'Warga Fiktif Dua', detail: 'Warga', icon: UserRound },
  { username: 'petugas1', name: 'Petugas Simulasi A', detail: 'Puskesmas Simulasi Avela A, Pekanbaru', icon: Stethoscope },
  { username: 'petugas2', name: 'Petugas Simulasi B', detail: 'Klinik Simulasi Avela B, Palangka Raya', icon: Stethoscope },
  { username: 'petugas3', name: 'Petugas Simulasi C', detail: 'Puskesmas Simulasi Avela C, Bandung', icon: Stethoscope },
];

export default function LoginScreen({ navigation }) {
  const { signIn, signInDemo } = useAuth();
  const [demoBusy, setDemoBusy] = useState(null);
  const [demoFailure, setDemoFailure] = useState(null);
  const [form, setForm] = useState({ username: '', password: '' });
  const [errors, setErrors] = useState({});
  const [failure, setFailure] = useState(null);
  const [busy, setBusy] = useState(false);
  const passwordRef = useRef(null);

  async function submit() {
    const found = validateLogin(form);
    setErrors(found);
    setFailure(null);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      await signIn(form.username.trim(), form.password);
      if (navigation.canGoBack()) navigation.goBack();
    } catch (e) {
      setFailure(e.message); // typed values stay in the form
    } finally {
      setBusy(false);
    }
  }

  async function demo(username) {
    setDemoFailure(null);
    setDemoBusy(username);
    try {
      await signInDemo(username);
      if (navigation.canGoBack()) navigation.goBack();
    } catch (e) {
      setDemoFailure(e.status === 404
        ? 'Masuk cepat belum dinyalakan di server. Masuk dengan nama pengguna dan kata sandi di bawah.'
        : e.message);
    } finally {
      setDemoBusy(null);
    }
  }

  return (
    <Screen>
      <View style={{ marginHorizontal: -gutter, marginTop: -spacing.lg, marginBottom: spacing.xl, paddingTop: spacing.lg,
        alignItems: 'center', backgroundColor: colors.accentWash, borderBottomLeftRadius: 32, borderBottomRightRadius: 32,
        overflow: 'hidden' }}>
        <SunMark size={110} style={{ position: 'absolute', left: -30, top: -24 }} />
        <Image source={require('../../assets/illustrations/window.png')} accessibilityIgnoresInvertColors
          resizeMode="contain" style={{ width: 220, height: 168 }} />
      </View>
      <PageHeader title="Masuk ke Avela"
        body="Kirim keluhan dari rumah dan baca tanggapan petugas, tanpa harus keluar menembus asap." />
      <Section title="Masuk cepat sebagai akun demo">
        <RowList>
          {DEMO_ACCOUNTS.map((a) => (
            <Row key={a.username} icon={a.icon} title={a.name} subtitle={a.detail}
              meta={demoBusy === a.username ? 'Sedang masuk' : a.username}
              accessibilityLabel={`Masuk sebagai ${a.name}`}
              onPress={demoBusy ? undefined : () => demo(a.username)} />
          ))}
        </RowList>
        {demoFailure ? <ErrorView message={demoFailure} /> : null}
      </Section>
      <Section title="Atau masuk dengan kata sandi">
        <TextField
          label="Nama pengguna"
          value={form.username}
          onChangeText={(username) => setForm({ ...form, username })}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="username"
          textContentType="username"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => passwordRef.current && passwordRef.current.focus()}
          error={errors.username}
          style={{ marginTop: spacing.sm }}
        />
        <TextField
          label="Kata sandi"
          value={form.password}
          onChangeText={(password) => setForm({ ...form, password })}
          inputRef={passwordRef}
          secureTextEntry
          autoComplete="password"
          textContentType="password"
          returnKeyType="go"
          error={errors.password}
          onSubmitEditing={submit}
          style={{ marginTop: spacing.lg }}
        />
        {failure ? <ErrorView message={failure} /> : null}
        <Button label="Masuk" icon={LogIn} onPress={submit} loading={busy} style={{ marginTop: spacing.xl }} />
      </Section>
      <SimulationLabel text="Akun dan petugas adalah simulasi tugas kuliah." style={{ marginTop: spacing.lg }} />
    </Screen>
  );
}
