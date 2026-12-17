import * as fs from 'fs/promises';
import * as path from 'path';

import { Album, AlbumsConfig } from '../src/types';

export type AlbumsHistory = {
    version: 1;
    past: AlbumsConfig[];
    current: AlbumsConfig;
    future: AlbumsConfig[];
};

export type HistoryResult = {
    album: Album | undefined;
    canUndo: boolean;
    canRedo: boolean;
};

const clone = <T>(value: T): T => structuredClone(value);
const serialize = (value: unknown) => JSON.stringify(value, null, 2);

type AlbumWithInternalState = Album & {
    updatedAlbumStatus?: unknown;
};

const sanitizeAlbum = (album: Album): Album => {
    const { updatedAlbumStatus: _internalState, ...persistedAlbum } =
        album as AlbumWithInternalState;
    return persistedAlbum;
};

const sanitizeConfig = (config: AlbumsConfig): AlbumsConfig =>
    Object.fromEntries(
        Object.entries(config).map(([id, album]) => [id, sanitizeAlbum(album)]),
    );

const sanitizeHistory = (history: AlbumsHistory): AlbumsHistory => ({
    ...history,
    past: history.past.map(sanitizeConfig),
    current: sanitizeConfig(history.current),
    future: history.future.map(sanitizeConfig),
});

const isMissingFile = (error: unknown) =>
    error instanceof Error && 'code' in error && error.code === 'ENOENT';

const isAlbumsHistory = (value: unknown): value is AlbumsHistory => {
    if (!value || typeof value !== 'object') return false;
    const history = value as Partial<AlbumsHistory>;
    return (
        history.version === 1 &&
        Array.isArray(history.past) &&
        !!history.current &&
        typeof history.current === 'object' &&
        Array.isArray(history.future)
    );
};

export class AlbumsHistoryStore {
    private operationQueue: Promise<unknown> = Promise.resolve();

    constructor(
        private readonly configPath: string,
        private readonly historyPath: string,
        private readonly historyLimit = 10,
    ) {}

    getCurrent(): Promise<AlbumsConfig> {
        return this.runExclusive(async () =>
            clone((await this.load()).current),
        );
    }

    getStatus(albumId: string): Promise<HistoryResult> {
        return this.runExclusive(async () => {
            const history = await this.load();
            return this.toResult(history, albumId);
        });
    }

    saveAlbum(album: Album): Promise<HistoryResult> {
        return this.runExclusive(async () => {
            const history = await this.load();
            const persistedAlbum = sanitizeAlbum(album);
            if (
                serialize(history.current[album.id]) ===
                serialize(persistedAlbum)
            ) {
                await this.writeJsonAtomically(
                    this.configPath,
                    history.current,
                );
                return this.toResult(history, album.id);
            }

            const nextHistory: AlbumsHistory = {
                version: 1,
                past: [...history.past, clone(history.current)].slice(
                    -this.historyLimit,
                ),
                current: {
                    ...clone(history.current),
                    [album.id]: clone(persistedAlbum),
                },
                future: [],
            };

            await this.persist(nextHistory);
            return this.toResult(nextHistory, album.id);
        });
    }

    setAlbumWithoutHistory(album: Album): Promise<void> {
        return this.runExclusive(async () => {
            const history = await this.load();
            const persistedAlbum = sanitizeAlbum(album);
            const addAlbum = (config: AlbumsConfig): AlbumsConfig => ({
                ...clone(config),
                [persistedAlbum.id]: clone(persistedAlbum),
            });
            await this.persist({
                ...history,
                past: history.past.map(addAlbum),
                current: addAlbum(history.current),
                future: history.future.map(addAlbum),
            });
        });
    }

    undo(albumId: string): Promise<HistoryResult> {
        return this.runExclusive(async () => {
            const history = await this.load();
            if (!history.past.length) return this.toResult(history, albumId);

            const nextHistory: AlbumsHistory = {
                version: 1,
                past: history.past.slice(0, -1),
                current: clone(history.past.at(-1)!),
                future: [clone(history.current), ...history.future],
            };

            await this.persist(nextHistory);
            return this.toResult(nextHistory, albumId);
        });
    }

    redo(albumId: string): Promise<HistoryResult> {
        return this.runExclusive(async () => {
            const history = await this.load();
            if (!history.future.length) return this.toResult(history, albumId);

            const [next, ...future] = history.future;
            const nextHistory: AlbumsHistory = {
                version: 1,
                past: [...history.past, clone(history.current)],
                current: clone(next),
                future,
            };

            await this.persist(nextHistory);
            return this.toResult(nextHistory, albumId);
        });
    }

    private async load(): Promise<AlbumsHistory> {
        try {
            const parsed: unknown = JSON.parse(
                await fs.readFile(this.historyPath, 'utf-8'),
            );
            if (!isAlbumsHistory(parsed)) {
                throw new Error(`Invalid history file: ${this.historyPath}`);
            }
            const history = sanitizeHistory(parsed);
            if (serialize(history) !== serialize(parsed)) {
                await this.persist(history);
            } else {
                await this.writeJsonAtomically(
                    this.configPath,
                    history.current,
                );
            }
            return history;
        } catch (error) {
            if (!isMissingFile(error)) throw error;

            const current = JSON.parse(
                await fs.readFile(this.configPath, 'utf-8'),
            ) as AlbumsConfig;
            const history: AlbumsHistory = sanitizeHistory({
                version: 1,
                past: [],
                current,
                future: [],
            });
            await this.writeJsonAtomically(this.historyPath, history);
            return history;
        }
    }

    private async persist(history: AlbumsHistory): Promise<void> {
        await this.writeJsonAtomically(this.historyPath, history);
        await this.writeJsonAtomically(this.configPath, history.current);
    }

    private async writeJsonAtomically(filePath: string, value: unknown) {
        const temporaryPath = path.join(
            path.dirname(filePath),
            `.${path.basename(filePath)}.${process.pid}.${Date.now()}.tmp`,
        );
        await fs.writeFile(temporaryPath, serialize(value), 'utf-8');
        await fs.rename(temporaryPath, filePath);
    }

    private toResult(history: AlbumsHistory, albumId: string): HistoryResult {
        return {
            album: clone(history.current[albumId]),
            canUndo: history.past.length > 0,
            canRedo: history.future.length > 0,
        };
    }

    private runExclusive<T>(operation: () => Promise<T>): Promise<T> {
        const result = this.operationQueue.then(operation, operation);
        this.operationQueue = result.then(
            () => undefined,
            () => undefined,
        );
        return result;
    }
}
