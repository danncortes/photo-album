import { Section, SectionsConfig, Subsection } from '../../types';

type PageRange = Pick<Section | Subsection, 'from' | 'to'>;

const insertIntoRange = <T extends PageRange>(
    range: T,
    pageIndex: number,
): T => {
    if (pageIndex <= range.from) {
        return { ...range, from: range.from + 1, to: range.to + 1 };
    }

    if (pageIndex <= range.to + 1) {
        return { ...range, to: range.to + 1 };
    }

    return { ...range };
};

const removeFromRange = <T extends PageRange>(
    range: T,
    pageIndex: number,
): T | null => {
    if (pageIndex < range.from) {
        return { ...range, from: range.from - 1, to: range.to - 1 };
    }

    if (pageIndex <= range.to) {
        if (range.from === range.to) return null;
        return { ...range, to: range.to - 1 };
    }

    return { ...range };
};

export const insertPageIntoSections = (
    config: SectionsConfig | undefined,
    pageIndex: number,
): SectionsConfig | undefined => {
    if (!config) return undefined;

    return {
        ...config,
        sections: config.sections.map((section) => ({
            ...insertIntoRange(section, pageIndex),
            subsections: section.subsections.map((subsection) =>
                insertIntoRange(subsection, pageIndex),
            ),
        })),
    };
};

export const removePageFromSections = (
    config: SectionsConfig | undefined,
    pageIndex: number,
): SectionsConfig | undefined => {
    if (!config) return undefined;

    const sections = config.sections.flatMap((section) => {
        const adjustedSection = removeFromRange(section, pageIndex);
        if (!adjustedSection) return [];

        const subsections = section.subsections.flatMap((subsection) => {
            const adjustedSubsection = removeFromRange(subsection, pageIndex);
            return adjustedSubsection ? [adjustedSubsection] : [];
        });

        return [{ ...adjustedSection, subsections }];
    });

    return { ...config, sections };
};
