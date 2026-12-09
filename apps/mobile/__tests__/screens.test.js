import { fireEvent, render, screen } from '@testing-library/react-native';

import PartnerBadge from '../src/components/PartnerBadge';
import { PartnersStrip, RecipeShowcase, WasteCard } from '../src/components/PartnerCards';
import PartnerSection from '../src/components/PartnerSection';
import { authorLine } from '../src/components/ReportParts';
import { osmHours, validateReport } from '../src/utils/format';
import { AppText, TextField } from '../src/components/ui';
import EmergencyScreen from '../src/screens/EmergencyScreen';
import { todayHours, todayIndex } from '../src/screens/FacilitiesScreen';
import { DropoffSection, RecipeSection } from '../src/screens/GuidanceScreen';
import { forecastAhead, forecastTrend, ispuPosition, peakPoint } from '../src/screens/HomeScreen';

test('a partner outage collapses to one line and hides the content', async () => {
  await render(
    <PartnerSection envelope={{ source: 'Veriqu', freshness: 'unavailable', data: null }}>
      <AppText>Masker</AppText>
    </PartnerSection>,
  );
  expect(screen.getByText('Data mitra sedang tidak tersedia.')).toBeTruthy();
  expect(screen.queryByText('Masker')).toBeNull();
});

test('an area the partner does not cover says so instead of reporting an outage', async () => {
  await render(
    <PartnerSection envelope={{ source: 'Veriqu', freshness: 'unavailable', covered: false, data: null }}>
      <AppText>Kafe</AppText>
    </PartnerSection>,
  );
  expect(screen.getByText('Mitra ini baru mencakup wilayah Bandung.')).toBeTruthy();
  expect(screen.queryByText('Data mitra sedang tidak tersedia.')).toBeNull();
});

test('partner data names its source and says when it is a mock or stale', async () => {
  await render(
    <PartnerSection envelope={{ source: 'FlowGanic', freshness: 'stale', isMock: true, data: {},
      retrievedAt: '2026-11-20T02:00:00Z' }}>
      <AppText>Organik</AppText>
    </PartnerSection>,
  );
  expect(screen.getByText('Organik')).toBeTruthy();
  expect(screen.getByText(/Sumber: FlowGanic · Data contoh \(mock\).*Data tersimpan/)).toBeTruthy();
});

test('the emergency screen needs no data and lists 119 and 112', async () => {
  await render(<EmergencyScreen />);
  expect(screen.getByText('Telepon 119')).toBeTruthy();
  expect(screen.getByText('Telepon 112')).toBeTruthy();
  expect(screen.getByText(/bukan pertolongan darurat/)).toBeTruthy();
});

test('forecast shows only future hours', async () => {
  const now = Date.parse('2026-11-20T02:30:00Z');
  const series = [{ validAt: '2026-11-20T02:00:00Z', value: 1 }, { validAt: '2026-11-20T03:00:00Z', value: 2 }];
  expect(forecastAhead(series, now)).toEqual([series[1]]);
});

test('the forecast legend names the highest hour and skips missing ones', () => {
  const points = [{ validAt: 'a', value: null }, { validAt: 'b', value: 30 }, { validAt: 'c', value: 12 }];
  expect(peakPoint(points)).toBe(points[1]);
  expect(peakPoint([{ validAt: 'a', value: null }])).toBeNull();
});

test('the forecast trend compares this hour with the last forecast hour that has a value', () => {
  const now = { value: 30 };
  expect(forecastTrend(now, [{ value: 35 }, { value: 41 }, { value: null }]).word).toBe('naik');
  expect(forecastTrend(now, [{ value: 22 }]).word).toBe('turun');
  expect(forecastTrend(now, [{ value: 30.04 }]).word).toBe('tetap'); // same to one decimal
  expect(forecastTrend({ value: null }, [{ value: 22 }])).toBeNull();
  expect(forecastTrend(now, [{ value: null }])).toBeNull();
});

test('the ISPU scale places a mean inside its own band', () => {
  expect(ispuPosition(0)).toBe(0);
  expect(ispuPosition(15.5)).toBeCloseTo(0.2); // top of Baik
  expect(ispuPosition(35.45)).toBeCloseTo(0.3); // middle of Sedang
  expect(ispuPosition(900)).toBe(1); // off the top stays at the end
});

test("today's hours use WIB and keep unknown apart from closed", async () => {
  const sundayNightUtc = Date.parse('2026-11-22T18:00:00Z'); // Monday 01.00 WIB
  expect(todayIndex(sundayNightUtc)).toBe(0);
  const facility = { schedule: [{ day: 'mon', hours: null }] };
  expect(todayHours(facility, sundayNightUtc)).toBe('Tidak diketahui');
  expect(todayHours({ schedule: null })).toBe('Tidak diketahui');
});

