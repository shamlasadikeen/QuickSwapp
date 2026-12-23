import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ItemCard } from '@/components/item-card';
import { Icon } from '@/components/ui/icon';
import { C, SHADOW } from '@/constants/ui';
import { fetchSavedItems, Item } from '@/services/items';

/** Profile -> Saved gadgets: everything you tapped the heart on. */
export default function SavedScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const cardWidth = (width - 40 - 12) / 2;

  const [items, setItems] = useState<Item[] | null>(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setError('');
    const result = await fetchSavedItems();
    if (result.ok) setItems(result.data.items ?? []);
    else setError(result.message);
    setRefreshing(false);
  }, []);

  // Reload every time the screen is shown (e.g. after un-saving an item)
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top + 10 }]}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.back}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))}
          accessibilityLabel="Back"
        >
          <Icon name="back" size={22} color={C.purple} />
        </TouchableOpacity>
        <Text style={styles.title}>Saved gadgets</Text>
      </View>

      {items === null && !error ? (
        <ActivityIndicator style={{ marginTop: 60 }} size="large" color={C.purple} />
      ) : (
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 30, flexGrow: 1 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} colors={[C.purple]} />}
        >
          {error ? (
            <Text style={styles.empty}>{error}</Text>
          ) : items && items.length === 0 ? (
            <View style={styles.emptyBox}>
              <View style={styles.emptyIcon}>
                <Icon name="heartOutline" size={34} color={C.red} />
              </View>
              <Text style={styles.emptyTitle}>No saved gadgets yet</Text>
              <Text style={styles.empty}>Tap the ♡ on any gadget to keep it here for later.</Text>
              <TouchableOpacity style={styles.button} onPress={() => router.navigate('/home')}>
                <Text style={styles.buttonText}>Browse gadgets</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <Text style={styles.count}>
                {items?.length} saved gadget{items?.length === 1 ? '' : 's'}
              </Text>
              <View style={styles.grid}>
                {items?.map((item) => (
                  <ItemCard
                    key={item.item_id}
                    item={item}
                    width={cardWidth}
                    onPress={() => router.push({ pathname: '/item/[id]', params: { id: String(item.item_id) } })}
                  />
                ))}
              </View>
            </>
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, marginBottom: 14 },
  back: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: C.card,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOW,
  },
  title: { fontSize: 22, fontWeight: '800', color: C.text },
  count: { fontSize: 13, color: C.grey, marginBottom: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  emptyBox: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, paddingBottom: 60 },
  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: C.card,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    ...SHADOW,
  },
  emptyTitle: { fontSize: 18, fontWeight: '800', color: C.text, marginBottom: 6 },
  empty: { fontSize: 14, color: C.grey, textAlign: 'center' },
  button: { marginTop: 18, backgroundColor: C.purple, borderRadius: 22, paddingHorizontal: 22, paddingVertical: 12 },
  buttonText: { color: '#FFFFFF', fontWeight: '800' },
});
