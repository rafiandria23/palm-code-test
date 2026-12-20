import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { workspaceRoot } from '@nx/devkit';
import { waitForPortOpen } from '@nx/node/utils';

const HOST = '127.0.0.1';
const PORT = 53000;

module.exports = async function () {
  const { env, resetDatabase } = await import(
    join(workspaceRoot, 'apps/api/test-support.js')
  );

  await resetDatabase();

  const api = spawn(
    process.execPath,
    [join(workspaceRoot, 'dist/apps/api/main.js')],
    {
      env: { ...process.env, ...env, API_HOST: HOST, API_PORT: String(PORT) },
      stdio: ['ignore', 'ignore', 'inherit'],
    },
  );
  // Stops the API however Jest ends, including when this setup fails.
  process.once('exit', () => api.kill());
  api.unref();

  process.env.API_BASE_URL = `http://${HOST}:${PORT}`;

  await Promise.race([
    waitForPortOpen(PORT, { host: HOST }),
    new Promise((_, reject) =>
      api.once('exit', (code) =>
        reject(new Error(`API exited during startup with code ${code}`)),
      ),
    ),
  ]);
};
