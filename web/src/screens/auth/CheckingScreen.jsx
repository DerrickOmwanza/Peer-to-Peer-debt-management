/**
 * Screen: CHECKING — the logo parts breathe while the code is verified.
 * Pure display; App performs the async verify and moves to success | error.
 */

import Loader from '../../components/auth/Loader';

export default function CheckingScreen() {
  return (
    <div className="flex flex-col items-center py-14">
      <Loader />
    </div>
  );
}
