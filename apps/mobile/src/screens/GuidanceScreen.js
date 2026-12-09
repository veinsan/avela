import { Linking, Pressable, View } from 'react-native';
import { MapPin, Phone, ShieldCheck, Wifi } from 'lucide-react-native';

import PartnerSection from '../components/PartnerSection';
import { AppText, Button, Divider, ErrorView, Icon, LoadingView, PageHeader, Screen, Section } from '../components/ui';
import { useArea } from '../context/AreaContext';
import { useLoad } from '../hooks/useLoad';
import { getCafes, getGuidance } from '../services/ApiService';
import { spacing } from '../theme';

const REVIEW = { unreviewed: 'Belum ditinjau tenaga kesehatan', reviewed: 'Sudah ditinjau' };

export default function GuidanceScreen({ navigation }) {
  const guidance = useLoad(() => getGuidance(), []);
  const { area } = useArea();
  const cafes = useLoad(() => (area ? getCafes(area.id) : Promise.resolve(null)), [area && area.id]);
  const items = cafes.data && cafes.data.data ? cafes.data.data : [];

  return (
    <Screen
      refreshing={guidance.refreshing}
      onRefresh={() => {
        guidance.refresh();
        cafes.refresh();
      }}
    >
      <PageHeader title="Panduan perlindungan"
        body="Ringkasan dari publikasi Kementerian Kesehatan. Bukan diagnosis atau nasihat petugas." />
      <Button label="Nomor darurat" kind="danger" icon={Phone} onPress={() => navigation.navigate('Darurat')} />

      {guidance.loading ? <LoadingView /> : null}
      {guidance.error ? <ErrorView message={guidance.error.message} onRetry={guidance.reload} /> : null}
      {(guidance.data ? guidance.data.items : []).map((item) => (
        <Section key={item.id} title={item.title}>
          <AppText>{item.body}</AppText>
          <Pressable accessibilityRole="link" onPress={() => Linking.openURL(item.source.url)} hitSlop={8}
            style={{ minHeight: 40, justifyContent: 'center' }}>
            <AppText variant="label" style={{ textDecorationLine: 'underline' }}>
              Sumber: {item.source.title}
            </AppText>
          </Pressable>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Icon as={ShieldCheck} size={14} color="textMuted" />
            <AppText variant="caption" color="textMuted">
              {REVIEW[item.reviewStatus] || item.reviewStatus}, versi {item.version}
            </AppText>
          </View>
        </Section>
      ))}

      {area ? (
        <Section title="Tempat menunggu di dalam ruangan">
          <AppText color="textMuted">Kafe di sekitar wilayah Anda dari direktori mitra. Bukan anjuran medis.</AppText>
          <PartnerSection envelope={cafes.data} loading={cafes.loading} isEmpty={!items.length}>
            {items.map((c, i) => (
              <View key={c.id} style={{ gap: spacing.md }}>
                {i ? <Divider /> : null}
                <View style={{ gap: 2 }}>
                  <AppText variant="bodyStrong">{c.name}</AppText>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Icon as={MapPin} size={14} color="textMuted" />
                    <AppText variant="caption" color="textMuted" style={{ flexShrink: 1 }}>
                      {c.address || `Kecamatan ${c.district}, alamat tidak ada data`}
                    </AppText>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    {c.wifi ? <Icon as={Wifi} size={14} color="textMuted" /> : null}
                    <AppText variant="caption" color="textMuted">
                      {c.openingHours ? `Jam buka ${c.openingHours}` : 'Jam buka tidak ada data'}{c.wifi ? ', ada Wi-Fi' : ''}
                    </AppText>
                  </View>
                </View>
              </View>
            ))}
            <AppText variant="caption" color="textMuted">Data kafe © kontributor OpenStreetMap (ODbL).</AppText>
          </PartnerSection>
        </Section>
      ) : null}
    </Screen>
  );
}
