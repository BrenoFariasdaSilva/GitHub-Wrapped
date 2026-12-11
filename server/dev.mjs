import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const cli = fileURLToPath(new URL('../node_modules/@angular/cli/bin/ng.js', import.meta.url));
const children = [spawn(process.execPath, ['--env-file-if-exists=.env', 'server/index.mjs'], { stdio: 'inherit' }), spawn(process.execPath, [cli, 'serve', '--proxy-config', 'proxy.conf.json', '--open'], { stdio: 'inherit' })];
let stopping = false;
function stop(code = 0) { if (stopping)
    return; stopping = true; for (const child of children)
    child.kill(); process.exitCode = code; }
for (const child of children) {
    child.on('exit', code => stop(code ?? 0));
    child.on('error', () => stop(1));
}
process.on('SIGINT', () => stop());
process.on('SIGTERM', () => stop());
