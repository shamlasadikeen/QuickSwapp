import { BarcodeScanningResult, CameraView, useCameraPermissions } from 'expo-camera';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/ui/icon';
import { C } from '@/constants/ui';
import { formatDuration } from '@/services/items';
import { completeHandover } from '@/services/requests';

type Result =
  | { kind: 'success'; item: string; borrower: string; dueTime: string; minutes: number }
  | { kind: 'error'; message: string };

/** The lender scans the borrower's QR code to start the loan. */
export default function ScanScreen() {
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const handled = useRef(false); // the camera reports the same code many times a second

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/home'));

  const onScanned = async ({ data }: BarcodeScanningResult) => {
    if (handled.current) return;
    handled.current = true;
    setChecking(true);
    const response = await completeHandover(data);
    setChecking(false);
    if (response.ok && response.data.item) {
      setResult({
        kind: 'success',
        item: response.data.item,
        borrower: response.data.borrower ?? '',
        dueTime: response.data.due_time ?? '',
        minutes: response.data.lend_minutes ?? 0,
      });
    } else {
      setResult({ kind: 'error', message: response.message });
    }
  };

  const scanAgain = () => {
    setResult(null);
    handled.current = false;
  };

  // ---------- Camera permission ----------
  if (!permission) {
    return <View style={styles.dark}><ActivityIndicator color="#FFFFFF" /></View>;
  }
  if (!permission.granted) {
    return (
      <View style={[styles.light, { paddingTop: insets.top + 20 }]}>
        <BackButton onPress={goBack} dark={false} />
        <View style={styles.centre}>
          <View style={styles.bigIcon}><Icon name="qr" size={44} color={C.purple} /></View>
          <Text style={styles.title}>Allow the camera</Text>
          <Text style={styles.text}>QuickSwapp uses the camera only to scan the borrower’s QR code at the handover.</Text>
          {permission.canAskAgain ? (
            <TouchableOpacity style={styles.primary} onPress={requestPermission}>
              <Text style={styles.primaryText}>Allow camera</Text>
            </TouchableOpacity>
          ) : (
            <Text style={[styles.text, { marginTop: 16 }]}>Camera access is off. Turn it on for Expo Go in your phone’s Settings → Apps.</Text>
          )}
        </View>
      </View>
    );
  }

  // ---------- Result ----------
  if (result) {
    const ok = result.kind === 'success';
    return (
      <View style={[styles.light, { paddingTop: insets.top + 20 }]}>
        <View style={styles.centre}>
          <View style={[styles.bigIcon, { backgroundColor: ok ? C.greenSoft : '#FDEAEA' }]}>
            <Icon name={ok ? 'check' : 'flag'} size={46} color={ok ? C.green : C.red} />
          </View>
          <Text style={styles.title}>{ok ? 'Handover complete!' : 'Couldn’t start the loan'}</Text>
          {result.kind === 'success' ? (
            <>
              <Text style={styles.text}>{result.borrower} now has your {result.item}.</Text>
              <View style={styles.dueCard}>
                <Icon name="hourglass" size={20} color={C.purple} />
                <View>
                  <Text style={styles.dueLabel}>Due back by</Text>
                  <Text style={styles.dueTime}>{result.dueTime}</Text>
                  <Text style={styles.dueSmall}>{formatDuration(result.minutes)} from now · deposit held</Text>
                </View>
              </View>
              <TouchableOpacity style={styles.primary} onPress={() => router.replace('/activity')}>
                <Text style={styles.primaryText}>Go to My Activity</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <Text style={styles.text}>{result.message}</Text>
              <TouchableOpacity style={styles.primary} onPress={scanAgain}>
                <Text style={styles.primaryText}>Scan again</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.secondary} onPress={goBack}>
                <Text style={styles.secondaryText}>Back</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    );
  }

  // ---------- Camera ----------
  return (
    <View style={styles.dark}>
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={checking ? undefined : onScanned}
      />
      <View style={[styles.overlay, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 30 }]}>
        <BackButton onPress={goBack} dark />
        <View style={{ alignItems: 'center' }}>
          <Text style={styles.camTitle}>Scan to hand over</Text>
          <Text style={styles.camText}>Point the camera at the borrower’s QR code</Text>
        </View>
        <View style={styles.frame}>
          {checking ? <ActivityIndicator size="large" color="#FFFFFF" /> : null}
        </View>
        <View style={styles.tip}>
          <Icon name="time" size={18} color="#FFFFFF" />
          <Text style={styles.tipText}>The lending timer starts as soon as the scan succeeds.</Text>
        </View>
      </View>
    </View>
  );
}

function BackButton({ onPress, dark }: { onPress: () => void; dark: boolean }) {
  return (
    <TouchableOpacity
      style={[styles.back, dark ? styles.backDark : styles.backLight]}
      onPress={onPress}
      accessibilityLabel="Go back"
    >
      <Icon name="back" size={22} color={dark ? '#FFFFFF' : C.text} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  dark: { flex: 1, backgroundColor: '#000000', justifyContent: 'center' },
  light: { flex: 1, backgroundColor: C.bg, paddingHorizontal: 24 },
  centre: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 60 },
  overlay: { flex: 1, justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24 },
  back: { alignSelf: 'flex-start', width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  backDark: { backgroundColor: 'rgba(0,0,0,0.45)' },
  backLight: { backgroundColor: C.card },
  camTitle: { color: '#FFFFFF', fontSize: 22, fontWeight: '800' },
  camText: { color: '#FFFFFF', opacity: 0.85, marginTop: 4 },
  frame: { width: 250, height: 250, borderRadius: 28, borderWidth: 4, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  tip: { flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: 'rgba(84,35,165,0.85)', borderRadius: 16, padding: 12 },
  tipText: { color: '#FFFFFF', flexShrink: 1, fontSize: 13 },
  bigIcon: { width: 90, height: 90, borderRadius: 45, backgroundColor: C.purpleSoft, alignItems: 'center', justifyContent: 'center', marginBottom: 18 },
  title: { fontSize: 24, fontWeight: '800', color: C.text, textAlign: 'center' },
  text: { color: C.grey, textAlign: 'center', marginTop: 8, lineHeight: 21, fontSize: 15 },
  dueCard: { flexDirection: 'row', gap: 14, alignItems: 'center', backgroundColor: C.card, borderRadius: 20, padding: 18, marginTop: 22, alignSelf: 'stretch' },
  dueLabel: { color: C.grey, fontSize: 13 },
  dueTime: { color: C.purple, fontSize: 30, fontWeight: '800' },
  dueSmall: { color: C.grey, fontSize: 12 },
  primary: { backgroundColor: C.purple, borderRadius: 16, paddingVertical: 15, alignSelf: 'stretch', alignItems: 'center', marginTop: 24 },
  primaryText: { color: '#FFFFFF', fontWeight: '800', fontSize: 16 },
  secondary: { paddingVertical: 14, alignSelf: 'stretch', alignItems: 'center' },
  secondaryText: { color: C.purple, fontWeight: '700', fontSize: 15 },
});
