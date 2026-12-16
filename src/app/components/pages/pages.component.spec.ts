import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PagesComponent } from './pages.component';
import { provideCommonTestDependencies } from '../../testing/test-providers';
import { AlbumStore, Store } from '../../store/albums.store';
import { patchState } from '@ngrx/signals';

describe('PagesComponent', () => {
    let component: PagesComponent;
    let fixture: ComponentFixture<PagesComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [PagesComponent],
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

        fixture = TestBed.createComponent(PagesComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
