import {
    patchState,
    signalStore,
    withComputed,
    withMethods,
    withState,
    WritableStateSource,
} from '@ngrx/signals';
import { computed, effect, ElementRef, inject, untracked } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { AlbumHistoryResult, ConfigService } from '../services/config.service';
import {
    getAlbumAndDirectory,
    clearAlbum,
    getAlbumsPreview,
    setActiveFolder,
    setIsPreviewAlbumLoading,
    updateAlbumSettings,
    updateAlbumSections,
} from './album-store.methods';
import {
    Album,
    AlbumPreview,
    Directory,
    FileDir,
    Page,
    PageStyles,
    PhotosDictionary,
    SectionsConfig,
    StyleSettings,
    Template,
} from '../../types';
import {
    addPage,
    addPageDivElement,
    addPageWithPhotos,
    addPhoto,
    AddPhotoParams,
    alignPhoto,
    AlignPhotoParams,
    changePageTemplate,
    clearPageDivElements,
    downloadAlbumPage,
    downloadAlbumPages,
    DownloadResolution,
    movePage,
    MovePageParams,
    removePage,
    removePhoto,
    removePhotoElement,
    RemovePhotoElementParams,
    RemovePhotoParams,
    shiftPagePosition,
    ShiftPagePositionParams,
    shiftPhotoPosition,
    ShiftPhotoPositionParams,
    updatePageSettings,
    updatePhotoBorderRadius,
    UpdatePhotoBorderRadiusParams,
} from './page-store.methods';

export type Store = WritableStateSource<AlbumState>;

export type AlbumState = {
    albumsPreview: AlbumPreview[];
    activeAlbum: Album | null;
    albumDirectory: Directory;
    isAlbumPreviewLoading: boolean;
    isActiveAlbumLoading: boolean;
    templates: Template[][][];
    pageDivElements: ElementRef<HTMLElement>[];
    updatedAlbumStatus: string | null;
    selectedPhotos: Set<FileDir>;
    canUndo: boolean;
    canRedo: boolean;
    isHistoryLoading: boolean;
};

