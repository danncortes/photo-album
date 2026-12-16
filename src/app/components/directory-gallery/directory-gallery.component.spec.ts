import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DirectoryGalleryComponent } from './directory-gallery.component';
import { provideCommonTestDependencies } from '../../testing/test-providers';

describe('DirectoryGalleryComponent', () => {
    let component: DirectoryGalleryComponent;
    let fixture: ComponentFixture<DirectoryGalleryComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [DirectoryGalleryComponent],
            providers: provideCommonTestDependencies(),
        }).compileComponents();

        fixture = TestBed.createComponent(DirectoryGalleryComponent);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('directory', []);
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
