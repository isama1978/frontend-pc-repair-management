// En Windows, VS Code puede abrir la carpeta como "c:" en lugar de "C:". Vitest
// se carga entonces dos veces y falla con "failed to find the runner". Se lo
// inicia desde la ruta real. Uso: npm test -- [opciones de vitest run]
import { spawnSync } from 'node:child_process';
import { realpathSync } from 'node:fs';
import { join } from 'node:path';

const root = realpathSync.native(process.cwd());
const { status } = spawnSync(
  process.execPath,
  [join(root, 'node_modules/vitest/vitest.mjs'), 'run', ...process.argv.slice(2)],
  { cwd: root, stdio: 'inherit' },
);
process.exit(status ?? 1);
