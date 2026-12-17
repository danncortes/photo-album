import { ElementRef } from '@angular/core';
import { WritableStateSource, getState, patchState } from '@ngrx/signals';
import JSZip from 'jszip';
import domtoimage from 'dom-to-image-more';
import { Observable, of } from 'rxjs';

import { AlbumState, Store } from './albums.store';
import {
    Album,
    Page,
    PageStyles,
    PhotoConfig,
    SectionsConfig,
    ShiftDirection,
    Template,
} from '../../types';
import {
    insertPageIntoSections,
    removePageFromSections,
} from './sections-range.utils';
import { getImageProportion, getSuggestedPages } from './suggested-pages.utils';

export type ShiftPagePositionParams = {
    pageIndex: number;
    direction: ShiftDirection;
};

export type MovePageParams = {
    fromIndex: number;
    afterIndex: number;
};

type BasePhotoParam = {
    pageIndex: number;
    photoIndex: number;
};

export type AlignPhotoParams = BasePhotoParam & {
    alignment: string;
};

export type RemovePhotoParams = BasePhotoParam & {
    photo: PhotoConfig;
};

export type RemovePhotoElementParams = BasePhotoParam;

export type ShiftPhotoPositionParams = BasePhotoParam & {
    direction: ShiftDirection;
};

export type AddPhotoParams = {
    pageIndex: number;
    fileName: string;
    folderName: string;
};

type ImageProportionLoader = typeof getImageProportion;

export const clearPageDivElements = (
    store: WritableStateSource<AlbumState>,
) => {
    patchState(store, (state) => ({
        ...state,
        pageDivElements: [],
    }));
};

export const addPageDivElement = (
    pageDivELement: ElementRef<HTMLElement>,
    store: WritableStateSource<AlbumState>,
) => {
    patchState(store, (state) => ({
        ...state,
        pageDivElements: [...state.pageDivElements!, pageDivELement],
    }));
};

export const addPage = (
    template: string,
    store: WritableStateSource<AlbumState>,
    afterPageIndex?: number,
) => {
    patchState(store, (state) => {
        const [nPhotos] = template;

        const newPage: Page = {
            photos: Array.from({ length: Number(nPhotos) }).map(() => ({
                fileName: '',
                path: '',
                styles: [],
            })),
            template,
        };

        return {
            activeAlbum: insertPage(
                state.activeAlbum!,
                newPage,
                afterPageIndex,
            ),
            updatedAlbumStatus: 'Add Page',
        };
    });
};

const insertPage = (
    album: Album,
    page: Page,
    afterPageIndex = album.pages.length - 1,
): Album => {
    const pages = [...album.pages];
    const insertionIndex = Math.max(
        0,
        Math.min(afterPageIndex + 1, pages.length),
    );
    pages.splice(insertionIndex, 0, page);

    return {
        ...album,
        pages,
        sections: insertPageIntoSections(album.sections, insertionIndex),
    };
};

export const addPageWithPhotos = (
    page: Page,
    store: WritableStateSource<AlbumState>,
    afterPageIndex?: number,
) => {
    patchState(store, (state) => ({
        activeAlbum: insertPage(state.activeAlbum!, page, afterPageIndex),
        updatedAlbumStatus: 'Add Page',
    }));
};

const capturePage = (
    divElement: ElementRef<HTMLElement>,
    width: number,
    height: number,
) => {
    const element = divElement.nativeElement;
    const { clientHeight } = element;

    // Calculate scale factor based on desired output height
    const scale = height / clientHeight;

    return domtoimage.toBlob(element, {
        width, // Desired output width in pixels (maintains aspect ratio)
        height, // Desired output height in pixels
        style: {
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
        },
    });
};

