import LoginScreen from './screens/auth/LoginScreen';

/**
 * Step 1: single-screen app.
 * The auth state machine (login → verify → checking → success | error)
 * and routing arrive in Step 2 with the OTP flow.
 */
export default function App() {
  return <LoginScreen />;
}
