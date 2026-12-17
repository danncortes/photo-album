import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, rmSync, symlinkSync, lstatSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('../', import.meta.url)));
const workspace = mkdtempSync(join(tmpdir(), 'photo-album-'));
const checks = [
    ['Lint', 'eslint', 'src/**/*.{js,ts,tsx}'],
    ['Tipos', 'tsc', '--noEmit', '-p', 'tsconfig.app.json'],
    [
        'Pruebas',
        'ng',
        'test',
        '--watch=false',
        '--browsers=ChromeHeadless',
        '--progress=false',
    ],
    ['Servidor', 'npm', '--prefix', resolve('config-server'), 'test'],
    ['Build', 'ng', 'build', '--configuration=production'],
];

try {
    // Angular incluye assets en la compilación. Nunca copiar los álbumes locales.
    const inputs = [
        'src',
        'public',
        'package.json',
        'angular.json',
        'tsconfig.json',
        'tsconfig.app.json',
        'tsconfig.spec.json',
        'eslint.config.mjs',
        '.prettierrc',
        '.prettierignore',
        '.editorconfig',
        '.postcssrc.json',
        'postcss.config.js',
    ];
    for (const input of inputs) {
        cpSync(input, join(workspace, input), {
            recursive: true,
            filter: (path) =>
                resolve(path) !== resolve('src/assets/albums') &&
                !lstatSync(path).isSymbolicLink(),
        });
    }
    symlinkSync(
        resolve('node_modules'),
        join(workspace, 'node_modules'),
        'dir',
    );
    const results = [];
    for (const [name, command, ...args] of checks) {
        console.log('\n▶', name);
        const isNpmCommand = command === 'npm';
        const result = spawnSync(
            isNpmCommand ? command : resolve('node_modules/.bin', command),
            args,
            {
                cwd: isNpmCommand ? process.cwd() : workspace,
                env: { ...process.env, NG_CLI_ANALYTICS: 'false' },
                stdio: 'inherit',
            },
        );
        if (result.error) console.error(result.error.message);
        if (result.status !== 0) process.exitCode = 1;
        results.push(name + (result.status === 0 ? ' OK' : ' FALLÓ'));
        if (result.signal) break;
    }
    console.log('\n' + results.join(' | '));
} finally {
    rmSync(workspace, { recursive: true, force: true });
}
