import { Page, PhotoConfig, Proportion, Template } from '../../types';

export const getImageProportion = (url: string): Promise<Proportion> =>
    new Promise((resolve) => {
        const image = new Image();

        image.onload = () => {
            if (image.naturalWidth > image.naturalHeight) {
                resolve('l');
            } else if (image.naturalHeight > image.naturalWidth) {
                resolve('p');
            } else {
                resolve('s');
            }
        };
        image.onerror = () => resolve('s');
        image.src = url;
    });

export const sortPhotosForTemplate = (
    templateOrder: Proportion[],
    photoOrder: Proportion[],
    photos: PhotoConfig[],
): PhotoConfig[] => {
    if (templateOrder.every((proportion) => proportion === 's')) {
        return [...photos];
    }

    const sortedPhotos: PhotoConfig[] = [];
    const remainingPhotoOrder: Array<Proportion | null> = [...photoOrder];
    const remainingTemplateOrder: Array<Proportion | null> = [...templateOrder];

    for (const orientation of [...templateOrder].sort()) {
        const templateIndex = remainingTemplateOrder.indexOf(orientation);
        const photoIndex = remainingPhotoOrder.findIndex((proportion) =>
            orientation === 's'
                ? proportion === 'l' || proportion === 'p'
                : proportion === orientation,
        );

        if (templateIndex < 0 || photoIndex < 0) return [...photos];

        sortedPhotos[templateIndex] = photos[photoIndex];
        remainingPhotoOrder[photoIndex] = null;
        remainingTemplateOrder[templateIndex] = null;
    }

    return sortedPhotos;
};

export const getSuggestedPages = (
    templates: Template[],
    photos: PhotoConfig[],
    photoOrder: Proportion[],
): Page[] => {
    const landscapePhotos = photoOrder.filter(
        (proportion) => proportion === 'l',
    ).length;
    const portraitPhotos = photoOrder.filter(
        (proportion) => proportion === 'p',
    ).length;

    return templates.flatMap(({ name, order }) => {
        const [photoSlots, , , landscapeSlots, portraitSlots] = name.split('-');
        const squareSlots = order.filter(
            (proportion) => proportion === 's',
        ).length;
        const hasCompatibleOrientations =
            (Number(landscapeSlots) === landscapePhotos &&
                Number(portraitSlots) === portraitPhotos) ||
            order.every((proportion) => proportion === 's') ||
            (squareSlots > 0 &&
                (squareSlots ===
                    Number(Number(portraitSlots) === portraitPhotos) ||
                    (squareSlots === Number(portraitSlots) &&
                        Number(landscapeSlots) === landscapePhotos)));

        if (
            Number(photoSlots) !== photos.length ||
            !hasCompatibleOrientations
        ) {
            return [];
        }

        return [
            {
                template: name,
                photos: sortPhotosForTemplate(order, photoOrder, photos),
            },
        ];
    });
};
