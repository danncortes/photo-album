import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PhotoComponent } from './photo.component';
import { provideCommonTestDependencies } from '../../testing/test-providers';

describe('PhotoComponent', () => {
    let component: PhotoComponent;
    let fixture: ComponentFixture<PhotoComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [PhotoComponent],
            providers: provideCommonTestDependencies(),
        }).compileComponents();

        fixture = TestBed.createComponent(PhotoComponent);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('photo', {
            fileName: '',
            path: '',
            styles: [],
        });
        fixture.componentRef.setInput('photoIndex', 0);
        fixture.componentRef.setInput('pageIndex', 0);
        fixture.componentRef.setInput('pagesPhotosLength', 1);
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
