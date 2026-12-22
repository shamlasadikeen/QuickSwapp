import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { formatDeposit, formatDuration, formatLocation, Item } from '@/services/items';

type Props = {
  item: Item;
  onPress?: () => void;          // tap the card (Item Details - later phase)
  onRequest?: () => void;        // tap "Request Item"
};

/** One item card on the Home screen (matches the Figma "Recommended For you" cards). */
export function ItemCard({ item, onPress, onRequest }: Props) {
  return (
    <TouchableOpacity style={styles.card} activeOpacity={0.85} onPress={onPress}>
      <View style={styles.imageBox}>
        {item.image_url ? (
          <Image source={{ uri: item.image_url }} style={styles.image} contentFit="contain" />
        ) : (
          <SymbolView
            name={{ ios: 'photo', android: 'image', web: 'image' }}
            size={44}
            tintColor="#B9AED3"
          />
        )}
      </View>

      <View style={styles.availableChip}>
        <Text style={styles.availableText}>Available for {formatDuration(item.lend_minutes)}</Text>
      </View>

      <Text style={styles.title} numberOfLines={1}>{item.title}</Text>
      <Text style={styles.detail} numberOfLines={1}>{formatLocation(item.location)}</Text>
      <Text style={styles.detail} numberOfLines={1}>
        Refundable Deposit {formatDeposit(item.deposit_amount)}
      </Text>

      {item.is_mine ? (
        <View style={[styles.requestButton, styles.mineButton]}>
          <Text style={styles.mineText}>Your item</Text>
        </View>
      ) : (
        <TouchableOpacity style={styles.requestButton} onPress={onRequest}>
          <Text style={styles.requestText}>Request Item</Text>
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 160,
    marginRight: 14,
  },
  imageBox: {
    width: 160,
    height: 150,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    elevation: 4,
    shadowColor: '#000000',
    shadowOpacity: 0.12,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  image: {
    width: '85%',
    height: '85%',
  },
  availableChip: {
    alignSelf: 'flex-start',
    backgroundColor: '#E2E2E2',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginBottom: 6,
  },
  availableText: {
    color: '#1E8E3E',
    fontSize: 10,
    fontWeight: '600',
  },
  title: {
    fontSize: 12,
    fontWeight: '600',
    color: '#29243A',
    marginBottom: 2,
  },
  detail: {
    fontSize: 11,
    color: '#29243A',
    marginBottom: 2,
  },
  requestButton: {
    alignSelf: 'flex-start',
    backgroundColor: '#5423A5',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginTop: 6,
  },
  requestText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: 'bold',
  },
  mineButton: {
    backgroundColor: '#DDD3EE',
  },
  mineText: {
    color: '#5423A5',
    fontSize: 11,
    fontWeight: 'bold',
  },
});
