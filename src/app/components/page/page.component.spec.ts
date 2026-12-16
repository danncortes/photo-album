import { ComponentFixture, TestBed } from '@angular/core/testing';
import { patchState } from '@ngrx/signals';

import { Album, Page, PhotoConfig } from '../../../types';
import { AlbumStore, Store } from '../../store/albums.store';
import { provideCommonTestDependencies } from '../../testing/test-providers';
import { PageComponent } from './page.component';

describe('PageComponent', () => {
    let component: PageComponent;
    let fixture: ComponentFixture<PageComponent>;
    let albumStore: InstanceType<typeof AlbumStore>;

    const photo = (fileName: string): PhotoConfig => ({
        fileName,
        path: '/photos',
        styles: [],
    });

    const createAlbum = (page: Page): Album => ({
        name: 'Test album',
        id: 'test-album',
        originFolder: '',
        activeFolder: null,
        pages: [page],
        settings: {
            format: { width: 30, height: 30 },
            paddingTop: 0,
            paddingBottom: 0,
            gap: 0,
        },
    });

    const renderPage = (page: Page) => {
        patchState(albumStore as unknown as Store, {
            activeAlbum: createAlbum(page),
        });
        fixture.componentRef.setInput('page', page);
        fixture.componentRef.setInput('pageIndex', 0);
        fixture.componentRef.setInput('pagesLength', 1);
        fixture.detectChanges();
    };

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [PageComponent],
            providers: provideCommonTestDependencies(),
        }).compileComponents();

        albumStore = TestBed.inject(AlbumStore);
        fixture = TestBed.createComponent(PageComponent);
        component = fixture.componentInstance;
    });

    it('should create', () => {
        renderPage({ template: '1-1-1-1-1', photos: [photo('one.jpg')] });

        expect(component).toBeTruthy();
    });

    it('should only warn when real photos exceed the template capacity', () => {
        renderPage({
            template: '2-1-1-2-0',
            photos: [photo('one.jpg'), photo('two.jpg')],
        });

        expect(component.hasExcessPhotos()).toBeFalse();
        expect(
            fixture.nativeElement.querySelector('.page-frame--warning'),
        ).toBeNull();
        expect(
            fixture.nativeElement.querySelector('.page-warning-button'),
        ).toBeNull();

        const pageWithExcessPhoto = {
            template: '2-1-1-2-0',
            photos: [photo('one.jpg'), photo('two.jpg'), photo('three.jpg')],
        };
        patchState(albumStore as unknown as Store, {
            activeAlbum: createAlbum(pageWithExcessPhoto),
        });
        fixture.componentRef.setInput('page', pageWithExcessPhoto);
        fixture.detectChanges();

        expect(component.hasExcessPhotos()).toBeTrue();
        expect(component.excessPhotos().map(({ index }) => index)).toEqual([2]);
        expect(
            fixture.nativeElement.querySelector('.page-frame--warning'),
        ).not.toBeNull();
        expect(
            fixture.nativeElement.querySelector('.page-warning-button'),
        ).not.toBeNull();
    });

    it('should ignore empty photo slots when checking template capacity', () => {
        renderPage({
            template: '1-1-1-1-1',
            photos: [photo('one.jpg'), photo('')],
        });

        expect(component.hasExcessPhotos()).toBeFalse();
    });

    it('should remove the complete excess photo element from the array', () => {
        const page = {
            template: '2-1-1-2-0',
            photos: [photo('one.jpg'), photo('two.jpg'), photo('three.jpg')],
        };
        renderPage(page);

        component.removeExcessPhoto(2);

        const photos = albumStore.activeAlbum()!.pages[0].photos;
        expect(photos.length).toBe(2);
        expect(photos.map(({ fileName }) => fileName)).toEqual([
            'one.jpg',
            'two.jpg',
        ]);
    });
});
