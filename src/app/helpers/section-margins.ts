import { SectionMargins, SectionsConfig } from '../../types';

export const getSectionMargins = (
    margin: SectionsConfig['margin'] = 0,
): SectionMargins => {
    if (typeof margin === 'number') {
        return { top: margin, bottom: margin, in: margin, out: margin };
    }

    if (!('left' in margin)) return margin;

    return {
        top: margin.top,
        bottom: margin.bottom,
        in: margin.right,
        out: margin.left,
    };
};