const setElementStylesToExport = function (
    divElement: ElementRef<HTMLElement>,
) {
    const { clientHeight, clientWidth } = divElement.nativeElement;
    const aspectRatio = clientWidth / clientHeight;
    const normalizedHeight = 390;
    const normalizedWidth = aspectRatio * normalizedHeight;

    divElement.nativeElement.style.height = `${normalizedHeight}px`;
    divElement.nativeElement.style.width = `${normalizedWidth}px`;
    divElement.nativeElement.style.border = '0px solid white';

    const photos = divElement.nativeElement.querySelectorAll('img');
    const allElements = divElement.nativeElement.querySelectorAll('*');
    photos.forEach((photo) => {
        photo!.style.border = '0px solid white';
    });

    allElements.forEach((element) => {
        (element as HTMLElement).style.border = '0px solid white';
    });

    return { width: normalizedWidth, height: normalizedHeight };
};

const restoreElementStylesToExport = function (
    divElement: ElementRef<HTMLElement>,
) {
    // Reset the styles after exporting
    divElement.nativeElement.style.width = 'unset';
    divElement.nativeElement.style.height = 'unset';
    divElement.nativeElement.style.border = 'unset';
    const photos = divElement.nativeElement.querySelectorAll('img');
    photos.forEach((photo) => {
        photo!.style.border = 'unset';
    });
};

export type DownloadResolution = 'full' | 'draft';

const OUTPUT_HEIGHTS: Record<DownloadResolution, number> = {
    full: 3550,
    draft: 1200,
};

const generatePageImages = async (
    pages: { element: ElementRef<HTMLElement>; pageNumber: number }[],
    outputHeight: number,
) => {
    const images: { blob: Blob; pageNumber: number }[] = [];

    for (const { element, pageNumber } of pages) {
        try {
            const { width: normalizedWidth, height: normalizedHeight } =
                setElementStylesToExport(element);

            const aspectRatio = normalizedWidth / normalizedHeight;
            const outputWidth = outputHeight * aspectRatio;

            const blob = await capturePage(element, outputWidth, outputHeight);
            images.push({ blob, pageNumber });
        } catch (error) {
            console.error(`Error capturing page ${pageNumber}:`, error);
        } finally {
            restoreElementStylesToExport(element);
        }
    }

    return images;
};

export const downloadAlbumPages = async (
    albumName: string,
    pageDivElements: ElementRef<HTMLElement>[],
    resolution: DownloadResolution = 'full',
    pageNumbers?: number[],
) => {
    const outputHeight = OUTPUT_HEIGHTS[resolution];
    const elementsByPage = new Map<number, ElementRef<HTMLElement>>();
    for (const element of pageDivElements) {
        if (!element.nativeElement.isConnected) continue;
        const id = element.nativeElement.closest('.page-container')?.id;
        const match = id?.match(/^page-(\d+)$/);
        if (match) elementsByPage.set(Number(match[1]) + 1, element);
    }
    const selected =
        pageNumbers ?? [...elementsByPage.keys()].sort((a, b) => a - b);
    const pages = selected.flatMap((pageNumber) => {
        const element = elementsByPage.get(pageNumber);
        return element ? [{ element, pageNumber }] : [];
    });
    const images = await generatePageImages(pages, outputHeight);
    if (!images.length) return;

    const zip = new JSZip();

    images.forEach(({ blob, pageNumber }) => {
        zip.file(`${albumName}-${pageNumber}.png`, blob);
    });

    const zipBlob = await zip.generateAsync({ type: 'blob' });
    const downloadLink = document.createElement('a');
    downloadLink.href = URL.createObjectURL(zipBlob);
    downloadLink.download = `${albumName}-images`;
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);
    URL.revokeObjectURL(downloadLink.href);
};

export const downloadAlbumPage = async (
    divElement: ElementRef<HTMLElement>,
    fileName: string,
) => {
    const OUTPUT_HEIGHT = 3550; // High-resolution output height

    const { width: normalizedWidth, height: normalizedHeight } =
        setElementStylesToExport(divElement);

    // Calculate high-res dimensions maintaining aspect ratio
    const aspectRatio = normalizedWidth / normalizedHeight;
    const outputWidth = OUTPUT_HEIGHT * aspectRatio;

    const blob = await capturePage(divElement, outputWidth, OUTPUT_HEIGHT);
    restoreElementStylesToExport(divElement);

    const downloadLink = document.createElement('a');
    downloadLink.href = URL.createObjectURL(blob);
    downloadLink.download = fileName;
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);
    URL.revokeObjectURL(downloadLink.href);
};

