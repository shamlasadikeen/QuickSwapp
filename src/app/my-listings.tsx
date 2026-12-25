import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Badge } from '@/components/ui/badge';
import { askToConfirm, showMessage } from '@/components/ui/dialogs';
import { Icon } from '@/components/ui/icon';
import { C, SHADOW } from '@/constants/ui';
import { fetchMyListings, formatDuration, manageListing, MyListing } from '@/services/items';

/** What is happening with a listing right now, shown as a coloured label. */
function listingState(item: MyListing): { label: string; tone: 'green' | 'purple' | 'amber' | 'grey'; note: string } {
  if (item.active_status === 'on_loan') return { label: 'On loan', tone: 'purple', note: 'Someone is borrowing it now.' };
  if (item.active_status === 'accepted') return { label: 'Promised', tone: 'purple', note: 'Waiting for the QR handover.' };
  if (item.status === 'hidden') return { label: 'Paused', tone: 'grey', note: 'Hidden from Home. Nobody can request it.' };
  if (item.status === 'pending') return { label: 'Not posted', tone: 'amber', note: 'The email code was never confirmed.' };
  return {
    label: 'Available',
    tone: 'green',
    note: item.pending_requests > 0 ? `${item.pending_requests} request(s) waiting in My Activity.` : 'Shown on Home.',
  };
}

