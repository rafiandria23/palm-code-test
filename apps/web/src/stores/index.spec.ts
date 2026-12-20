/** @jest-environment node */
import type store from '.';

const BASE_URL = 'http://api.test';
const ID = 'some-id';

interface Service {
  endpoints: Record<
    string,
    {
      initiate(
        payload: unknown,
        options: { forceRefetch: boolean },
      ): Parameters<typeof store.dispatch>[0];
    }
  >;
}

describe('store', () => {
  const originalBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;
  const fetchMock = jest.fn<Promise<Response>, [Request]>();

  let appStore: typeof store;
  let services: Record<string, Service>;

  const call = async (
    service: string,
    endpoint: string,
    payload?: unknown,
  ): Promise<Request> => {
    fetchMock.mockClear();
    await appStore.dispatch(
      services[service].endpoints[endpoint].initiate(payload, {
        forceRefetch: true,
      }),
    );

    return fetchMock.mock.calls[0][0];
  };

  beforeEach(async () => {
    jest.resetModules();

    // The services read the base URL when they are first imported.
    process.env.NEXT_PUBLIC_API_BASE_URL = BASE_URL;
    fetchMock.mockImplementation(async () => Response.json({ success: true }));
    jest.spyOn(globalThis, 'fetch').mockImplementation(fetchMock as never);

    appStore = (await import('.')).default;
    services = {
      auth: (await import('../services/auth')).default,
      booking: (await import('../services/booking')).default,
      setting: (await import('../services/setting')).default,
      user: (await import('../services/user')).default,
    } as unknown as Record<string, Service>;
  });

  afterAll(() => {
    jest.restoreAllMocks();
    process.env.NEXT_PUBLIC_API_BASE_URL = originalBaseUrl;
  });

  it.each([
    ['auth', 'signUp', { email: 'a@b.c' }, 'POST /auth/sign-up'],
    ['auth', 'signIn', { email: 'a@b.c' }, 'POST /auth/sign-in'],
    ['auth', 'updateEmail', { email: 'a@b.c' }, 'PATCH /auth/email'],
    ['auth', 'updatePassword', { old_password: 'a' }, 'PATCH /auth/password'],
    ['auth', 'delete', undefined, 'DELETE /auth'],
    ['auth', 'deactivate', undefined, 'DELETE /auth/deactivate'],
    ['booking', 'create', { name: 'Ada' }, 'POST /bookings'],
    ['booking', 'readAll', { name: 'Ada' }, 'GET /bookings?name=Ada'],
    ['booking', 'readById', { id: ID }, `GET /bookings/${ID}`],
    ['booking', 'update', { id: ID, name: 'Ada' }, `PUT /bookings/${ID}`],
    ['booking', 'delete', { id: ID }, `DELETE /bookings/${ID}`],
    ['setting', 'createCountry', { name: 'A' }, 'POST /settings/countries'],
    ['setting', 'createSurfboard', { name: 'A' }, 'POST /settings/surfboards'],
    [
      'setting',
      'readAllCountries',
      { page_size: 500 },
      'GET /settings/countries?page_size=500',
    ],
    ['setting', 'readCountryById', { id: ID }, `GET /settings/countries/${ID}`],
    [
      'setting',
      'readAllSurfboards',
      { page_size: 500 },
      'GET /settings/surfboards?page_size=500',
    ],
    [
      'setting',
      'readSurfboardById',
      { id: ID },
      `GET /settings/surfboards/${ID}`,
    ],
    [
      'setting',
      'updateCountry',
      { id: ID, name: 'A' },
      `PUT /settings/countries/${ID}`,
    ],
    [
      'setting',
      'updateSurfboard',
      { id: ID, name: 'A' },
      `PUT /settings/surfboards/${ID}`,
    ],
    [
      'setting',
      'deleteCountry',
      { id: ID },
      `DELETE /settings/countries/${ID}`,
    ],
    [
      'setting',
      'deleteSurfboard',
      { id: ID },
      `DELETE /settings/surfboards/${ID}`,
    ],
    ['user', 'readAll', { email: 'a' }, 'GET /users?email=a'],
    ['user', 'me', undefined, 'GET /users/me'],
    ['user', 'readById', { id: ID }, `GET /users/${ID}`],
    ['user', 'update', { first_name: 'Ada' }, 'PUT /users'],
  ])('%s.%s should call the API', async (service, endpoint, payload, route) => {
    const request = await call(service, endpoint, payload);

    expect(
      `${request.method} ${request.url.replace(`${BASE_URL}/api/v1`, '')}`,
    ).toBe(route);

    if (['POST', 'PUT', 'PATCH'].includes(request.method)) {
      // The ID belongs in the URL: the API rejects unknown body fields.
      const { id: _id, ...body } = payload as { id?: string };

      expect(await request.json()).toEqual(body);
    }
  });

  it('should upload the photo in the field the API expects', async () => {
    const request = await call(
      'booking',
      'uploadNationalIdPhoto',
      new File(['photo'], 'id.png', { type: 'image/png' }),
    );
    const file = (await request.formData()).get('national_id_photo') as File;

    expect(request.url).toBe(
      `${BASE_URL}/api/v1/bookings/uploads/national-id-photo`,
    );
    expect(file.name).toBe('id.png');
  });

  it.each([
    ['auth', 'delete'],
    ['booking', 'readAll'],
    ['setting', 'readAllCountries'],
    ['user', 'me'],
  ])(
    '%s service should send the access token once signed in',
    async (service, endpoint) => {
      expect(
        (await call(service, endpoint)).headers.get('Authorization'),
      ).toBeNull();

      const { default: authSlice } = await import('./auth');
      appStore.dispatch(authSlice.actions.setAccessToken('token'));

      expect((await call(service, endpoint)).headers.get('Authorization')).toBe(
        'Bearer token',
      );
    },
  );
});
