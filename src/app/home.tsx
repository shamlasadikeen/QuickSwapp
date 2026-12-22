// =====================================================================
// TEMPORARY home screen - proves login works.
// It will be replaced by the real Home tab (Figma design) in Phase 4.
// =====================================================================
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { getSavedUser, logoutUser, User } from '@/services/auth';

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getSavedUser().then((savedUser) => {
      if (!savedUser) {
        router.replace('/login'); // not signed in
        return;
      }
      setUser(savedUser);
      setLoading(false);
    });
  }, []);

  const handleSignOut = async () => {
    setLoading(true);
    await logoutUser();
    router.replace('/login');
  };

  if (loading || !user) {
    return (
      <View style={styles.container}>
        <ActivityIndicator color="#5423A5" size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.brand}>QuickSwapp</Text>
      <Text style={styles.heading}>Welcome, {user.username}!</Text>
      <Text style={styles.email}>{user.email}</Text>
      <Text style={styles.note}>You are signed in. The real Home screen comes next.</Text>

      <TouchableOpacity style={styles.button} onPress={handleSignOut}>
        <Text style={styles.buttonText}>Sign Out</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F2EDFA',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
  },
  brand: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#5423A5',
    marginBottom: 30,
  },
  heading: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#29243A',
  },
  email: {
    fontSize: 14,
    color: '#716B7D',
    marginTop: 6,
  },
  note: {
    fontSize: 13,
    color: '#716B7D',
    textAlign: 'center',
    marginTop: 30,
  },
  button: {
    backgroundColor: '#5423A5',
    width: '75%',
    height: 52,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 30,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
});
