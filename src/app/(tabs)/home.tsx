import { router, useFocusEffect } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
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
import { Category, fetchCategories, fetchItems, Item } from '@/services/items';

const PURPLE = '#5423A5';

// The 3 banner slides at the top (swipe left/right)
const BANNERS = [
  { title: 'Explore Nearby\nItems', button: 'Explore', icon: 'devices', href: '/explore' },
  { title: 'Got something\nto lend?', button: 'Add Item', icon: 'add_circle', href: '/add' },
  { title: 'Borrow safely\nwith QR', button: 'My Activity', icon: 'assignment', href: '/activity' },
] as const;

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const bannerWidth = width - 40;

  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null); // null = All
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [bannerIndex, setBannerIndex] = useState(0);

  // Load the category chips once
  useEffect(() => {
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

  const onRefresh = () => {
    setRefreshing(true);
    loadItems();
  };

  const comingSoon = (feature: string) => Alert.alert('Coming soon', `${feature} will be added in a later phase.`);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: 30 }}
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[PURPLE]} />}
    >
      {/* ---------- Header: logo + bell ---------- */}
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <Image source={require('../../../assets/images/logo.png')} style={styles.logo} resizeMode="contain" />
          <Text style={styles.brand}>QuickSwapp</Text>
        </View>
        <TouchableOpacity onPress={() => comingSoon('Notifications')} accessibilityLabel="Notifications">
          <SymbolView name={{ ios: 'bell', android: 'notifications', web: 'notifications' }} size={30} tintColor="#29243A" />
        </TouchableOpacity>
      </View>

      {/* ---------- Search bar ---------- */}
      <View style={styles.searchBar}>
        <SymbolView name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }} size={24} tintColor="#29243A" />
        <TextInput
          style={styles.searchInput}
          placeholder="Search here..."
          placeholderTextColor="#6F6A7D"
          value={search}
          onChangeText={setSearch}
          returnKeyType="search"
        />
        <TouchableOpacity onPress={() => comingSoon('Filters')} accessibilityLabel="Filters">
          <SymbolView name={{ ios: 'slider.horizontal.3', android: 'tune', web: 'tune' }} size={24} tintColor="#29243A" />
        </TouchableOpacity>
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
          <View key={banner.title} style={[styles.banner, { width: bannerWidth }]}>
            <View style={styles.bannerTextBox}>
              <Text style={styles.bannerTitle}>{banner.title}</Text>
              <TouchableOpacity style={styles.bannerButton} onPress={() => router.navigate(banner.href)}>
                <Text style={styles.bannerButtonText}>{banner.button}</Text>
              </TouchableOpacity>
            </View>
            <SymbolView name={{ ios: 'laptopcomputer.and.iphone', android: banner.icon, web: banner.icon }} size={90} tintColor="#FFFFFF" />
          </View>
        ))}
      </ScrollView>
      <View style={styles.dots}>
        {BANNERS.map((banner, i) => (
          <View key={banner.title} style={[styles.dot, i === bannerIndex ? styles.dotActive : null]} />
        ))}
      </View>

      {/* ---------- Recommended + category chips ---------- */}
      <Text style={styles.sectionTitle}>Recommended For you</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
        {[{ category_id: 0, name: 'All Products' }, ...categories].map((category) => {
          const active = (selectedCategory ?? 0) === category.category_id;
          return (
            <TouchableOpacity
              key={category.category_id}
              style={[styles.chip, active ? styles.chipActive : null]}
              onPress={() => {
                setLoading(true);
                setSelectedCategory(category.category_id || null);
              }}
            >
              <Text style={[styles.chipText, active ? styles.chipTextActive : null]}>{category.name}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* ---------- Item cards ---------- */}
      {loading ? (
        <ActivityIndicator style={styles.stateBox} size="large" color={PURPLE} />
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
            {debouncedSearch ? `No items match "${debouncedSearch}".` : 'No items here yet. Be the first to add one!'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={items}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyExtractor={(item) => String(item.item_id)}
          contentContainerStyle={styles.itemsRow}
          renderItem={({ item }) => (
            <ItemCard
              item={item}
              onPress={() => comingSoon('Item details')}
              onRequest={() => comingSoon('Requesting items')}
            />
          )}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F2EDFA',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logo: {
    width: 46,
    height: 46,
  },
  brand: {
    fontSize: 20,
    fontWeight: 'bold',
    color: PURPLE,
    marginLeft: 4,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DCDCDC',
    borderRadius: 14,
    height: 50,
    paddingHorizontal: 14,
    marginHorizontal: 20,
    marginBottom: 18,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#29243A',
    marginHorizontal: 10,
  },
  bannerScroll: {
    marginHorizontal: 20,
  },
  banner: {
    height: 125,
    backgroundColor: '#B79AF0',
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  bannerTextBox: {
    flex: 1,
  },
  bannerTitle: {
    fontSize: 21,
    fontWeight: 'bold',
    color: '#29243A',
    marginBottom: 10,
  },
  bannerButton: {
    alignSelf: 'flex-start',
    backgroundColor: PURPLE,
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingVertical: 5,
  },
  bannerButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginTop: 12,
    marginBottom: 18,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#D9D9D9',
  },
  dotActive: {
    backgroundColor: PURPLE,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#29243A',
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  chipsRow: {
    paddingHorizontal: 20,
    gap: 10,
    marginBottom: 16,
  },
  chip: {
    backgroundColor: '#C9B5F2',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 5,
  },
  chipActive: {
    backgroundColor: PURPLE,
  },
  chipText: {
    color: PURPLE,
    fontSize: 13,
    fontWeight: '600',
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  itemsRow: {
    paddingHorizontal: 20,
    paddingBottom: 10,
  },
  stateBox: {
    alignItems: 'center',
    paddingHorizontal: 30,
    paddingVertical: 40,
  },
  stateText: {
    color: '#716B7D',
    fontSize: 14,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 12,
    backgroundColor: PURPLE,
    borderRadius: 12,
    paddingHorizontal: 18,
    paddingVertical: 8,
  },
  retryText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
});
