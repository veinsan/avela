import { View } from 'react-native';
import { ArrowRight, ChefHat, Coffee, Recycle } from 'lucide-react-native';

import PartnerBadge from './PartnerBadge';
import { AppText, Button, Card, Icon, Row, RowList, Section } from './ui';
import { rounded, spacing, useTheme } from '../theme';

const kg = (n) => n.toLocaleString('id-ID');
const cap = (s) => s[0].toUpperCase() + s.slice(1);

// FlowGanic's managed volume as one card: the total, a proportion bar, and a legend per waste type. Bar steps are
// neutral ink tones from the theme, not status colors: a bigger bar says nothing about smoke or health.
export function WasteCard({ area, envelope, onOpenDropoff }) {
  const { colors } = useTheme();
  const items = ((envelope && envelope.data && envelope.data.items) || []).filter((i) => i.volumeKg > 0);
  const total = items.reduce((sum, i) => sum + i.volumeKg, 0);
  const steps = [colors.text, colors.outline, colors.tonalPressed, colors.textMuted];
  return (
    <Card style={{ padding: spacing.lg, gap: spacing.lg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <View style={{ width: 44, height: 44, borderRadius: rounded.control, backgroundColor: colors.accentSoft,
          alignItems: 'center', justifyContent: 'center' }}>
          <Icon as={Recycle} size={22} />
        </View>
        <AppText variant="bodyStrong" style={{ flex: 1 }}>
          Sampah terkelola{area ? ` di ${area.name}` : ''}
        </AppText>
      </View>
      <PartnerBadge envelope={envelope} />
      <View>
        <AppText variant="display" style={{ fontSize: 48, lineHeight: 52, fontVariant: ['tabular-nums'] }}>
          {items.length ? `${kg(total)} kg` : 'Tidak ada data'}
        </AppText>
        <AppText color="textMuted">
          {!items.length ? 'volume belum dilaporkan mitra'
            : envelope.data.period ? `Periode ${envelope.data.period}` : 'terkelola lewat FlowGanic, sudah dikonfirmasi pengolah'}
        </AppText>
      </View>
      {items.length ? (
        <>
          <View accessibilityLabel={`Proporsi: ${items.map((i) => `${i.wasteType} ${kg(i.volumeKg)} kg`).join(', ')}`}
            style={{ flexDirection: 'row', height: 12, gap: 2, borderRadius: rounded.pill, overflow: 'hidden' }}>
            {items.map((i, n) => (
              <View key={i.wasteType} style={{ flex: i.volumeKg, backgroundColor: steps[n % steps.length] }} />
            ))}
          </View>
          <View style={{ gap: spacing.sm }}>
            {items.map((i, n) => (
              <View key={i.wasteType} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
                <View style={{ width: 12, height: 12, borderRadius: 4, backgroundColor: steps[n % steps.length] }} />
                <AppText style={{ flex: 1 }}>{cap(i.wasteType)}</AppText>
                <AppText variant="bodyStrong" style={{ fontVariant: ['tabular-nums'] }}>{kg(i.volumeKg)} kg</AppText>
              </View>
            ))}
          </View>
        </>
      ) : null}
      <Button label="Lihat tempat setor" kind="tonal" icon={ArrowRight} onPress={onOpenDropoff} />
    </Card>
  );
}

// Which partner services feed the app, and whether each is connected right now.
export function PartnersStrip({ waste, recipes, cafes, onOpen }) {
  const line = (text, source, r) => (
    <View style={{ gap: spacing.sm }}>
      <AppText color="textMuted">{text}</AppText>
      <PartnerBadge statusOnly source={source} envelope={r.data} loading={r.loading} />
    </View>
  );
  return (
    <Section title="Terhubung dengan mitra">
      <AppText color="textMuted">
        Avela menarik data dari kelompok lain lewat layanan integrasi. Data pribadi warga tidak dikirim.
      </AppText>
      <RowList>
        <Row icon={Recycle} title="FlowGanic" onPress={onOpen}
          subtitle={line('Sampah terkelola dan tempat setor', 'FlowGanic', waste)} />
        <Row icon={ChefHat} title="Veriqu" onPress={onOpen}
          subtitle={line('Resep untuk di rumah', 'Veriqu', recipes)} />
        {cafes ? (
          <Row icon={Coffee} title="Veriqu" onPress={onOpen}
            subtitle={line('Tempat menunggu di dalam ruangan', 'Veriqu', cafes)} />
        ) : null}
      </RowList>
    </Section>
  );
}
