import { ActivityIndicator, StyleSheet, Text, TouchableOpacity } from 'react-native';

// Shared pieces used by all 4 Add Item steps (same theme as the rest of the app)
export const PURPLE = '#5423A5';
export const DARK = '#29243A';
export const GREY = '#716B7D';
export const BORDER = '#DDD3EE';
export const RED = '#D93F3F';

type ButtonProps = {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
};

/** The big purple pill button at the bottom of each step. */
export function PrimaryButton({ title, onPress, loading = false, disabled = false }: ButtonProps) {
  const off = loading || disabled;
  return (
    <TouchableOpacity style={[styles.button, off ? styles.buttonOff : null]} onPress={onPress} disabled={off}>
      {loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonText}>{title}</Text>}
    </TouchableOpacity>
  );
}

type ChipProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
};

/** A choice chip (category, condition, duration, location). */
export function Chip({ label, selected, onPress }: ChipProps) {
  return (
    <TouchableOpacity style={[styles.chip, selected ? styles.chipSelected : null]} onPress={onPress}>
      <Text style={[styles.chipText, selected ? styles.chipTextSelected : null]}>{label}</Text>
    </TouchableOpacity>
  );
}

export const shared = StyleSheet.create({
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: DARK,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    color: GREY,
    lineHeight: 20,
    marginBottom: 20,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    color: DARK,
    marginBottom: 8,
    marginTop: 16,
  },
  input: {
    height: 52,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    fontSize: 15,
    color: DARK,
  },
  inputError: {
    borderColor: RED,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  error: {
    color: RED,
    fontSize: 12,
    marginTop: 5,
  },
});

const styles = StyleSheet.create({
  button: {
    backgroundColor: PURPLE,
    height: 54,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 26,
    elevation: 5,
    shadowColor: '#000000',
    shadowOpacity: 0.2,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 4 },
  },
  buttonOff: {
    opacity: 0.5,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  chip: {
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  chipSelected: {
    backgroundColor: PURPLE,
    borderColor: PURPLE,
  },
  chipText: {
    color: DARK,
    fontSize: 13,
    fontWeight: '600',
  },
  chipTextSelected: {
    color: '#FFFFFF',
  },
});
