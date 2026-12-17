import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { patchState } from '@ngrx/signals';

import { Album } from '../../types';
import { provideCommonTestDependencies } from '../testing/test-providers';
import { AlbumStore, Store } from './albums.store';

describe('AlbumStore history', () => {
    let albumStore: InstanceType<typeof AlbumStore>;
    let http: HttpTestingController;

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

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: provideCommonTestDependencies(),
        });
        albumStore = TestBed.inject(AlbumStore);
        http = TestBed.inject(HttpTestingController);
        patchState(albumStore as unknown as Store, {
            activeAlbum: album('Current'),
            canUndo: true,
        });
    });

    afterEach(() => http.verify());

    it('loads the persisted history status', async () => {
        const loading = albumStore.loadHistoryStatus('test-album');
        const request = http.expectOne(
            'http://localhost:3333/album/history/status/test-album',
        );
        request.flush({
            album: album('Current'),
            canUndo: true,
            canRedo: false,
        });
        await loading;

        expect(albumStore.canUndo()).toBeTrue();
        expect(albumStore.canRedo()).toBeFalse();
    });

    it('applies undo without scheduling another save', async () => {
        const undoing = albumStore.undo();
        await Promise.resolve();
        const request = http.expectOne(
            'http://localhost:3333/album/history/undo',
        );
        expect(request.request.body).toEqual({ albumId: 'test-album' });
        request.flush({
            album: album('Previous'),
            canUndo: false,
            canRedo: true,
        });
        await undoing;

        expect(albumStore.activeAlbum()!.name).toBe('Previous');
        expect(albumStore.canUndo()).toBeFalse();
        expect(albumStore.canRedo()).toBeTrue();
        expect(albumStore.updatedAlbumStatus()).toBeNull();
        http.expectNone('http://localhost:3333/album/save');
    });

    it('saves a page template change with the status outside the album', async () => {
        patchState(albumStore as unknown as Store, {
            activeAlbum: {
                ...album('Current'),
                pages: [
                    {
                        template: '2-1-1-2-0',
                        photos: [
                            {
                                fileName: 'one.jpg',
                                path: '/fake',
                                styles: [],
                            },
                            { fileName: '', path: '', styles: [] },
                        ],
                    },
                ],
            },
        });

        albumStore.changePageTemplate({
            pageIndex: 0,
            template: '1-1-1-1-1',
        });
        TestBed.flushEffects();
        await Promise.resolve();
        await Promise.resolve();

        const request = http.expectOne('http://localhost:3333/album/save');
        expect(request.request.body.config.pages[0].template).toBe('1-1-1-1-1');
        expect('updatedAlbumStatus' in request.request.body.config).toBeFalse();
        request.flush({
            album: request.request.body.config,
            canUndo: true,
            canRedo: false,
        });
    });
});
