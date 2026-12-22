
import { router } from 'expo-router';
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

import { FieldErrors } from '@/services/api';
import { registerUser } from '@/services/auth';

export default function Register() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // NEW: for talking to the server
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formMessage, setFormMessage] = useState('');

  // NEW: runs when "Sign Up" is pressed
  const handleSignUp = async () => {
    setErrors({});
    setFormMessage('');

    // Quick checks on the phone before asking the server
    const localErrors: FieldErrors = {};
    if (!username.trim()) localErrors.username = 'Enter a username.';
    if (!email.trim()) localErrors.email = 'Enter your university email.';
    if (!password) localErrors.password = 'Enter a password.';
    if (password !== confirmPassword) localErrors.confirm_password = 'Passwords do not match.';
    if (Object.keys(localErrors).length > 0) {
      setErrors(localErrors);
      return;
    }

    setLoading(true);
    const result = await registerUser(username.trim(), email.trim(), password, confirmPassword);
    setLoading(false);

    if (result.ok) {
      // Go to the Verify Email screen and tell it which email to verify
      router.push({
        pathname: '/verify-email',
        params: { email: result.data.email ?? email.trim().toLowerCase() },
      });
      return;
    }

    setErrors(result.errors);
    setFormMessage(result.message);
  };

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
          style={[styles.input, errors.username ? styles.inputError : null]}
          placeholder="Username"
          placeholderTextColor="#999"
          value={username}
          onChangeText={setUsername}
          autoCapitalize="none"
        />
        {errors.username ? <Text style={styles.errorText}>{errors.username}</Text> : null}

        <TextInput
          style={[styles.input, errors.email ? styles.inputError : null]}
          placeholder="Email Address"
          placeholderTextColor="#999"
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
        />
        {errors.email ? <Text style={styles.errorText}>{errors.email}</Text> : null}

        <TextInput
          style={[styles.input, errors.password ? styles.inputError : null]}
          placeholder="Password"
          placeholderTextColor="#999"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />
        {errors.password ? <Text style={styles.errorText}>{errors.password}</Text> : null}

        <TextInput
          style={[styles.input, errors.confirm_password ? styles.inputError : null]}
          placeholder="Confirm Password"
          placeholderTextColor="#999"
          secureTextEntry
          value={confirmPassword}
          onChangeText={setConfirmPassword}
        />
        {errors.confirm_password ? (
          <Text style={styles.errorText}>{errors.confirm_password}</Text>
        ) : null}

        {formMessage && Object.keys(errors).length === 0 ? (
          <Text style={styles.formMessage}>{formMessage}</Text>
        ) : null}

        <TouchableOpacity
          style={[styles.signUpButton, loading ? styles.buttonDisabled : null]}
          onPress={handleSignUp}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.signUpText}>Sign Up</Text>
          )}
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

  // ---------- NEW styles ----------
  inputError: {
    borderColor: '#D93F3F',
  },
  errorText: {
    color: '#D93F3F',
    fontSize: 12,
    marginTop: -10,
    marginBottom: 12,
    marginLeft: 4,
  },
  formMessage: {
    color: '#D93F3F',
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 12,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
});
