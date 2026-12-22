import { ComingSoon } from '@/components/coming-soon';

export default function ActivityScreen() {
  return (
    <ComingSoon
      title="My Activity"
      message="Your borrow requests, QR handovers and returns will appear here."
      icon={{ ios: 'list.clipboard', android: 'assignment', web: 'assignment' }}
    />
  );
}
