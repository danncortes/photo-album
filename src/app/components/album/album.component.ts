import {
    Component,
    computed,
    HostListener,
    inject,
    Injector,
    OnDestroy,
    OnInit,
    signal,
} from '@angular/core';
import { Dialog, DialogRef } from '@angular/cdk/dialog';
import { CdkMenu, CdkMenuItem, CdkMenuTrigger } from '@angular/cdk/menu';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Router } from '@angular/router';

import { PagesComponent } from '../pages/pages.component';
import {
    AddPageComponent,
    AddPageResult,
} from '../add-page/add-page.component';
import { StyleSettingsComponent } from '../style-settings/style-settings.component';
import {
    SectionsDialogComponent,
    SectionsDialogData,
} from '../sections-dialog/sections-dialog.component';
import { AlbumStore } from '../../store/albums.store';
import { DownloadResolution } from '../../store/page-store.methods';
import { SectionsConfig } from '../../../types';
import { DirectoryGalleryComponent } from '../directory-gallery/directory-gallery.component';
import { IconComponent } from '../icon/icon.component';
@Component({
    selector: 'app-album',
    imports: [
        PagesComponent,
        DirectoryGalleryComponent,
        DirectoryGalleryComponent,
        IconComponent,
        FormsModule,
        CdkMenu,
        CdkMenuItem,
        CdkMenuTrigger,
    ],
    templateUrl: './album.component.html',
    styleUrl: './album.component.css',
    host: {
        class: 'block h-full bg-gray-100',
    },
})
export class AlbumComponent implements OnInit, OnDestroy {
    private dialog = inject(Dialog);
    private injector = inject(Injector);
    readonly albumStore = inject(AlbumStore);
    isDownloadingPages = signal(false);
    downloadAll = signal(true);
    downloadCustom = signal(false);
    downloadFrom = signal<number | null>(1);
    downloadTo = signal<number | null>(null);
    customPages = signal('');
    pageCount = computed(
        () => this.albumStore.activeAlbum()?.pages.length ?? 0,
    );
    downloadSelection = computed(() => {
        const count = this.pageCount();
        if (this.downloadAll()) return null;

        if (this.downloadCustom()) {
            const tokens = this.customPages()
                .split(',')
                .map((token) => token.trim());
            if (tokens.some((token) => !/^\d+$/.test(token))) return [];
            const numbers = tokens.map(Number);
            return numbers.every((number) => number >= 1 && number <= count)
                ? [...new Set(numbers)]
                : [];
        }

        const from = this.downloadFrom();
        const to = this.downloadTo();
        if (
            from === null ||
            to === null ||
            !Number.isInteger(from) ||
            !Number.isInteger(to) ||
            from < 1 ||
            to < from ||
            to > count
        )
            return [];
        return Array.from(
            { length: to - from + 1 },
            (_, index) => from + index,
        );
    });

    resetDownloadSelection() {
        this.downloadAll.set(true);
        this.downloadCustom.set(false);
        this.downloadFrom.set(1);
        this.downloadTo.set(this.pageCount());
        this.customPages.set('');
    }

    constructor(
        private route: ActivatedRoute,
        private router: Router,
    ) {}

    ngOnInit() {
        this.route.params.subscribe(async (params) => {
            this.albumStore.getAlbumAndDirectory(params['id']);
            await this.albumStore.loadHistoryStatus(params['id']);
        });
    }

    @HostListener('document:keydown', ['$event'])
    handleHistoryShortcut(event: KeyboardEvent) {
        const target = event.target;
        if (
            !(event.metaKey || event.ctrlKey) ||
            event.altKey ||
            event.key.toLowerCase() !== 'z' ||
            this.isEditableTarget(target) ||
            this.albumStore.isHistoryLoading()
        ) {
            return;
        }

        if (event.shiftKey) {
            if (!this.albumStore.canRedo()) return;
            event.preventDefault();
            void this.albumStore.redo();
            return;
        }

        if (!this.albumStore.canUndo()) return;
        event.preventDefault();
        void this.albumStore.undo();
    }

    private isEditableTarget(target: EventTarget | null) {
        return (
            target instanceof HTMLElement &&
            (target.matches('input, textarea, select') ||
                target.isContentEditable)
        );
    }

    openAddPageDialog() {
        const dialogRef: DialogRef<AddPageResult, AddPageComponent> =
            this.dialog.open(AddPageComponent, {
                minWidth: '600px',
                maxWidth: '90vw',
                maxHeight: '90vh',
                autoFocus: false,
                injector: this.injector,
                data: this.albumStore.templates(),
                panelClass: [
                    'overflow-y-auto',
                    'p-6',
                    'bg-base-100',
                    'rounded-sm',
                ],
            });

        dialogRef.closed.subscribe((result: AddPageResult | undefined) => {
            if (result) {
                this.albumStore.addPage(result.template, result.afterPageIndex);
            }
        });
    }

    openSectionsDialog() {
        const dialogRef: DialogRef<SectionsConfig, SectionsDialogComponent> =
            this.dialog.open(SectionsDialogComponent, {
                minWidth: '600px',
                maxWidth: '90vw',
                maxHeight: '90vh',
                autoFocus: false,
                injector: this.injector,
                data: {
                    sections: this.albumStore.activeAlbum()?.sections,
                    pageCount:
                        this.albumStore.activeAlbum()?.pages?.length ?? 0,
                } as SectionsDialogData,
                panelClass: [
                    'overflow-auto',
                    'p-6',
                    'bg-base-100',
                    'rounded-sm',
                ],
            });

        dialogRef.closed.subscribe((result: SectionsConfig | undefined) => {
            if (result) {
                this.albumStore.updateAlbumSections(result);
            }
        });
    }

    openAlbumSettingsDialog() {
        this.dialog.open(StyleSettingsComponent, {
            minWidth: '400px',
            maxHeight: '90vh',
            autoFocus: false,
            injector: this.injector,
            data: { mode: 'album' },
        });
    }

    goHome() {
        this.router.navigate(['/']);
        this.albumStore.setActiveFolder(null);
    }

    async downloadPages(resolution: DownloadResolution) {
        const selection = this.downloadSelection();
        if (
            !this.pageCount() ||
            selection?.length === 0 ||
            this.isDownloadingPages()
        )
            return;
        this.isDownloadingPages.set(true);
        try {
            await this.albumStore.downloadAlbumPages(
                this.albumStore.activeAlbum()!.name,
                resolution,
                selection ?? undefined,
            );
        } finally {
            this.isDownloadingPages.set(false);
        }
    }

    ngOnDestroy(): void {
        this.albumStore.clearAlbum();
        this.albumStore.clearPageDivElements();
    }
}
