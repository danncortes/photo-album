import { TestBed } from '@angular/core/testing';

import { ConfigService } from './config.service';
import { provideCommonTestDependencies } from '../testing/test-providers';

describe('ConfigService', () => {
    let service: ConfigService;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: provideCommonTestDependencies(),
        });
        service = TestBed.inject(ConfigService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });
});
