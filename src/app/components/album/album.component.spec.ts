import { ComponentFixture, TestBed } from '@angular/core/testing';
import { patchState } from '@ngrx/signals';

import { Album, Page } from '../../../types';
import { AlbumStore, Store } from '../../store/albums.store';
import { provideCommonTestDependencies } from '../../testing/test-providers';
import { AlbumComponent } from './album.component';

describe('AlbumComponent', () => {
    let component: AlbumComponent;
    let fixture: ComponentFixture<AlbumComponent>;
    let albumStore: InstanceType<typeof AlbumStore>;

    const page = (): Page => ({ template: '1-1-1-1-1', photos: [] });
    const album: Album = {
        name: 'Test album',
        id: 'test-album',
        originFolder: '',
        activeFolder: null,
        pages: Array.from({ length: 5 }, page),
        settings: {
            format: { width: 30, height: 30 },
            paddingTop: 0,
            paddingBottom: 0,
            gap: 0,
        },
    };

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [AlbumComponent],
            providers: provideCommonTestDependencies(),
        }).compileComponents();

        albumStore = TestBed.inject(AlbumStore);
        patchState(albumStore as unknown as Store, { activeAlbum: album });
        fixture = TestBed.createComponent(AlbumComponent);
        component = fixture.componentInstance;
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('selects all pages by default', () => {
        expect(component.pageCount()).toBe(5);
        expect(component.downloadSelection()).toBeNull();
    });

    it('selects an inclusive page range', () => {
        component.downloadAll.set(false);
        component.downloadFrom.set(2);
        component.downloadTo.set(4);

        expect(component.downloadSelection()).toEqual([2, 3, 4]);
    });

    it('selects valid custom pages and removes duplicates', () => {
        component.downloadAll.set(false);
        component.downloadCustom.set(true);
        component.customPages.set('1, 3, 3, 5');

        expect(component.downloadSelection()).toEqual([1, 3, 5]);
    });

    it('rejects invalid ranges and custom page numbers', () => {
        component.downloadAll.set(false);
        component.downloadFrom.set(4);
        component.downloadTo.set(2);
        expect(component.downloadSelection()).toEqual([]);

        component.downloadCustom.set(true);
        component.customPages.set('1, 6');
        expect(component.downloadSelection()).toEqual([]);
    });

    it('passes the configured selection to the page downloader', async () => {
        component.downloadAll.set(false);
        component.downloadFrom.set(2);
        component.downloadTo.set(3);
        const download = spyOn(
            albumStore,
            'downloadAlbumPages',
        ).and.resolveTo();

        await component.downloadPages('draft');

        expect(download).toHaveBeenCalledOnceWith(
            'Test album',
            'draft',
            [2, 3],
        );
        expect(component.isDownloadingPages()).toBeFalse();
    });

    it('uses Ctrl+Z to undo when focus is outside an editable field', () => {
        patchState(albumStore as unknown as Store, { canUndo: true });
        const undo = spyOn(albumStore, 'undo').and.resolveTo();
        const event = new KeyboardEvent('keydown', {
            key: 'z',
            ctrlKey: true,
            cancelable: true,
        });

        component.handleHistoryShortcut(event);

        expect(undo).toHaveBeenCalled();
        expect(event.defaultPrevented).toBeTrue();
    });

    it('uses Ctrl+Shift+Z to redo', () => {
        patchState(albumStore as unknown as Store, { canRedo: true });
        const redo = spyOn(albumStore, 'redo').and.resolveTo();
        const event = new KeyboardEvent('keydown', {
            key: 'z',
            ctrlKey: true,
            shiftKey: true,
            cancelable: true,
        });

        component.handleHistoryShortcut(event);

        expect(redo).toHaveBeenCalled();
        expect(event.defaultPrevented).toBeTrue();
    });

    it('keeps native undo behavior inside editable fields', () => {
        patchState(albumStore as unknown as Store, { canUndo: true });
        const undo = spyOn(albumStore, 'undo').and.resolveTo();
        const input = document.createElement('input');
        const event = new KeyboardEvent('keydown', {
            key: 'z',
            ctrlKey: true,
            cancelable: true,
        });
        Object.defineProperty(event, 'target', { value: input });

        component.handleHistoryShortcut(event);

        expect(undo).not.toHaveBeenCalled();
        expect(event.defaultPrevented).toBeFalse();
    });
});
