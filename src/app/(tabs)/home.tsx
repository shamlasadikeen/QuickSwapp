import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ItemCard } from '@/components/item-card';
import { Icon, IconName } from '@/components/ui/icon';
import { C, greeting, initials, SHADOW } from '@/constants/ui';
import { getSavedUser, User } from '@/services/auth';
import { Category, fetchCategories, fetchItems, Item } from '@/services/items';
import { BorrowRequest, dueClockTime, fetchRequests, formatTimeLeft } from '@/services/requests';

type Banner = { tag: string; title: string; button: string; action: 'calculators' | 'add' | 'explore' };

// Banner slides at the top (swipe left/right) - student-life messages
const BANNERS: Banner[] = [
  { tag: 'EXAM SEASON', title: 'Borrow a calculator\nfor your exam', button: 'See calculators', action: 'calculators' },
  { tag: 'GOT A SPARE CHARGER?', title: 'Lend it to a\nclassmate today', button: 'Add Item', action: 'add' },
  { tag: 'SAFE HANDOVERS', title: 'Meet on campus,\nscan the QR code', button: 'Explore campus', action: 'explore' },
];

const QUICK_ACTIONS: { label: string; icon: IconName; action: 'explore' | 'add' | 'scan' }[] = [
  { label: 'Borrow', icon: 'borrow', action: 'explore' },
  { label: 'Lend', icon: 'lend', action: 'add' },
  { label: 'Scan QR', icon: 'qr', action: 'scan' },
];

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const bannerWidth = width - 40;
  const cardWidth = (width - 40 - 12) / 2; // 2 cards per row

  const [user, setUser] = useState<User | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null); // null = All
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [bannerIndex, setBannerIndex] = useState(0);
  const [loan, setLoan] = useState<BorrowRequest | null>(null); // gadget you must return next

  // Who is signed in (for the greeting) + the category chips
  useEffect(() => {
    getSavedUser().then(setUser);
    fetchCategories().then((result) => {
      if (result.ok && result.data.categories) setCategories(result.data.categories);
    });
  }, []);

  // Wait until the user stops typing for 0.4s before searching
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(timer);
  }, [search]);

  const loadItems = useCallback(async () => {
    setError('');
    const result = await fetchItems({ categoryId: selectedCategory, search: debouncedSearch });
    if (result.ok) {
      setItems(result.data.items ?? []);
    } else {
      setError(result.message);
    }
    setLoading(false);
    setRefreshing(false);
  }, [selectedCategory, debouncedSearch]);

  // Reload items when the screen is shown, or the category/search changes
  useFocusEffect(
    useCallback(() => {
      loadItems();
    }, [loadItems]),
  );

  // "Return due" card: the gadget you are borrowing that is due back soonest
  useFocusEffect(
    useCallback(() => {
      fetchRequests('borrowing').then((result) => {
        const loans = (result.data.requests ?? [])
          .filter((r) => r.status === 'on_loan' && r.due_in_seconds !== null)
          .sort((a, b) => (a.due_in_seconds ?? 0) - (b.due_in_seconds ?? 0));
        setLoan(loans[0] ?? null);
      });
    }, []),
  );

  const chooseCategory = (categoryId: number | null) => {
    setLoading(true);
    setSelectedCategory(categoryId);
  };

  const runAction = (action: Banner['action'] | 'scan') => {
    if (action === 'add') router.push('/add-item');
    else if (action === 'explore') router.navigate('/explore');
    else if (action === 'scan') router.push('/scan');
    else {
      const calculators = categories.find((c) => c.name === 'Calculators');
      if (calculators) chooseCategory(calculators.category_id);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingTop: insets.top + 10, paddingBottom: 30 }}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadItems(); }} colors={[C.purple]} />
      }
    >
      {/* ---------- Greeting + bell + avatar ---------- */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.greeting}>{greeting()}</Text>
          <Text style={styles.name} numberOfLines={1}>{user?.username ?? ' '}</Text>
        </View>
        <TouchableOpacity
          style={styles.bell}
          accessibilityLabel="Notifications"
          onPress={() => Alert.alert('Coming soon', 'Notifications are added on Day 7.')}
        >
          <Icon name="bell" size={22} color={C.text} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.avatar} accessibilityLabel="Profile" onPress={() => router.navigate('/profile')}>
          <Text style={styles.avatarText}>{initials(user?.username ?? '')}</Text>
        </TouchableOpacity>
      </View>

      {/* ---------- Search ---------- */}
      <View style={styles.searchBar}>
        <Icon name="search" size={20} color={C.greyLight} />
        <TextInput
          style={styles.searchInput}
          placeholder="Need a charger before your lecture?"
          placeholderTextColor={C.greyLight}
          value={search}
          onChangeText={setSearch}
          returnKeyType="search"
        />
      </View>

      {/* ---------- Banner slides ---------- */}
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        style={styles.bannerScroll}
        onMomentumScrollEnd={(e) => setBannerIndex(Math.round(e.nativeEvent.contentOffset.x / bannerWidth))}
      >
        {BANNERS.map((banner) => (
          <View key={banner.tag} style={[styles.banner, { width: bannerWidth }]}>
            <View style={styles.bannerCircle} />
            <Text style={styles.bannerTag}>{banner.tag}</Text>
            <Text style={styles.bannerTitle}>{banner.title}</Text>
            <TouchableOpacity style={styles.bannerButton} onPress={() => runAction(banner.action)}>
              <Text style={styles.bannerButtonText}>{banner.button}</Text>
            </TouchableOpacity>
          </View>
        ))}
      </ScrollView>
      <View style={styles.dots}>
        {BANNERS.map((banner, i) => (
          <View key={banner.tag} style={[styles.dot, i === bannerIndex ? styles.dotActive : null]} />
        ))}
      </View>

      {/* ---------- Quick actions ---------- */}
      <View style={styles.quickRow}>
        {QUICK_ACTIONS.map((quick) => (
          <TouchableOpacity key={quick.label} style={styles.quickCard} onPress={() => runAction(quick.action)}>
            <View style={styles.quickIcon}>
              <Icon name={quick.icon} size={22} color={C.purple} />
            </View>
            <Text style={styles.quickLabel}>{quick.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* ---------- Return due ---------- */}
      {loan && loan.due_in_seconds !== null ? (
        <TouchableOpacity
          style={[styles.dueCard, loan.due_in_seconds < 0 && styles.dueCardLate]}
          onPress={() => router.navigate('/activity')}
        >
          <View style={[styles.dueIcon, loan.due_in_seconds < 0 && { backgroundColor: '#FDEAEA' }]}>
            <Icon name="hourglass" size={22} color={loan.due_in_seconds < 0 ? C.red : C.purple} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.dueTitle, loan.due_in_seconds < 0 && { color: C.red }]}>
              {loan.due_in_seconds < 0 ? 'Return overdue' : `Return due in ${formatTimeLeft(loan.due_in_seconds).replace(' left', '')}`}
            </Text>
            <Text style={styles.dueText} numberOfLines={1}>
              {loan.item.title} · by {dueClockTime(loan.due_in_seconds)} · {loan.item.location}
            </Text>
          </View>
          <Icon name="chevron" size={20} color={C.greyLight} />
        </TouchableOpacity>
      ) : null}

      {/* ---------- Lecture essentials: chips + grid ---------- */}
      <View style={styles.sectionRow}>
        <Text style={styles.sectionTitle}>Lecture essentials</Text>
        <TouchableOpacity onPress={() => router.navigate('/explore')}>
          <Text style={styles.seeAll}>See all</Text>
        </TouchableOpacity>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
        {[{ category_id: 0, name: 'All' }, ...categories].map((category) => {
          const active = (selectedCategory ?? 0) === category.category_id;
          return (
            <TouchableOpacity
              key={category.category_id}
              style={[styles.chip, active ? styles.chipActive : null]}
              onPress={() => chooseCategory(category.category_id || null)}
            >
              <Text style={[styles.chipText, active ? styles.chipTextActive : null]}>{category.name}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {loading ? (
        <ActivityIndicator style={styles.stateBox} size="large" color={C.purple} />
      ) : error ? (
        <View style={styles.stateBox}>
          <Text style={styles.stateText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={() => { setLoading(true); loadItems(); }}>
            <Text style={styles.retryText}>Try again</Text>
          </TouchableOpacity>
        </View>
      ) : items.length === 0 ? (
        <View style={styles.stateBox}>
          <Text style={styles.stateText}>
            {debouncedSearch ? `No gadgets match "${debouncedSearch}".` : 'No gadgets here yet. Be the first to lend one!'}
          </Text>
        </View>
      ) : (
        <View style={styles.grid}>
          {items.map((item) => (
            <ItemCard
              key={item.item_id}
              item={item}
              width={cardWidth}
              onPress={() => router.push({ pathname: '/item/[id]', params: { id: String(item.item_id) } })}
            />
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 20 },
  greeting: { fontSize: 13, color: C.grey },
  name: { fontSize: 24, fontWeight: '800', color: C.text },
  bell: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: C.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: C.purple,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#FFFFFF', fontWeight: '800', fontSize: 16 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.card,
    borderRadius: 16,
    height: 48,
    paddingHorizontal: 14,
    marginHorizontal: 20,
    marginTop: 14,
    ...SHADOW,
  },
  searchInput: { flex: 1, fontSize: 14, color: C.text, marginLeft: 10 },
  bannerScroll: { marginHorizontal: 20, marginTop: 14 },
  banner: {
    backgroundColor: C.purple,
    borderRadius: 18,
    padding: 16,
    overflow: 'hidden',
  },
  bannerCircle: {
    position: 'absolute',
    right: -14,
    top: 8,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  bannerTag: { color: 'rgba(255,255,255,0.8)', fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  bannerTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: '800', marginTop: 4 },
  bannerButton: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginTop: 10,
  },
  bannerButtonText: { color: C.purple, fontSize: 12, fontWeight: '800' },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 10 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.border },
  dotActive: { width: 20, backgroundColor: C.purple },
  quickRow: { flexDirection: 'row', gap: 10, paddingHorizontal: 20, marginTop: 14 },
  quickCard: {
    flex: 1,
    backgroundColor: C.card,
    borderRadius: 18,
    paddingVertical: 12,
    alignItems: 'center',
    ...SHADOW,
  },
  quickIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: C.purpleSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLabel: { fontSize: 12, fontWeight: '700', color: C.text, marginTop: 6 },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginTop: 20,
  },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: C.text },
  seeAll: { fontSize: 13, fontWeight: '700', color: C.purple },
  chipsRow: { paddingHorizontal: 20, gap: 8, marginTop: 10, marginBottom: 14 },
  chip: {
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  chipActive: { backgroundColor: C.purple, borderColor: C.purple },
  chipText: { color: C.purple, fontSize: 12, fontWeight: '700' },
  chipTextActive: { color: '#FFFFFF' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingHorizontal: 20 },
  stateBox: { alignItems: 'center', paddingHorizontal: 30, paddingVertical: 40 },
  stateText: { color: C.grey, fontSize: 14, textAlign: 'center' },
  retryButton: {
    marginTop: 12,
    backgroundColor: C.purple,
    borderRadius: 12,
    paddingHorizontal: 18,
    paddingVertical: 8,
  },
  retryText: { color: '#FFFFFF', fontWeight: 'bold' },
  dueCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 20,
    padding: 14, marginHorizontal: 20, marginTop: 18, borderLeftWidth: 5, borderLeftColor: C.purple, ...SHADOW,
  },
  dueCardLate: { borderLeftColor: C.red },
  dueIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: C.purpleSoft, alignItems: 'center', justifyContent: 'center' },
  dueTitle: { fontSize: 16, fontWeight: '800', color: C.text },
  dueText: { color: C.grey, marginTop: 2, fontSize: 13 },
});
