import {
    AfterContentInit,
    Component,
    computed,
    ElementRef,
    inject,
    Injector,
    input,
    signal,
    viewChild,
} from '@angular/core';
import { Dialog, DialogRef } from '@angular/cdk/dialog';
import { CdkMenu, CdkMenuTrigger } from '@angular/cdk/menu';

import {
    Page,
    ShiftDirection,
    Section,
    Subsection,
    SectionsConfig,
    SectionLabelSettings,
} from '../../../types';
import { PhotoComponent } from '../photo/photo.component';
import { StyleSettingsComponent } from '../style-settings/style-settings.component';
import { getPagePaddingKeys } from '../../helpers/page-padding';
import { getSectionMargins } from '../../helpers/section-margins';
import { getAlbumSectionLabel } from '../../helpers/section-label-settings';
import { AlbumStore } from '../../store/albums.store';
import { TemplatesComponent } from '../templates/templates.component';
import {
    MovePageDialogComponent,
    MovePageDialogData,
} from '../move-page-dialog/move-page-dialog.component';
import { IconComponent } from '../icon/icon.component';

@Component({
    selector: 'app-page',
    imports: [
        PhotoComponent,
        CdkMenu,
        CdkMenuTrigger,
        StyleSettingsComponent,
        IconComponent,
    ],
    templateUrl: './page.component.html',
    styleUrl: './page.component.css',
})
export class PageComponent implements AfterContentInit {
    page = input.required<Page>();
    pageIndex = input.required<number>();
    pagesLength = input.required<number>();
    dialog = inject(Dialog);
    private injector = inject(Injector);
    isPageDownloading = signal(false);
    iconSize = 'size-6';
    readonly albumStore = inject(AlbumStore);

    pageHeight = 400;
    shiftOptions: ShiftDirection[] = [-1, 1];
    pageExportDiv =
        viewChild.required<ElementRef<HTMLElement>>('pageExportDiv');
    menuTrigger = viewChild(CdkMenuTrigger);

    templatePhotoCapacity = computed(() => {
        const capacity = Number(this.page().template.split('-')[0]);
        return Number.isFinite(capacity) ? capacity : 0;
    });

    excessPhotos = computed(() => {
        const photos = this.page()
            .photos.map((photo, index) => ({ photo, index }))
            .filter(({ photo }) => Boolean(photo.fileName));

        return photos.slice(this.templatePhotoCapacity());
    });

    hasExcessPhotos = computed(() => this.excessPhotos().length > 0);

    pageSection = computed<{
        section: Section;
        subsection: Subsection | undefined;
        config: SectionLabelSettings;
    } | null>(() => {
        const album = this.albumStore.activeAlbum();
        const config = album?.sections;
        if (!config?.sections.length) return null;
        const idx = this.pageIndex();
        const section = config.sections.find(
            (s) => idx >= s.from && idx <= s.to,
        );
        if (!section) return null;
        const subsection = section.subsections.find(
            (sub) => idx >= sub.from && idx <= sub.to,
        );
        const defaults = getAlbumSectionLabel(album!);
        const overrides = this.page().sectionLabel;
        const margin =
            overrides?.margin === undefined
                ? defaults.margin
                : {
                      ...this.getLogicalMargin(defaults.margin),
                      ...this.getLogicalMargin(overrides.margin),
                  };
        return {
            section,
            subsection,
            config: { ...defaults, ...overrides, margin },
        };
    });

    constructor() {}

    ngAfterContentInit(): void {
        this.albumStore.addPageDivElement(this.pageExportDiv());
    }

    pageHeightInCm = computed(() => {
        return (
            this.page().format?.height ||
            this.albumStore.activeAlbum()!.settings.format.height
        );
    });

    pageWidthInCm = computed(() => {
        return (
            this.page().format?.width ||
            this.albumStore.activeAlbum()!.settings.format.width
        );
    });

    proportion = computed(() => {
        return Number(this.pageWidthInCm()) / Number(this.pageHeightInCm());
    });

    cmToPx(valueInCm: number): number {
        return (this.pageHeight * valueInCm) / Number(this.pageHeightInCm());
    }

    gap = computed(() => {
        const gapInCm =
            this.page().gap ?? this.albumStore.activeAlbum()!.settings.gap;

        return this.cmToPx(Number(gapInCm)) + 'px';
    });

    getPageGridMode(pageIndex: number): string {
        if (!this.pageSection() || this.pageSection()?.config.onTop) {
            return '';
        }

        const { position } = this.pageSection()!.config;

        if (position === 'top') {
            return 'auto-rows-auto grid-rows-[auto_1fr]';
        }

        if (position === 'bottom') {
            return 'auto-rows-auto grid-rows-[1fr_auto]';
        }

        if (pageIndex % 2) {
            return 'auto-columns-auto grid-cols-[1fr_auto]';
        }
        return 'auto-columns-auto grid-cols-[auto_1fr]';
    }

    getSectionClass(pageIndex: number): string {
        const { position } = this.pageSection()!.config;

        if (
            position === 'top' ||
            (position === 'lateral' && !(pageIndex % 2))
        ) {
            return '-order-1';
        }

        return '';
    }

