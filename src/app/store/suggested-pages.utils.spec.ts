import { PhotoConfig, Template } from '../../types';
import {
    getSuggestedPages,
    sortPhotosForTemplate,
} from './suggested-pages.utils';

describe('suggested pages', () => {
    const photo = (fileName: string): PhotoConfig => ({
        fileName,
        path: '/photos',
        styles: [],
    });

    it('returns compatible templates in their original order', () => {
        const templates: Template[] = [
            { name: '2-1-1-1-1', order: ['l', 'p'] },
            { name: '2-1-2-2-0', order: ['l', 'l'] },
            { name: '3-1-1-1-2', order: ['l', 'p', 'p'] },
        ];

        const pages = getSuggestedPages(
            templates,
            [photo('portrait.jpg'), photo('landscape.jpg')],
            ['p', 'l'],
        );

        expect(pages.map((page) => page.template)).toEqual(['2-1-1-1-1']);
        expect(pages[0].photos.map(({ fileName }) => fileName)).toEqual([
            'landscape.jpg',
            'portrait.jpg',
        ]);
    });

    it('preserves photo order when every template slot is square', () => {
        const photos = [photo('first.jpg'), photo('second.jpg')];

        expect(sortPhotosForTemplate(['s', 's'], ['p', 'l'], photos)).toEqual(
            photos,
        );
    });
});
