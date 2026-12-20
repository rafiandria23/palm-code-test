import axios from 'axios';

const PREFIX = '/api/v1';

describe('API', () => {
  it('should serve the OpenAPI docs at the root', async () => {
    const { status, data } = await axios.get('/');

    expect(status).toBe(200);
    expect(data).toContain('swagger-ui');
  });

  it('should allow requests from the web app origin', async () => {
    const { status, headers } = await axios.options(`${PREFIX}/bookings`, {
      headers: {
        Origin: 'http://127.0.0.1:8000',
        'Access-Control-Request-Method': 'POST',
      },
    });

    expect(status).toBe(204);
    expect(headers['access-control-allow-origin']).toBe('*');
  });

  it('should require authentication', async () => {
    const { status, data } = await axios.get(`${PREFIX}/bookings`);

    expect(status).toBe(401);
    expect(data.success).toBe(false);
  });

  it('should take a visitor from sign-up to a cancelled booking', async () => {
    const signUp = await axios.post(`${PREFIX}/auth/sign-up`, {
      first_name: 'Ada',
      email: 'ada@example.com',
      password: 'Passw0rd!x',
    });
    expect(signUp.status).toBe(201);

    const config = {
      headers: { Authorization: `Bearer ${signUp.data.data.access_token}` },
    };

    const [countries, surfboards] = await Promise.all([
      axios.get(`${PREFIX}/settings/countries?name=indonesia`, config),
      axios.get(`${PREFIX}/settings/surfboards`, config),
    ]);

    const form = new FormData();
    form.append(
      'national_id_photo',
      new Blob(['photo'], { type: 'image/png' }),
      'id.png',
    );
    const upload = await axios.post(
      `${PREFIX}/bookings/uploads/national-id-photo`,
      form,
      config,
    );
    expect(upload.status).toBe(201);

    const payload = {
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      phone: '+6281234567890',
      country_id: countries.data.data[0].id,
      surfing_experience: 3,
      date: '2030-03-04',
      surfboard_id: surfboards.data.data[0].id,
    };
    const created = await axios.post(
      `${PREFIX}/bookings`,
      { ...payload, national_id_photo_file_key: upload.data.data.file_key },
      config,
    );
    expect(created.status).toBe(201);

    const url = `${PREFIX}/bookings/${created.data.data.id}`;
    const read = await axios.get(url, config);
    expect(read.data.data).toMatchObject({
      ...payload,
      country: { name: 'Indonesia' },
    });

    expect((await axios.delete(url, config)).status).toBe(200);
    expect((await axios.get(`${PREFIX}/bookings`, config)).data.data).toEqual(
      [],
    );
  });
});
