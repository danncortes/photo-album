import { SectionsConfig } from '../../types';
import {
    insertPageIntoSections,
    removePageFromSections,
} from './sections-range.utils';

describe('section range adjustments', () => {
    const config: SectionsConfig = {
        position: 'top',
        padding: 0,
        margin: 0,
        borderRadius: 0,
        fontSize: 1,
        sections: [
            {
                name: 'Year',
                from: 0,
                to: 5,
                color: '#fff',
                subsections: [
                    { name: 'First', from: 0, to: 2 },
                    { name: 'Second', from: 3, to: 5 },
                ],
            },
        ],
    };

    it('extends the preceding range and shifts following ranges on insert', () => {
        const result = insertPageIntoSections(config, 3)!;

        expect(result.sections[0]).toEqual(
            jasmine.objectContaining({ from: 0, to: 6 }),
        );
        expect(result.sections[0].subsections).toEqual([
            { name: 'First', from: 0, to: 3 },
            { name: 'Second', from: 4, to: 6 },
        ]);
    });

    it('contracts the containing range and shifts following ranges on remove', () => {
        const result = removePageFromSections(config, 2)!;

        expect(result.sections[0]).toEqual(
            jasmine.objectContaining({ from: 0, to: 4 }),
        );
        expect(result.sections[0].subsections).toEqual([
            { name: 'First', from: 0, to: 1 },
            { name: 'Second', from: 2, to: 4 },
        ]);
    });

    it('removes a range when its only page is removed', () => {
        const singlePageConfig: SectionsConfig = {
            ...config,
            sections: [
                {
                    ...config.sections[0],
                    from: 2,
                    to: 2,
                    subsections: [{ name: 'Only', from: 2, to: 2 }],
                },
            ],
        };

        expect(removePageFromSections(singlePageConfig, 2)!.sections).toEqual(
            [],
        );
    });
});
