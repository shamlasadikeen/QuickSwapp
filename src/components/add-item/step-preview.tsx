import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import {
  CampusLocation,
  Category,
  CONDITION_OPTIONS,
  formatDeposit,
  formatDuration,
  NewItemDetails,
  PickedPhoto,
} from '@/services/items';

import { BORDER, DARK, GREY, PrimaryButton, PURPLE, shared } from './shared';

type Props = {
  photos: PickedPhoto[];
  details: NewItemDetails;
  categories: Category[];
  locations: CampusLocation[];
  email: string;
  loading: boolean;
  onPost: () => void;
};

/** Step 4: check how the listing will look, then Post it. */
export function StepPreview({ photos, details, categories, locations, email, loading, onPost }: Props) {
  const { width } = useWindowDimensions();
  const photoWidth = width - 40; // screen width minus the page padding
  const [photoIndex, setPhotoIndex] = useState(0);

  const category = categories.find((c) => c.category_id === details.categoryId)?.name ?? '';
  const location = locations.find((l) => l.location_id === details.locationId)?.name ?? '';
  const condition = CONDITION_OPTIONS.find((c) => c.value === details.condition)?.label ?? '';
  const place = details.locationNote.trim() ? `${location}, ${details.locationNote.trim()}` : location;

  return (
    <View>
      <Text style={shared.title}>Preview</Text>
      <Text style={shared.subtitle}>This is how other students will see your item.</Text>

      {/* Swipeable photos */}
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        style={styles.photoScroll}
        onMomentumScrollEnd={(e) => setPhotoIndex(Math.round(e.nativeEvent.contentOffset.x / photoWidth))}
      >
        {photos.map((photo) => (
          <Image key={photo.uri} source={{ uri: photo.uri }} style={[styles.photo, { width: photoWidth }]} />
        ))}
      </ScrollView>
      <View style={styles.dots}>
        {photos.map((photo, i) => (
          <View key={photo.uri} style={[styles.dot, i === photoIndex ? styles.dotActive : null]} />
        ))}
      </View>

      <View style={styles.availableChip}>
        <Text style={styles.availableText}>Available for {details.lendMinutes ? formatDuration(details.lendMinutes) : ''}</Text>
      </View>
      <Text style={styles.itemTitle}>{details.title.trim()}</Text>

      <View style={styles.card}>
        <Row icon={{ ios: 'square.grid.2x2', android: 'category', web: 'category' }} label="Category" value={category} />
        <Row icon={{ ios: 'checkmark.seal', android: 'verified', web: 'verified' }} label="Condition" value={condition} />
        <Row icon={{ ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' }} label="Location" value={place} />
        <Row icon={{ ios: 'tag', android: 'sell', web: 'sell' }} label="Refundable deposit" value={formatDeposit(Number(details.deposit) || 0)} />
        <Row icon={{ ios: 'envelope', android: 'mail', web: 'mail' }} label="Owner" value={email} />
      </View>

      {details.description.trim() ? (
        <>
          <Text style={shared.label}>Description</Text>
          <Text style={styles.description}>{details.description.trim()}</Text>
        </>
      ) : null}

      <PrimaryButton title="Post Item" onPress={onPost} loading={loading} />
    </View>
  );
}

type RowProps = {
  icon: React.ComponentProps<typeof SymbolView>['name'];
  label: string;
  value: string;
};

function Row({ icon, label, value }: RowProps) {
  return (
    <View style={styles.row}>
      <SymbolView name={icon} size={22} tintColor={PURPLE} />
      <View style={styles.rowText}>
        <Text style={styles.rowLabel}>{label}</Text>
        <Text style={styles.rowValue}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  photoScroll: {
    borderRadius: 18,
  },
  photo: {
    height: 230,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginVertical: 12,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#D9D9D9',
  },
  dotActive: {
    backgroundColor: PURPLE,
  },
  availableChip: {
    alignSelf: 'flex-start',
    backgroundColor: '#E2E2E2',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 3,
    marginBottom: 6,
  },
  availableText: {
    color: '#1E8E3E',
    fontSize: 12,
    fontWeight: '600',
  },
  itemTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: DARK,
    marginBottom: 12,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BORDER,
    paddingHorizontal: 14,
    paddingVertical: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  rowText: {
    flex: 1,
  },
  rowLabel: {
    fontSize: 12,
    color: GREY,
  },
  rowValue: {
    fontSize: 15,
    color: DARK,
    fontWeight: '600',
  },
  description: {
    fontSize: 14,
    color: DARK,
    lineHeight: 21,
  },
});
