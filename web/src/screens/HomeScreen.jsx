/**
 * Home — placeholder landing after sign-in.
 * Replaced by the real app shell + dashboard in Step 4.
 */

import Logo from '../components/brand/Logo';

export default function HomeScreen() {
  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-5 bg-ink px-6">
      <Logo variant="appIcon" size={72} />
      <p className="text-[15px] text-[#9AA3B5]">You're signed in. The app arrives in Step 4.</p>
    </div>
  );
}
