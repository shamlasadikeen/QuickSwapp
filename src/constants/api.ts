import Constants from 'expo-constants';

// Where the PHP backend lives inside XAMPP's htdocs folder.
const BACKEND_PATH = '/QuickSwapp/backend/api';

// Expo Go already knows your PC's IP address (it is inside the QR code,
// e.g. "192.168.1.5:8081"). We reuse it, so you never have to type your IP.
const devHost = Constants.expoConfig?.hostUri?.split(':')[0];

// Only if the automatic IP does not work: type your PC's IP here, e.g. '192.168.1.5'.
const MANUAL_HOST = '';

export const API_BASE_URL = `http://${MANUAL_HOST || devHost || 'localhost'}${BACKEND_PATH}`;