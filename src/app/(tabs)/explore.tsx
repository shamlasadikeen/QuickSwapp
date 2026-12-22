import { ComingSoon } from '@/components/coming-soon';

export default function ExploreScreen() {
  return (
    <ComingSoon
      title="Explore"
      message="Nearby items and the campus map are coming in a later phase."
      icon={{ ios: 'safari', android: 'explore', web: 'explore' }}
    />
  );
}