export const changePageTemplate = ({
    pageIndex,
    template,
    store,
}: {
    pageIndex: number;
    template: string;
    store: Store;
}) => {
    patchState(store, (state) => {
        const album = state.activeAlbum!;
        const pages = [...album.pages];
        const currentPage = pages[pageIndex];
        const [newPhotosNumber] = template.split('-');
        const [currentPhotosNumber] = currentPage.template.split('-');

        const additionalPhotosNumber =
            Number(newPhotosNumber) - Number(currentPhotosNumber);

        let newPhotosArray = [...currentPage.photos];

        // If the new template has more photo slots than the current one
        if (additionalPhotosNumber > 0) {
            // Only the necessary amount of empty containers are added to fill the new template
            const photoSlotsToAdd =
                Number(newPhotosNumber) - currentPage.photos.length;

            if (photoSlotsToAdd > 0) {
                newPhotosArray.push(
                    ...Array.from({
                        length: Number(additionalPhotosNumber),
                    }).map(() => ({
                        fileName: '',
                        path: '',
                        styles: [],
                    })),
                );
            }
        } else if (additionalPhotosNumber < 0) {
            // The number of photos in the current template is gotten
            const photosInPage = currentPage.photos.filter(
                (photos) => photos.fileName !== '',
            );

            if (photosInPage.length >= Number(newPhotosNumber)) {
                // In case the number of photos is equal or greater than the new slot number template
                // The photos are kept
                newPhotosArray = photosInPage;
            } else {
                // the currents photos are added and the rest empty containers are added
                newPhotosArray = [...photosInPage];
                newPhotosArray.push(
                    ...Array.from({
                        length: Number(
                            Number(newPhotosNumber) - photosInPage.length,
                        ),
                    }).map(() => ({
                        fileName: '',
                        path: '',
                        styles: [],
                    })),
                );
            }
        }

        pages[pageIndex] = {
            ...currentPage,
            template,
            photos: newPhotosArray,
        };

        return {
            ...state,
            updatedAlbumStatus: 'Change Page Template',
            activeAlbum: {
                ...album,
                pages,
            },
        };
    });
};

export const removePage = (pageIndex: number, store: Store) => {
    patchState(store, (state) => {
        const album = state.activeAlbum!;

        const pages = [...album.pages];

        pages.splice(pageIndex, 1);

        return {
            ...state,
            updatedAlbumStatus: 'Remove Page',
            activeAlbum: {
                ...album,
                pages,
                sections: removePageFromSections(album.sections, pageIndex),
            } as Album,
        };
    });
};

export const shiftPagePosition = (
    params: ShiftPagePositionParams,
    store: Store,
) => {
    patchState(store, (state) => {
        const album = state.activeAlbum!;
        const { pages } = album;
        const { direction, pageIndex } = params;

        const toIndex = pageIndex + direction;

        if (pages[toIndex]) {
            [pages[pageIndex], pages[toIndex]] = [
                pages[toIndex],
                pages[pageIndex],
            ];

            return {
                ...state,
                updatedAlbumStatus: 'Shift Page Position',
                activeAlbum: {
                    ...album,
                    pages,
                } as Album,
            };
        }

        return state;
    });
};

export const movePage = (
    { fromIndex, afterIndex }: MovePageParams,
    store: Store,
) => {
    patchState(store, (state) => {
        const album = state.activeAlbum!;
        const pages = [...album.pages];
        const [page] = pages.splice(fromIndex, 1);
        const insertIndex =
            afterIndex >= fromIndex ? afterIndex : afterIndex + 1;
        pages.splice(insertIndex, 0, page);
        const sectionsAfterRemoval = removePageFromSections(
            album.sections,
            fromIndex,
        );
        const sections: SectionsConfig | undefined = insertPageIntoSections(
            sectionsAfterRemoval,
            insertIndex,
        );

        return {
            ...state,
            updatedAlbumStatus: 'Move Page',
            activeAlbum: {
                ...album,
                pages,
                sections,
            } as Album,
        };
    });
};

