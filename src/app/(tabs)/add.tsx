import { ComingSoon } from '@/components/coming-soon';

export default function AddItemScreen() {
  return (
    <ComingSoon
      title="Add Item"
      message="Listing your own items (photos, details, verify, post) is the next phase."
      icon={{ ios: 'plus.circle', android: 'add_circle', web: 'add_circle' }}
    />
  );
}
