import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import * as os from 'node:os';

import { Album, AlbumsConfig } from '../src/types';
import { AlbumsHistory, AlbumsHistoryStore } from './albums-history';

let directory: string;
let configPath: string;
let historyPath: string;

const album = (name: string): Album => ({
    id: 'test-album',
    name,
    originFolder: '/fake/photos',
    activeFolder: null,
    pages: [],
    settings: {
        format: { width: 20, height: 20 },
        paddingTop: 0,
        paddingBottom: 0,
        gap: 0,
    },
});

const config = (name: string): AlbumsConfig => ({
    'test-album': album(name),
});

const readHistory = async () =>
    JSON.parse(await fs.readFile(historyPath, 'utf-8')) as AlbumsHistory;

beforeEach(async () => {
    directory = await fs.mkdtemp(path.join(os.tmpdir(), 'album-history-'));
    configPath = path.join(directory, 'albums-config.json');
    historyPath = path.join(directory, 'albums-history.json');
    await fs.writeFile(configPath, JSON.stringify(config('Initial')));
});

afterEach(async () => {
    await fs.rm(directory, { recursive: true, force: true });
});

test('persists undo and redo across store instances', async () => {
    const store = new AlbumsHistoryStore(configPath, historyPath);
    await store.saveAlbum(album('Edited'));

    const undone = await store.undo('test-album');
    assert.equal(undone.album?.name, 'Initial');
    assert.equal(undone.canRedo, true);

    const restartedStore = new AlbumsHistoryStore(configPath, historyPath);
    const redone = await restartedStore.redo('test-album');
    assert.equal(redone.album?.name, 'Edited');
    assert.equal(redone.canUndo, true);
});

test('keeps ten recoverable states plus the current state', async () => {
    const store = new AlbumsHistoryStore(configPath, historyPath);
    for (let index = 1; index <= 12; index += 1) {
        await store.saveAlbum(album(`Version ${index}`));
    }

    const history = await readHistory();
    assert.equal(history.past.length + history.future.length, 10);
    assert.equal(history.current['test-album'].name, 'Version 12');

    for (let index = 0; index < 10; index += 1) {
        await store.undo('test-album');
    }
    assert.equal((await store.getCurrent())['test-album'].name, 'Version 2');
});

test('clears redo after saving a new branch', async () => {
    const store = new AlbumsHistoryStore(configPath, historyPath);
    await store.saveAlbum(album('Second'));
    await store.saveAlbum(album('Third'));
    await store.undo('test-album');
    await store.saveAlbum(album('Alternative'));

    const status = await store.getStatus('test-album');
    assert.equal(status.canRedo, false);
    assert.equal(status.album?.name, 'Alternative');
});

test('does not create history for identical saves or album creation', async () => {
    const store = new AlbumsHistoryStore(configPath, historyPath);
    await store.saveAlbum(album('Initial'));
    await store.saveAlbum(album('Edited'));
    await store.setAlbumWithoutHistory({ ...album('Other'), id: 'other' });
    const undone = await store.undo('other');

    const history = await readHistory();
    assert.equal(history.past.length + history.future.length, 1);
    assert.equal(history.current['other'].name, 'Other');
    assert.equal(undone.album?.name, 'Other');
});

test('serializes concurrent saves in invocation order', async () => {
    const store = new AlbumsHistoryStore(configPath, historyPath);
    await Promise.all([
        store.saveAlbum(album('Second')),
        store.saveAlbum(album('Third')),
    ]);

    const history = await readHistory();
    assert.equal(history.current['test-album'].name, 'Third');
    assert.equal(history.past.length, 2);
});

test('rejects a corrupt history without overwriting the config', async () => {
    await fs.writeFile(historyPath, '{invalid');
    const store = new AlbumsHistoryStore(configPath, historyPath);

    await assert.rejects(() => store.getCurrent());
    assert.deepEqual(
        JSON.parse(await fs.readFile(configPath, 'utf-8')),
        config('Initial'),
    );
});

test('removes frontend-only save status from every persisted snapshot', async () => {
    const dirtyConfig = (name: string) => ({
        'test-album': {
            ...album(name),
            updatedAlbumStatus: 'Change Page Template',
        },
    });
    await fs.writeFile(
        historyPath,
        JSON.stringify({
            version: 1,
            past: [dirtyConfig('Previous')],
            current: dirtyConfig('Current'),
            future: [dirtyConfig('Next')],
        }),
    );

    const store = new AlbumsHistoryStore(configPath, historyPath);
    await store.getCurrent();

    const history = await readHistory();
    for (const snapshot of [
        ...history.past,
        history.current,
        ...history.future,
    ]) {
        assert.equal('updatedAlbumStatus' in snapshot['test-album'], false);
    }
    assert.equal(
        'updatedAlbumStatus' in
            JSON.parse(await fs.readFile(configPath, 'utf-8'))['test-album'],
        false,
    );
});
