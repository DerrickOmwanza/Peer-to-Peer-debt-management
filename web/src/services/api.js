import axios from 'axios';

// API base URL: same-origin '/api' by default — production proxies it to the
// backend via vercel.json rewrites and the Vite dev server proxies it to
// localhost:5000. Same-origin calls need no CORS preflight and work from any
// host serving the app (production domain or a phone on the LAN).
// VITE_API_BASE_URL overrides for direct cross-origin setups when needed.
const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

const api = axios.create({
  baseURL: API_BASE,
  // Fail fast instead of spinning for minutes when the server is unreachable.
  timeout: 15000,
});

// Attach the stored Amani session token (passwordless flow)
api.interceptors.request.use((config) => {
  try {
    const token = localStorage.getItem('amani.token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  } catch {
    /* storage unavailable */
  }
  return config;
});

// Auth APIs (legacy email+password — kept for existing accounts)
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
};

// User APIs
export const userAPI = {
  getProfile: () => api.get('/users/profile'),
  addFunds: (amount) => api.post('/users/wallet/add-funds', { amount }),
};

// Loan APIs
export const loanAPI = {
  requestLoan: (data) => api.post('/loans/request', data),
  approveLoan: (loanId, approved) => api.patch(`/loans/${loanId}/approval`, { approved }),
  getBorrowerLoans: () => api.get('/loans/borrower'),
  getLenderLoans: () => api.get('/loans/lender'),
};

// Transaction APIs
export const transactionAPI = {
  simulateIncoming: (data) => api.post('/transactions/incoming', data),
  getTransactions: () => api.get('/transactions'),
};

// Repayment APIs
export const repaymentAPI = {
  getLoanRepayments: (loanId) => api.get(`/repayments/loan/${loanId}`),
  getBorrowerRepayments: () => api.get('/repayments/borrower/all'),
  getLenderRepayments: () => api.get('/repayments/lender/all'),
};

// Notification APIs
export const notificationAPI = {
  getNotifications: () => api.get('/notifications'),
  markAsRead: (notificationId) => api.patch(`/notifications/${notificationId}/read`),
  getUnreadCount: () => api.get('/notifications/unread/count'),
};

export default api;
