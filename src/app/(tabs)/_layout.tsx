import { router } from 'expo-router';
import { Tabs } from 'expo-router/tabs';
import { SymbolView } from 'expo-symbols';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { getSavedUser } from '@/services/auth';

const PURPLE = '#5423A5';

/** The 5 bottom tabs from the Figma: Home, Explore, (+) Add, Activity, Profile. */
export default function TabsLayout() {
  const [checking, setChecking] = useState(true);

  // Only signed-in students can see the tabs
  useEffect(() => {
    getSavedUser().then((user) => {
      if (!user) {
        router.replace('/login');
        return;
      }
      setChecking(false);
    });
  }, []);

  if (checking) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={PURPLE} />
      </View>
    );
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: true,
        tabBarLabelStyle: styles.tabLabel,
        tabBarActiveTintColor: PURPLE,
        tabBarInactiveTintColor: '#9992AA',
        tabBarStyle: styles.tabBar,
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: 'Home',
          tabBarIcon: ({ color }) => (
            <SymbolView name={{ ios: 'house.fill', android: 'home', web: 'home' }} size={24} tintColor={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: 'Explore',
          tabBarIcon: ({ color }) => (
            <SymbolView name={{ ios: 'safari', android: 'explore', web: 'explore' }} size={24} tintColor={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="add"
        options={{
          title: 'Add Item',
          // The big purple (+) button in the middle
          tabBarButton: () => (
            <Pressable style={styles.addWrapper} onPress={() => router.push('/add-item')} accessibilityLabel="Add an item">
              <View style={styles.addButton}>
                <SymbolView name={{ ios: 'plus', android: 'add', web: 'add' }} size={30} tintColor="#FFFFFF" />
              </View>
            </Pressable>
          ),
        }}
      />
      <Tabs.Screen
        name="activity"
        options={{
          title: 'Activity',
          tabBarIcon: ({ color }) => (
            <SymbolView
              name={{ ios: 'list.clipboard', android: 'assignment', web: 'assignment' }}
              size={30}
              tintColor={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color }) => (
            <SymbolView name={{ ios: 'person', android: 'person', web: 'person' }} size={24} tintColor={color} />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F2EDFA',
  },
  tabBar: {
    backgroundColor: '#FFFFFF',
    borderTopColor: '#EEE8F7',
    elevation: 8,
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '600',
  },
  addWrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButton: {
    width: 54,
    height: 54,
    borderRadius: 27,
    marginTop: -22,
    backgroundColor: PURPLE,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: PURPLE,
    shadowOpacity: 0.35,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
});