export const updatePageSettings = (
    {
        pageStyles,
        pageIndex,
    }: {
        pageStyles: PageStyles;
        pageIndex: number;
    },
    store: Store,
): Observable<Album> => {
    const album = getState(store).activeAlbum!;
    const pages = [...album.pages];
    const page = { ...pages[pageIndex] };
    delete page.format;
    delete page.gap;
    delete page.paddingTop;
    delete page.paddingRight;
    delete page.paddingBottom;
    delete page.paddingLeft;
    delete page.paddingIn;
    delete page.paddingOut;
    delete page.photoBorderRadius;
    delete page.sectionLabel;
    pages[pageIndex] = { ...page, ...pageStyles };

    const updatedAlbum = { ...album, pages };
    patchState(store, {
        activeAlbum: updatedAlbum,
        updatedAlbumStatus: 'Update Page Settings',
    });
    return of(updatedAlbum);
};

export const alignPhoto = (
    { pageIndex, photoIndex, alignment }: AlignPhotoParams,
    store: Store,
) => {
    patchState(store, (state) => {
        const album = state.activeAlbum!;
        const { pages } = album;
        const { styles } = pages[pageIndex].photos[photoIndex];
        const objectPositionProp = 'object-position';

        const indexObjectPosStyle = styles.findIndex((style) =>
            style.includes(objectPositionProp),
        );
        if (indexObjectPosStyle < 0) {
            styles.push(`${objectPositionProp}: ${alignment};`);
        } else {
            const objectPosition = styles[indexObjectPosStyle];
            const objectPositionValue = objectPosition
                .split(': ')[1]
                .replace(';', '')
                .split(' ');

            if (alignment === 'top' || alignment === 'bottom') {
                if (objectPositionValue.includes(alignment)) {
                    objectPositionValue.shift();
                } else if (
                    (objectPositionValue.includes('bottom') &&
                        alignment === 'top') ||
                    (objectPositionValue.includes('top') &&
                        alignment === 'bottom')
                ) {
                    objectPositionValue[0] = alignment;
                } else {
                    objectPositionValue.unshift(alignment);
                }
            } else {
                if (objectPositionValue.includes(alignment)) {
                    objectPositionValue.pop();
                } else if (
                    (objectPositionValue.includes('right') &&
                        alignment === 'left') ||
                    (objectPositionValue.includes('left') &&
                        alignment === 'right')
                ) {
                    if (objectPositionValue.length === 1) {
                        objectPositionValue[0] = alignment;
                    } else {
                        objectPositionValue[1] = alignment;
                    }
                } else {
                    objectPositionValue.push(alignment);
                }
            }

            if (objectPositionValue.length === 0) {
                styles.splice(indexObjectPosStyle, 1);
            } else {
                styles[indexObjectPosStyle] =
                    `${objectPositionProp}: ${objectPositionValue.join(' ')};`;
            }
        }

        pages[pageIndex].photos[photoIndex].styles = styles;

        return {
            ...state,
            activeAlbum: {
                ...album,
                pages,
            } as Album,
            updatedAlbumStatus: 'Align Photo',
        };
    });
};

export const removePhoto = (
    { pageIndex, photoIndex }: RemovePhotoParams,
    store: Store,
) => {
    patchState(store, (state) => {
        const album = state.activeAlbum!;
        const { pages } = album;

        pages[pageIndex].photos[photoIndex] = {
            fileName: '',
            path: '',
            styles: [],
        };

        return {
            ...state,
            activeAlbum: {
                ...album,
                pages,
            } as Album,
            updatedAlbumStatus: 'Remove Photo',
        };
    });
};

export const removePhotoElement = (
    { pageIndex, photoIndex }: RemovePhotoElementParams,
    store: Store,
) => {
    patchState(store, (state) => {
        const album = state.activeAlbum!;
        const pages = [...album.pages];
        const page = pages[pageIndex];
        const photos = [...page.photos];

        photos.splice(photoIndex, 1);
        pages[pageIndex] = { ...page, photos };

        return {
            ...state,
            activeAlbum: {
                ...album,
                pages,
            } as Album,
            updatedAlbumStatus: 'Remove Excess Photo',
        };
    });
};

