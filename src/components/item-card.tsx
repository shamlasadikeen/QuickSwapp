import { Image } from 'expo-image';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { VerifiedBadge } from '@/components/ui/badge';
import { Icon } from '@/components/ui/icon';
import { C, SHADOW } from '@/constants/ui';
import { formatDeposit, formatDuration, formatLocation, Item } from '@/services/items';

type Props = {
  item: Item;
  width: number;
  onPress?: () => void; // opens Item Details
};

/** One gadget card in the Home grid (design v2: university theme). */
export function ItemCard({ item, width, onPress }: Props) {
  return (
    <TouchableOpacity style={[styles.card, { width }]} activeOpacity={0.85} onPress={onPress}>
      <View style={styles.imageBox}>
        {item.image_url ? (
          <Image source={{ uri: item.image_url }} style={styles.image} contentFit="cover" />
        ) : (
          <Icon name="image" size={40} color={C.purple} />
        )}
        {item.is_mine ? (
          <View style={styles.mineTag}>
            <Text style={styles.mineText}>Your item</Text>
          </View>
        ) : item.status === 'borrowed' ? (
          <View style={[styles.mineTag, styles.loanTag]}>
            <Text style={styles.mineText}>On loan</Text>
          </View>
        ) : null}
      </View>

      <Text style={styles.title} numberOfLines={1}>{item.title}</Text>
      <Text style={styles.location} numberOfLines={1}>{formatLocation(item.location)}</Text>
      <Text style={styles.deposit} numberOfLines={1}>Deposit {formatDeposit(item.deposit_amount)}</Text>

      <View style={styles.bottomRow}>
        <VerifiedBadge />
        <Text style={styles.duration}>{formatDuration(item.lend_minutes)}</Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: 18, padding: 8, ...SHADOW },
  imageBox: {
    height: 110,
    borderRadius: 14,
    backgroundColor: C.purpleSoft,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginBottom: 8,
  },
  image: { width: '100%', height: '100%' },
  mineTag: {
    position: 'absolute',
    left: 6,
    top: 6,
    backgroundColor: C.purple,
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  loanTag: { backgroundColor: C.amber },
  mineText: { color: '#FFFFFF', fontSize: 10, fontWeight: '700' },
  title: { fontSize: 13, fontWeight: '800', color: C.text, paddingHorizontal: 2 },
  location: { fontSize: 11, color: C.grey, marginTop: 2, paddingHorizontal: 2 },
  deposit: { fontSize: 11, color: C.grey, paddingHorizontal: 2 },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    paddingHorizontal: 2,
  },
  duration: { fontSize: 11, fontWeight: '800', color: C.purple },
});
