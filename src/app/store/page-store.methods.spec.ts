import { TestBed } from '@angular/core/testing';
import { patchState } from '@ngrx/signals';

import { Album, Page, SectionsConfig } from '../../types';
import { provideCommonTestDependencies } from '../testing/test-providers';
import { AlbumStore, Store } from './albums.store';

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
});
