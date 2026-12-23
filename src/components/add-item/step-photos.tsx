import * as ImagePicker from 'expo-image-picker';
import { SymbolView } from 'expo-symbols';
import { Alert, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { PickedPhoto } from '@/services/items';

import { BORDER, DARK, GREY, PrimaryButton, PURPLE, RED, shared } from './shared';

const MIN_PHOTOS = 2;
const MAX_PHOTOS = 5;

type Props = {
  photos: PickedPhoto[];
  onChange: (photos: PickedPhoto[]) => void;
  onNext: () => void;
  error: string;
};

/** Step 1: add 2 to 5 photos from the camera or the gallery. */
export function StepPhotos({ photos, onChange, onNext, error }: Props) {
  const spaceLeft = MAX_PHOTOS - photos.length;

  const addPhotos = (assets: ImagePicker.ImagePickerAsset[]) => {
    const picked = assets.map((a) => ({ uri: a.uri, mimeType: a.mimeType, fileName: a.fileName }));
    onChange([...photos, ...picked].slice(0, MAX_PHOTOS));
  };

  const takePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Camera permission needed', 'Allow camera access in your phone settings to take photos.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.6 });
    if (!result.canceled) addPhotos(result.assets);
  };

  const chooseFromGallery = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: spaceLeft,
      quality: 0.6, // smaller files upload faster
    });
    if (!result.canceled) addPhotos(result.assets);
  };

  const removePhoto = (index: number) => onChange(photos.filter((_, i) => i !== index));

  return (
    <View>
      <Text style={shared.title}>Add photos</Text>
      <Text style={shared.subtitle}>
        Add at least {MIN_PHOTOS} clear photos of your gadget (up to {MAX_PHOTOS}). The first photo is the cover.
      </Text>

      <View style={styles.grid}>
        {photos.map((photo, i) => (
          <View key={photo.uri} style={styles.tile}>
            <Image source={{ uri: photo.uri }} style={styles.photo} />
            {i === 0 ? (
              <View style={styles.coverTag}>
                <Text style={styles.coverText}>Cover</Text>
              </View>
            ) : null}
            <TouchableOpacity style={styles.removeButton} onPress={() => removePhoto(i)} accessibilityLabel="Remove photo">
              <Text style={styles.removeText}>✕</Text>
            </TouchableOpacity>
          </View>
        ))}

        {spaceLeft > 0 ? (
          <TouchableOpacity style={[styles.tile, styles.addTile]} onPress={chooseFromGallery}>
            <SymbolView name={{ ios: 'plus', android: 'add', web: 'add' }} size={34} tintColor={PURPLE} />
            <Text style={styles.addText}>Add</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <Text style={styles.counter}>
        {photos.length} of {MAX_PHOTOS} photos{photos.length < MIN_PHOTOS ? ` · add ${MIN_PHOTOS - photos.length} more` : ''}
      </Text>

      <View style={styles.sourceRow}>
        <TouchableOpacity style={styles.sourceButton} onPress={takePhoto} disabled={spaceLeft === 0}>
          <SymbolView name={{ ios: 'camera', android: 'photo_camera', web: 'photo_camera' }} size={22} tintColor={PURPLE} />
          <Text style={styles.sourceText}>Take photo</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.sourceButton} onPress={chooseFromGallery} disabled={spaceLeft === 0}>
          <SymbolView name={{ ios: 'photo.on.rectangle', android: 'photo_library', web: 'photo_library' }} size={22} tintColor={PURPLE} />
          <Text style={styles.sourceText}>Gallery</Text>
        </TouchableOpacity>
      </View>

      {error ? <Text style={shared.error}>{error}</Text> : null}

      <PrimaryButton title="Next" onPress={onNext} disabled={photos.length < MIN_PHOTOS} />
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  tile: {
    width: '30%',
    aspectRatio: 1,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  addTile: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: PURPLE,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F7F5FF',
  },
  addText: {
    color: PURPLE,
    fontWeight: '600',
    marginTop: 2,
  },
  coverTag: {
    position: 'absolute',
    left: 6,
    bottom: 6,
    backgroundColor: PURPLE,
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  coverText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: 'bold',
  },
  removeButton: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: RED,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  counter: {
    color: GREY,
    fontSize: 13,
    marginTop: 12,
  },
  sourceRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 18,
  },
  sourceButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: '#FFFFFF',
  },
  sourceText: {
    color: DARK,
    fontWeight: '600',
  },
});
