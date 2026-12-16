import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TemplatesComponent } from './templates.component';
import { provideCommonTestDependencies } from '../../testing/test-providers';

describe('TemplatesComponent', () => {
    let component: TemplatesComponent;
    let fixture: ComponentFixture<TemplatesComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [TemplatesComponent],
            providers: provideCommonTestDependencies(),
        }).compileComponents();

        fixture = TestBed.createComponent(TemplatesComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
