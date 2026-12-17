import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { AlbumStore } from './../../store/albums.store';
import {
    FileDir,
    Page,
    Pages,
    PhotoConfig,
    Proportion,
} from './../../../types';
import { PagePreviewComponent } from '../page-preview/page-preview.component';
import { PageSelectComponent } from '../page-select/page-select.component';
import {
    getImageProportion,
    getSuggestedPages,
} from '../../store/suggested-pages.utils';

export type AddPagePhotosResult = {
    page: Page;
    afterPageIndex: number;
};

@Component({
    selector: 'app-add-page-photos',
    imports: [PagePreviewComponent, PageSelectComponent],
    templateUrl: './add-page-photos.component.html',
    styleUrl: './add-page-photos.component.css',
})
export class AddPagePhotosComponent implements OnInit {
    readonly albumStore = inject(AlbumStore);
    dialogRef = inject<DialogRef<AddPagePhotosResult>>(DialogRef);
    pages = computed(() => this.albumStore.activeAlbum()?.pages ?? []);
    afterPageIndex = signal(this.pages().length - 1);
    data: { photos: Set<FileDir>; albumId: string } = inject(DIALOG_DATA);
    suggestedPages = signal<Pages>([]);

    async ngOnInit() {
        await this.getSuggestedPages();
    }

    async getSuggestedPages() {
        const photos = Array.from(this.data.photos).map<PhotoConfig>(
            (photo) => ({
                path: photo.path,
                fileName: photo.name,
                styles: [],
            }),
        );
        const proportions = await this.getProportions();
        const templates = this.albumStore.templates().flat().flat();
        this.suggestedPages.set(
            getSuggestedPages(templates, photos, proportions),
        );
    }

    async getProportions(): Promise<Proportion[]> {
        const proportions: Proportion[] = [];
        for await (const file of this.data.photos) {
            proportions.push(
                await getImageProportion(
                    `assets/albums/${this.data.albumId}${file.path}/${file.name}`,
                ),
            );
        }
        return proportions;
    }

    selectTemplate(page: Page) {
        this.dialogRef.close({ page, afterPageIndex: this.afterPageIndex() });
    }
}