const initialState: AlbumState = {
    albumsPreview: [],
    activeAlbum: null,
    albumDirectory: [],
    isAlbumPreviewLoading: false,
    isActiveAlbumLoading: false,
    pageDivElements: [],
    updatedAlbumStatus: null,
    selectedPhotos: new Set(),
    canUndo: false,
    canRedo: false,
    isHistoryLoading: false,
    /* template Structure e.g.
        5-1-1-3-0-2
        [nPhotos]-[id]-[variant]-[nHorizontalPhotos]-[nVerticalPhotos]
    */
    templates: [
        [[{ name: '1-1-1-1-1', order: ['s'] }]],
        [
            [
                { name: '2-1-1-2-0', order: ['l', 'l'] },
                { name: '2-1-2-0-2', order: ['p', 'p'] },
            ],
        ],
        [
            [
                { name: '3-1-1-3-0', order: ['l', 'l', 'l'] },
                { name: '3-1-2-0-3', order: ['p', 'p', 'p'] },
                { name: '3-1-3-3-0', order: ['l', 'l', 'l'] },
                { name: '3-1-4-0-3', order: ['p', 'p', 'p'] },
            ],
            [
                { name: '3-2-1-3-0', order: ['l', 'l', 'l'] },
                { name: '3-2-2-0-3', order: ['p', 'p', 'p'] },
                { name: '3-2-3-3-0', order: ['l', 'l', 'l'] },
                { name: '3-2-4-0-3', order: ['p', 'p', 'p'] },
            ],
            [
                { name: '3-3-1-2-1', order: ['p', 'l', 'l'] },
                { name: '3-3-2-2-1', order: ['l', 'p', 'l'] },
                { name: '3-3-3-1-2', order: ['l', 'p', 'p'] },
                { name: '3-3-4-1-2', order: ['p', 'l', 'p'] },
                { name: '3-3-5-1-2', order: ['p', 'l', 'p'] },
                { name: '3-3-6-1-2', order: ['p', 'p', 'l'] },
                { name: '3-3-7-2-1', order: ['l', 'p', 'l'] },
                { name: '3-3-8-2-1', order: ['l', 'l', 'p'] },
            ],
        ],
        [
            [{ name: '4-1-1-4-4', order: ['s', 's', 's', 's'] }],
            [
                { name: '4-2-1-2-2', order: ['p', 'l', 'p', 'l'] },
                { name: '4-2-2-2-2', order: ['l', 'l', 'p', 'p'] },
                { name: '4-2-3-2-2', order: ['l', 'p', 'l', 'p'] },
                { name: '4-2-4-2-2', order: ['p', 'p', 'l', 'l'] },
            ],

            [
                { name: '4-3-1-2-2', order: ['p', 'l', 'l', 'p'] },
                { name: '4-3-2-2-2', order: ['p', 'l', 'l', 'p'] },
                { name: '4-3-3-2-2', order: ['l', 'p', 'p', 'l'] },
                { name: '4-3-4-2-2', order: ['l', 'p', 'p', 'l'] },
            ],
            [
                { name: '4-4-1-3-1', order: ['p', 's', 's', 's'] },
                { name: '4-4-2-1-3', order: ['l', 's', 's', 's'] },
                { name: '4-4-3-3-1', order: ['s', 's', 's', 'p'] },
                { name: '4-4-4-1-3', order: ['s', 's', 's', 'l'] },
            ],
            [
                { name: '4-5-1-3-1', order: ['s', 's', 'p', 'l'] },
                { name: '4-5-2-3-1', order: ['s', 's', 'l', 'p'] },
                { name: '4-5-3-3-1', order: ['p', 'l', 's', 's'] },
                { name: '4-5-4-3-1', order: ['l', 'p', 's', 's'] },
                { name: '4-5-5-3-1', order: ['s', 's', 'p', 'l'] },
                { name: '4-5-6-3-1', order: ['s', 's', 'l', 'p'] },
            ],
        ],
        [
            [
                { name: '5-1-1-2-3', order: ['l', 'l', 'p', 'p', 'p'] },
                { name: '5-1-2-3-2', order: ['l', 'l', 'l', 'p', 'p'] },
                { name: '5-1-3-2-3', order: ['p', 'p', 'p', 'l', 'l'] },
                { name: '5-1-4-3-2', order: ['p', 'p', 'l', 'l', 'l'] },
            ],
            [
                { name: '5-2-1-2-3', order: ['p', 'p', 'p', 'l', 'l'] },
                { name: '5-2-2-2-3', order: ['p', 'p', 'p', 'l', 'l'] },
                { name: '5-2-3-2-3', order: ['l', 'l', 'p', 'p', 'p'] },
                { name: '5-2-4-2-3', order: ['l', 'l', 'p', 'p', 'p'] },
                { name: '5-2-5-3-2', order: ['p', 'p', 'l', 'l', 'l'] },
                { name: '5-2-6-3-2', order: ['l', 'l', 'l', 'p', 'p'] },
                { name: '5-2-7-3-2', order: ['p', 'p', 'l', 'l', 'l'] },
                { name: '5-2-8-3-2', order: ['l', 'l', 'l', 'p', 'p'] },
            ],
            [
                { name: '5-3-1-1-4', order: ['l', 'p', 'p', 'p', 'p'] },
                { name: '5-3-2-1-4', order: ['p', 'l', 'p', 'p', 'p'] },
                { name: '5-3-3-1-4', order: ['p', 'p', 'p', 'p', 'l'] },
                { name: '5-3-4-1-4', order: ['p', 'p', 'p', 'l', 'p'] },
                { name: '5-3-5-4-1', order: ['l', 'l', 'l', 'p', 'l'] },
                { name: '5-3-6-4-1', order: ['p', 'l', 'l', 'l', 'l'] },
                { name: '5-3-7-4-1', order: ['l', 'l', 'l', 'l', 'p'] },
                { name: '5-3-8-4-1', order: ['l', 'p', 'l', 'l', 'l'] },
            ],
        ],
        [
            [
                { name: '6-1-1-0-6', order: ['p', 'p', 'p', 'p', 'p', 'p'] },
                { name: '6-1-2-6-0', order: ['l', 'l', 'l', 'l', 'l', 'l'] },
            ],
            [
                {
                    name: '6-2-1-1-5',
                    order: ['p', 'p', 'p', 'l', 'p', 'p'],
                },
                {
                    name: '6-2-2-1-5',
                    order: ['l', 'p', 'p', 'p', 'p', 'p'],
                },
                {
                    name: '6-2-3-1-5',
                    order: ['p', 'p', 'p', 'p', 'p', 'l'],
                },
                {
                    name: '6-2-4-1-5',
                    order: ['p', 'p', 'l', 'p', 'p', 'p'],
                },
                {
                    name: '6-2-5-5-1',
                    order: ['l', 'l', 'l', 'l', 'l', 'p'],
                },
                {
                    name: '6-2-6-5-1',
                    order: ['l', 'l', 'l', 'p', 'l', 'l'],
                },
                {
                    name: '6-2-7-5-1',
                    order: ['l', 'l', 'p', 'l', 'l', 'l'],
                },
                {
                    name: '6-2-8-5-1',
                    order: ['p', 'l', 'l', 'l', 'l', 'l'],
                },
            ],
        ],
        [
            [
                {
                    name: '7-1-1-2-5',
                    order: ['p', 'l', 'p', 'l', 'p', 'p', 'p'],
                },
                {
                    name: '7-1-2-5-2',
                    order: ['l', 'l', 'l', 'l', 'l', 'p', 'p'],
                },
                {
                    name: '7-1-3-2-5',
                    order: ['p', 'p', 'p', 'l', 'p', 'l', 'p'],
                },
                {
                    name: '7-1-4-5-2',
                    order: ['p', 'p', 'l', 'l', 'l', 'l', 'l'],
                },
            ],
        ],
    ],
};

