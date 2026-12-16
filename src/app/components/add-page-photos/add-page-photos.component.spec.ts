import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddPagePhotosComponent } from './add-page-photos.component';
import { DIALOG_DATA } from '@angular/cdk/dialog';
import { provideCommonTestDependencies } from '../../testing/test-providers';

describe('AddPagePhotosComponent', () => {
    let component: AddPagePhotosComponent;
    let fixture: ComponentFixture<AddPagePhotosComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [AddPagePhotosComponent],
            providers: [
                ...provideCommonTestDependencies(),
                {
                    provide: DIALOG_DATA,
                    useValue: { photos: new Set(), albumId: 'test-album' },
                },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(AddPagePhotosComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
