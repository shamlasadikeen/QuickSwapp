import { SymbolView, SymbolViewProps } from 'expo-symbols';
import { StyleSheet, Text, View } from 'react-native';

type Props = {
  title: string;
  message: string;
  icon: SymbolViewProps['name'];
};

/** Placeholder for tabs that will be built in later phases. */
export function ComingSoon({ title, message, icon }: Props) {
  return (
    <View style={styles.container}>
      <SymbolView name={icon} size={70} tintColor="#5423A5" />
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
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
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#29243A',
    marginTop: 16,
    marginBottom: 8,
  },
  message: {
    fontSize: 15,
    color: '#716B7D',
    textAlign: 'center',
    lineHeight: 22,
  },
});
