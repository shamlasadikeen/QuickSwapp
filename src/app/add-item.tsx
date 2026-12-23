import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DARK, GREY, PURPLE } from '@/components/add-item/shared';
import { StepDetails } from '@/components/add-item/step-details';
import { StepPhotos } from '@/components/add-item/step-photos';
import { StepPreview } from '@/components/add-item/step-preview';
import { StepVerify } from '@/components/add-item/step-verify';
import { getSavedUser } from '@/services/auth';
import {
  CampusLocation,
  Category,
  createItem,
  fetchCategories,
  fetchLocations,
  NewItemDetails,
  PickedPhoto,
  publishItem,
} from '@/services/items';

const STEP_NAMES = ['Photos', 'Details', 'Verify', 'Preview'];

const EMPTY_DETAILS: NewItemDetails = {
  title: '',
  categoryId: null,
  locationId: null,
  locationNote: '',
  description: '',
  condition: 'good',
  deposit: '',
  lendMinutes: null,
};

/** Add Item: 1 Photos -> 2 Details -> 3 Verify (email code) -> 4 Preview + Post */
export default function AddItemScreen() {
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollViewInstance>(null);

  const [step, setStep] = useState(1);
  const [photos, setPhotos] = useState<PickedPhoto[]>([]);
  const [details, setDetails] = useState<NewItemDetails>(EMPTY_DETAILS);
  const [itemId, setItemId] = useState<number | null>(null);

  const [categories, setCategories] = useState<Category[]>([]);
  const [locations, setLocations] = useState<CampusLocation[]>([]);
  const [email, setEmail] = useState('');
  const [ready, setReady] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [photoError, setPhotoError] = useState('');
  const [saving, setSaving] = useState(false);

  // Load the choices and the student's email once
  useEffect(() => {
    Promise.all([fetchCategories(), fetchLocations(), getSavedUser()]).then(([cats, locs, user]) => {
      if (cats.ok && cats.data.categories) setCategories(cats.data.categories);
      if (locs.ok && locs.data.locations) setLocations(locs.data.locations);
      if (user) setEmail(user.email);
      if (!cats.ok || !locs.ok) Alert.alert('Connection problem', cats.ok ? locs.message : cats.message);
      setReady(true);
    });
  }, []);

  const goToStep = (next: number) => {
    setStep(next);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  };

  // ---------- Header back arrow ----------
  const handleBack = () => {
    if (step === 2) {
      goToStep(1);
      return;
    }
    if (step >= 3) {
      // The item is already saved (not posted). Leaving keeps it hidden.
      Alert.alert('Leave without posting?', 'Your item will not be shown to other students.', [
        { text: 'Stay', style: 'cancel' },
        { text: 'Leave', style: 'destructive', onPress: () => router.back() },
      ]);
      return;
    }
    router.back();
  };

  // ---------- Step 2 -> 3: check the form, upload, email the code ----------
  const handleDetailsNext = async () => {
    const found: Record<string, string> = {};
    if (details.title.trim().length < 3) found.title = 'Item name must be at least 3 characters.';
    if (!details.categoryId) found.category_id = 'Choose a category.';
    if (!details.lendMinutes) found.lend_minutes = 'Choose how long it can be borrowed.';
    if (!details.locationId) found.location_id = 'Choose a campus location.';
    if (!/^\d{1,6}(\.\d{1,2})?$/.test(details.deposit.trim())) found.deposit_amount = 'Enter the deposit in rupees, e.g. 1500.';
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    const result = await createItem(details, photos);
    setSaving(false);

    if (result.ok && result.data.item_id) {
      setItemId(result.data.item_id);
      goToStep(3);
      return;
    }
    if (result.errors.photos) {
      setPhotoError(result.errors.photos);
      goToStep(1);
      return;
    }
    setErrors(result.errors);
    if (Object.keys(result.errors).length === 0) Alert.alert('Could not save', result.message);
  };

  // ---------- Step 4: Post ----------
  const handlePost = async () => {
    if (!itemId) return;
    setSaving(true);
    const result = await publishItem(itemId);
    setSaving(false);

    if (result.ok) {
      Alert.alert('Item posted!', 'Your gadget is now on QuickSwapp for other students to borrow.', [
        { text: 'Go to Home', onPress: () => router.replace('/home') },
      ]);
    } else {
      Alert.alert('Could not post', result.message);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* ---------- Header + progress ---------- */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={handleBack} accessibilityLabel="Back" style={styles.backButton}>
            <SymbolView name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} size={26} tintColor={DARK} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Add Item</Text>
          <Text style={styles.stepCount}>{step}/4</Text>
        </View>

        <View style={styles.progressRow}>
          {STEP_NAMES.map((name, i) => (
            <View key={name} style={styles.progressItem}>
              <View style={[styles.progressBar, i < step ? styles.progressBarOn : null]} />
              <Text style={[styles.progressLabel, i + 1 === step ? styles.progressLabelOn : null]}>{name}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* ---------- Current step ---------- */}
      {!ready ? (
        <ActivityIndicator style={styles.loading} size="large" color={PURPLE} />
      ) : (
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 30 }]}
          keyboardShouldPersistTaps="handled"
        >
          {step === 1 ? (
            <StepPhotos
              photos={photos}
              onChange={(next) => {
                setPhotos(next);
                setPhotoError('');
              }}
              onNext={() => goToStep(2)}
              error={photoError}
            />
          ) : null}

          {step === 2 ? (
            <StepDetails
              details={details}
              onChange={setDetails}
              categories={categories}
              locations={locations}
              email={email}
              errors={errors}
              onFieldEdit={(key) =>
                setErrors((current) => {
                  const next = { ...current };
                  delete next[key];
                  return next;
                })
              }
              loading={saving}
              onNext={handleDetailsNext}
            />
          ) : null}

          {step === 3 && itemId ? <StepVerify itemId={itemId} email={email} onVerified={() => goToStep(4)} /> : null}

          {step === 4 ? (
            <StepPreview
              photos={photos}
              details={details}
              categories={categories}
              locations={locations}
              email={email}
              loading={saving}
              onPost={handlePost}
            />
          ) : null}
        </ScrollView>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F2EDFA',
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 12,
    backgroundColor: '#F2EDFA',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  backButton: {
    padding: 4,
    marginRight: 8,
  },
  headerTitle: {
    flex: 1,
    fontSize: 20,
    fontWeight: 'bold',
    color: DARK,
  },
  stepCount: {
    fontSize: 14,
    color: GREY,
    fontWeight: '600',
  },
  progressRow: {
    flexDirection: 'row',
    gap: 8,
  },
  progressItem: {
    flex: 1,
  },
  progressBar: {
    height: 6,
    borderRadius: 3,
    backgroundColor: '#DDD3EE',
    marginBottom: 6,
  },
  progressBarOn: {
    backgroundColor: PURPLE,
  },
  progressLabel: {
    fontSize: 11,
    color: GREY,
    textAlign: 'center',
  },
  progressLabelOn: {
    color: PURPLE,
    fontWeight: 'bold',
  },
  loading: {
    marginTop: 60,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 10,
  },
});