/** Profile -> My listings: pause, show again or delete your gadgets. */
export default function MyListingsScreen() {
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<MyListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = useCallback(async () => {
    const result = await fetchMyListings();
    if (result.ok && result.data.items) {
      setItems(result.data.items);
      setError('');
    } else {
      setError(result.message);
    }
    setLoading(false);
    setRefreshing(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const run = async (item: MyListing, action: 'pause' | 'resume' | 'delete') => {
    setBusyId(item.item_id);
    const result = await manageListing(item.item_id, action);
    setBusyId(null);
    if (!result.ok) showMessage('Something went wrong', result.message);
    load();
  };

  const pause = (item: MyListing) =>
    askToConfirm(
      'Pause this listing?',
      `${item.title} will be hidden from Home until you make it available again.` +
        (item.pending_requests > 0 ? ' Waiting requests will be declined.' : ''),
      'Pause',
      () => run(item, 'pause'),
    );

  const remove = (item: MyListing) =>
    askToConfirm(
      'Delete this listing?',
      `${item.title} will be removed from QuickSwapp. Your past loans stay in My Activity.`,
      'Delete',
      () => run(item, 'delete'),
    );

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/profile'));

  return (
    <View style={[styles.container, { paddingTop: insets.top + 12 }]}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.back} onPress={goBack} accessibilityLabel="Go back">
          <Icon name="back" size={22} color={C.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>My listings</Text>
          {!loading ? <Text style={styles.count}>{items.length} gadget{items.length === 1 ? '' : 's'}</Text> : null}
        </View>
        <TouchableOpacity style={styles.add} onPress={() => router.push('/add-item')} accessibilityLabel="Add item">
          <Icon name="add" size={22} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator style={{ marginTop: 40 }} size="large" color={C.purple} />
      ) : (
        <ScrollView
          contentContainerStyle={{ paddingBottom: insets.bottom + 30 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={C.purple} />}
        >
          {error ? <Text style={styles.error}>{error}</Text> : null}

          {!error && items.length === 0 ? (
            <View style={styles.empty}>
              <Icon name="listings" size={42} color={C.purpleLight} />
              <Text style={styles.emptyTitle}>No listings yet</Text>
              <Text style={styles.emptyText}>Lend a gadget you don’t need right now and help another student.</Text>
              <TouchableOpacity style={styles.primary} onPress={() => router.push('/add-item')}>
                <Text style={styles.primaryText}>Add a gadget</Text>
              </TouchableOpacity>
            </View>
          ) : null}

          {items.map((item) => {
            const state = listingState(item);
            const locked = item.active_status !== null; // promised or on loan
            const busy = busyId === item.item_id;
            return (
              <View key={item.item_id} style={styles.card}>
                <TouchableOpacity
                  style={styles.cardTop}
                  disabled={item.status === 'pending'}
                  onPress={() => router.push({ pathname: '/item/[id]', params: { id: String(item.item_id) } })}
                >
                  {item.image_url ? (
                    <Image source={{ uri: item.image_url }} style={styles.thumb} contentFit="cover" />
                  ) : (
                    <View style={[styles.thumb, styles.thumbEmpty]}>
                      <Icon name="image" size={22} color={C.purpleLight} />
                    </View>
                  )}
                  <View style={{ flex: 1 }}>
                    <View style={styles.titleRow}>
                      <Text style={styles.cardTitle} numberOfLines={1}>{item.title}</Text>
                      <Badge label={state.label} tone={state.tone} />
                    </View>
                    <Text style={styles.meta} numberOfLines={1}>
                      {formatDuration(item.lend_minutes)} · Rs. {item.deposit_amount.toLocaleString()} · {item.location}
                    </Text>
                    <Text style={styles.note} numberOfLines={1}>
                      {state.note}
                      {item.times_lent > 0 ? ` · Lent ${item.times_lent}×` : ''}
                    </Text>
                  </View>
                </TouchableOpacity>

                {busy ? (
                  <ActivityIndicator style={{ marginTop: 12 }} color={C.purple} />
                ) : locked ? null : (
                  <View style={styles.buttons}>
                    {item.status === 'available' ? (
                      <TouchableOpacity style={[styles.button, styles.soft]} onPress={() => pause(item)}>
                        <Icon name="hourglass" size={16} color={C.purple} />
                        <Text style={styles.softText}>Pause</Text>
                      </TouchableOpacity>
                    ) : null}
                    {item.status === 'hidden' ? (
                      <TouchableOpacity style={[styles.button, styles.primarySmall]} onPress={() => run(item, 'resume')}>
                        <Icon name="check" size={16} color="#FFFFFF" />
                        <Text style={styles.primaryText}>Make available</Text>
                      </TouchableOpacity>
                    ) : null}
                    <TouchableOpacity style={[styles.button, styles.danger]} onPress={() => remove(item)}>
                      <Text style={styles.dangerText}>Delete</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            );
          })}

          {items.length > 0 ? (
            <Text style={styles.footer}>
              Don’t have a gadget with you today? Pause it, so nobody requests it. Gadgets that are promised or on loan can’t be changed until they come back.
            </Text>
          ) : null}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg, paddingHorizontal: 20 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  back: { width: 42, height: 42, borderRadius: 21, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center', ...SHADOW },
  add: { width: 42, height: 42, borderRadius: 21, backgroundColor: C.purple, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 24, fontWeight: '800', color: C.text },
  count: { color: C.grey, fontSize: 13 },
  error: { color: C.red, marginTop: 20, textAlign: 'center' },
  empty: { alignItems: 'center', marginTop: 60, paddingHorizontal: 30 },
  emptyTitle: { fontSize: 18, fontWeight: '800', color: C.text, marginTop: 12 },
  emptyText: { color: C.grey, textAlign: 'center', marginTop: 6, lineHeight: 20 },
  card: { backgroundColor: C.card, borderRadius: 20, padding: 14, marginBottom: 12, ...SHADOW },
  cardTop: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  thumb: { width: 62, height: 62, borderRadius: 14, backgroundColor: C.purpleSoft },
  thumbEmpty: { alignItems: 'center', justifyContent: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardTitle: { flex: 1, fontSize: 16, fontWeight: '800', color: C.text },
  meta: { color: C.grey, fontSize: 12, marginTop: 3 },
  note: { color: C.text, fontSize: 12, marginTop: 3 },
  buttons: { flexDirection: 'row', gap: 10, marginTop: 12 },
  button: { flex: 1, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', paddingVertical: 11, borderRadius: 14 },
  soft: { backgroundColor: C.purpleSoft },
  softText: { color: C.purple, fontWeight: '800' },
  primarySmall: { backgroundColor: C.purple },
  danger: { backgroundColor: '#FDEAEA', flex: 0.7 },
  dangerText: { color: C.red, fontWeight: '800' },
  primary: { backgroundColor: C.purple, borderRadius: 14, paddingVertical: 13, paddingHorizontal: 26, marginTop: 18 },
  primaryText: { color: '#FFFFFF', fontWeight: '800' },
  footer: { color: C.grey, fontSize: 12, textAlign: 'center', marginTop: 6, lineHeight: 18, paddingHorizontal: 10 },
});
