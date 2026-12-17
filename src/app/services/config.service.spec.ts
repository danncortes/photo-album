import { TestBed } from '@angular/core/testing';

import { ConfigService } from './config.service';
import { provideCommonTestDependencies } from '../testing/test-providers';
import { HttpTestingController } from '@angular/common/http/testing';

describe('ConfigService', () => {
    let service: ConfigService;
    let http: HttpTestingController;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: provideCommonTestDependencies(),
        });
        service = TestBed.inject(ConfigService);
        http = TestBed.inject(HttpTestingController);
    });

    afterEach(() => http.verify());

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    it('requests undo for the selected album', () => {
        service.undoAlbumHistory('album-1').subscribe();

        const request = http.expectOne(
            'http://localhost:3333/album/history/undo',
        );
        expect(request.request.method).toBe('POST');
        expect(request.request.body).toEqual({ albumId: 'album-1' });
        request.flush({ album: undefined, canUndo: false, canRedo: false });
    });
});
