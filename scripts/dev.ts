import { spawn, ChildProcess } from 'child_process';

console.log('🚀 Iniciando Omnia Suite (Next.js + Worker + Ngrok)...\n');

// Liberar posibles procesos zombies en puertos 3000, 4000 o ngrok
const processes: ChildProcess[] = [];

function startProcess(name: string, command: string, args: string[], color: string) {
  const child = spawn(command, args, {
    shell: true,
    stdio: 'pipe',
    env: { ...process.env, FORCE_COLOR: '1' },
  });

  processes.push(child);

  child.stdout?.on('data', (data) => {
    const lines = data.toString().trim().split('\n');
    lines.forEach((line: string) => {
      if (line.trim()) {
        console.log(`${color}[${name}]\x1b[0m ${line}`);
      }
    });
  });

  child.stderr?.on('data', (data) => {
    const lines = data.toString().trim().split('\n');
    lines.forEach((line: string) => {
      if (line.trim()) {
        console.error(`${color}[${name} ERR]\x1b[0m ${line}`);
      }
    });
  });

  child.on('close', (code) => {
    console.log(`${color}[${name}]\x1b[0m Proceso finalizado con código ${code}`);
  });

  return child;
}

// Colores ANSI
const GREEN = '\x1b[32m';
const CYAN = '\x1b[36m';
const MAGENTA = '\x1b[35m';

// 1. Next.js
startProcess('FRONTEND', 'npm', ['run', 'dev'], GREEN);

// 2. Fastify Worker
startProcess('WORKER', 'npm', ['run', 'worker:dev'], CYAN);

// 3. Ngrok Tunnel (con --pooling-enabled para evitar ERR_NGROK_334)
startProcess(
  'NGROK',
  'npx',
  ['ngrok', 'http', '4000', '--url', 'https://exerciser-negligent-handgrip.ngrok-free.dev', '--pooling-enabled'],
  MAGENTA
);

// Manejo de salida limpia con Ctrl + C
function cleanup() {
  console.log('\n🛑 Cerrando todos los servicios de Omnia...');
  processes.forEach((p) => {
    try {
      if (process.platform === 'win32' && p.pid) {
        spawn('taskkill', ['/pid', p.pid.toString(), '/f', '/t']);
      } else {
        p.kill('SIGINT');
      }
    } catch {
      // ignore
    }
  });
  process.exit(0);
}

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);
