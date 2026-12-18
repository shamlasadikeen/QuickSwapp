
import { router } from 'expo-router';
import { useState } from 'react';
import {
    Image,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

export default function Register() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Image
        source={require('../../assets/images/signup.png')}
        style={styles.illustration}
        resizeMode="contain"
      />

      <Text style={styles.heading}>Your journey starts here</Text>
      <Text style={styles.subtitle}>Take your first step.</Text>

      <View style={styles.form}>
        <TextInput
          style={styles.input}
          placeholder="Username"
          placeholderTextColor="#999"
          value={username}
          onChangeText={setUsername}
          autoCapitalize="none"
        />

        <TextInput
          style={styles.input}
          placeholder="Email Address"
          placeholderTextColor="#999"
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
        />

        <TextInput
          style={styles.input}
          placeholder="Password"
          placeholderTextColor="#999"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

        <TextInput
          style={styles.input}
          placeholder="Confirm Password"
          placeholderTextColor="#999"
          secureTextEntry
          value={confirmPassword}
          onChangeText={setConfirmPassword}
        />

        <TouchableOpacity style={styles.signUpButton}>
          <Text style={styles.signUpText}>Sign Up</Text>
        </TouchableOpacity>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Already have an account?{' '}
          </Text>

          <TouchableOpacity
            onPress={() => router.push('/login')}
          >
            <Text style={styles.signInText}>Sign In</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F2EDFA',
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 28,
    paddingTop: 85,
    paddingBottom: 30,
    alignItems: 'center',
  },
 illustration: {
  width: 260,
  height: 200,
  marginTop: 5,
  marginBottom: 15,
},
  heading: {
    fontSize: 25,
    fontWeight: 'bold',
    color: '#29243A',
    textAlign: 'center',
    marginBottom: 7,
  },
  subtitle: {
    fontSize: 14,
    color: '#716B7D',
    marginBottom: 25,
  },
  form: {
    width: '100%',
  },
  input: {
    height: 52,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#DDD3EE',
    paddingHorizontal: 15,
    fontSize: 14,
    color: '#29243A',
    marginBottom: 16,
  },
  signUpButton: {
    height: 52,
    backgroundColor: '#5423A5',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 5,
  },
  signUpText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 25,
  },
  footerText: {
    color: '#716B7D',
    fontSize: 13,
  },
  signInText: {
    color: '#5423A5',
    fontSize: 13,
    fontWeight: 'bold',
  },
});