test('a password field starts hidden and can be revealed', async () => {
  await render(<TextField label="Kata sandi" secureTextEntry value="rahasia" />);
  expect(screen.getByLabelText('Kata sandi').props.secureTextEntry).toBe(true);
  await fireEvent.press(screen.getByLabelText('Tampilkan kata sandi'));
  expect(screen.getByLabelText('Kata sandi').props.secureTextEntry).toBe(false);
  expect(screen.getByLabelText('Sembunyikan kata sandi')).toBeTruthy();
});

test('the timeline does not repeat a role the name already carries', () => {
  expect(authorLine('resident', 'Warga Fiktif Satu')).toBe('Warga Fiktif Satu');
  expect(authorLine('staff', 'Dewi')).toBe('Petugas Dewi');
});

test('OpenStreetMap opening hours read in Indonesian', () => {
  expect(osmHours('Mo-Su 10:30-21:30')).toBe('Setiap hari 10.30-21.30');
  expect(osmHours('Mo-Su,PH 07:00-22:00')).toBe('Setiap hari, libur nasional 07.00-22.00');
  expect(osmHours('Mo-Fr 08:00-17:00; Sa 09:00-12:00')).toBe('Sen-Jum 08.00-17.00; Sab 09.00-12.00');
});

test('a report without a facility is still refused', () => {
  expect(validateReport({ areaId: 'bandung', facilityId: null }).facilityId).toBe('Pilih fasilitas tujuan.');
});

const AREA = { id: 'bandung-coblong', name: 'Coblong, Bandung' };
const PROCESSOR = { id: 'bsf', name: 'Rumah Maggot BSF', wasteTypes: ['organik'], capacityKgPerDay: 120 };

test('the drop-off list names each processor, what it accepts, and its source', async () => {
  const waste = { loading: false, data: { source: 'FlowGanic', freshness: 'fresh', isMock: true,
    retrievedAt: '2026-12-09T02:00:00Z', data: { items: [{ wasteType: 'organik', volumeKg: 78 }],
    processors: [PROCESSOR] } } };
  await render(<DropoffSection area={AREA} waste={waste} onPickArea={() => {}} />);
  expect(screen.getByText('Tempat setor sampah di Coblong, Bandung')).toBeTruthy();
  expect(screen.getByText('Rumah Maggot BSF')).toBeTruthy();
  expect(screen.getByText('Menerima: Organik')).toBeTruthy();
  expect(screen.getByText('Kapasitas 120 kg per hari')).toBeTruthy();
  expect(screen.getByText(/Sumber: FlowGanic · Data contoh \(mock\)/)).toBeTruthy();
});

test('a FlowGanic outage leaves one line, and no area asks the resident to pick one', async () => {
  const down = { loading: false, data: { source: 'FlowGanic', freshness: 'unavailable', data: null } };
  const { rerender } = await render(<DropoffSection area={AREA} waste={down} onPickArea={() => {}} />);
  expect(screen.getByText('Data mitra sedang tidak tersedia.')).toBeTruthy();
  await rerender(<DropoffSection area={null} waste={{ loading: false, data: null }} onPickArea={() => {}} />);
  expect(screen.getByText('Pilih wilayah')).toBeTruthy();
});

const RECIPE = { id: 'p1', name: 'Wedang Jahe Sereh', description: 'Jahe dan sereh.',
  ratingSummary: { average: 4.6, count: null },
  recipe: { servings: 2, ingredients: ['50 g jahe'], steps: ['Rebus jahe.'] } };

test('a recipe shows its name and rating, and opens to ingredients and steps on tap', async () => {
  const recipes = { loading: false, data: { source: 'Veriqu', freshness: 'fresh', isMock: false,
    retrievedAt: '2026-12-09T02:00:00Z', data: [RECIPE] } };
  await render(<RecipeSection recipes={recipes} />);
  expect(screen.getByText('Wedang Jahe Sereh')).toBeTruthy();
  expect(screen.getByText('4,6 dari 5')).toBeTruthy();
  expect(screen.queryByText('1. Rebus jahe.')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: /Wedang Jahe Sereh/ }));
  expect(screen.getByText('- 50 g jahe')).toBeTruthy();
  expect(screen.getByText('1. Rebus jahe.')).toBeTruthy();
  expect(screen.getByText(/Sumber: Veriqu/)).toBeTruthy();
});

test('a Veriqu outage leaves one line under the recipes heading', async () => {
  const down = { loading: false, data: { source: 'Veriqu', freshness: 'unavailable', data: null } };
  await render(<RecipeSection recipes={down} />);
  expect(screen.getByText('Resep untuk di rumah')).toBeTruthy();
  expect(screen.getByText('Data mitra sedang tidak tersedia.')).toBeTruthy();
});

const ENV = (over) => ({ source: 'FlowGanic', freshness: 'fresh', isMock: false, data: {}, retrievedAt: '2026-12-09T02:00:00Z', ...over });

