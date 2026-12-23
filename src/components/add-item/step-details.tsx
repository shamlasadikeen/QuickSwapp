import { StyleSheet, Text, TextInput, View } from 'react-native';

import {
  CampusLocation,
  Category,
  CONDITION_OPTIONS,
  DURATION_OPTIONS,
  formatDuration,
  NewItemDetails,
} from '@/services/items';

import { Chip, GREY, PrimaryButton, shared } from './shared';

type Props = {
  details: NewItemDetails;
  onChange: (details: NewItemDetails) => void;
  categories: Category[];
  locations: CampusLocation[];
  email: string;
  errors: Record<string, string>;
  onFieldEdit: (errorKey: string) => void;   // hides that field's red error message
  loading: boolean;
  onNext: () => void;
};

// Which error message belongs to which field
const ERROR_KEYS: Record<keyof NewItemDetails, string> = {
  title: 'title',
  categoryId: 'category_id',
  locationId: 'location_id',
  locationNote: 'location_note',
  description: 'description',
  condition: 'condition',
  deposit: 'deposit_amount',
  lendMinutes: 'lend_minutes',
};

/** Step 2: item name, category, condition, lending time, location, deposit, description. */
export function StepDetails({ details, onChange, categories, locations, email, errors, onFieldEdit, loading, onNext }: Props) {
  // Change one field and keep the rest
  const set = <K extends keyof NewItemDetails>(key: K, value: NewItemDetails[K]) => {
    onChange({ ...details, [key]: value });
    if (errors[ERROR_KEYS[key]]) onFieldEdit(ERROR_KEYS[key]);
  };

  return (
    <View>
      <Text style={shared.title}>Item details</Text>
      <Text style={shared.subtitle}>Tell other students about your gadget.</Text>

      <Text style={shared.label}>Item name</Text>
      <TextInput
        style={[shared.input, errors.title ? shared.inputError : null]}
        placeholder="e.g. Fast Phone Charger"
        placeholderTextColor="#9992AA"
        value={details.title}
        onChangeText={(text) => set('title', text)}
        maxLength={100}
      />
      {errors.title ? <Text style={shared.error}>{errors.title}</Text> : null}

      <Text style={shared.label}>Category</Text>
      <View style={shared.chipsWrap}>
        {categories.map((c) => (
          <Chip
            key={c.category_id}
            label={c.name}
            selected={details.categoryId === c.category_id}
            onPress={() => set('categoryId', c.category_id)}
          />
        ))}
      </View>
      {errors.category_id ? <Text style={shared.error}>{errors.category_id}</Text> : null}

      <Text style={shared.label}>Condition</Text>
      <View style={shared.chipsWrap}>
        {CONDITION_OPTIONS.map((c) => (
          <Chip key={c.value} label={c.label} selected={details.condition === c.value} onPress={() => set('condition', c.value)} />
        ))}
      </View>
      {errors.condition ? <Text style={shared.error}>{errors.condition}</Text> : null}

      <Text style={shared.label}>Lending duration</Text>
      <Text style={styles.hint}>How long can a student keep it after the QR handover?</Text>
      <View style={shared.chipsWrap}>
        {DURATION_OPTIONS.map((minutes) => (
          <Chip
            key={minutes}
            label={formatDuration(minutes)}
            selected={details.lendMinutes === minutes}
            onPress={() => set('lendMinutes', minutes)}
          />
        ))}
      </View>
      {errors.lend_minutes ? <Text style={shared.error}>{errors.lend_minutes}</Text> : null}

      <Text style={shared.label}>Handover location</Text>
      <View style={shared.chipsWrap}>
        {locations.map((l) => (
          <Chip
            key={l.location_id}
            label={l.name}
            selected={details.locationId === l.location_id}
            onPress={() => set('locationId', l.location_id)}
          />
        ))}
      </View>
      {errors.location_id ? <Text style={shared.error}>{errors.location_id}</Text> : null}
      <TextInput
        style={[shared.input, styles.spaced, errors.location_note ? shared.inputError : null]}
        placeholder="Floor or room (optional), e.g. 5th Floor"
        placeholderTextColor="#9992AA"
        value={details.locationNote}
        onChangeText={(text) => set('locationNote', text)}
        maxLength={100}
      />
      {errors.location_note ? <Text style={shared.error}>{errors.location_note}</Text> : null}

      <Text style={shared.label}>Refundable deposit (Rs.)</Text>
      <TextInput
        style={[shared.input, errors.deposit_amount ? shared.inputError : null]}
        placeholder="e.g. 1500"
        placeholderTextColor="#9992AA"
        value={details.deposit}
        onChangeText={(text) => set('deposit', text.replace(/[^0-9.]/g, ''))}
        keyboardType="decimal-pad"
        maxLength={9}
      />
      {errors.deposit_amount ? <Text style={shared.error}>{errors.deposit_amount}</Text> : null}

      <Text style={shared.label}>Description (optional)</Text>
      <TextInput
        style={[shared.input, styles.multiline, errors.description ? shared.inputError : null]}
        placeholder="e.g. 25W USB-C charger, cable included"
        placeholderTextColor="#9992AA"
        value={details.description}
        onChangeText={(text) => set('description', text)}
        multiline
        maxLength={1000}
      />
      {errors.description ? <Text style={shared.error}>{errors.description}</Text> : null}

      <Text style={shared.label}>Email</Text>
      <TextInput style={[shared.input, styles.readOnly]} value={email} editable={false} />
      <Text style={styles.hint}>We will send a code to this email to confirm your listing.</Text>

      <PrimaryButton title="Next: Verify" onPress={onNext} loading={loading} />
    </View>
  );
}

const styles = StyleSheet.create({
  hint: {
    fontSize: 12,
    color: GREY,
    marginBottom: 8,
    marginTop: 4,
  },
  spaced: {
    marginTop: 10,
  },
  multiline: {
    height: 100,
    paddingTop: 12,
    textAlignVertical: 'top',
  },
  readOnly: {
    backgroundColor: '#EEEAF5',
    color: GREY,
  },
});
