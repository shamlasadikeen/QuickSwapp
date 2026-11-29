
import { router } from 'expo-router';
import {
    Image,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

export default function WelcomeScreen() {
  return (
    <View style={styles.container}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor="#F7F5FF"
      />

      <View style={styles.content}>

        {/* Welcome Image */}
        <Image
          source={require('../../assets/images/welcome.png')}
          style={styles.image}
          resizeMode="contain"
        />

        {/* Welcome Heading */}
        <Text style={styles.heading}>
          Welcome to
        </Text>

        <Text style={styles.appName}>
          QuickSwapp
        </Text>

        {/* Tagline */}
        <Text style={styles.tagline}>
          Share More. Spend Less. Connect Better.
        </Text>

        {/* Get Started Button */}
        <TouchableOpacity
          style={styles.button}
          onPress={() => router.replace('/welcome2')}
        >
          <Text style={styles.buttonText}>
            Get Started
          </Text>
        </TouchableOpacity>

      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F5FF',
  },

  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
  },

  image: {
    width: 190,
    height: 190,
    marginBottom: 35,
  },

  heading: {
    fontSize: 28,
    fontWeight: '500',
    color: '#29243A',
    textAlign: 'center',
  },

  appName: {
    fontSize: 34,
    fontWeight: 'bold',
    color: '#6546D7',
    marginTop: 5,
    textAlign: 'center',
  },

  tagline: {
    fontSize: 14,
    color: '#77718A',
    marginTop: 15,
    textAlign: 'center',
  },

  button: {
    backgroundColor: '#6546D7',
    width: '100%',
    paddingVertical: 17,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 45,
  },

  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
