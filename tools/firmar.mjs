// Prepara el archivo que se sube a Google Play (.aab), firmado con tu clave.
// Uso: npm run firmar   (pregunta si lleva los cafés; o -- --con-cafes / -- --sin-cafes)
// La primera vez crea la clave: pide una contraseña nueva y lo guarda todo en la carpeta
// turbo-chu-chu-claves de tu usuario, fuera del proyecto. Nunca cambia una clave que ya exista.
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ANDROID = join(ROOT, 'android');
const HOME = homedir();
const WIN = process.platform === 'win32';
const soloClave = process.argv.includes('--solo-clave');
const i = process.argv.indexOf('--carpeta');
const DIR = i > 0 ? resolve(process.argv[i + 1]) : join(HOME, 'turbo-chu-chu-claves');
const KEYS = join(DIR, 'turbo-chu-chu.jks');
const PROPS = join(DIR, 'firma.properties');
const slash = (p) => p.replaceAll('\\', '/');

const stop = (text) => {
  console.error(`\n${text}\n`);
  process.exit(1);
};

function findJava() {
  const list = [];
  const jdks = join(HOME, '.jdks');
  if (existsSync(jdks)) for (const d of readdirSync(jdks)) if (/21\./.test(d)) list.push(join(jdks, d));
  if (process.env.JAVA_HOME) list.push(process.env.JAVA_HOME);
  return list.find((d) => existsSync(join(d, 'bin', WIN ? 'keytool.exe' : 'keytool')));
}

// Pregunta sin enseñar en pantalla lo que se escribe (salvo con visible).
const lines = [];
let waiting = null;
let rl = null;
let show = false;
function ask(text, visible = false) {
  show = visible;
  if (!rl) {
    rl = createInterface({ input: process.stdin, output: process.stdout, terminal: process.stdin.isTTY });
    rl._writeToOutput = (s) => show && process.stdout.write(s);
    rl.on('line', (l) => (waiting ? waiting(l) : lines.push(l)));
    rl.on('close', () => waiting && stop('Cancelado: no se ha creado nada.'));
  }
  process.stdout.write(text);
  return new Promise((ok) => {
    const done = (l) => {
      waiting = null;
      process.stdout.write('\n');
      ok(l);
    };
    if (lines.length) done(lines.shift());
    else waiting = done;
  });
}

async function createKey(java) {
  if (existsSync(KEYS)) stop(`Hay una clave en ${KEYS}, pero falta firma.properties. No la toco: recupera ese archivo de tu copia.`);
  console.log('\nVamos a crear la clave de tu app. Piensa una contraseña nueva y guárdala en un sitio seguro.');
  console.log('Al menos 8 letras o números, sin espacios, acentos ni eñes. Al escribirla no se ve nada: es normal.\n');
  let pass = '';
  while (!pass) {
    const a = await ask('Contraseña: ');
    if (!/^[A-Za-z0-9_.-]{8,}$/.test(a)) console.log('Tiene que tener 8 o más letras (sin acentos) o números. Otra vez:');
    else if ((await ask('Repítela: ')) !== a) console.log('No coinciden. Otra vez:');
    else pass = a;
  }
  mkdirSync(DIR, { recursive: true });
  execFileSync(join(java, 'bin/keytool'), ['-genkeypair', '-keystore', KEYS, '-storetype', 'PKCS12', '-alias', 'subida', '-keyalg', 'RSA', '-keysize', '4096',
    '-validity', '10000', '-dname', 'CN=Turbo Chu Chu', '-storepass:env', 'CLAVE_APP', '-keypass:env', 'CLAVE_APP'], { env: { ...process.env, CLAVE_APP: pass }, stdio: ['ignore', 'ignore', 'inherit'] });
  writeFileSync(PROPS, `storeFile=${slash(KEYS)}\nstorePassword=${pass}\nkeyAlias=subida\nkeyPassword=${pass}\n`, { flag: 'wx' });
  console.log(`\nClave creada en ${DIR}`);
  console.log('Haz una copia de esa carpeta (un USB o tu nube). No la compartas con nadie: contiene la contraseña.');
}

const java = findJava();
if (!java) stop('Falta Java 21 (se busca en la carpeta .jdks de tu usuario).');
if (existsSync(PROPS)) console.log(`Uso la clave que ya tienes en ${DIR}`);
else await createKey(java);
if (soloClave) process.exit(0);

let cafes = process.argv.includes('--con-cafes') ? 'si' : process.argv.includes('--sin-cafes') ? 'no' : '';
if (!cafes) {
  console.log('\n¿Quieres que esta versión lleve «Invítame a un café»?');
  console.log('Si lo lleva, Google enseña tu dirección completa en la ficha del juego.');
  while (!cafes) {
    const a = (await ask('Escribe s (sí) o n (no): ', true)).trim().toLowerCase();
    if (/^(s|si|sí)$/.test(a)) cafes = 'si';
    else if (/^(n|no)$/.test(a)) cafes = 'no';
  }
}
if (rl) {
  waiting = null;
  rl.close();
}

console.log('\nPreparando la app. Tarda un minuto o dos...');
const sdk = process.env.ANDROID_HOME || join(HOME, WIN ? 'AppData/Local/Android/Sdk' : 'Android/Sdk');
const env = { ...process.env, JAVA_HOME: java, ANDROID_HOME: sdk };
const run = WIN
  ? spawnSync(`"${join(ANDROID, 'gradlew.bat')}" :app:bundleRelease -q -Pcafes=${cafes}`, { cwd: ANDROID, env, stdio: 'inherit', shell: true })
  : spawnSync('./gradlew', [':app:bundleRelease', '-q', `-Pcafes=${cafes}`], { cwd: ANDROID, env, stdio: 'inherit' });
if (run.status !== 0) stop('No se ha podido preparar la app. El error está arriba.');

const built = join(ANDROID, 'app/build/outputs/bundle/release/app-release.aab');
const check = spawnSync(join(java, 'bin/jarsigner'), ['-verify', built], { encoding: 'utf8' });
if (!/jar verified|jar verificado/i.test(check.stdout)) stop('El archivo ha salido sin firmar.');
const version = readFileSync(join(ANDROID, 'app/build.gradle.kts'), 'utf8').match(/versionName = "([^"]+)"/)[1];
mkdirSync(join(ROOT, 'salida'), { recursive: true });
const out = join(ROOT, 'salida', `turbo-chu-chu-${version}${cafes === 'no' ? '-sin-cafes' : ''}.aab`);
copyFileSync(built, out);
console.log(`\nListo para subir a Google Play:\n${out}`);
