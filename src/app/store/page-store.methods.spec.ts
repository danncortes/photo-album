import { TestBed } from '@angular/core/testing';
import { patchState } from '@ngrx/signals';

import { Album, Page, PhotoConfig, SectionsConfig } from '../../types';
import { provideCommonTestDependencies } from '../testing/test-providers';
import { AlbumStore, Store } from './albums.store';
import { addPhoto } from './page-store.methods';

describe('page changes with section ranges', () => {
    let albumStore: InstanceType<typeof AlbumStore>;

    const page = (template = '1-1-1-1-1'): Page => ({
        template,
        photos: [{ fileName: '', path: '', styles: [] }],
    });

    const sections: SectionsConfig = {
        position: 'top',
        padding: 0,
        margin: 0,
        borderRadius: 0,
        fontSize: 1,
        sections: [
            {
                name: 'First section',
                from: 0,
                to: 2,
                color: '#fff',
                subsections: [{ name: 'First subsection', from: 0, to: 2 }],
            },
            {
                name: 'Second section',
                from: 3,
                to: 4,
                color: '#000',
                subsections: [{ name: 'Second subsection', from: 3, to: 4 }],
            },
        ],
    };

    const createAlbum = (): Album => ({
        name: 'Test album',
        id: 'test-album',
        originFolder: '',
        activeFolder: null,
        pages: Array.from({ length: 5 }, () => page()),
        settings: {
            format: { width: 30, height: 30 },
            paddingTop: 0,
            paddingBottom: 0,
            gap: 0,
        },
        sections,
    });

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: provideCommonTestDependencies(),
        });
        albumStore = TestBed.inject(AlbumStore);
        patchState(albumStore as unknown as Store, {
            activeAlbum: createAlbum(),
        });
    });

    it('extends the containing section and shifts later sections when adding a page', () => {
        albumStore.addPage('1-1-1-1-1', 1);

        const [first, second] = albumStore.activeAlbum()!.sections!.sections;
        expect(first).toEqual(jasmine.objectContaining({ from: 0, to: 3 }));
        expect(first.subsections[0]).toEqual(
            jasmine.objectContaining({ from: 0, to: 3 }),
        );
        expect(second).toEqual(jasmine.objectContaining({ from: 4, to: 5 }));
        expect(second.subsections[0]).toEqual(
            jasmine.objectContaining({ from: 4, to: 5 }),
        );
    });

    it('contracts the containing section and shifts later sections when deleting a page', () => {
        albumStore.removePage(1);

        const [first, second] = albumStore.activeAlbum()!.sections!.sections;
        expect(first).toEqual(jasmine.objectContaining({ from: 0, to: 1 }));
        expect(first.subsections[0]).toEqual(
            jasmine.objectContaining({ from: 0, to: 1 }),
        );
        expect(second).toEqual(jasmine.objectContaining({ from: 2, to: 3 }));
        expect(second.subsections[0]).toEqual(
            jasmine.objectContaining({ from: 2, to: 3 }),
        );
    });

    it('updates both section ranges when moving a page between sections', () => {
        albumStore.movePage({ fromIndex: 1, afterIndex: 3 });

        const [first, second] = albumStore.activeAlbum()!.sections!.sections;
        expect(first).toEqual(jasmine.objectContaining({ from: 0, to: 1 }));
        expect(first.subsections[0]).toEqual(
            jasmine.objectContaining({ from: 0, to: 1 }),
        );
        expect(second).toEqual(jasmine.objectContaining({ from: 2, to: 4 }));
        expect(second.subsections[0]).toEqual(
            jasmine.objectContaining({ from: 2, to: 4 }),
        );
    });

    it('fills the first empty photo slot without changing the template', async () => {
        const currentPage = albumStore.activeAlbum()!.pages[0];
        currentPage.template = '2-1-1-2-0';
        currentPage.photos = [
            { fileName: '', path: '', styles: [] },
            { fileName: 'existing.jpg', path: '', styles: ['edited'] },
        ];
        const loadImageProportion = jasmine.createSpy().and.resolveTo('l');

        await addPhoto(
            {
                pageIndex: 0,
                fileName: 'new.jpg',
                folderName: '/selection',
            },
            albumStore as unknown as Store,
            loadImageProportion,
        );

        expect(albumStore.activeAlbum()!.pages[0]).toEqual({
            template: '2-1-1-2-0',
            photos: [
                { fileName: 'new.jpg', path: '/selection', styles: [] },
                { fileName: 'existing.jpg', path: '', styles: ['edited'] },
            ],
        });
        expect(loadImageProportion).not.toHaveBeenCalled();
    });

    it('uses the first suggested N + 1 template when a page is full', async () => {
        const photos: PhotoConfig[] = [
            { fileName: 'landscape-1.jpg', path: '/photos', styles: [] },
            { fileName: 'landscape-2.jpg', path: '/photos', styles: [] },
            { fileName: 'portrait-1.jpg', path: '/photos', styles: [] },
            { fileName: 'portrait-2.jpg', path: '/photos', styles: [] },
        ];
        albumStore.activeAlbum()!.pages[0] = {
            template: '4-2-1-2-2',
            photos,
            gap: 8,
        };
        const loadImageProportion = async (url: string) =>
            url.includes('landscape') ? ('l' as const) : ('p' as const);

        await addPhoto(
            {
                pageIndex: 0,
                fileName: 'portrait-3.jpg',
                folderName: '/photos',
            },
            albumStore as unknown as Store,
            loadImageProportion,
        );

        const updatedPage = albumStore.activeAlbum()!.pages[0];
        expect(updatedPage.template).toBe('5-1-1-2-3');
        expect(updatedPage.gap).toBe(8);
        expect(updatedPage.photos.map(({ fileName }) => fileName)).toEqual([
            'landscape-1.jpg',
            'landscape-2.jpg',
            'portrait-1.jpg',
            'portrait-2.jpg',
            'portrait-3.jpg',
        ]);
    });

    it('uses the first N + 1 template when there are no suggestions', async () => {
        patchState(albumStore as unknown as Store, {
            templates: [
                [
                    [
                        {
                            name: '2-9-1-2-0',
                            order: ['l', 'l'],
                        },
                    ],
                ],
            ],
        });
        albumStore.activeAlbum()!.pages[0] = {
            template: '1-1-1-1-1',
            photos: [
                { fileName: 'portrait-1.jpg', path: '/photos', styles: [] },
            ],
        };

        await addPhoto(
            {
                pageIndex: 0,
                fileName: 'portrait-2.jpg',
                folderName: '/photos',
            },
            albumStore as unknown as Store,
            async () => 'p',
        );

        const updatedPage = albumStore.activeAlbum()!.pages[0];
        expect(updatedPage.template).toBe('2-9-1-2-0');
        expect(updatedPage.photos.length).toBe(2);
    });

    it('keeps the page unchanged when no N + 1 template exists', async () => {
        patchState(albumStore as unknown as Store, { templates: [] });
        const originalPage: Page = {
            template: '1-1-1-1-1',
            photos: [{ fileName: 'existing.jpg', path: '/photos', styles: [] }],
        };
        albumStore.activeAlbum()!.pages[0] = originalPage;
        spyOn(console, 'error');

        await addPhoto(
            {
                pageIndex: 0,
                fileName: 'new.jpg',
                folderName: '/photos',
            },
            albumStore as unknown as Store,
            async () => 'p',
        );

        expect(albumStore.activeAlbum()!.pages[0]).toBe(originalPage);
        expect(console.error).toHaveBeenCalledWith(
            'No template supports 2 photos',
        );
    });
});
