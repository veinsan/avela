import { Fragment, useState } from 'react';
import { Image, Linking, Pressable, View } from 'react-native';
import { ChevronDown, ChevronUp, MapPin, Recycle, ShieldCheck, Star, Wifi } from 'lucide-react-native';

import PartnerBadge from '../components/PartnerBadge';
import PartnerSection from '../components/PartnerSection';
import { AppText, Button, Card, Divider, ErrorView, Icon, LoadingView, PageHeader, Row, RowList, Screen, Section } from '../components/ui';
import { useArea } from '../context/AreaContext';
import { useLoad } from '../hooks/useLoad';
import { getCafes, getGuidance, getHomeRecipes, getWasteRecap } from '../services/ApiService';
import { osmHours } from '../utils/format';
import { spacing } from '../theme';

const REVIEW = { unreviewed: 'Belum ditinjau tenaga kesehatan', reviewed: 'Sudah ditinjau' };

const kinds = (list) => list.map((k) => k[0].toUpperCase() + k.slice(1)).join(', ');

// FlowGanic's processors for the chosen area, shown right under the "do not burn waste" guidance card. The list is a
// partner's, not Avela's: it names the source, and an outage collapses to one line (NFR-04).
export function DropoffSection({ area, waste, onPickArea }) {
  const data = waste.data && waste.data.data ? waste.data.data : null;
  const processors = data && data.processors ? data.processors : [];
  const managedKg = data && data.items ? data.items.reduce((sum, i) => sum + i.volumeKg, 0) : 0;
  return (
    <Section title={area ? `Tempat setor sampah di ${area.name}` : 'Tempat setor sampah'}
      action={area ? <PartnerBadge source="FlowGanic" envelope={waste.data} loading={waste.loading} /> : null}>
      {!area ? (
        <>
          <AppText color="textMuted">Pilih wilayah untuk melihat pengolah sampah yang melayani wilayah itu.</AppText>
          <Button label="Pilih wilayah" kind="tonal" onPress={onPickArea} />
        </>
      ) : (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
            <AppText color="textMuted" style={{ flex: 1 }}>
              Pengolah yang melayani wilayah ini, dari mitra FlowGanic.
            </AppText>
            <Image source={require('../../assets/icons3d/sampah.png')} accessibilityIgnoresInvertColors
              style={{ width: 56, height: 56 }} />
          </View>
        <PartnerSection envelope={waste.data} loading={waste.loading} isEmpty={!processors.length}>
          <RowList>
            {processors.map((p) => (
              <Row key={p.id} icon={Recycle} title={p.name} subtitle={`Menerima: ${kinds(p.wasteTypes)}`}
                meta={`Kapasitas ${p.capacityKgPerDay.toLocaleString('id-ID')} kg per hari`} />
            ))}
          </RowList>
          {processors.length && managedKg ? (
            <AppText variant="caption" color="textMuted">
              Tercatat {managedKg.toLocaleString('id-ID')} kg sampah terkelola di wilayah ini. Hubungi pengolah atau
              ajukan penjemputan lewat aplikasi FlowGanic.
            </AppText>
          ) : null}
        </PartnerSection>
        </>
      )}
    </Section>
  );
}

const ratingText = (r) => {
  if (r.average === null) return 'Belum ada nilai';
  const count = r.count === null || r.count === undefined ? '' : `, ${r.count} ulasan`;
  return `${r.average.toLocaleString('id-ID')} dari 5${count}`;
};

function RecipeCard({ recipe }) {
  const [open, setOpen] = useState(false);
  return (
    <Card style={{ padding: spacing.lg, gap: spacing.md }}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }}
        accessibilityLabel={`${recipe.name}, ${open ? 'sembunyikan' : 'tampilkan'} resep`}
        onPress={() => setOpen((v) => !v)} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md,
          minHeight: 48 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="bodyStrong">{recipe.name}</AppText>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Icon as={Star} size={14} color="textMuted" />
            <AppText variant="caption" color="textMuted">{ratingText(recipe.ratingSummary)}</AppText>
          </View>
        </View>
        <Icon as={open ? ChevronUp : ChevronDown} size={20} color="outline" />
      </Pressable>
      {open ? (
        <View style={{ gap: spacing.md }}>
          {recipe.description ? <AppText color="textMuted">{recipe.description}</AppText> : null}
          <AppText variant="label">
            Bahan{recipe.recipe.servings ? ` (${recipe.recipe.servings} porsi)` : ''}
          </AppText>
          {recipe.recipe.ingredients.map((b, i) => <AppText key={i}>{`- ${b}`}</AppText>)}
          <AppText variant="label">Langkah</AppText>
          {recipe.recipe.steps.map((l, i) => <AppText key={i}>{`${i + 1}. ${l}`}</AppText>)}
        </View>
      ) : null}
    </Card>
  );
}