export const AlbumStore = signalStore(
    { providedIn: 'root' },
    withState(initialState),
    withComputed((store) => ({
        isAppLoading: computed(
            () => store.isAlbumPreviewLoading() || store.isActiveAlbumLoading(),
        ),
        photosInPage: computed(() => {
            const photosDicc: PhotosDictionary = {};

            for (const [pageIndex, page] of Object.entries(
                store.activeAlbum()?.pages || [],
            )) {
                for (const photo of page.photos) {
                    if (photo.fileName in photosDicc) {
                        photosDicc[photo.fileName].push(parseInt(pageIndex));
                    } else {
                        photosDicc[photo.fileName] = [parseInt(pageIndex)];
                    }
                }
            }
            return photosDicc;
        }),
    })),
    withMethods((store, configService = inject(ConfigService)) => {
        let saveQueue: Promise<void> = Promise.resolve();

        const patchHistoryState = (result: AlbumHistoryResult) => {
            patchState(store, {
                canUndo: result.canUndo,
                canRedo: result.canRedo,
            });
        };

        effect(() => {
            const activeAlbum = store.activeAlbum();
            const updatedAlbumStatus = store.updatedAlbumStatus();

            if (updatedAlbumStatus && activeAlbum) {
                const albumSnapshot = structuredClone(activeAlbum);
                untracked(() =>
                    patchState(store, { updatedAlbumStatus: null }),
                );
                saveQueue = saveQueue
                    .then(async () => {
                        const result = await firstValueFrom(
                            configService.saveAlbum(albumSnapshot),
                        );
                        patchHistoryState(result);
                        console.log('Album Saved - ', updatedAlbumStatus);
                    })
                    .catch((error) => {
                        console.error(updatedAlbumStatus, '- ' + error.message);
                    });
            }
        });

        const loadHistoryStatus = async (albumId: string) => {
            try {
                patchHistoryState(
                    await firstValueFrom(
                        configService.getAlbumHistoryStatus(albumId),
                    ),
                );
            } catch (error) {
                console.error('Load Album History -', error);
            }
        };

        const applyHistory = async (
            operation: (
                albumId: string,
            ) => ReturnType<ConfigService['undoAlbumHistory']>,
        ) => {
            const albumId = store.activeAlbum()?.id;
            if (!albumId || store.isHistoryLoading()) return;

            patchState(store, { isHistoryLoading: true });
            try {
                await saveQueue;
                const result = await firstValueFrom(operation(albumId));
                if (result.album) {
                    patchState(store, {
                        activeAlbum: result.album,
                        canUndo: result.canUndo,
                        canRedo: result.canRedo,
                        updatedAlbumStatus: null,
                    });
                }
            } catch (error) {
                console.error('Update Album History -', error);
            } finally {
                patchState(store, { isHistoryLoading: false });
            }
        };

        return {
            createAlbum: (album: Album) => configService.createAlbum(album),
            setIsPreviewAlbumLoading: (isLoading: boolean) =>
                setIsPreviewAlbumLoading(isLoading, store),
            getAlbumsPreview: () => getAlbumsPreview(configService, store),
            getAlbumAndDirectory: (albumId: string) =>
                getAlbumAndDirectory(albumId, configService, store),
            setActiveFolder: (folder: string | null) =>
                setActiveFolder(folder, store),
            clearPageDivElements: () => clearPageDivElements(store),
            clearAlbum: () => clearAlbum(store),
            loadHistoryStatus,
            undo: () =>
                applyHistory((albumId) =>
                    configService.undoAlbumHistory(albumId),
                ),
            redo: () =>
                applyHistory((albumId) =>
                    configService.redoAlbumHistory(albumId),
                ),
            updateAlbumSettings: (settings: StyleSettings) =>
                updateAlbumSettings(settings, store),
            updateAlbumSections: (sections: SectionsConfig) =>
                updateAlbumSections(sections, store),
            // Page Methods
            addPageDivElement: (pageDivElement: ElementRef<HTMLElement>) =>
                addPageDivElement(pageDivElement, store),
            addPage: (template: string, afterPageIndex?: number) =>
                addPage(template, store, afterPageIndex),
            addPageWithPhotos: (page: Page, afterPageIndex?: number) =>
                addPageWithPhotos(page, store, afterPageIndex),
            downloadAlbumPages: async (
                albumName: string,
                resolution: DownloadResolution,
                pageNumbers?: number[],
            ) =>
                await downloadAlbumPages(
                    albumName,
                    store.pageDivElements(),
                    resolution,
                    pageNumbers,
                ),
            downloadAlbumPage: async (
                divElement: ElementRef<HTMLElement>,
                fileName: string,
            ) => downloadAlbumPage(divElement, fileName),
            changePageTemplate: ({
                pageIndex,
                template,
            }: {
                pageIndex: number;
                template: string;
            }) => changePageTemplate({ pageIndex, template, store }),
            movePage: ({ fromIndex, afterIndex }: MovePageParams) =>
                movePage({ fromIndex, afterIndex }, store),
            removePage: (index: number) => removePage(index, store),
            shiftPagePosition: ({
                pageIndex,
                direction,
            }: ShiftPagePositionParams) =>
                shiftPagePosition(
                    {
                        pageIndex,
                        direction,
                    },
                    store,
                ),
            updatePageSettings: ({
                pageStyles,
                pageIndex,
            }: {
                pageStyles: PageStyles;
                pageIndex: number;
            }) =>
                updatePageSettings(
                    {
                        pageStyles,
                        pageIndex,
                    },
                    store,
                ),
            alignPhoto: (alignPhotoParams: AlignPhotoParams) =>
                alignPhoto(alignPhotoParams, store),
            removePhoto: (removePhotoParams: RemovePhotoParams) =>
                removePhoto(removePhotoParams, store),
            removePhotoElement: (params: RemovePhotoElementParams) =>
                removePhotoElement(params, store),
            shiftPhotoPosition: (
                shiftPhotoPositionParams: ShiftPhotoPositionParams,
            ) => shiftPhotoPosition(shiftPhotoPositionParams, store),
            addPhoto: (addPhotoParams: AddPhotoParams) =>
                addPhoto(addPhotoParams, store),
            updatePhotoBorderRadius: (params: UpdatePhotoBorderRadiusParams) =>
                updatePhotoBorderRadius(params, store),
            togglePhotoSelection: (photo: FileDir) => {
                const selectedPhotos = store.selectedPhotos();
                if (selectedPhotos.has(photo)) {
                    selectedPhotos.delete(photo);
                } else {
                    selectedPhotos.add(photo);
                }
                patchState(store, {
                    selectedPhotos: new Set(Array.from(selectedPhotos)),
                });
            },
            clearSelectedPhotos: () => {
                patchState(store, { selectedPhotos: new Set() });
            },
        };
    }),
);
