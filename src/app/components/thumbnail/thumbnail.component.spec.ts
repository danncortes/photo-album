import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ThumbnailComponent } from './thumbnail.component';
import { provideCommonTestDependencies } from '../../testing/test-providers';
import { AlbumStore, Store } from '../../store/albums.store';
import { patchState } from '@ngrx/signals';

describe('ThumbnailComponent', () => {
    let component: ThumbnailComponent;
    let fixture: ComponentFixture<ThumbnailComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [ThumbnailComponent],
            providers: provideCommonTestDependencies(),
        }).compileComponents();

        patchState(TestBed.inject(AlbumStore) as unknown as Store, {
            activeAlbum: {
                name: 'Test album',
                id: 'test-album',
                originFolder: '',
                activeFolder: null,
                pages: [],
                settings: {
                    format: { width: 30, height: 30 },
                    paddingTop: 0,
                    paddingBottom: 0,
                    gap: 0,
                },
            },
        });

        fixture = TestBed.createComponent(ThumbnailComponent);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('path', '/photos');
        fixture.componentRef.setInput('name', 'photo.jpg');
        fixture.componentRef.setInput('pages', []);
        fixture.componentRef.setInput('selected', false);
        fixture.componentRef.setInput('isSelectionEnabled', false);
        spyOn(component, 'loadThumbNail');
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
