import { SymbolView } from 'expo-symbols';

/** The icons the app uses: Android (Material) and iOS (SF Symbols) names. */
const ICONS = {
  home: { ios: 'house.fill', android: 'home', web: 'home' },
  explore: { ios: 'safari', android: 'explore', web: 'explore' },
  activity: { ios: 'list.clipboard', android: 'assignment', web: 'assignment' },
  person: { ios: 'person', android: 'person', web: 'person' },
  add: { ios: 'plus', android: 'add', web: 'add' },
  bell: { ios: 'bell', android: 'notifications', web: 'notifications' },
  search: { ios: 'magnifyingglass', android: 'search', web: 'search' },
  location: { ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' },
  image: { ios: 'photo', android: 'image', web: 'image' },
  time: { ios: 'clock', android: 'schedule', web: 'schedule' },
  heart: { ios: 'heart.fill', android: 'favorite', web: 'favorite' },
  heartOutline: { ios: 'heart', android: 'favorite_border', web: 'favorite_border' },
  qr: { ios: 'qrcode.viewfinder', android: 'qr_code_scanner', web: 'qr_code_scanner' },
  lend: { ios: 'hand.raised', android: 'volunteer_activism', web: 'volunteer_activism' },
  borrow: { ios: 'bag', android: 'shopping_bag', web: 'shopping_bag' },
  back: { ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' },
  chevron: { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
  verified: { ios: 'checkmark.seal.fill', android: 'verified', web: 'verified' },
  settings: { ios: 'gearshape', android: 'settings', web: 'settings' },
  edit: { ios: 'pencil', android: 'edit', web: 'edit' },
  listings: { ios: 'shippingbox', android: 'inventory_2', web: 'inventory_2' },
  flag: { ios: 'flag', android: 'flag', web: 'flag' },
  logout: { ios: 'rectangle.portrait.and.arrow.right', android: 'logout', web: 'logout' },
  school: { ios: 'graduationcap', android: 'school', web: 'school' },
  eco: { ios: 'leaf', android: 'eco', web: 'eco' },
  calculator: { ios: 'function', android: 'calculate', web: 'calculate' },
  handshake: { ios: 'person.2', android: 'handshake', web: 'handshake' },
  star: { ios: 'star.fill', android: 'star', web: 'star' },
  check: { ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' },
  support: { ios: 'questionmark.circle', android: 'support_agent', web: 'support_agent' },
  send: { ios: 'paperplane.fill', android: 'send', web: 'send' },
  hourglass: { ios: 'hourglass', android: 'hourglass_top', web: 'hourglass_top' },
} as const;

export type IconName = keyof typeof ICONS;

type Props = { name: IconName; size?: number; color?: string };

export function Icon({ name, size = 22, color = '#29243A' }: Props) {
  return <SymbolView name={ICONS[name]} size={size} tintColor={color} />;
}
