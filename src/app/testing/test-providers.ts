import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

export function provideCommonTestDependencies() {
    return [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: DIALOG_DATA, useValue: null },
        { provide: DialogRef, useValue: { close: () => undefined } },
    ];
}