    getPadding(position: 'Top' | 'Right' | 'Bottom' | 'Left'): string {
        const paddingPos = `padding${position}` as const;
        const keys = getPagePaddingKeys(this.pageIndex());
        const page = this.page();
        const settings = this.albumStore.activeAlbum()!.settings;
        const logicalKey =
            position === 'Left'
                ? keys.left
                : position === 'Right'
                  ? keys.right
                  : undefined;
        const padding =
            (logicalKey && page[logicalKey]) ??
            page[paddingPos] ??
            (logicalKey && settings[logicalKey]) ??
            settings[paddingPos] ??
            0;

        return this.cmToPx(Number(padding)) + 'px';
    }

    private getLogicalMargin(margin: SectionsConfig['margin']) {
        if (
            typeof margin === 'object' &&
            'left' in margin &&
            getPagePaddingKeys(this.pageIndex()).left === 'paddingIn'
        ) {
            return {
                top: margin.top,
                bottom: margin.bottom,
                in: margin.left,
                out: margin.right,
            };
        }
        return getSectionMargins(margin);
    }

    getSectionMargin(margin: SectionsConfig['margin']): string {
        const logical = this.getLogicalMargin(margin);
        const { top, bottom } = logical;
        const keys = getPagePaddingKeys(this.pageIndex());
        const left =
            typeof margin === 'object' && 'left' in margin
                ? margin.left
                : keys.left === 'paddingIn'
                  ? logical.in
                  : logical.out;
        const right =
            typeof margin === 'object' && 'right' in margin
                ? margin.right
                : keys.right === 'paddingIn'
                  ? logical.in
                  : logical.out;
        return [top, right, bottom, left]
            .map((value) => `${this.cmToPx(value ?? 0)}px`)
            .join(' ');
    }

    getSectionPadding(config: SectionLabelSettings): string {
        if (!config.padding) return '0px';
        const base = this.cmToPx(config.padding);
        const extended = this.cmToPx(config.padding + config.padding * 0.8);

        if (config.position === 'top' || config.position === 'bottom') {
            return `${base}px ${extended}px`;
        }

        return `${extended}px ${base}px`;
    }

    getSectionBorderRadius(borderRadius: number): string {
        return this.cmToPx(borderRadius) + 'px';
    }

    getSectionFontSize(fontSize: number): string {
        return this.cmToPx(fontSize) + 'px';
    }

    photoBorderRadius = computed(() => {
        return (
            this.page().photoBorderRadius ??
            this.albumStore.activeAlbum()!.settings.photoBorderRadius ??
            0
        );
    });

    padding = computed(() => {
        return `${this.getPadding('Top')} ${this.getPadding('Right')} ${this.getPadding('Bottom')} ${this.getPadding('Left')}`;
    });

    openTemplateDialog() {
        const dialogRef: DialogRef<string, TemplatesComponent> =
            this.dialog.open(TemplatesComponent, {
                minWidth: '600px',
                maxWidth: '90vw',
                injector: this.injector,
                data: this.albumStore.templates(),
                panelClass: [
                    'overflow-y-auto',
                    'p-6',
                    'bg-base-100',
                    'rounded-sm',
                ],
            });

        dialogRef.closed.subscribe((template: string | undefined) => {
            if (template) {
                this.changePageTemplate(template);
            }
        });
    }

    changePageTemplate(template: string) {
        if (this.page().template !== template) {
            this.albumStore.changePageTemplate({
                pageIndex: this.pageIndex(),
                template,
            });
        }
    }

    removePage(): void {
        this.albumStore.removePage(this.pageIndex());
    }

    getPhotoSrc(path: string, fileName: string): string {
        const albumId = this.albumStore.activeAlbum()!.id;
        return `assets/albums/${albumId}${path}/${fileName}`;
    }

    removeExcessPhoto(photoIndex: number): void {
        this.albumStore.removePhotoElement({
            pageIndex: this.pageIndex(),
            photoIndex,
        });
    }

    openMovePageDialog() {
        const data: MovePageDialogData = {
            pages: this.albumStore.activeAlbum()!.pages,
            currentIndex: this.pageIndex(),
        };

        const dialogRef: DialogRef<number, MovePageDialogComponent> =
            this.dialog.open(MovePageDialogComponent, {
                injector: this.injector,
                panelClass: ['p-4', 'bg-base-100', 'rounded-sm', 'shadow-lg'],
                data,
            });

        dialogRef.closed.subscribe((afterIndex: number | undefined) => {
            if (afterIndex !== undefined) {
                this.albumStore.movePage({
                    fromIndex: this.pageIndex(),
                    afterIndex,
                });
            }
        });
    }

    shiftPagePosition(direction: ShiftDirection) {
        this.albumStore.shiftPagePosition({
            pageIndex: this.pageIndex(),
            direction,
        });
    }

    isShiftPageDisabled(direction: ShiftDirection, pageIndex: number) {
        return (
            (direction === -1 && pageIndex === 0) ||
            (direction === 1 && pageIndex === this.pagesLength() - 1)
        );
    }

    async downloadPage() {
        this.isPageDownloading.set(true);
        await this.albumStore.downloadAlbumPage(
            this.pageExportDiv(),
            `${this.albumStore.activeAlbum()!.name}-${this.pageIndex() + 1}.png`,
        );
        this.isPageDownloading.set(false);
    }

    trackByFn(i: number) {
        return i;
    }

    closeSettingsMenu() {
        this.menuTrigger()?.close();
    }
}
