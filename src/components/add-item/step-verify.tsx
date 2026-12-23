import { SymbolView } from 'expo-symbols';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, type TextInputInstance, TouchableOpacity, View } from 'react-native';

import { resendItemCode, verifyItemCode } from '@/services/items';

import { BORDER, DARK, GREY, PrimaryButton, PURPLE, shared } from './shared';

const CODE_LENGTH = 6;
const RESEND_SECONDS = 60;

type Props = {
  itemId: number;
  email: string;
  onVerified: () => void;
};

/** Step 3: type the 6-digit code that was emailed to confirm the listing. */
export function StepVerify({ itemId, email, onVerified }: Props) {
  const inputRef = useRef<TextInputInstance>(null);
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(RESEND_SECONDS);

  // Countdown for "Resend Code"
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
    const result = await verifyItemCode(itemId, code);
    setLoading(false);

    if (result.ok) {
      onVerified();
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
    const result = await resendItemCode(itemId);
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
    <View style={styles.center}>
      <View style={styles.iconCircle}>
        <SymbolView name={{ ios: 'envelope.open', android: 'mark_email_read', web: 'mark_email_read' }} size={48} tintColor={PURPLE} />
      </View>

      <Text style={shared.title}>Verify your listing</Text>
      <Text style={[shared.subtitle, styles.centerText]}>
        Enter the 6 digit code sent to{'\n'}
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

      {error ? <Text style={[shared.error, styles.centerText]}>{error}</Text> : null}
      {info ? <Text style={styles.info}>{info}</Text> : null}

      <TouchableOpacity onPress={handleResend} disabled={secondsLeft > 0 || loading}>
        <Text style={[styles.resend, secondsLeft > 0 ? styles.resendOff : null]}>
          {secondsLeft > 0 ? `Resend Code in ${secondsLeft}s` : 'Resend Code'}
        </Text>
      </TouchableOpacity>

      <View style={styles.fullWidth}>
        <PrimaryButton title="Confirm" onPress={handleConfirm} loading={loading} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    alignItems: 'center',
    paddingTop: 10,
  },
  centerText: {
    textAlign: 'center',
  },
  iconCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#E3D6F7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 22,
  },
  email: {
    color: DARK,
    fontWeight: '600',
  },
  codeRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 14,
  },
  codeBox: {
    width: 46,
    height: 54,
    borderRadius: 10,
    backgroundColor: BORDER,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeBoxActive: {
    borderColor: PURPLE,
    backgroundColor: '#FFFFFF',
  },
  codeDigit: {
    fontSize: 22,
    fontWeight: 'bold',
    color: DARK,
  },
  hiddenInput: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    opacity: 0,
  },
  info: {
    color: '#2E8B57',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 5,
  },
  resend: {
    fontSize: 14,
    color: PURPLE,
    fontWeight: '600',
    marginTop: 14,
  },
  resendOff: {
    color: GREY,
  },
  fullWidth: {
    width: '100%',
  },
});
