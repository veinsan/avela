import { View } from 'react-native';
import { CircleAlert, CircleCheck, FlaskConical, Link2, Loader } from 'lucide-react-native';

import { AppText, Icon } from './ui';
import { rounded, spacing, useTheme } from '../theme';

// Status in words and an icon, never by color alone. Information blue means connected; warning means the data is
// stored or missing; a labelled sample stays neutral. None of these colors says anything about smoke or waste.
export function partnerStatus(envelope, loading) {
  if (loading) return { label: 'Memuat', icon: Loader, color: 'textMuted' };
  if (envelope && envelope.covered === false) return { label: 'Hanya Bandung', icon: Link2, color: 'textMuted' };
  if (!envelope || envelope.freshness === 'unavailable' || !envelope.data) {
    return { label: 'Tidak tersedia', icon: CircleAlert, color: 'warning' };
  }
  if (envelope.isMock) return { label: 'Data contoh', icon: FlaskConical, color: 'textMuted' };
  if (envelope.freshness === 'stale') return { label: 'Tersimpan', icon: CircleAlert, color: 'warning' };
  return { label: 'Terhubung', icon: CircleCheck, color: 'information' };
}

// A small outline pill: which partner the data comes from, and whether it is live. Fits the `action` slot of Section.
// statusOnly drops the name for rows that already carry it.
export default function PartnerBadge({ envelope, source, loading = false, statusOnly = false }) {
  const { colors } = useTheme();
  const name = source || (envelope && envelope.source) || 'mitra';
  const status = partnerStatus(envelope, loading);
  return (
    <View
      accessible
      accessibilityLabel={`Mitra: ${name}. ${status.label}`}
      style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', alignSelf: 'flex-start',
        columnGap: spacing.sm, rowGap: 2, borderRadius: rounded.pill, borderWidth: 1, borderColor: colors.outline,
        paddingHorizontal: spacing.md, paddingVertical: 4 }}
    >
      {statusOnly ? null : (
        <>
          <Icon as={Link2} size={14} color="textMuted" />
          <AppText variant="label">Mitra: {name}</AppText>
          <View style={{ width: 1, height: 14, backgroundColor: colors.divider }} />
        </>
      )}
      <Icon as={status.icon} size={14} color={status.color} />
      <AppText variant="label" color={status.color}>{status.label}</AppText>
    </View>
  );
}
