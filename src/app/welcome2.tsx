
import { useEffect, useRef, useState } from 'react';
import {
    Image,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    useWindowDimensions,
    View,
} from 'react-native';

const TOTAL_CARDS = 3;

export default function WelcomeScreen2() {
  const { width } = useWindowDimensions();
  const scrollRef = useRef<ScrollView>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      const nextIndex = (activeIndex + 1) % TOTAL_CARDS;

      scrollRef.current?.scrollTo({
        x: nextIndex * width,
        animated: true,
      });

      setActiveIndex(nextIndex);
    }, 3500);

    return () => clearInterval(timer);
  }, [activeIndex, width]);

  const handleSwipe = (event: any) => {
    const newIndex = Math.round(
      event.nativeEvent.contentOffset.x / width
    );

    setActiveIndex(Math.max(0, Math.min(newIndex, TOTAL_CARDS - 1)));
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
        >
          {[0, 1, 2].map((item) => (
            <View key={item} style={{ width }}>
              <View style={styles.cardContainer}>
                <View style={styles.card}>
                  <Image
                    source={require('../../assets/images/location.png')}
                    style={styles.image}
                    resizeMode="contain"
                  />
                </View>

                <Text style={styles.heading}>
                  Discover{"\n"}nearby items
                </Text>

                <Text style={styles.description}>
                  Find small electronic gadgets available
                  around your university.
                </Text>
              </View>
            </View>
          ))}
        </ScrollView>

        <View style={styles.dotsContainer}>
          {[0, 1, 2].map((item) => (
            <View
              key={item}
              style={[
                styles.dot,
                activeIndex === item && styles.activeDot,
              ]}
            />
          ))}
        </View>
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

  cardContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
    paddingBottom: 65,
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
    width: 175,
    height: 175,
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
    justifyContent: 'center',
    alignItems: 'center',
    gap: 9,
    marginBottom: 10,
  },

  dot: {
    width: 8,
    height: 8,
    borderRadius: 10,
    backgroundColor: '#D8D1E9',
  },

  activeDot: {
    width: 23,
    backgroundColor: '#6546D7',
  },
});
