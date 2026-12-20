import { test, expect, type Page } from '@playwright/test';

const PHOTO = {
  name: 'id.png',
  mimeType: 'image/png',
  buffer: Buffer.from('photo'),
};

const nextStep = (page: Page) =>
  page.getByRole('button', { name: 'Next', exact: true }).click();

const fillVisitorDetails = async (page: Page) => {
  await page.getByLabel('Name').fill('Ada Lovelace');
  await page.getByLabel('Country').fill('Indonesia');
  await page.getByRole('option', { name: 'Indonesia' }).click();
  await page.getByLabel('Email').fill('ada@example.com');
  await page.getByLabel('WhatsApp number').fill('+6281234567890');
  await nextStep(page);
};

const fillSurfingExperience = async (page: Page) => {
  await page.getByRole('slider').press('ArrowRight');
  await page.getByRole('spinbutton', { name: 'Day' }).click();
  await page.keyboard.type('04032030');
  await page.getByLabel('Your desired board').click();
  await page.getByRole('option', { name: 'Longboard' }).click();
  await nextStep(page);
};

const submitPhoto = async (page: Page) => {
  await page.getByTestId('national_id_photo-input').setInputFiles(PHOTO);
  await page.getByRole('button', { name: 'Book My Visit' }).click();
};

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('serves every MUI style through the shared cache', async ({ request }) => {
  const html = await (await request.get('/')).text();

  // "css" is Emotion's default cache. It puts styles inside the body, which
  // breaks hydration on some page loads.
  expect(html).toContain('data-emotion="mui');
  expect(html).not.toContain('data-emotion="css');
});

test('books a visit', async ({ page }) => {
  await fillVisitorDetails(page);
  await fillSurfingExperience(page);

  const creation = page.waitForResponse(
    (response) =>
      response.url().endsWith('/api/v1/bookings') &&
      response.request().method() === 'POST',
  );
  await submitPhoto(page);

  const response = await creation;
  expect(response.status(), await response.text()).toBe(201);
  expect((await response.json()).data).toMatchObject({
    surfing_experience: 1,
    date: '2030-03-04',
  });

  await expect(
    page.getByRole('heading', { name: 'Thank you, Ada' }),
  ).toBeVisible();
  await expect(page.getByText('Indonesia')).toBeVisible();
  await expect(page.getByText('04/03/2030')).toBeVisible();
});

test('requires valid visitor details before continuing', async ({ page }) => {
  await nextStep(page);

  await expect(
    page.getByText('Name must be at least 2 characters long'),
  ).toBeVisible();
  await expect(page.getByText('Country is invalid')).toBeVisible();
  await expect(page.getByText('Email is invalid')).toBeVisible();
  await expect(page.getByText('Phone is invalid')).toBeVisible();
  await expect(page.getByText('1/3: Visitor Details')).toBeVisible();
});

test('rejects an unsupported photo', async ({ page }) => {
  await fillVisitorDetails(page);
  await fillSurfingExperience(page);
  await page
    .getByTestId('national_id_photo-input')
    .setInputFiles({ ...PHOTO, name: 'id.pdf', mimeType: 'application/pdf' });

  await expect(
    page.getByText('File format must be one of PNG, JPEG, or JPG'),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Book My Visit' }),
  ).toBeDisabled();
});

test('lets the visitor retry when the booking fails', async ({ page }) => {
  await page.route('**/uploads/national-id-photo', (route) =>
    route.fulfill({
      status: 400,
      json: { success: false, data: { message: 'Upload failed!' } },
    }),
  );

  await fillVisitorDetails(page);
  await fillSurfingExperience(page);
  await submitPhoto(page);

  await expect(page.getByText('Upload failed!')).toBeVisible();
  await expect(page.getByText('3/3: ID Verification')).toBeVisible();

  await page.unroute('**/uploads/national-id-photo');
  await page.getByRole('button', { name: 'Book My Visit' }).click();
  await expect(
    page.getByRole('heading', { name: 'Thank you, Ada' }),
  ).toBeVisible();
});