export const shiftPhotoPosition = (
    { pageIndex, photoIndex, direction }: ShiftPhotoPositionParams,
    store: Store,
) => {
    patchState(store, (state) => {
        const album = state.activeAlbum!;
        const { pages } = album;
        const photos = [...pages[pageIndex].photos];

        const fromIndex = photoIndex;

        if (
            (direction === -1 && photoIndex === 0) ||
            (direction === 1 && photoIndex === photos.length - 1)
        ) {
            return state;
        }

        const toIndex = photoIndex + direction;

        [photos[fromIndex], photos[toIndex]] = [
            photos[toIndex],
            photos[fromIndex],
        ];

        pages[pageIndex].photos = photos;

        return {
            ...state,
            activeAlbum: {
                ...album,
                pages,
            } as Album,
            updatedAlbumStatus: 'Shift Photo Position',
        };
    });
};

export const addPhoto = async (
    { pageIndex, fileName, folderName }: AddPhotoParams,
    store: Store,
    loadImageProportion: ImageProportionLoader = getImageProportion,
) => {
    const newPhoto: PhotoConfig = {
        fileName,
        path: folderName,
        styles: [],
    };
    const state = getState(store);
    const album = state.activeAlbum!;
    const currentPage = album.pages[pageIndex];
    const emptyPhotoSlotIndex = currentPage.photos.findIndex(
        (photo) =>
            !photo.fileName || photo.path === undefined || photo.path === null,
    );

    if (emptyPhotoSlotIndex >= 0) {
        const photos = [...currentPage.photos];
        photos[emptyPhotoSlotIndex] = newPhoto;
        updatePageAfterAddingPhoto(store, album, pageIndex, {
            ...currentPage,
            photos,
        });
        return;
    }

    const photos = [...currentPage.photos, newPhoto];
    const templates = state.templates.flat().flat() as Template[];
    const proportions = await Promise.all(
        photos.map((photo) =>
            loadImageProportion(
                `assets/albums/${album.id}${photo.path}/${photo.fileName}`,
            ),
        ),
    );
    const suggestedPage = getSuggestedPages(templates, photos, proportions)[0];
    const fallbackTemplate = templates.find(
        (template) => Number(template.name.split('-')[0]) === photos.length,
    );

    if (!suggestedPage && !fallbackTemplate) {
        console.error(`No template supports ${photos.length} photos`);
        return;
    }

    updatePageAfterAddingPhoto(
        store,
        album,
        pageIndex,
        suggestedPage
            ? { ...currentPage, ...suggestedPage }
            : {
                  ...currentPage,
                  template: fallbackTemplate!.name,
                  photos,
              },
    );
};

const updatePageAfterAddingPhoto = (
    store: Store,
    album: Album,
    pageIndex: number,
    page: Page,
) => {
    const pages = [...album.pages];
    pages[pageIndex] = page;

    patchState(store, {
        activeAlbum: { ...album, pages },
        updatedAlbumStatus: 'Add Photo',
    });
};

export type UpdatePhotoBorderRadiusParams = BasePhotoParam & {
    borderRadius: number | undefined;
};

export const updatePhotoBorderRadius = (
    { pageIndex, photoIndex, borderRadius }: UpdatePhotoBorderRadiusParams,
    store: Store,
) => {
    patchState(store, (state) => {
        const album = state.activeAlbum!;
        const { pages } = album;
        const photo = { ...pages[pageIndex].photos[photoIndex] };

        if (borderRadius !== undefined) {
            photo.photoBorderRadius = borderRadius;
        } else {
            delete photo.photoBorderRadius;
        }

        pages[pageIndex].photos[photoIndex] = photo;

        return {
            ...state,
            activeAlbum: {
                ...album,
                pages,
            } as Album,
            updatedAlbumStatus: 'Update Photo Border Radius',
        };
    });
};
