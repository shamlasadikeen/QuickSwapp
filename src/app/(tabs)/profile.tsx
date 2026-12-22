import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { getSavedUser, logoutUser, User } from '@/services/auth';

const PURPLE = '#5423A5';

/** Profile tab. For now: who is signed in + Sign Out. The full Figma profile comes later. */
export default function ProfileScreen() {
  const [user, setUser] = useState<User | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    getSavedUser().then(setUser);
  }, []);

  const handleSignOut = async () => {
    setSigningOut(true);
    await logoutUser();
    router.replace('/login');
  };

  return (
    <View style={styles.container}>
      <View style={styles.avatar}>
        <SymbolView name={{ ios: 'person.fill', android: 'person', web: 'person' }} size={60} tintColor="#FFFFFF" />
      </View>

      <Text style={styles.name}>{user?.username ?? ' '}</Text>
      <Text style={styles.email}>{user?.email ?? ' '}</Text>

      <View style={styles.verifiedChip}>
        <Text style={styles.verifiedText}>✓ Verified student</Text>
      </View>

      <Text style={styles.note}>Your full profile, trust info and reports are coming in a later phase.</Text>

      <TouchableOpacity style={styles.button} onPress={handleSignOut} disabled={signingOut}>
        {signingOut ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.buttonText}>Sign Out</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F2EDFA',
    paddingHorizontal: 30,
  },
  avatar: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: PURPLE,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  name: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#29243A',
  },
  email: {
    fontSize: 15,
    color: '#716B7D',
    marginTop: 4,
  },
  verifiedChip: {
    backgroundColor: '#DDD3EE',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 5,
    marginTop: 14,
  },
  verifiedText: {
    color: PURPLE,
    fontWeight: '600',
  },
  note: {
    fontSize: 14,
    color: '#716B7D',
    textAlign: 'center',
    marginTop: 24,
    marginBottom: 30,
  },
  button: {
    width: '100%',
    height: 56,
    borderRadius: 30,
    backgroundColor: PURPLE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
});
