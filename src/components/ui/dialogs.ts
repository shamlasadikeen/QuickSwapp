import { Alert, Platform } from 'react-native';

/**
 * Message and "Are you sure?" boxes that work on phones AND in a web browser.
 * (In a browser, React Native's Alert does nothing, so the browser's own boxes are used.)
 */
export function showMessage(title: string, message: string) {
  if (Platform.OS === 'web') window.alert(`${title}\n\n${message}`);
  else Alert.alert(title, message);
}

export function askToConfirm(title: string, message: string, confirmText: string, onConfirm: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Keep it', style: 'cancel' },
    { text: confirmText, style: 'destructive', onPress: onConfirm },
  ]);
}
