import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { VerifiedBadge } from '@/components/ui/badge';
import { Icon } from '@/components/ui/icon';
import { C, initials, SHADOW } from '@/constants/ui';
import {
  fetchItemDetail,
  formatCondition,
  formatDeposit,
  formatDuration,
  formatLocation,
  ItemDetail,
  sendBorrowRequest,
  toggleFavourite,
} from '@/services/items';

const PHOTO_HEIGHT = 300;

/** Item Details: photos, details, owner, favourite and "Send Borrow Request" (Day 2). */
export default function ItemDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  const [item, setItem] = useState<ItemDetail | null>(null);
  const [error, setError] = useState('');
  const [photoIndex, setPhotoIndex] = useState(0);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');

  const load = useCallback(async () => {
    const result = await fetchItemDetail(Number(id));
    if (result.ok && result.data.item) setItem(result.data.item);
    else setError(result.message);
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/home'));

  const handleFavourite = async () => {
    if (!item) return;
    setItem({ ...item, is_favourite: !item.is_favourite }); // show it straight away
    const result = await toggleFavourite(item.item_id);
    const saved = result.data.is_favourite;
    if (result.ok && saved !== undefined) setItem((current) => (current ? { ...current, is_favourite: saved } : current));
    else {
      setItem((current) => (current ? { ...current, is_favourite: !current.is_favourite } : current));
      Alert.alert('Could not update favourites', result.message);
    }
  };

  const handleSend = async () => {
    if (!item) return;
    setSending(true);
    setSendError('');
    const result = await sendBorrowRequest(item.item_id, message);
    setSending(false);

    const request = result.data.request;
    if (!result.ok || !request) {
      setSendError(result.message);
      return;
    }
    setItem({ ...item, my_request: request });
    setSheetOpen(false);
    setMessage('');
    Alert.alert('Request sent!', `${item.owner.username} will accept or decline it. You'll see the update in My Activity.`);
  };

  // ---------- Loading / error ----------
  if (!item) {
    return (
      <View style={[styles.container, styles.center, { paddingTop: insets.top }]}>
        {error ? (
          <>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity style={styles.smallButton} onPress={goBack}>
              <Text style={styles.smallButtonText}>Go back</Text>
            </TouchableOpacity>
          </>
        ) : (
          <ActivityIndicator size="large" color={C.purple} />
        )}
      </View>
    );
  }

  const ownerName = item.owner.full_name || item.owner.username;

  // ---------- The button at the bottom ----------
  let action: { label: string; enabled: boolean; tone: 'purple' | 'soft' | 'amber' | 'green' };
  if (item.is_mine) action = { label: 'This is your item', enabled: false, tone: 'soft' };
  else if (item.my_request?.status === 'pending') action = { label: 'Request sent · waiting for the owner', enabled: false, tone: 'amber' };
  else if (item.my_request?.status === 'accepted') action = { label: 'Accepted! Show your QR code', enabled: true, tone: 'green' };
  else if (item.my_request?.status === 'on_loan') action = { label: "You're borrowing this item", enabled: false, tone: 'green' };
  else action = { label: 'Send Borrow Request', enabled: true, tone: 'purple' };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={{ paddingBottom: 110 + insets.bottom }}>
        {/* ---------- Photos ---------- */}
        <View style={{ height: PHOTO_HEIGHT + insets.top }}>
          {item.images.length > 0 ? (
            <ScrollView
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(e) => setPhotoIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
            >
              {item.images.map((url) => (
                <Image key={url} source={{ uri: url }} style={{ width, height: PHOTO_HEIGHT + insets.top }} contentFit="cover" />
              ))}
            </ScrollView>
          ) : (
            <View style={[styles.noPhoto, { height: PHOTO_HEIGHT + insets.top }]}>
              <Icon name="image" size={70} color={C.purple} />
            </View>
          )}

          <View style={[styles.photoButtons, { top: insets.top + 10 }]}>
            <TouchableOpacity style={styles.roundButton} onPress={goBack} accessibilityLabel="Back">
              <Icon name="back" size={22} color={C.purple} />
            </TouchableOpacity>
            {!item.is_mine ? (
              <TouchableOpacity
                style={[styles.roundButton, item.is_favourite ? styles.favouriteOn : null]}
                onPress={handleFavourite}
                accessibilityLabel={item.is_favourite ? 'Remove from favourites' : 'Add to favourites'}
              >
                <Icon name={item.is_favourite ? 'heart' : 'heartOutline'} size={22} color={item.is_favourite ? '#FFFFFF' : C.red} />
              </TouchableOpacity>
            ) : null}
          </View>

          {item.images.length > 1 ? (
            <View style={styles.photoDots}>
              {item.images.map((url, i) => (
                <View key={url} style={[styles.photoDot, i === photoIndex ? styles.photoDotActive : null]} />
              ))}
            </View>
          ) : null}
        </View>

        {/* ---------- Main details ---------- */}
        <View style={[styles.card, styles.mainCard]}>
          <View style={styles.rowBetween}>
            <View style={styles.availableChip}>
              <Text style={styles.availableText}>Available for {formatDuration(item.lend_minutes)}</Text>
            </View>
            <Text style={styles.category}>{item.category.name}</Text>
          </View>
          <Text style={styles.title}>{item.title}</Text>

          <View style={styles.factsRow}>
            <Fact label="Deposit" value={formatDeposit(item.deposit_amount)} />
            <Fact label="Condition" value={formatCondition(item.condition)} />
            <Fact label="Lend for" value={formatDuration(item.lend_minutes)} />
          </View>
          <Text style={styles.depositNote}>The deposit is paid in person at handover and refunded when you return it.</Text>
        </View>

        {/* ---------- Owner ---------- */}
        <View style={[styles.card, styles.row]}>
          <View style={styles.ownerAvatar}>
            <Text style={styles.ownerAvatarText}>{initials(ownerName)}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <View style={[styles.row, { gap: 6 }]}>
              <Text style={styles.ownerName} numberOfLines={1}>{ownerName}</Text>
              <VerifiedBadge label="Student" />
            </View>
            <Text style={styles.muted} numberOfLines={1}>{item.owner.course || `@${item.owner.username}`}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.trustValue}>{item.owner.completed_lends}</Text>
            <Text style={styles.mutedSmall}>lends done</Text>
          </View>
        </View>

        {/* ---------- Handover location ---------- */}
        <View style={[styles.card, styles.row]}>
          <View style={styles.iconBox}>
            <Icon name="location" size={22} color={C.purple} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.ownerName}>{formatLocation(item.location)}</Text>
            <Text style={styles.muted}>Handover on campus · scan the QR code to start</Text>
          </View>
        </View>

        {/* ---------- About ---------- */}
        {item.description ? (
          <View style={styles.card}>
            <Text style={styles.ownerName}>About this gadget</Text>
            <Text style={[styles.muted, { marginTop: 6, lineHeight: 19 }]}>{item.description}</Text>
          </View>
        ) : null}
      </ScrollView>

      {/* ---------- Bottom button ---------- */}
      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 14 }]}>
        <TouchableOpacity
          style={[styles.actionButton, styles[`action_${action.tone}`]]}
          disabled={!action.enabled}
          onPress={() => (item.my_request?.status === 'accepted' ? router.navigate('/activity') : setSheetOpen(true))}
        >
          {action.enabled ? <Icon name={action.tone === 'green' ? 'qr' : 'send'} size={18} color={action.tone === 'green' ? C.green : '#FFFFFF'} /> : null}
          <Text style={[styles.actionText, action.tone !== 'purple' ? styles[`actionText_${action.tone}`] : null]}>
            {action.label}
          </Text>
        </TouchableOpacity>
      </View>

      {/* ---------- "Send request" sheet ---------- */}
      <Modal visible={sheetOpen} transparent animationType="slide" onRequestClose={() => setSheetOpen(false)}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <Pressable style={styles.sheetBackdrop} onPress={() => !sending && setSheetOpen(false)} />
          <View style={[styles.sheet, { paddingBottom: insets.bottom + 20 }]}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Borrow {item.title}</Text>
            <Text style={styles.muted}>from {ownerName}</Text>

            <View style={styles.summary}>
              <SummaryRow label="Borrow for" value={`${formatDuration(item.lend_minutes)} (from the QR scan)`} />
              <SummaryRow label="Deposit at handover" value={formatDeposit(item.deposit_amount)} />
              <SummaryRow label="Meet at" value={formatLocation(item.location)} />
            </View>

            <Text style={styles.sheetLabel}>Message to the owner (optional)</Text>
            <TextInput
              style={styles.messageInput}
              placeholder="e.g. Can I collect it at 2pm after my lecture?"
              placeholderTextColor={C.greyLight}
              value={message}
              onChangeText={setMessage}
              maxLength={500}
              multiline
            />
            {sendError ? <Text style={styles.sendError}>{sendError}</Text> : null}

            <TouchableOpacity style={[styles.actionButton, styles.action_purple]} onPress={handleSend} disabled={sending}>
              {sending ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.actionText}>Send Request</Text>}
            </TouchableOpacity>
            <TouchableOpacity style={styles.cancelButton} onPress={() => setSheetOpen(false)} disabled={sending}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.fact}>
      <Text style={styles.mutedSmall}>{label}</Text>
      <Text style={styles.factValue} numberOfLines={1}>{value}</Text>
    </View>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.summaryRow}>
      <Text style={styles.mutedSmall}>{label}</Text>
      <Text style={styles.summaryValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  center: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 30 },
  errorText: { color: C.grey, fontSize: 15, textAlign: 'center' },
  smallButton: { marginTop: 14, backgroundColor: C.purple, borderRadius: 14, paddingHorizontal: 20, paddingVertical: 10 },
  smallButtonText: { color: '#FFFFFF', fontWeight: '700' },
  noPhoto: { backgroundColor: C.purpleLight, alignItems: 'center', justifyContent: 'center' },
  photoButtons: { position: 'absolute', left: 20, right: 20, flexDirection: 'row', justifyContent: 'space-between' },
  roundButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOW,
  },
  favouriteOn: { backgroundColor: C.red },
  photoDots: { position: 'absolute', bottom: 30, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 6 },
  photoDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.7)' },
  photoDotActive: { width: 20, backgroundColor: C.purple },
  card: { backgroundColor: C.card, borderRadius: 18, padding: 14, marginHorizontal: 20, marginTop: 12, ...SHADOW },
  mainCard: { marginTop: -20, padding: 18 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  availableChip: { backgroundColor: C.purple, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 5 },
  availableText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  category: { fontSize: 12, color: C.grey },
  title: { fontSize: 24, fontWeight: '800', color: C.text, marginTop: 10 },
  factsRow: { flexDirection: 'row', gap: 8, marginTop: 14 },
  fact: { flex: 1, backgroundColor: '#F7F5FF', borderRadius: 12, padding: 10 },
  factValue: { fontSize: 14, fontWeight: '800', color: C.text, marginTop: 2 },
  depositNote: { fontSize: 11, color: C.grey, marginTop: 10 },
  ownerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: C.purple,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ownerAvatarText: { color: '#FFFFFF', fontWeight: '800' },
  ownerName: { fontSize: 14, fontWeight: '800', color: C.text, flexShrink: 1 },
  muted: { fontSize: 12, color: C.grey },
  mutedSmall: { fontSize: 11, color: C.grey },
  trustValue: { fontSize: 18, fontWeight: '800', color: C.purple },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 13,
    backgroundColor: C.purpleSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomBar: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 12, backgroundColor: C.bg },
  actionButton: {
    height: 54,
    borderRadius: 27,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  action_purple: { backgroundColor: C.purple },
  action_soft: { backgroundColor: C.purpleSoft },
  action_amber: { backgroundColor: C.amberSoft },
  action_green: { backgroundColor: C.greenSoft },
  actionText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  actionText_soft: { color: C.purple },
  actionText_amber: { color: C.amber },
  actionText_green: { color: C.green },
  sheetBackdrop: { flex: 1, backgroundColor: 'rgba(29,21,48,0.45)' },
  sheet: { backgroundColor: C.bg, borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 20, paddingTop: 10 },
  sheetHandle: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: C.border, marginBottom: 14 },
  sheetTitle: { fontSize: 20, fontWeight: '800', color: C.text },
  summary: { backgroundColor: C.card, borderRadius: 16, padding: 14, marginTop: 14, gap: 10 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  summaryValue: { fontSize: 13, fontWeight: '700', color: C.text, flexShrink: 1, textAlign: 'right' },
  sheetLabel: { fontSize: 13, fontWeight: '700', color: C.text, marginTop: 16, marginBottom: 6 },
  messageInput: {
    backgroundColor: C.card,
    borderWidth: 1.5,
    borderColor: C.border,
    borderRadius: 14,
    minHeight: 80,
    padding: 12,
    fontSize: 14,
    color: C.text,
    textAlignVertical: 'top',
    marginBottom: 14,
  },
  sendError: { color: C.red, fontSize: 13, marginTop: -6, marginBottom: 10 },
  cancelButton: { alignItems: 'center', paddingVertical: 12 },
  cancelText: { color: C.purple, fontWeight: '700' },
});

