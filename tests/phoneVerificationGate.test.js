jest.mock('../src/config/database', () => ({ query: jest.fn() }));

const pool = require('../src/config/database');
const { requireVerifiedPhone } = require('../src/middleware/auth');

function responseHarness() {
  const res = {
    status: jest.fn(() => res),
    json: jest.fn(() => res),
  };
  return res;
}

beforeEach(() => pool.query.mockReset());

test('blocks money actions for accounts with no verified phone', async () => {
  pool.query.mockResolvedValue({ rows: [{ phone_verified_at: null }] });
  const req = { user: { id: 'user-id' } };
  const res = responseHarness();
  const next = jest.fn();

  await requireVerifiedPhone(req, res, next);

  expect(res.status).toHaveBeenCalledWith(403);
  expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ code: 'PHONE_VERIFICATION_REQUIRED' }));
  expect(next).not.toHaveBeenCalled();
});

test('allows money actions after phone ownership is verified', async () => {
  pool.query.mockResolvedValue({ rows: [{ phone_verified_at: new Date() }] });
  const req = { user: { id: 'user-id' } };
  const res = responseHarness();
  const next = jest.fn();

  await requireVerifiedPhone(req, res, next);

  expect(next).toHaveBeenCalledTimes(1);
  expect(res.status).not.toHaveBeenCalled();
});
