import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { VerifiedBadge } from '@/components/ui/badge';
import { Icon, IconName } from '@/components/ui/icon';
import { C, initials, SHADOW } from '@/constants/ui';
import { logoutUser } from '@/services/auth';
import { fetchMyProfile, MyProfile } from '@/services/profile';

const MENU: { label: string; icon: IconName; day?: string; href?: '/saved' | '/my-listings' }[] = [
  { label: 'My listings', icon: 'listings', href: '/my-listings' },
  { label: 'Saved gadgets', icon: 'heartOutline', href: '/saved' },
  { label: 'Edit profile', icon: 'edit', day: 'Day 7' },
  { label: 'Report a problem', icon: 'flag', day: 'Day 7' },
  { label: 'Contact support', icon: 'support', day: 'Day 7' },
];

/** Profile tab - a QuickSwapp "student card" (design v2). */
export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const [data, setData] = useState<MyProfile | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const load = useCallback(async () => {
    const result = await fetchMyProfile();
    const { user, profile, stats } = result.data;
    if (result.ok && user && profile && stats) setData({ user, profile, stats });
    setRefreshing(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const handleSignOut = async () => {
    setSigningOut(true);
    await logoutUser();
    router.replace('/login');
  };

  if (!data) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color={C.purple} />
      </View>
    );
  }

  const { user, profile, stats } = data;
  const displayName = profile.full_name || user.username;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingTop: insets.top + 10, paddingBottom: 30, paddingHorizontal: 20 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} colors={[C.purple]} />}
    >
      <Text style={styles.pageTitle}>My Profile</Text>

      {/* ---------- Student card ---------- */}
      <View style={styles.idCard}>
        <View style={styles.idCircle} />
        <View style={styles.idTop}>
          <Text style={styles.idLabel}>QUICKSWAPP STUDENT CARD</Text>
          <VerifiedBadge tone="white" />
        </View>
        <View style={styles.idRow}>
          <View style={styles.idPhoto}>
            <Text style={styles.idPhotoText}>{initials(displayName)}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.idName} numberOfLines={1}>{displayName}</Text>
            <Text style={styles.idLine} numberOfLines={1}>@{user.username}</Text>
            <Text style={styles.idLine} numberOfLines={1}>{profile.course || 'Add your course in Edit profile'}</Text>
          </View>
        </View>
        <View style={styles.idBottom}>
          <Icon name="school" size={16} color="rgba(255,255,255,0.85)" />
          <Text style={styles.idEmail} numberOfLines={1}>{user.email}</Text>
        </View>
      </View>

      {/* ---------- Stats ---------- */}
      <View style={styles.statsRow}>
        <Stat value={String(stats.borrowed)} label="Borrowed" />
        <Stat value={String(stats.lent)} label="Lent" />
        <Stat value={stats.on_time_percent === null ? '–' : `${stats.on_time_percent}%`} label="On time" />
      </View>

      {/* ---------- Sustainability ---------- */}
      <View style={styles.ecoCard}>
        <View style={styles.ecoIcon}>
          <Icon name="eco" size={22} color={C.green} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.ecoTitle}>
            {stats.borrowed + stats.lent > 0
              ? `${stats.borrowed + stats.lent} gadget${stats.borrowed + stats.lent === 1 ? '' : 's'} shared, not bought`
              : 'Share more, spend less'}
          </Text>
          <Text style={styles.ecoText}>
            {stats.listed > 0
              ? `You have ${stats.listed} gadget${stats.listed === 1 ? '' : 's'} listed for classmates to borrow.`
              : 'Lend a spare charger or calculator to a classmate.'}
          </Text>
        </View>
      </View>

      {/* ---------- Menu ---------- */}
      <View style={styles.menu}>
        {MENU.map((entry) => (
          <TouchableOpacity
            key={entry.label}
            style={styles.menuRow}
            onPress={() =>
              entry.href ? router.push(entry.href) : Alert.alert('Coming soon', `${entry.label} is added on ${entry.day}.`)
            }
          >
            <Icon name={entry.icon} size={20} color={C.purple} />
            <Text style={styles.menuText}>{entry.label}</Text>
            <Icon name="chevron" size={18} color={C.greyLight} />
          </TouchableOpacity>
        ))}
        <TouchableOpacity style={[styles.menuRow, styles.menuLast]} onPress={handleSignOut} disabled={signingOut}>
          <Icon name="logout" size={20} color={C.red} />
          <Text style={[styles.menuText, { color: C.red }]}>{signingOut ? 'Signing out…' : 'Sign out'}</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  center: { alignItems: 'center', justifyContent: 'center' },
  pageTitle: { fontSize: 24, fontWeight: '800', color: C.text, marginBottom: 14 },
  idCard: { backgroundColor: C.purpleDark, borderRadius: 22, padding: 18, overflow: 'hidden' },
  idCircle: {
    position: 'absolute',
    right: -30,
    bottom: -30,
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  idTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  idLabel: { color: 'rgba(255,255,255,0.85)', fontSize: 11, fontWeight: '800', letterSpacing: 1.5 },
  idRow: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 16 },
  idPhoto: {
    width: 70,
    height: 70,
    borderRadius: 16,
    backgroundColor: C.purpleSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  idPhotoText: { color: C.purple, fontSize: 26, fontWeight: '800' },
  idName: { color: '#FFFFFF', fontSize: 20, fontWeight: '800' },
  idLine: { color: 'rgba(255,255,255,0.85)', fontSize: 13, marginTop: 2 },
  idBottom: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 14 },
  idEmail: { color: 'rgba(255,255,255,0.85)', fontSize: 12, flex: 1 },
  statsRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
  stat: { flex: 1, backgroundColor: C.card, borderRadius: 16, paddingVertical: 12, alignItems: 'center', ...SHADOW },
  statValue: { fontSize: 20, fontWeight: '800', color: C.purple },
  statLabel: { fontSize: 11, color: C.grey, marginTop: 2 },
  ecoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: C.greenSoft,
    borderRadius: 16,
    padding: 14,
    marginTop: 12,
  },
  ecoIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ecoTitle: { fontSize: 14, fontWeight: '800', color: '#1E6B45' },
  ecoText: { fontSize: 12, color: '#3F7F5E', marginTop: 2 },
  menu: { backgroundColor: C.card, borderRadius: 18, paddingHorizontal: 14, marginTop: 12, ...SHADOW },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    height: 52,
    borderBottomWidth: 1,
    borderBottomColor: '#F0EBF8',
  },
  menuLast: { borderBottomWidth: 0 },
  menuText: { flex: 1, fontSize: 14, fontWeight: '700', color: C.text },
});