test('the partner badge says the partner and one of four statuses in words', async () => {
  const cases = [[ENV(), 'Terhubung'], [ENV({ isMock: true }), 'Data contoh'], [ENV({ freshness: 'stale' }), 'Tersimpan'],
    [ENV({ freshness: 'unavailable', data: null }), 'Tidak tersedia']];
  for (const [envelope, label] of cases) {
    const { unmount } = await render(<PartnerBadge envelope={envelope} />);
    expect(screen.getByText('Mitra: FlowGanic')).toBeTruthy();
    expect(screen.getByText(label)).toBeTruthy();
    await unmount();
  }
});

test('the waste card shows the total and one legend line per waste type', async () => {
  const envelope = ENV({ data: { items: [{ wasteType: 'organik', volumeKg: 46 }, { wasteType: 'anorganik', volumeKg: 1250 },
    { wasteType: 'residu', volumeKg: 0 }] } });
  await render(<WasteCard area={{ id: 'a', name: 'Coblong, Bandung' }} envelope={envelope} onOpenDropoff={() => {}} />);
  expect(screen.getByText('Sampah terkelola di Coblong, Bandung')).toBeTruthy();
  expect(screen.getByText('1.296 kg')).toBeTruthy();
  expect(screen.getByText('Organik')).toBeTruthy();
  expect(screen.getByText('46 kg')).toBeTruthy();
  expect(screen.getByText('Anorganik')).toBeTruthy();
  expect(screen.queryByText('Residu')).toBeNull();
  expect(screen.getByText('Lihat tempat setor')).toBeTruthy();
});

test('a waste card without volumes says so in words', async () => {
  await render(<WasteCard envelope={ENV({ data: { items: [] } })} onOpenDropoff={() => {}} />);
  expect(screen.getByText('Tidak ada data')).toBeTruthy();
});

test('the partner strip lists both partners with their status and opens guidance', async () => {
  const onOpen = jest.fn();
  await render(<PartnersStrip waste={{ data: ENV() }} recipes={{ data: ENV({ source: 'Veriqu', isMock: true }) }} onOpen={onOpen} />);
  expect(screen.getByText('Avela menarik data dari kelompok lain lewat layanan integrasi. Data pribadi warga tidak dikirim.')).toBeTruthy();
  expect(screen.getByText('Terhubung')).toBeTruthy();
  expect(screen.getByText('Data contoh')).toBeTruthy();
  await fireEvent.press(screen.getByText('Veriqu'));
  expect(onOpen).toHaveBeenCalled();
});

const MENU = (id, name, average, servings = 2) => ({ id, name, description: 'Hangat.',
  ratingSummary: { average, count: null }, recipe: { servings, ingredients: ['a', 'b', 'c'], steps: ['x'] } });

test('the recipe showcase shows a card per recipe with rating, portions, and opens guidance', async () => {
  const onOpen = jest.fn();
  const envelope = ENV({ source: 'Veriqu', data: [MENU('1', 'Es Teh Leci', 4.8), MENU('2', 'Teh Tarik', null, null)] });
  await render(<RecipeShowcase envelope={envelope} onOpen={onOpen} />);
  expect(screen.getByText('Tinggal di rumah? Coba menu ini')).toBeTruthy();
  expect(screen.getByText('Es Teh Leci')).toBeTruthy();
  expect(screen.getByText('4,8 dari 5')).toBeTruthy();
  expect(screen.getByText('2 porsi, 3 bahan')).toBeTruthy();
  expect(screen.getByText('Belum ada nilai')).toBeTruthy();
  expect(screen.getByText('3 bahan')).toBeTruthy(); // no servings given: only the ingredient count
  await fireEvent.press(screen.getByLabelText('Es Teh Leci, 4,8 dari 5, lihat resep'));
  await fireEvent.press(screen.getByText('Lihat semua resep'));
  expect(onOpen).toHaveBeenCalledTimes(2);
});

test('the recipe showcase shows at most five recipes', async () => {
  const data = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((n) => MENU(n, `Resep ${n}`, 4));
  await render(<RecipeShowcase envelope={ENV({ source: 'Veriqu', data })} onOpen={() => {}} />);
  expect(screen.getByText('Resep e')).toBeTruthy();
  expect(screen.queryByText('Resep f')).toBeNull();
});

test('a Veriqu outage leaves one line instead of the recipe showcase', async () => {
  const down = { source: 'Veriqu', freshness: 'unavailable', data: null };
  await render(<PartnerSection envelope={down}><RecipeShowcase envelope={down} onOpen={() => {}} /></PartnerSection>);
  expect(screen.getByText('Data mitra sedang tidak tersedia.')).toBeTruthy();
  expect(screen.queryByText('Tinggal di rumah? Coba menu ini')).toBeNull();
});
