import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const venvPythonUnix = path.join(rootDir, '.venv', 'bin', 'python');
const venvPythonWin = path.join(rootDir, '.venv', 'Scripts', 'python.exe');
const pythonBin = fs.existsSync(venvPythonUnix)
  ? venvPythonUnix
  : fs.existsSync(venvPythonWin)
  ? venvPythonWin
  : process.platform === 'win32'
  ? 'python'
  : 'python3';

const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';

console.log(`Starting Flask backend with ${pythonBin}...`);
const backend = spawn(pythonBin, ['backend/app.py'], {
  cwd: rootDir,
  stdio: 'inherit',
  env: process.env,
});

console.log('Starting Vite frontend dev server on http://localhost:5173...');
const frontend = spawn(npmCmd, ['--prefix', 'frontend', 'run', 'dev'], {
  cwd: rootDir,
  stdio: 'inherit',
  env: process.env,
});

let exiting = false;
function shutdown(signal) {
  if (exiting) return;
  exiting = true;
  backend.kill(signal);
  frontend.kill(signal);
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

backend.on('exit', (code) => {
  if (!exiting && code !== 0) {
    console.error(`Backend exited with code ${code}`);
    shutdown('SIGTERM');
  }
});

frontend.on('exit', (code) => {
  if (!exiting && code !== 0) {
    console.error(`Frontend exited with code ${code}`);
    shutdown('SIGTERM');
  }
});
