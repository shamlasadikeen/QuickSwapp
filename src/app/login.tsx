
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

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Image
        source={require('../../assets/images/signin.png')}
        style={styles.illustration}
        resizeMode="contain"
      />

      <Text style={styles.heading}>Sign In</Text>
      <Text style={styles.subtitle}>
        Sign in to your account to continue
      </Text>

      <View style={styles.form}>
        <Text style={styles.label}>Email Address</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter your email"
          placeholderTextColor="#999"
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
        />

        <Text style={styles.label}>Password</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter your password"
          placeholderTextColor="#999"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

        <TouchableOpacity style={styles.signInButton}>
          <Text style={styles.signInText}>Sign In</Text>
        </TouchableOpacity>

        <Text style={styles.orText}>Or continue with</Text>

        <TouchableOpacity style={styles.googleButton}>
          <Text style={styles.googleText}>G  Continue with Google</Text>
        </TouchableOpacity>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Don't have an account?{' '}
          </Text>
          <TouchableOpacity
            onPress={() => router.push('/register')}
          >
            <Text style={styles.signUpText}>Sign Up</Text>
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
    paddingTop: 15,
    paddingBottom: 30,
    alignItems: 'center',
  },
 illustration: {
  width: 450,
  height: 400,
  marginTop: -25,
  marginBottom: -85,
},
  heading: {
    fontSize: 30,
    fontWeight: 'bold',
    color: '#29243A',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#716B7D',
    marginBottom: 30,
  },
  form: {
    width: '100%',
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#29243A',
    marginBottom: 8,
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
    marginBottom: 20,
  },
  signInButton: {
    height: 52,
    backgroundColor: '#5423A5',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 5,
  },
  signInText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  orText: {
    textAlign: 'center',
    color: '#716B7D',
    fontSize: 13,
    marginVertical: 22,
  },
  googleButton: {
    height: 52,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#DDD3EE',
    justifyContent: 'center',
    alignItems: 'center',
  },
  googleText: {
    color: '#29243A',
    fontSize: 14,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 28,
  },
  footerText: {
    color: '#716B7D',
    fontSize: 13,
  },
  signUpText: {
    color: '#5423A5',
    fontSize: 13,
    fontWeight: 'bold',
  },
});
