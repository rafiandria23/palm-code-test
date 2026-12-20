import { GetObjectCommand } from '@aws-sdk/client-s3';
import multipart from '@fastify/multipart';
import { HttpStatus } from '@nestjs/common';
import { getConnectionToken } from '@nestjs/sequelize';
import {
  FastifyAdapter,
  NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { Sequelize } from 'sequelize-typescript';

import addMissingNotNullConstraints from '../db/migrations/20261220090000-add-missing-not-null-constraints';
import { resetDatabase } from '../test-support';

import { AppModule } from './app.module';
import { FileService } from './file/file.service';
import { MEGABYTE } from './file/file.constant';

const MISSING_ID = '00000000-0000-4000-8000-000000000000';
const PASSWORD = 'Passw0rd!x';

describe('API (integration)', () => {
  let app: NestFastifyApplication;
  let sequelize: Sequelize;
  let fileService: FileService;
  let accessToken: string;

  const request = async (
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
    url: string,
    payload?: object,
    token = accessToken,
  ) => {
    const response = await app.inject({
      method,
      url,
      payload,
      headers: token ? { authorization: `Bearer ${token}` } : {},
    });

    return { status: response.statusCode, body: response.json() };
  };

  const signUp = async (email: string) => {
    const { body } = await request('POST', '/auth/sign-up', {
      first_name: 'Ada',
      email,
      password: PASSWORD,
    });

    return body.data.access_token as string;
  };

  const uploadPhoto = (
    content = 'photo',
    filename = 'id.png',
    type = 'image/png',
    field = 'national_id_photo',
  ) => {
    const form = new FormData();
    form.append(field, new Blob([content], { type }), filename);

    return request('POST', '/bookings/uploads/national-id-photo', form);
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = module.createNestApplication<NestFastifyApplication>(
      new FastifyAdapter(),
      { logger: false },
    );
    await app.register(multipart, { limits: { fileSize: 5 * MEGABYTE } });
    await app.init();
    await app.getHttpAdapter().getInstance().ready();

    sequelize = app.get<Sequelize>(getConnectionToken());
    fileService = app.get(FileService);

    await resetDatabase();

    accessToken = await signUp('ada@example.com');
  }, 60_000);

  afterAll(async () => {
    fileService?.['s3Client'].destroy();
    await app?.close();
  });

  describe('auth', () => {
    it('should reject requests without a valid token', async () => {
      expect((await request('GET', '/users/me', undefined, '')).status).toBe(
        HttpStatus.UNAUTHORIZED,
      );
      expect((await request('GET', '/users/me', undefined, 'bad')).status).toBe(
        HttpStatus.UNAUTHORIZED,
      );
    });

    it('should reject invalid and unknown sign-up fields', async () => {
      const { status } = await request('POST', '/auth/sign-up', {
        first_name: 'Ada',
        email: 'not-an-email',
        password: PASSWORD,
        is_admin: true,
      });

      expect(status).toBe(HttpStatus.BAD_REQUEST);
    });

    it('should reject a duplicate email and store passwords hashed', async () => {
      const { status } = await request('POST', '/auth/sign-up', {
        first_name: 'Ada',
        email: 'ada@example.com',
        password: PASSWORD,
      });
      const [rows] = await sequelize.query('SELECT hash FROM user_passwords');

      expect(status).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
      expect(rows).toEqual([{ hash: expect.stringMatching(/^\$2b\$/) }]);
    });

    it('should sign in only with the current email and password', async () => {
      const token = await signUp('grace@example.com');
      const newPassword = 'N3wPassw0rd!';
      const signIn = (email: string, password: string) =>
        request('POST', '/auth/sign-in', { email, password }, '');

      expect(
        (
          await request(
            'PATCH',
            '/auth/email',
            { email: 'hopper@example.com' },
            token,
          )
        ).status,
      ).toBe(HttpStatus.OK);
      expect(
        (
          await request(
            'PATCH',
            '/auth/password',
            { old_password: PASSWORD, new_password: newPassword },
            token,
          )
        ).status,
      ).toBe(HttpStatus.OK);

      expect((await signIn('grace@example.com', newPassword)).status).toBe(
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
      expect((await signIn('hopper@example.com', PASSWORD)).status).toBe(
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
      expect((await signIn('hopper@example.com', newPassword)).status).toBe(
        HttpStatus.OK,
      );
    });
  });

  describe('account removal', () => {
    const signIn = (email: string) =>
      request('POST', '/auth/sign-in', { email, password: PASSWORD });
    const readUsers = async (email: string) => {
      const [rows] = await sequelize.query(
        `SELECT deleted_at FROM users WHERE email = '${email}'`,
      );

      return rows;
    };

    it('should restore a deactivated account on sign-in', async () => {
      const email = 'deactivated@example.com';
      const token = await signUp(email);

      await request('DELETE', '/auth/deactivate', undefined, token);
      expect(await readUsers(email)).toEqual([
        { deleted_at: expect.any(Date) },
      ]);

      expect((await signIn(email)).status).toBe(HttpStatus.OK);
      expect(await readUsers(email)).toEqual([{ deleted_at: null }]);
    });

    it('should permanently delete an account', async () => {
      const email = 'deleted@example.com';
      const token = await signUp(email);

      await request('DELETE', '/auth', undefined, token);

      expect(await readUsers(email)).toEqual([]);
      expect((await signIn(email)).status).toBe(
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    });
  });

  describe('users', () => {
    it('should read and update the signed-in user', async () => {
      const token = await signUp('alan@example.com');

      expect(
        (
          await request(
            'PUT',
            '/users',
            { first_name: 'Alan', last_name: 'Turing' },
            token,
          )
        ).status,
      ).toBe(HttpStatus.OK);

      const { body } = await request('GET', '/users/me', undefined, token);

      expect(body.data).toMatchObject({
        first_name: 'Alan',
        last_name: 'Turing',
        email: 'alan@example.com',
        deleted_at: null,
      });
      expect(
        (await request('GET', `/users/${body.data.id}`)).body.data,
      ).toEqual(body.data);
    });

    it('should filter users case-insensitively', async () => {
      const { body } = await request('GET', '/users?email=ADA@');

      expect(body.metadata.total).toBe(1);
      expect(body.data[0].email).toBe('ada@example.com');
    });
  });

  describe.each([
    [
      'countries',
      241,
      { name: 'Atlantis', code: 'XA', dial_code: '+999', emoji: '🔱' },
    ],
    ['surfboards', 5, { name: 'Paddleboard' }],
  ])('settings/%s', (resource, seededTotal, payload) => {
    const url = `/settings/${resource}`;

    it('should list every seeded row without filters', async () => {
      const { body } = await request('GET', `${url}?page_size=2&page=2`);

      expect(body.metadata.total).toBe(seededTotal);
      expect(body.data).toHaveLength(2);
    });

    it('should create, read, update and soft delete', async () => {
      const created = await request('POST', url, payload);
      const { id } = created.body.data;

      expect(created.status).toBe(HttpStatus.CREATED);
      expect((await request('GET', `${url}/${id}`)).body.data).toMatchObject(
        payload,
      );

      await request('PUT', `${url}/${id}`, { ...payload, name: 'Renamed' });
      const { body } = await request('GET', `${url}?name=renam`);
      expect(body.data).toMatchObject([{ id, name: 'Renamed' }]);

      expect((await request('DELETE', `${url}/${id}`)).status).toBe(
        HttpStatus.OK,
      );
      expect((await request('GET', `${url}?name=renam`)).body.data).toEqual([]);

      const [rows] = await sequelize.query(
        `SELECT deleted_at FROM ${resource} WHERE id = '${id}'`,
      );
      expect(rows).toEqual([{ deleted_at: expect.any(Date) }]);
    });

    it('should return 422 when the name already exists', async () => {
      const { body: seeded } = await request('GET', url);
      const { status, body } = await request('POST', url, {
        ...payload,
        name: seeded.data[0].name,
      });

      expect(status).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
      expect(body.data.message).toBe('Name already exists!');
    });

    it('should return 422 when updating a missing row', async () => {
      expect(
        (await request('PUT', `${url}/${MISSING_ID}`, payload)).status,
      ).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
    });
  });

  describe('bookings', () => {
    let payload: Record<string, unknown>;

    beforeAll(async () => {
      const [countries, surfboards] = await Promise.all([
        request('GET', '/settings/countries?name=indonesia'),
        request('GET', '/settings/surfboards'),
      ]);

      payload = {
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        phone: '+6281234567890',
        country_id: countries.body.data[0].id,
        surfing_experience: 3,
        date: '2030-03-04',
        surfboard_id: surfboards.body.data[0].id,
      };
    });

    it('should store the photo through the whole booking lifecycle', async () => {
      const firstKey = (await uploadPhoto('first')).body.data.file_key;
      const file = await fileService['s3Client'].send(
        new GetObjectCommand({ Bucket: 'palm-code', Key: firstKey }),
      );

      expect(firstKey).toMatch(/\.png$/);
      expect(file.ContentType).toBe('image/png');
      expect(await file.Body?.transformToString()).toBe('first');

      const created = await request('POST', '/bookings', {
        ...payload,
        national_id_photo_file_key: firstKey,
      });
      const url = `/bookings/${created.body.data.id}`;

      expect(created.status).toBe(HttpStatus.CREATED);
      expect((await request('GET', url)).body.data).toMatchObject({
        ...payload,
        national_id_photo_url: expect.stringContaining(firstKey),
        country: { name: 'Indonesia' },
        surfboard: { id: payload.surfboard_id },
      });
      expect(
        (await request('GET', '/bookings?name=lovelace')).body.metadata.total,
      ).toBe(1);

      for (const [query, total] of [
        ['surfing_experience=3', 1],
        ['surfing_experience=4', 0],
        ['date=2030-03-04', 1],
        ['date=2030-03-05', 0],
      ]) {
        const { body } = await request('GET', `/bookings?${query}`);
        expect([query, body.metadata?.total]).toEqual([query, total]);
      }

      const secondKey = (await uploadPhoto('second')).body.data.file_key;
      const updated = await request('PUT', url, {
        ...payload,
        surfing_experience: 9,
        national_id_photo_file_key: secondKey,
      });

      expect(updated.status).toBe(HttpStatus.OK);
      expect((await request('GET', url)).body.data.surfing_experience).toBe(9);
      expect(await fileService.get(firstKey)).toBeNull();
      expect(await fileService.get(secondKey)).not.toBeNull();

      expect((await request('DELETE', url)).status).toBe(HttpStatus.OK);
      expect((await request('GET', '/bookings')).body.data).toEqual([]);
      expect(await fileService.get(secondKey)).toBeNull();
    });

    it('should reject an invalid date filter', async () => {
      expect((await request('GET', '/bookings?date=tomorrow')).status).toBe(
        HttpStatus.BAD_REQUEST,
      );
    });

    it('should return 422 when the photo was never uploaded', async () => {
      const { status, body } = await request('POST', '/bookings', {
        ...payload,
        national_id_photo_file_key: 'missing.png',
      });

      expect(status).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
      expect(body.success).toBe(false);
    });

    it.each([
      ['unsupported type', ['x', 'id.gif', 'image/gif']],
      ['mismatched extension', ['x', 'id.exe', 'image/png']],
      ['unknown field', ['x', 'id.png', 'image/png', 'avatar']],
      ['oversized file', ['x'.repeat(3 * MEGABYTE)]],
    ])('should reject an upload with %s', async (__, args) => {
      expect((await uploadPhoto(...args)).status).toBe(HttpStatus.BAD_REQUEST);
    });
  });

  // Keep this last: it replaces the tables.
  describe('migrations', () => {
    it('should add the constraints that startup sync left out', async () => {
      const readNullableColumns = async () => {
        const [rows] = await sequelize.query(
          `SELECT table_name, column_name FROM information_schema.columns
           WHERE table_schema = 'public' AND is_nullable = 'YES'
           ORDER BY table_name, column_name`,
        );

        return rows;
      };
      const expected = await readNullableColumns();

      await sequelize.sync({ force: true });
      expect(await readNullableColumns()).toHaveLength(expected.length + 27);

      await addMissingNotNullConstraints.up(sequelize.getQueryInterface());
      expect(await readNullableColumns()).toEqual(expected);
    });
  });
});
