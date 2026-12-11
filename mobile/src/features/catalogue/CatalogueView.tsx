import { useEffect, useMemo, useState } from 'react';
import * as ExpoLocation from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { fetchCars } from '@/api/cars';
import { geocodeAddress } from '@/api/geocode';
import { toUserMessage } from '@/api/errors';
import { Location, PublicCar } from '@/api/types';
import { Avatar } from '@/components/Avatar';
import { Button, IconButton } from '@/components/Button';
import { ManufacturerBelt } from '@/components/ManufacturerBelt';
import { SearchPanel } from '@/components/SearchPanel';
import { CardListSkeleton } from '@/components/Skeleton';
import { EmptyView, ErrorView } from '@/components/StateViews';
import { useAsync } from '@/hooks/useAsync';
import { lt } from '@/i18n/lt';
import { colors, radius, spacing, TAB_BAR_SPACE, typography } from '@/theme';
import { vilniusDateOf } from '@/features/booking/vilniusTime';
import { addDays, IsoDate } from '@/utils/isoDate';
import { formatDateCompact } from '@/utils/format';
import { CarCard } from './CarCard';
import { DateRange } from './dateRange';
import { DateRangeSheet } from './DateRangeSheet';
import { CatalogueFilters, countActiveFilters, EMPTY_FILTERS, toQuery } from './filters';
import { LocationSheet } from './LocationSheet';
import { SORT_ORDERS, sortCars, sortNearest, SortOrder } from './sorting';

type Props = {
  filters: CatalogueFilters;
  onChangeFilters: (filters: CatalogueFilters) => void;
  onOpenCar: (car: PublicCar) => void;
  // Jei neperduota, filtrų mygtukas nerodomas.
  onOpenFilters?: () => void;
  // Padaliniai paėmimo vietos pasirinkimui ir markės gamintojų juostai (iš realaus automobilių sąrašo).
  locations?: Location[];
  // Padalinių sąrašo užkrovimo būsena ir pakartojimas (perduodama vietos pasirinkimo lapui).
  locationsStatus?: 'loading' | 'error' | 'success';
  onRetryLocations?: () => void;
  brands?: string[];
  // true – markių sąrašo užkrauti nepavyko; vietoje gamintojų juostos rodomas pranešimas.
  brandsFailed?: boolean;
  onRetryBrands?: () => void;
  // Kortelės prieinamumo užuomina, kai paspaudimas daro ką kita nei numatyta.
  carHint?: string;
  onOpenAccount?: () => void;
  // Prisijungusio kliento inicialai ir vardas: vietoje paskyros piktogramos rodomas avataras.
  account?: { initials: string; name: string } | null;
  today?: IsoDate;
  // true – šiandien jau po paskutinės paėmimo valandos: šiandienos pasirinkti nebegalima.
  todayClosed?: boolean;
};

// Paskyros mygtukas viršuje: prisijungus – avataras su inicialais (kaip paskyroje), kitaip – piktograma.
function AccountButton({ account, onPress }: Readonly<{ account: Props['account']; onPress: () => void }>) {
  if (!account) {
    return <IconButton icon="person-outline" accessibilityLabel={lt.catalogue.account} onPress={onPress} testID="open-account" />;
  }
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={lt.catalogue.accountSignedIn(account.name)}
      hitSlop={8}
      testID="open-account"
      style={({ pressed }) => [pressed && styles.avatarPressed]}
    >
      <Avatar initials={account.initials} size={48} />
    </Pressable>
  );
}

// Paieškos skydelio pasirinkimai, kol nepaspausta „Ieškoti“.
type Criteria = Pick<CatalogueFilters, 'vietos_id' | 'date_from' | 'date_to'>;

function criteriaOf(filters: CatalogueFilters): Criteria {
  return { vietos_id: filters.vietos_id, date_from: filters.date_from, date_to: filters.date_to };
}

