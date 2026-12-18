
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import {
  Image,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';

const TOTAL_CARDS = 2;

export default function WelcomeScreen2() {
  const { width } = useWindowDimensions();
  const scrollRef = useRef<ScrollView>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const handleSwipe = (event: any) => {
    const newIndex = Math.round(
      event.nativeEvent.contentOffset.x / width
    );

    setActiveIndex(
      Math.max(0, Math.min(newIndex, TOTAL_CARDS - 1))
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor="#F7F5FF"
      />

      <View style={styles.content}>
        <Text style={styles.brand}>QuickSwapp</Text>

        <ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={handleSwipe}
          style={styles.slider}
        >
          {/* SLIDE 1 - DISCOVER NEARBY ITEMS */}
          <View style={[styles.slide, { width }]}>
            <View style={styles.card}>
              <Image
                source={require('../../assets/images/location.png')}
                style={styles.image}
                resizeMode="contain"
              />
            </View>

            <Text style={styles.heading}>
              Discover{"\n"}Nearby Items
            </Text>

            <Text style={styles.description}>
              Find small electronic gadgets available
              around your university.
            </Text>

            <View style={styles.dotsContainer}>
              <View style={styles.activeDot} />
              <View style={styles.dot} />
            </View>
          </View>

          {/* SLIDE 2 - CONNECT & COLLABORATE */}
          <View style={[styles.slide, { width }]}>
            <View style={styles.card}>
              <Image
                source={require('../../assets/images/connect-collaborate.png')}
                style={styles.image}
                resizeMode="contain"
              />
            </View>

            <Text style={styles.heading}>
              Connect &{"\n"}Collaborate
            </Text>

            <Text style={styles.description}>
              Connect with other verified students
              & Share with Confidence
            </Text>

            <TouchableOpacity
              style={styles.button}
              onPress={() => router.push('/register')}
            >
              <Text style={styles.buttonText}>
                Sign Up
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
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
    paddingTop: 55,
    paddingBottom: 35,
  },

  brand: {
    fontSize: 21,
    fontWeight: 'bold',
    color: '#6546D7',
    textAlign: 'center',
    marginBottom: 10,
  },

  slider: {
    flex: 1,
  },

  slide: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
    paddingBottom: 25,
  },

  card: {
    width: 250,
    height: 250,
    backgroundColor: '#FFFFFF',
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 30,
    elevation: 5,
    shadowColor: '#6546D7',
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
  },

  image: {
    width: 190,
    height: 190,
  },

  heading: {
    fontSize: 30,
    fontWeight: 'bold',
    color: '#29243A',
    textAlign: 'center',
    lineHeight: 38,
  },

  description: {
    fontSize: 14,
    color: '#77718A',
    textAlign: 'center',
    lineHeight: 22,
    marginTop: 12,
    paddingHorizontal: 5,
  },

  dotsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginTop: 65,
  },

  activeDot: {
    width: 23,
    height: 10,
    borderRadius: 10,
    backgroundColor: '#5423A5',
  },

  dot: {
    width: 9,
    height: 9,
    borderRadius: 10,
    backgroundColor: '#D8D1E9',
  },

  button: {
    backgroundColor: '#5423A5',
    width: '85%',
    paddingVertical: 13,
    borderRadius: 30,
    alignItems: 'center',
    marginTop: 35,
    elevation: 5,
    shadowColor: '#000000',
    shadowOpacity: 0.2,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 4 },
  },

  buttonText: {
    color: '#FFFFFF',
    fontSize: 29,
    fontWeight: 'bold',
    letterSpacing: 2,
  },
});
