
import { router } from 'expo-router';
import { useEffect } from 'react';
import {
  Image,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';

export default function SplashScreen() {
  useEffect(() => {
    const timer = setTimeout(() => {
      router.replace('/welcome');
    }, 2500);

    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor="#F7F5FF"
      />

      <View style={styles.logoContainer}>
        <Image
          source={require('../../assets/images/logo.png')}
          style={styles.logo}
          resizeMode="contain"
        />

        <Text style={styles.appName}>QuickSwapp</Text>

        <Text style={styles.tagline}>
          Share More. Spend Less. Connect Better.
        </Text>
      </View>

      <Text style={styles.footer}>
        Made for Students, Built for Sharing
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F5FF',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },

  logoContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  logo: {
    width: 180,
    height: 180,
    marginBottom: 4,
  },

  appName: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#6546D7',
    letterSpacing: 0.5,
    marginTop: -25,
  },

  tagline: {
    fontSize: 13,
    color: '#77718A',
    marginTop: 10,
    textAlign: 'center',
  },

  footer: {
    position: 'absolute',
    bottom: 38,
    fontSize: 12,
    color: '#9992AA',
  },
});
