import {
    ComponentFixture,
    fakeAsync,
    TestBed,
    tick,
} from '@angular/core/testing';
import { patchState } from '@ngrx/signals';

import { Album, Page } from '../../../types';
import { AlbumStore, Store } from '../../store/albums.store';
import { provideCommonTestDependencies } from '../../testing/test-providers';
import { StyleSettingsComponent } from './style-settings.component';

describe('StyleSettingsComponent', () => {
    let component: StyleSettingsComponent;
    let fixture: ComponentFixture<StyleSettingsComponent>;
    let albumStore: InstanceType<typeof AlbumStore>;

    const page: Page = { template: '1-1-1-1-1', photos: [] };
    const album: Album = {
        name: 'Test album',
        id: 'test-album',
        originFolder: '',
        activeFolder: null,
        pages: [page],
        settings: {
            format: { width: 30, height: 30 },
            paddingTop: 1,
            paddingBottom: 1,
            paddingIn: 1,
            paddingOut: 1,
            gap: 0.5,
        },
    };

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [StyleSettingsComponent],
            providers: provideCommonTestDependencies(),
        }).compileComponents();

        albumStore = TestBed.inject(AlbumStore);
        patchState(albumStore as unknown as Store, { activeAlbum: album });
        fixture = TestBed.createComponent(StyleSettingsComponent);
        component = fixture.componentInstance;
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('loads the album section label configuration into the form', fakeAsync(() => {
        patchState(albumStore as unknown as Store, {
            activeAlbum: {
                ...album,
                settings: {
                    ...album.settings,
                    sectionLabel: {
                        position: 'bottom',
                        onTop: true,
                        padding: 0.4,
                        margin: { top: 1, bottom: 2, in: 3, out: 4 },
                        borderRadius: 0.2,
                        fontSize: 0.8,
                        backgroundColor: '#112233',
                        fontColor: '#ffffff',
                    },
                },
            },
        });
        fixture.componentRef.setInput('mode', 'album');
        fixture.detectChanges();
        tick();

        expect(component.labelForm.getRawValue()).toEqual({
            position: 'bottom',
            onTop: true,
            padding: 0.4,
            borderRadius: 0.2,
            fontSize: 0.8,
            top: 1,
            bottom: 2,
            in: 3,
            out: 4,
            backgroundColor: '#112233',
            fontColor: '#ffffff',
        });
    }));

    it('saves album-level section label styles', fakeAsync(() => {
        fixture.componentRef.setInput('mode', 'album');
        fixture.detectChanges();
        tick();
        component.labelForm.patchValue({
            position: 'lateral',
            onTop: true,
            padding: 0.5,
            borderRadius: 0.25,
            fontSize: 1.2,
            top: 1,
            bottom: 2,
            in: 3,
            out: 4,
            backgroundColor: '#123456',
            fontColor: '#ffffff',
        });

        component.saveSettings();

        expect(albumStore.activeAlbum()!.settings.sectionLabel).toEqual({
            position: 'lateral',
            onTop: true,
            padding: 0.5,
            borderRadius: 0.25,
            fontSize: 1.2,
            margin: { top: 1, bottom: 2, in: 3, out: 4 },
            backgroundColor: '#123456',
            fontColor: '#ffffff',
        });
    }));

    it('saves page-level section label overrides', fakeAsync(() => {
        fixture.componentRef.setInput('mode', 'page');
        fixture.componentRef.setInput('pageIndex', 0);
        fixture.detectChanges();
        tick();
        component.labelForm.patchValue({
            position: 'top',
            onTop: false,
            padding: 0.3,
            backgroundColor: '#abcdef',
        });

        component.saveSettings();

        expect(albumStore.activeAlbum()!.pages[0].sectionLabel).toEqual({
            position: 'top',
            onTop: false,
            padding: 0.3,
            backgroundColor: '#abcdef',
        });
    }));
});
