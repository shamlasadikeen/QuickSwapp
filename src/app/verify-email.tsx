import { router, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    type TextInputInstance,
    TouchableOpacity,
    View,
} from 'react-native';

import { resendCode, verifyEmail } from '@/services/auth';

const CODE_LENGTH = 6;
const RESEND_SECONDS = 60;

export default function VerifyEmail() {
  // "email" comes from the Register or Sign In screen.
  // "from=login" means no fresh code was just sent, so Resend works straight away.
  const { email = '', from } = useLocalSearchParams<{ email?: string; from?: string }>();

  const inputRef = useRef<TextInputInstance>(null);
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState(
    from === 'login' ? 'Your email is not verified yet. Tap "Resend Code" to get a new code.' : '',
  );
  const [secondsLeft, setSecondsLeft] = useState(from === 'login' ? 0 : RESEND_SECONDS);

  // Countdown for the "Resend Code" link
  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  const handleConfirm = async () => {
    setError('');
    setInfo('');
    if (code.length !== CODE_LENGTH) {
      setError('Enter the 6-digit code from your email.');
      return;
    }

    setLoading(true);
    const result = await verifyEmail(email, code);
    setLoading(false);

    if (result.ok) {
      Alert.alert('Email verified', 'You can now sign in.', [
        { text: 'Sign In', onPress: () => router.replace({ pathname: '/login', params: { email } }) },
      ]);
      return;
    }

    setError(result.message);
    setCode('');
    inputRef.current?.focus();
  };

  const handleResend = async () => {
    if (secondsLeft > 0 || loading) return;
    setError('');
    setInfo('');

    setLoading(true);
    const result = await resendCode(email);
    setLoading(false);

    if (result.ok) {
      setInfo('A new code has been sent to your email.');
      setSecondsLeft(RESEND_SECONDS);
      setCode('');
    } else {
      setError(result.message);
      if (result.data.wait_seconds) setSecondsLeft(result.data.wait_seconds);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.iconCircle}>
        <SymbolView
          name={{ ios: 'envelope.open', android: 'mark_email_read', web: 'mark_email_read' }}
          size={56}
          tintColor="#5423A5"
        />
      </View>

      <Text style={styles.heading}>Verify your email</Text>
      <Text style={styles.subtitle}>
        Please enter the 6 digit code sent to{'\n'}
        <Text style={styles.email}>{email}</Text>
      </Text>

      {/* 6 boxes. One hidden input underneath receives the typing. */}
      <Pressable style={styles.codeRow} onPress={() => inputRef.current?.focus()}>
        {Array.from({ length: CODE_LENGTH }).map((_, i) => {
          const isActive = i === Math.min(code.length, CODE_LENGTH - 1);
          return (
            <View key={i} style={[styles.codeBox, isActive ? styles.codeBoxActive : null]}>
              <Text style={styles.codeDigit}>{code[i] ?? ''}</Text>
            </View>
          );
        })}
        <TextInput
          ref={inputRef}
          style={styles.hiddenInput}
          value={code}
          onChangeText={(text) => setCode(text.replace(/\D/g, '').slice(0, CODE_LENGTH))}
          keyboardType="number-pad"
          maxLength={CODE_LENGTH}
          autoFocus
          textContentType="oneTimeCode"
          autoComplete="one-time-code"
        />
      </Pressable>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}
      {info ? <Text style={styles.infoText}>{info}</Text> : null}

      <TouchableOpacity onPress={handleResend} disabled={secondsLeft > 0 || loading}>
        <Text style={[styles.resendText, secondsLeft > 0 ? styles.resendDisabled : null]}>
          {secondsLeft > 0 ? `Resend Code in ${secondsLeft}s` : 'Resend Code'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.confirmButton, loading ? styles.buttonDisabled : null]}
        onPress={handleConfirm}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.confirmText}>Confirm</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity onPress={() => router.replace('/login')}>
        <Text style={styles.backText}>Back to Sign In</Text>
      </TouchableOpacity>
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
    alignItems: 'center',
    paddingHorizontal: 28,
    paddingTop: 90,
    paddingBottom: 30,
  },
  iconCircle: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: '#E3D6F7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 30,
  },
  heading: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#29243A',
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 14,
    color: '#716B7D',
    textAlign: 'center',
    lineHeight: 21,
    marginBottom: 30,
  },
  email: {
    color: '#29243A',
    fontWeight: '600',
  },
  codeRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 18,
  },
  codeBox: {
    width: 46,
    height: 54,
    borderRadius: 10,
    backgroundColor: '#DDD3EE',
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeBoxActive: {
    borderColor: '#5423A5',
    backgroundColor: '#FFFFFF',
  },
  codeDigit: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#29243A',
  },
  hiddenInput: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    opacity: 0,
  },
  errorText: {
    color: '#D93F3F',
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 10,
  },
  infoText: {
    color: '#2E8B57',
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 10,
  },
  resendText: {
    fontSize: 14,
    color: '#5423A5',
    fontWeight: '600',
    marginVertical: 14,
  },
  resendDisabled: {
    color: '#9992AA',
  },
  confirmButton: {
    backgroundColor: '#5423A5',
    width: '75%',
    height: 52,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    elevation: 5,
    shadowColor: '#000000',
    shadowOpacity: 0.2,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 4 },
  },
  confirmText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  backText: {
    color: '#716B7D',
    fontSize: 13,
    marginTop: 24,
  },
});
