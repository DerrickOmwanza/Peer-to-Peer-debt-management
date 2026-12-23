/**
 * Dashboard — signed-in home.
 * Wallet balance, money owed / owing (status colours ALWAYS with labels
 * and +/− signs), risk snapshot, active loans, recent notifications.
 * Data: /users/profile, /loans/borrower, /loans/lender,
 *       /notifications, /risk/score (best-effort).
 */

import { useCallback, useEffect, useState } from 'react';
import { loanAPI, notificationAPI, userAPI } from '../../services/api';
import api from '../../services/api';

const fmt = (n) => new Intl.NumberFormat('en-KE').format(Number(n) || 0);
const KSH = (n) => `KSh ${fmt(n)}`;

const LOAN_STATUS = {
  pending: { label: 'Pending', cls: 'chip-pending' },
  active: { label: 'Active', cls: 'chip-active' },
  completed: { label: 'Completed', cls: 'chip-done' },
  declined: { label: 'Declined', cls: 'chip-overdue' },
  defaulted: { label: 'Defaulted', cls: 'chip-overdue' },
};

export default function DashboardScreen() {
  const [profile, setProfile] = useState(null);
  const [borrowerLoans, setBorrowerLoans] = useState([]);
  const [lenderLoans, setLenderLoans] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [risk, setRisk] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError('');
    const [p, b, l, n, r] = await Promise.allSettled([
      userAPI.getProfile(),
      loanAPI.getBorrowerLoans(),
      loanAPI.getLenderLoans(),
      notificationAPI.getNotifications(),
      api.get('/risk/score'),
    ]);

    if (p.status === 'fulfilled') setProfile(p.value.data);
    else setError('Could not load your account. Check your connection and retry.');

    if (b.status === 'fulfilled') setBorrowerLoans(b.value.data || []);
    if (l.status === 'fulfilled') setLenderLoans(l.value.data || []);
    if (n.status === 'fulfilled') setNotifications((n.value.data || []).slice(0, 3));
    if (r.status === 'fulfilled') setRisk(r.value.data);

    setLoading(false);
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const sumRemaining = (loans) =>
    loans
      .filter((l) => ['active', 'pending'].includes(l.status))
      .reduce((s, l) => s + Number(l.remaining_balance || 0), 0);

  const youOwe = sumRemaining(borrowerLoans);
  const owedToYou = sumRemaining(lenderLoans);
  const activeLoans = [...borrowerLoans, ...lenderLoans].filter((l) => l.status === 'active');

  if (loading) {
    return (
      <div className="dash-card p-8 text-center text-[14px] text-panel-muted" role="status">
        Loading your account…
      </div>
    );
  }

  if (error && !profile) {
    return (
      <div className="dash-card p-8 text-center" role="alert">
        <p className="text-[14px] text-danger">{error}</p>
        <button
          type="button"
          onClick={fetchAll}
          className="mt-4 h-11 cursor-pointer rounded-full bg-accent px-6 text-[14px] font-semibold text-accent-ink transition hover:brightness-110"
        >
          Retry
        </button>
      </div>
    );
  }

  const firstName = (profile?.full_name || 'there').split(' ')[0];
  const riskPct = risk ? Math.max(0, Math.min(100, Number(risk.risk_score) || 0)) : 0;

  return (
    <div className="space-y-4">
      {/* Greeting */}
      <div>
        <h1 className="text-[26px] font-semibold tracking-tight text-panel-ink lg:text-[32px]">
          {firstName}
        </h1>
        <p className="mt-1 text-[14px] text-panel-muted">Money between people, handled in peace.</p>
      </div>

      {/* Wallet */}
      <section className="dash-card p-6" aria-label="Wallet">
        <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-panel-muted">Wallet balance</p>
        <p className="mt-2 text-[34px] font-semibold leading-none tracking-tight text-panel-ink">
          {KSH(profile.wallet_balance)}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {youOwe > 0 && (
            <span className="chip chip-owe" aria-label={`You owe ${KSH(youOwe)}`}>
              You owe −{KSH(youOwe)}
            </span>
          )}
          {owedToYou > 0 && (
            <span className="chip chip-owed" aria-label={`Owed to you ${KSH(owedToYou)}`}>
              Owed to you +{KSH(owedToYou)}
            </span>
          )}
          {youOwe === 0 && owedToYou === 0 && (
            <span className="chip chip-done">All settled</span>
          )}
        </div>
      </section>

      {/* Risk snapshot (best-effort) */}
      {risk && (
        <section className="dash-card flex items-center gap-5 p-5" aria-label="Risk score">
          <svg width="64" height="64" viewBox="0 0 64 64" role="img" aria-label={`Risk score ${risk.risk_score} of 100, ${risk.risk_band}`}>
            <circle cx="32" cy="32" r="26" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="5" />
            <circle
              cx="32"
              cy="32"
              r="26"
              fill="none"
              stroke="#5ED6C1"
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={163.4}
              strokeDashoffset={163.4 - (163.4 * riskPct) / 100}
              transform="rotate(-90 32 32)"
            />
            <text x="32" y="37" textAnchor="middle" fill="#F2F5F4" fontSize="17" fontWeight="600">
              {risk.risk_score}
            </text>
          </svg>
          <div>
            <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-panel-muted">Risk score</p>
            <p className="mt-1 text-[15px] text-panel-ink">
              {risk.risk_band} risk · {risk.recommendation}
            </p>
            <p className="mt-0.5 text-[12px] text-panel-muted">Lower is safer. Tap Risk for detail.</p>
          </div>
        </section>
      )}

      {/* Active loans */}
      <section aria-label="Active loans">
        <h2 className="mb-3 text-[15px] font-semibold text-panel-ink">
          Active loans {activeLoans.length > 0 && <span className="text-panel-muted">({activeLoans.length})</span>}
        </h2>
        {borrowerLoans.length === 0 && lenderLoans.length === 0 ? (
          <div className="dash-card p-6 text-center text-[14px] text-panel-muted">
            No loans yet. Your first loan will appear here.
          </div>
        ) : (
          <div className="space-y-3">
            {[...borrowerLoans.slice(0, 2), ...lenderLoans.slice(0, 2)].map((loan) => {
              const st = LOAN_STATUS[loan.status] || LOAN_STATUS.pending;
              const pct = loan.principal_amount
                ? Math.min(100, Math.round(((loan.principal_amount - loan.remaining_balance) / loan.principal_amount) * 100))
                : 0;
              const isBorrower = loan.borrower_id === profile?.id;
              return (
                <article key={loan.id} className="dash-card p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[15px] font-medium text-panel-ink">
                        {isBorrower ? `From ${loan.lender_name || 'a lender'}` : `To ${loan.borrower_name || 'a borrower'}`}
                      </p>
                      <p className="mt-0.5 text-[12px] text-panel-muted">{isBorrower ? loan.lender_phone : loan.borrower_phone}</p>
                    </div>
                    <span className={`chip ${st.cls}`}>{st.label}</span>
                  </div>
                  <div className="mt-4 flex items-end justify-between text-[13px]">
                    <span className="text-panel-muted">
                      {KSH(loan.remaining_balance)} remaining
                    </span>
                    <span className="text-panel-muted">{pct}% paid</span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
                    <div className="h-full rounded-full bg-accent transition-all duration-500" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="mt-2 text-[12px] text-panel-muted">
                    Principal {KSH(loan.principal_amount)} · repays {KSH(loan.repayment_amount)} ({loan.repayment_method})
                  </p>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Recent notifications */}
      {notifications.length > 0 && (
        <section aria-label="Recent notifications">
          <h2 className="mb-3 text-[15px] font-semibold text-panel-ink">Recent</h2>
          <div className="dash-card divide-y divide-white/[0.06]">
            {notifications.map((n) => (
              <div key={n.id} className="flex items-start gap-3 px-5 py-3.5">
                <span className="chip chip-plain mt-0.5 shrink-0 capitalize">
                  {String(n.notification_type || 'update').replace(/_/g, ' ')}
                </span>
                <p className="line-clamp-2 text-[13px] leading-snug text-panel-muted">{n.message}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
