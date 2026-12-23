/**
 * QuickSwapp design v2 (university theme) - shared colours and styles.
 * Every screen uses these, so the whole app stays consistent with the Figma.
 */
export const C = {
  purple: '#5423A5',
  purpleDark: '#3E1A7D',
  purpleSoft: '#EFE8FB',
  purpleLight: '#DCCDF5',
  bg: '#F2EDFA',
  card: '#FFFFFF',
  text: '#29243A',
  grey: '#716B7D',
  greyLight: '#9992AA',
  border: '#DDD3EE',
  green: '#1E8A55',
  greenSoft: '#E7F6EE',
  amber: '#C97A00',
  amberSoft: '#FFF3DF',
  red: '#D93F3F',
} as const;

/** Soft purple shadow used on white cards. */
export const SHADOW = {
  elevation: 3,
  shadowColor: '#5423A5',
  shadowOpacity: 0.08,
  shadowRadius: 10,
  shadowOffset: { width: 0, height: 2 },
} as const;

/** "Good morning" / "Good afternoon" / "Good evening" */
export function greeting(date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning,';
  if (hour < 17) return 'Good afternoon,';
  return 'Good evening,';
}

/** "Demo Lender" -> "DL", "shamla" -> "S" */
export function initials(name: string): string {
  const parts = name.trim().split(/[\s_]+/).filter(Boolean);
  return parts.slice(0, 2).map((p) => p[0].toUpperCase()).join('') || '?';
}
