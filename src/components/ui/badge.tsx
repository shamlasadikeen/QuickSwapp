import { StyleSheet, Text, View } from 'react-native';

import { C } from '@/constants/ui';

type Tone = 'green' | 'purple' | 'amber' | 'white' | 'grey';

const TONES: Record<Tone, { bg: string; fg: string }> = {
  green: { bg: C.greenSoft, fg: C.green },
  purple: { bg: C.purpleSoft, fg: C.purple },
  amber: { bg: C.amberSoft, fg: C.amber },
  white: { bg: '#FFFFFF', fg: C.green },
  grey: { bg: '#EEEBF3', fg: C.grey },
};

/** Small rounded label, e.g. "✓ Verified" or "Pending". */
export function Badge({ label, tone = 'green' }: { label: string; tone?: Tone }) {
  const colours = TONES[tone];
  return (
    <View style={[styles.badge, { backgroundColor: colours.bg }]}>
      <Text style={[styles.text, { color: colours.fg }]}>{label}</Text>
    </View>
  );
}

/** "✓ Verified" - shown wherever a student appears. */
export function VerifiedBadge({ label = 'Verified', tone = 'green' }: { label?: string; tone?: Tone }) {
  return <Badge label={`✓ ${label}`} tone={tone} />;
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  text: {
    fontSize: 11,
    fontWeight: '700',
  },
});
