// `pnpm dev`: Metro on localhost plus USB forwarding to every attached Android device.
// Expo resets `adb reverse` when it starts and restores only Metro's port, so the Supabase port is
// re-applied every few seconds for as long as Metro runs. Extra arguments go to `expo start`.
import { execFile, spawn } from 'node:child_process';
import { join } from 'node:path';

const PORTS = [8081, 54421]; // Metro, local Supabase
const INTERVAL_MS = 5000;

const adb = process.env.ANDROID_HOME
  ? join(process.env.ANDROID_HOME, 'platform-tools', 'adb')
  : 'adb';

function run(args) {
  return new Promise((resolve) => {
    execFile(adb, args, (error, stdout) => resolve(error ? '' : stdout));
  });
}

async function forward() {
  const devices = (await run(['devices']))
    .split(/\r?\n/)
    .slice(1)
    .filter((line) => line.endsWith('\tdevice'))
    .map((line) => line.split('\t')[0]);
  for (const serial of devices) {
    for (const port of PORTS) await run(['-s', serial, 'reverse', `tcp:${port}`, `tcp:${port}`]);
  }
}

const metro = spawn('pnpm', ['exec', 'expo', 'start', '--localhost', ...process.argv.slice(2)], {
  stdio: 'inherit',
  shell: true,
});

void forward();
const timer = setInterval(forward, INTERVAL_MS);

metro.on('exit', (code) => {
  clearInterval(timer);
  process.exit(code ?? 0);
});
