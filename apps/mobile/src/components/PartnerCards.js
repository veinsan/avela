import { Image, Pressable, ScrollView, View } from 'react-native';
import { ArrowRight, Coffee, CupSoda, Soup, Star } from 'lucide-react-native';

import PartnerBadge from './PartnerBadge';
import { AppText, Button, Card, Icon, Row, RowList, Section } from './ui';
import { gutter, rounded, spacing, useTheme } from '../theme';

const SAMPAH = require('../../assets/icons3d/sampah.png');
const RESEP = require('../../assets/icons3d/resep.png');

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
        <View style={{ width: 52, height: 52, borderRadius: rounded.control, backgroundColor: colors.accentSoft,
          alignItems: 'center', justifyContent: 'center' }}>
          <Image source={SAMPAH} accessibilityIgnoresInvertColors style={{ width: 40, height: 40 }} />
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
        <Row image={SAMPAH} title="FlowGanic" onPress={onOpen}
          subtitle={line('Sampah terkelola dan tempat setor', 'FlowGanic', waste)} />
        <Row image={RESEP} title="Veriqu" onPress={onOpen}
          subtitle={line('Resep untuk di rumah', 'Veriqu', recipes)} />
        {cafes ? (
          <Row icon={Coffee} title="Veriqu" onPress={onOpen}
            subtitle={line('Tempat menunggu di dalam ruangan', 'Veriqu', cafes)} />
        ) : null}
      </RowList>
    </Section>
  );
}

const TILE_ICONS = [CupSoda, Soup, Coffee];
const CARD_WIDTH = 200;
const rate = (r) => (r && r.average !== null && r.average !== undefined
  ? `${r.average.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} dari 5` : 'Belum ada nilai');
const portion = (r) => `${r.recipe.servings ? `${r.recipe.servings} porsi, ` : ''}${r.recipe.ingredients.length} bahan`;

// Veriqu's home recipes: a warm banner, then a row of recipe cards to swipe. Same white cards and soft-yellow tiles as the
// FlowGanic card, but a different shape: a menu to browse, not a total to compare. Ratings are the partner's, not advice.
export function RecipeShowcase({ envelope, onOpen }) {
  const { colors } = useTheme();
  const items = ((envelope && envelope.data) || []).slice(0, 5);
  if (!items.length) return null;
  return (
    <View style={{ gap: spacing.lg }}>
      <Card style={{ backgroundColor: colors.accentWash, padding: spacing.lg, gap: spacing.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <View style={{ flex: 1, gap: spacing.sm }}>
            <AppText variant="title">Tinggal di rumah? Coba menu ini</AppText>
            <AppText color="textMuted">Menu hangat dari Veriqu yang bisa dibuat sendiri</AppText>
          </View>
          <Image source={RESEP} accessibilityIgnoresInvertColors style={{ width: 92, height: 92 }} />
        </View>
        <PartnerBadge envelope={envelope} />
      </Card>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} decelerationRate="fast"
        snapToInterval={CARD_WIDTH + spacing.md} style={{ marginHorizontal: -gutter }}
        contentContainerStyle={{ paddingHorizontal: gutter, paddingVertical: spacing.sm, gap: spacing.md }}>
        {items.map((r, i) => (
          <Pressable key={r.id} accessibilityRole="button" onPress={onOpen}
            accessibilityLabel={`${r.name}, ${rate(r.ratingSummary)}, lihat resep`}>
            <Card style={{ width: CARD_WIDTH, padding: spacing.lg, gap: spacing.md, minHeight: 48 }}>
              <View style={{ width: 40, height: 40, borderRadius: rounded.control, backgroundColor: colors.accentSoft,
                alignItems: 'center', justifyContent: 'center' }}>
                <Icon as={TILE_ICONS[i % TILE_ICONS.length]} size={20} />
              </View>
              <AppText variant="bodyStrong" numberOfLines={2}>{r.name}</AppText>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Icon as={Star} size={14} />
                <AppText variant="caption" style={{ fontVariant: ['tabular-nums'] }}>{rate(r.ratingSummary)}</AppText>
              </View>
              <AppText variant="caption" color="textMuted">{portion(r)}</AppText>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start',
                backgroundColor: colors.tonal, borderRadius: rounded.pill, paddingHorizontal: spacing.md,
                minHeight: 32 }}>
                <AppText variant="label">Lihat resep</AppText>
                <Icon as={ArrowRight} size={14} />
              </View>
            </Card>
          </Pressable>
        ))}
        <Pressable accessibilityRole="button" onPress={onOpen}>
          <View style={{ width: CARD_WIDTH, flex: 1, borderRadius: 22, backgroundColor: colors.tonal, padding: spacing.lg,
            alignItems: 'center', justifyContent: 'center', gap: spacing.sm, minHeight: 48 }}>
            <Icon as={ArrowRight} size={22} />
            <AppText variant="bodyStrong">Lihat semua resep</AppText>
          </View>
        </Pressable>
      </ScrollView>
    </View>
  );
}
