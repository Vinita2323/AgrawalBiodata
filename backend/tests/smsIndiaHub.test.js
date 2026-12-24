/**
 * SMS India Hub provider. The gateway is mocked: nothing is sent.
 */
const CONFIG = {
  SMS_PROVIDER: 'smsindiahub',
  SMS_SENDER_ID: 'BGADEC',
  SMSINDIAHUB_API_KEY: 'test-key',
  SMSINDIAHUB_ENTITY_ID: '1001164203633432409',
  SMSINDIAHUB_TEMPLATE_ID: '1007282516644508833',
  SMSINDIAHUB_TEMPLATE: 'Welcome to the {app} powered by Appzeto.Your OTP for registration is {otp}.BGADEC',
  SMSINDIAHUB_APP_NAME: 'Agrawal Matrimony'
};

describe('SMS India Hub provider', () => {
  const originalEnv = { ...process.env };
  const originalFetch = global.fetch;

  const load = (overrides = {}) => {
    jest.resetModules();
    process.env = { ...originalEnv, ...CONFIG, ...overrides };
    return require('../services/smsService');
  };

  const reply = (body) => jest.fn().mockResolvedValue({ ok: true, text: async () => body });

  afterEach(() => {
    process.env = originalEnv;
    global.fetch = originalFetch;
  });

  it('sends the registered DLT template with the sender and DLT ids', async () => {
    global.fetch = reply('{"ErrorCode":"000","ErrorMessage":"Done","JobId":"42"}');
    const result = await load().sendOtpSms('9876543210', '482913');

    expect(result).toEqual({ success: true, messageId: '42' });
    const url = new URL(global.fetch.mock.calls[0][0]);
    expect(Object.fromEntries(url.searchParams)).toEqual({
      APIKey: 'test-key',
      msisdn: '919876543210',
      sid: 'BGADEC',
      msg: 'Welcome to the Agrawal Matrimony powered by Appzeto.Your OTP for registration is 482913.BGADEC',
      fl: '0',
      gwid: '2',
      EntityId: '1001164203633432409',
      dlttemplateid: '1007282516644508833'
    });
  });

  it.each([
    'Failed#Invalid LoginThread was being aborted.',
    '{"ErrorCode":"006","ErrorMessage":"Invalid template"}'
  ])('reports failure for an HTTP 200 rejection: %s', async (body) => {
    global.fetch = reply(body);
    const result = await load().sendOtpSms('9876543210', '482913');
    expect(result.success).toBe(false);
  });

  it('does not call the gateway without an API key', async () => {
    global.fetch = jest.fn();
    const result = await load({ SMSINDIAHUB_API_KEY: '' }).sendOtpSms('9876543210', '482913');
    expect(result.success).toBe(false);
    expect(global.fetch).not.toHaveBeenCalled();
  });
});