// Pagrindinis ekranas: paieškos skydelis, gamintojų juosta ir automobilių kortelės.
export function CatalogueView({
  filters,
  onChangeFilters,
  onOpenCar,
  onOpenFilters,
  locations = [],
  locationsStatus = 'success',
  onRetryLocations,
  brands = [],
  brandsFailed = false,
  onRetryBrands,
  carHint,
  onOpenAccount,
  account = null,
  today = vilniusDateOf(Date.now()),
  todayClosed = false,
}: Props) {
  const [sortOrder, setSortOrder] = useState<SortOrder | 'closest'>('recommended');
  const [sortOpen, setSortOpen] = useState(false);
  const [criteria, setCriteria] = useState<Criteria>(criteriaOf(filters));
  const [openSheet, setOpenSheet] = useState<'location' | 'dates' | null>(null);

  // Jei filtrai pakeičiami kitur (pvz. išvalomi), skydelis rodo tą patį.
  useEffect(() => {
    setCriteria({ vietos_id: filters.vietos_id, date_from: filters.date_from, date_to: filters.date_to });
  }, [filters.vietos_id, filters.date_from, filters.date_to]);

  // Filtrų tekstinė forma naudojama kaip priklausomybė: užklausa kartojama tik pasikeitus filtrams.
  const queryKey = JSON.stringify(toQuery(filters));
  const cars = useAsync((signal) => fetchCars(toQuery(filters), signal), [queryKey]);

  const permission = useAsync(
    async () => sortOpen ? (await ExpoLocation.getForegroundPermissionsAsync()).granted : false,
    [sortOpen],
  );
  const addressKey = useMemo(() => cars.data?.length ? JSON.stringify(
    [...new Set(cars.data.flatMap((car) => car.lokacija?.adresas ? [car.lokacija.adresas] : []))].sort(),
  ) : null, [cars.data]);
  const nearest = useAsync(async (signal) => {
    if (sortOrder !== 'closest' || addressKey === null) return null;
    if (!(await ExpoLocation.getForegroundPermissionsAsync()).granted) return { kind: 'denied' } as const;
    const addresses: string[] = JSON.parse(addressKey);
    if (!addresses.length) return null;
    const position = await ExpoLocation.getCurrentPositionAsync({ accuracy: ExpoLocation.Accuracy.Balanced });
    if (signal.aborted) return null;
    const coordinates = await Promise.all(addresses.map(async (address) => {
      try {
        return [address, await geocodeAddress(address, signal)] as const;
      } catch {
        return [address, null] as const;
      }
    }));
    return {
      kind: 'ready',
      position: { lat: position.coords.latitude, lng: position.coords.longitude },
      branches: new Map(coordinates),
    } as const;
  }, [sortOrder, addressKey]);

  const permissionRevoked = nearest.data?.kind === 'denied' || (sortOpen && permission.data === false);
  useEffect(() => {
    if (sortOrder === 'closest' && permissionRevoked) setSortOrder('recommended');
  }, [permissionRevoked, sortOrder]);

  const nearestCars = useMemo(() => {
    if (!cars.data || nearest.data?.kind !== 'ready') return null;
    return sortNearest(cars.data, nearest.data.position, nearest.data.branches);
  }, [cars.data, nearest.data]);

  const sorted = useMemo(() => {
    if (!cars.data) return [];
    if (sortOrder !== 'closest') return sortCars(cars.data, sortOrder);
    return nearestCars ?? sortCars(cars.data, 'recommended');
  }, [cars.data, nearestCars, sortOrder]);
  const showNearestStatus = sortOrder === 'closest' && addressKey !== null && !permissionRevoked;
  const topPickIds = useMemo(() => new Set(
    cars.data && cars.data.length >= 4
      ? sortCars(cars.data, 'recommended').slice(0, 3).map((car) => car.automobilio_id)
      : [],
  ), [cars.data]);
  const activeCount = countActiveFilters({ ...filters, date_from: null, date_to: null });
  const filterLabel = activeCount > 0 ? `${lt.catalogue.filters} (${activeCount})` : lt.catalogue.filters;
  const place = locations.find((item) => item.vietos_id === criteria.vietos_id);
  const range: DateRange = criteria.date_from || criteria.date_to
    ? { from: criteria.date_from, to: criteria.date_to }
    : todayClosed
      ? { from: addDays(today, 1), to: addDays(today, 2) }
      : { from: today, to: addDays(today, 1) };

  const header = (
    <View>
      <View style={styles.topBar}>
        <Text style={styles.heading} accessibilityRole="header">
          {lt.search.heading}
        </Text>
        {onOpenAccount ? <AccountButton account={account} onPress={onOpenAccount} /> : null}
      </View>
      <View style={styles.padded}>
        <SearchPanel
          locationLabel={lt.search.location}
          locationValue={place ? place.pavadinimas : lt.search.anyLocation}
          locationEmpty={!place}
          fromLabel={lt.search.from}
          fromValue={range.from ? formatDateCompact(range.from) : lt.search.chooseDate}
          toLabel={lt.search.to}
          toValue={range.to ? formatDateCompact(range.to) : lt.search.chooseDate}
          datesEmpty={!range.from || !range.to}
          searchLabel={lt.search.submit}
          onPressLocation={() => setOpenSheet('location')}
          onPressDates={() => setOpenSheet('dates')}
          // Paieška pritaiko skydelio pasirinkimus; kiti filtrai (markė, kuras ir kt.) lieka kaip buvę.
          onSearch={() => onChangeFilters({ ...filters, ...criteria, date_from: range.from, date_to: range.to })}
          searching={cars.refreshing}
        />
      </View>

      {brandsFailed ? (
        <View style={[styles.padded, styles.belt, styles.notice]}>
          <Text style={styles.noticeText} accessibilityRole="alert" testID="brands-error">
            {lt.catalogue.brandsFailed}
          </Text>
          {onRetryBrands ? <Button label={lt.common.retry} onPress={onRetryBrands} variant="secondary" testID="brands-retry" /> : null}
        </View>
      ) : brands.length > 0 ? (
        <View style={styles.belt}>
          <ManufacturerBelt
            brands={brands}
            selected={filters.marke}
            onSelect={(brand) => onChangeFilters({ ...filters, marke: brand })}
            allLabel={lt.brands.all}
          />
        </View>
      ) : null}

      <View style={styles.toolbar}>
        <Pressable
          onPress={() => setSortOpen((open) => !open)}
          accessibilityRole="button"
          accessibilityLabel={`${lt.catalogue.sortLabel}: ${lt.catalogue.sort[sortOrder]}`}
          accessibilityState={{ expanded: sortOpen }}
          style={styles.sortSelect}
          testID="sort-select"
        >
          <Text style={styles.sortValue}>{lt.catalogue.sort[sortOrder]}</Text>
          <Ionicons name={sortOpen ? 'chevron-up' : 'chevron-down'} size={18} color={colors.primary} />
        </Pressable>
        {onOpenFilters ? (
          <Button label={filterLabel} onPress={() => { setSortOpen(false); onOpenFilters(); }} variant="secondary" icon="options-outline" style={styles.filterControl} testID="open-filters" />
        ) : null}
      </View>
      {showNearestStatus && nearest.status === 'loading' && (
        <Text accessibilityLiveRegion="polite" style={styles.sortValue}>{lt.catalogue.nearestLoading}</Text>
      )}
      {showNearestStatus && nearest.status !== 'loading' && !nearestCars && (
        <ErrorView message={lt.catalogue.nearestError} onRetry={nearest.reload} />
      )}
      {sortOpen ? (
        <View style={styles.sortMenu}>
          {(permission.data && !permissionRevoked ? [...SORT_ORDERS, 'closest' as const] : SORT_ORDERS).map((order) => (
            <Pressable
              key={order}
              accessibilityRole="radio"
              accessibilityLabel={lt.catalogue.sort[order]}
              accessibilityState={{ checked: order === sortOrder }}
              onPress={() => { setSortOrder(order); setSortOpen(false); }}
              style={[styles.sortOption, order === sortOrder && styles.sortSelected]}
              testID={`sort-${order}`}
            >
              <Text style={typography.bodyStrong}>{lt.catalogue.sort[order]}</Text>
              {order === sortOrder ? <Ionicons name="checkmark" size={20} color={colors.primary} /> : null}
            </Pressable>
          ))}
        </View>
      ) : null}
      <Text style={styles.count} accessibilityLiveRegion="polite">
        {cars.status === 'success' ? lt.catalogue.found(sorted.length) : ' '}
      </Text>
      {cars.status === 'success' && cars.error ? (
        // Atnaujinti nepavyko: ankstesni automobiliai lieka sąraše, o priežastis ir pakartojimas rodomi čia.
        <View style={[styles.padded, styles.notice]}>
          <Text style={styles.noticeText} accessibilityRole="alert" testID="cars-refresh-error">
            {`${lt.catalogue.refreshFailed} ${toUserMessage(cars.error)}`}
          </Text>
          <Button label={lt.common.retry} onPress={cars.reload} variant="secondary" testID="cars-refresh-retry" />
        </View>
      ) : null}
    </View>
  );

  // Sąrašo vietoje rodoma viena iš būsenų: griaučiai, klaida arba „nerasta“.
  const emptyState =
    cars.status === 'loading' ? (
      <CardListSkeleton label={lt.common.loading} cardHeight={306} />
    ) : cars.status === 'error' ? (
      <ErrorView message={toUserMessage(cars.error)} onRetry={cars.reload} />
    ) : (
      <EmptyView
        title={lt.catalogue.emptyTitle}
        message={lt.catalogue.emptyMessage}
        icon="car-sport-outline"
        actionLabel={activeCount > 0 ? lt.catalogue.clearFilters : undefined}
        onAction={() => onChangeFilters(EMPTY_FILTERS)}
      />
    );

  return (
    <View style={styles.fill}>
      <FlatList
        data={cars.status === 'success' ? sorted : []}
        keyExtractor={(car) => String(car.automobilio_id)}
        renderItem={({ item }) => (
          <View style={styles.padded}>
            <CarCard car={item} topPick={topPickIds.has(item.automobilio_id)} onPress={() => onOpenCar(item)} accessibilityHint={carHint} />
          </View>
        )}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={cars.refreshing} onRefresh={cars.reload} tintColor={colors.primary} />}
        ListHeaderComponent={header}
        ListEmptyComponent={emptyState}
        keyboardShouldPersistTaps="handled"
        testID="car-list"
      />

      <LocationSheet
        visible={openSheet === 'location'}
        locations={locations}
        status={locationsStatus}
        onRetry={onRetryLocations}
        selectedId={criteria.vietos_id}
        onSelect={(vietos_id) => {
          setCriteria({ ...criteria, vietos_id });
          setOpenSheet(null);
        }}
        onClose={() => setOpenSheet(null)}
      />
      <DateRangeSheet
        visible={openSheet === 'dates'}
        range={range}
        today={today}
        todayClosed={todayClosed}
        onConfirm={(next) => {
          setCriteria({ ...criteria, date_from: next.from, date_to: next.to });
          setOpenSheet(null);
        }}
        onClose={() => setOpenSheet(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  list: { paddingBottom: TAB_BAR_SPACE, flexGrow: 1 },
  padded: { paddingHorizontal: spacing.lg },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  heading: { ...typography.screenTitle, flex: 1 },
  // Paspaudus paskyros avatarą (toks pat kaip paskyros ekrane, tik mažesnis) jis šiek tiek pablykšta.
  avatarPressed: { opacity: 0.85 },
  belt: { marginTop: spacing.xl },
  toolbar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
    padding: spacing.xs,
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceAlt,
  },
  count: { ...typography.caption, paddingHorizontal: spacing.lg, marginTop: spacing.lg, marginBottom: spacing.md },
  sortSelect: { flexGrow: 1, flexBasis: 160, minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.md },
  sortValue: { ...typography.bodyStrong, flex: 1 },
  filterControl: { minHeight: 48, borderRadius: radius.md, backgroundColor: colors.primarySoft, borderColor: colors.brand },
  sortMenu: { marginHorizontal: spacing.lg, marginTop: spacing.sm, padding: spacing.sm, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.brand, backgroundColor: colors.surfaceAlt },
  sortOption: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.md, borderRadius: radius.md },
  sortSelected: { backgroundColor: colors.primarySoft },
  notice: { gap: spacing.sm, marginTop: spacing.md },
  noticeText: { ...typography.bodyStrong, color: colors.danger },
});