// Veriqu's menu recipes for the days a resident stays indoors. Menu entries from a partner, not medical advice, and
// the section collapses to one line when Veriqu is down (NFR-04).
export function RecipeSection({ recipes }) {
  const items = recipes.data && recipes.data.data ? recipes.data.data : [];
  return (
    <Section title="Resep untuk di rumah"
      action={<PartnerBadge source="Veriqu" envelope={recipes.data} loading={recipes.loading} />}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <AppText color="textMuted" style={{ flex: 1 }}>
          Menu contoh dari mitra Veriqu untuk dibuat sendiri saat tinggal di dalam rumah. Bukan anjuran medis.
        </AppText>
        <Image source={require('../../assets/icons3d/resep.png')} accessibilityIgnoresInvertColors
          style={{ width: 56, height: 56 }} />
      </View>
      <PartnerSection envelope={recipes.data} loading={recipes.loading} isEmpty={!items.length}>
        {items.map((r) => <RecipeCard key={r.id} recipe={r} />)}
      </PartnerSection>
    </Section>
  );
}


export default function GuidanceScreen({ navigation, route }) {
  // Beranda links open the section they name at the top (recipes, dropoff), not the start of the guidance list.
  const focus = route && route.params ? route.params.focus : null;
  const guidance = useLoad(() => getGuidance(), []);
  const { area } = useArea();
  const recipes = useLoad(() => getHomeRecipes(), []);
  const waste = useLoad(() => (area ? getWasteRecap(area.id) : Promise.resolve(null)), [area && area.id]);
  const cafes = useLoad(() => (area ? getCafes(area.id) : Promise.resolve(null)), [area && area.id]);
  const items = cafes.data && cafes.data.data ? cafes.data.data : [];

  return (
    <Screen
      refreshing={guidance.refreshing}
      onRefresh={() => {
        guidance.refresh();
        cafes.refresh();
        recipes.refresh();
        waste.refresh();
      }}
    >
      <PageHeader title="Panduan perlindungan"
        body="Ringkasan dari publikasi Kementerian Kesehatan. Bukan diagnosis atau nasihat petugas." />

      {focus === 'recipes' ? <RecipeSection recipes={recipes} /> : null}
      {focus === 'dropoff' ? (
        <DropoffSection area={area} waste={waste} onPickArea={() => navigation.navigate('PilihWilayah')} />
      ) : null}

      {guidance.loading ? <LoadingView /> : null}
      {guidance.error ? <ErrorView message={guidance.error.message} onRetry={guidance.reload} /> : null}
      {(guidance.data ? guidance.data.items : []).map((item) => (
        <Fragment key={item.id}>
        <Section title={item.title}>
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
        </Fragment>
      ))}

      {/* Partner data below a clear break, so it never reads as part of the Kemenkes guidance. */}
      <View style={{ marginTop: spacing.xxl, gap: spacing.sm }}>
        <Divider />
        <AppText variant="headline" accessibilityRole="header" style={{ marginTop: spacing.lg }}>Dari mitra</AppText>
        <AppText color="textMuted">
          Data dari kelompok lain yang melengkapi panduan di atas, diambil lewat layanan integrasi. Bukan bagian dari
          publikasi Kementerian Kesehatan.
        </AppText>
      </View>

      {focus !== 'recipes' ? <RecipeSection recipes={recipes} /> : null}
      {focus !== 'dropoff' ? (
        <DropoffSection area={area} waste={waste} onPickArea={() => navigation.navigate('PilihWilayah')} />
      ) : null}

      {area ? (
        <Section title="Tempat menunggu di dalam ruangan"
          action={<PartnerBadge source="Veriqu" envelope={cafes.data} loading={cafes.loading} />}>
          <AppText color="textMuted">Kafe di sekitar wilayah Anda dari direktori mitra. Bukan anjuran medis.</AppText>
          <PartnerSection envelope={cafes.data} loading={cafes.loading} isEmpty={!items.length}>
            {items.map((c, i) => (
              <View key={c.id} style={{ gap: spacing.md }}>
                {i ? <Divider /> : null}
                <View style={{ gap: 2 }}>
                  <AppText variant="bodyStrong">{c.name}</AppText>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Icon as={MapPin} size={14} color="textMuted" />
                    <AppText variant="caption" color="textMuted" numberOfLines={2} style={{ flexShrink: 1 }}>
                      {c.address || `Kecamatan ${c.district}, alamat tidak ada data`}
                    </AppText>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    {c.wifi ? <Icon as={Wifi} size={14} color="textMuted" /> : null}
                    <AppText variant="caption" color="textMuted">
                      {c.openingHours ? `Buka ${osmHours(c.openingHours)}` : 'Jam buka tidak ada data'}{c.wifi ? ', ada Wi-Fi' : ''}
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
