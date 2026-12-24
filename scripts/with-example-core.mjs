// Runs a command with the example Core next to it: node scripts/with-example-core.mjs astro dev
import { spawn } from 'node:child_process';
import { KEY, NOW, startExampleCore } from './example-core/server.mjs';

const port = Number(process.env.EXAMPLE_CORE_PORT ?? 4400);
const server = await startExampleCore(port);
const [command, ...args] = process.argv.slice(2);
const child = spawn(command, args, {
  stdio: 'inherit',
  env: { ...process.env, CORE_URL: `http://127.0.0.1:${port}`, WEBSITE_KEY: KEY, WEBSITE_TEST_NOW: NOW },
});
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
child.on('exit', (code) => {
  server.close();
  server.closeAllConnections();
  process.exitCode = code ?? 1;
});
