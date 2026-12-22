
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { loginUser } from '@/services/auth';

export default function Login() {
  // NEW: after verifying, the Verify Email screen sends the email here so it is filled in
  const params = useLocalSearchParams<{ email?: string }>();

  const [email, setEmail] = useState(params.email ?? '');
  const [password, setPassword] = useState('');

  // NEW: for talking to the server
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // NEW: runs when "Sign In" is pressed
  const handleSignIn = async () => {
    setErrorMessage('');
    if (!email.trim() || !password) {
      setErrorMessage('Enter your email and password.');
      return;
    }

    setLoading(true);
    const result = await loginUser(email.trim(), password);
    setLoading(false);

    if (result.ok) {
      router.replace('/home');
      return;
    }

    // Account exists but the email is not verified yet -> send them to verify it
    if (result.status === 403 && result.data.needs_verification) {
      router.push({
        pathname: '/verify-email',
        params: { email: result.data.email ?? email.trim().toLowerCase(), from: 'login' },
      });
      return;
    }

    setErrorMessage(result.message);
  };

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

        {errorMessage ? <Text style={styles.errorText}>{errorMessage}</Text> : null}

        <TouchableOpacity
          style={[styles.signInButton, loading ? styles.buttonDisabled : null]}
          onPress={handleSignIn}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.signInText}>Sign In</Text>
          )}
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

  // ---------- NEW styles ----------
  errorText: {
    color: '#D93F3F',
    fontSize: 13,
    textAlign: 'center',
    marginTop: -8,
    marginBottom: 12,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
});
