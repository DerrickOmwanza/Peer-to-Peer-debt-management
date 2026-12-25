/**
 * OTP delivery unit tests.
 * External SMTP/SMS providers are mocked; these tests validate configuration,
 * endpoint selection, production pilot blocking, and provider failure handling.
 */

describe('OTP delivery configuration', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    jest.resetModules();
    process.env = { ...originalEnv };
    delete process.env.AT_ENVIRONMENT;
    delete process.env.AT_API_KEY;
    delete process.env.AT_USERNAME;
    delete process.env.AT_SENDER_ID;
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  test('production pilot code is blocked', () => {
    process.env.NODE_ENV = 'production';
    process.env.AUTH_DEV_EXPOSE_CODE = 'true';
    const otp = require('../src/services/otpDelivery');
    expect(otp.exposeDevCode()).toBe(false);
  });

  test('uses sandbox and live Africa\'s Talking endpoints explicitly', () => {
    process.env.AT_ENVIRONMENT = 'sandbox';
    let otp = require('../src/services/otpDelivery');
    expect(otp.smsApiUrl()).toBe('https://api.sandbox.africastalking.com/version1/messaging');

    jest.resetModules();
    process.env.AT_ENVIRONMENT = 'production';
    otp = require('../src/services/otpDelivery');
    expect(otp.smsApiUrl()).toBe('https://api.africastalking.com/version1/messaging');
  });

  test('rejects invalid SMS environment values', () => {
    process.env.AT_ENVIRONMENT = 'staging';
    const otp = require('../src/services/otpDelivery');
    expect(() => otp.smsApiUrl()).toThrow('AT_ENVIRONMENT must be sandbox or production');
  });

  test('unconfigured delivery fails closed', async () => {
    process.env.NODE_ENV = 'production';
    const otp = require('../src/services/otpDelivery');
    const result = await otp.deliverCode('phone', '+254712345678', '123456');
    expect(result.sent).toBe(false);
    expect(result.devCode).toBeUndefined();
  });

  test('provider acceptance is reported as sent', async () => {
    process.env.AT_API_KEY = 'test-key';
    process.env.AT_USERNAME = 'amani_debt';
    process.env.AT_ENVIRONMENT = 'production';
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        SMSMessageData: { Recipients: [{ number: '+254712345678', statusCode: 101 }] },
      }),
    });

    const otp = require('../src/services/otpDelivery');
    const result = await otp.deliverCode('phone', '+254712345678', '123456');
    expect(result.sent).toBe(true);
    expect(global.fetch).toHaveBeenCalledWith(
      'https://api.africastalking.com/version1/messaging',
      expect.objectContaining({ method: 'POST', headers: expect.any(Object) })
    );
  });

  test('provider rejection fails delivery', async () => {
    process.env.AT_API_KEY = 'test-key';
    process.env.AT_USERNAME = 'amani_debt';
    process.env.AT_ENVIRONMENT = 'production';
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        SMSMessageData: { Recipients: [{ number: '+254712345678', statusCode: 401 }] },
      }),
    });

    const otp = require('../src/services/otpDelivery');
    const result = await otp.deliverCode('phone', '+254712345678', '123456');
    expect(result.sent).toBe(false);
    expect(result.reason).toBe('sms-rejected');
  });
});
