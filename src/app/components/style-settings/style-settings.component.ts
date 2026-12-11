import {
    AfterViewInit,
    Component,
    inject,
    input,
    output,
    signal,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import {
    isNumberValidator,
    isNumberPositiveValidator,
} from '../../helpers/validators';
import { PageFormat, PageStyles, StyleSettings } from './../../../types';
import { CustomInputComponent } from '../custom-input/custom-input.component';
import { AlbumStore } from '../../store/albums.store';
import { getPagePaddingKeys } from '../../helpers/page-padding';
import { buildRgba, extractAlpha, extractHex } from '../../helpers/color-alpha';
import { getSectionMargins } from '../../helpers/section-margins';
import { getAlbumSectionLabel } from '../../helpers/section-label-settings';
import { SectionLabelSettings, SectionPosition } from '../../../types';

export type SettingsMode = 'page' | 'album';

@Component({
    selector: 'app-style-settings',
    imports: [ReactiveFormsModule, CustomInputComponent],
    templateUrl: './style-settings.component.html',
    styleUrl: './style-settings.component.css',
})
export class StyleSettingsComponent implements AfterViewInit {
    readonly albumStore = inject(AlbumStore);
    private dialogData = inject<{ mode: SettingsMode } | null>(DIALOG_DATA, {
        optional: true,
    });
    private dialogRef = inject(DialogRef, { optional: true });

    mode = input<SettingsMode>('page');
    pageIndex = input<number>();
    closeMenu = output<void>();

    defaultHeight = signal<number | ''>('');
    defaultWidth = signal<number | ''>('');
    defaultGap = signal<number | ''>('');
    defaultPaddingTop = signal<number | ''>('');
    defaultPaddingOut = signal<number | ''>('');
    defaultPaddingBottom = signal<number | ''>('');
    defaultPaddingIn = signal<number | ''>('');
    defaultPhotoBorderRadius = signal<number | ''>('');

    isLoading = signal<boolean>(false);
    readonly marginSides = ['top', 'bottom', 'in', 'out'] as const;
    readonly labelNumbers = [
        { key: 'padding', label: 'Padding (cm)' },
        { key: 'borderRadius', label: 'Border Radius (cm)' },
        { key: 'fontSize', label: 'Font Size (cm)' },
    ] as const;
    readonly labelColors = [
        { key: 'backgroundColor', label: 'Background color' },
        { key: 'fontColor', label: 'Font color' },
    ] as const;
    colorHex(key: (typeof this.labelColors)[number]['key']): string {
        return extractHex(this.labelForm.controls[key].value ?? '#000000');
    }

    backgroundOpacity(): number {
        return extractAlpha(
            this.labelForm.controls.backgroundColor.value ?? '#000000',
        );
    }

    setBackgroundColor(hex: string, opacity: number) {
        this.labelForm.controls.backgroundColor.setValue(
            buildRgba(hex, opacity),
        );
    }
    readonly labelForm = new FormGroup({
        position: new FormControl<SectionPosition | ''>(''),
        onTop: new FormControl<boolean | null>(null),
        padding: new FormControl<number | null>(
            null,
            this.numberFieldValidators(),
        ),
        borderRadius: new FormControl<number | null>(
            null,
            this.numberFieldValidators(),
        ),
        fontSize: new FormControl<number | null>(
            null,
            this.numberFieldValidators(),
        ),
        top: new FormControl<number | null>(null, this.numberFieldValidators()),
        bottom: new FormControl<number | null>(
            null,
            this.numberFieldValidators(),
        ),
        in: new FormControl<number | null>(null, this.numberFieldValidators()),
        out: new FormControl<number | null>(null, this.numberFieldValidators()),
        backgroundColor: new FormControl<string | null>(null),
        fontColor: new FormControl<string | null>(null),
    });
    private initialLabel = this.labelForm.getRawValue();

    form = new FormGroup({
        gap: new FormControl<number | ''>('', {
            validators: this.numberFieldValidators(),
        }),
        pageWidth: new FormControl<number | ''>('', {
            validators: this.numberFieldValidators(),
        }),
        pageHeight: new FormControl<number | ''>('', {
            validators: this.numberFieldValidators(),
        }),
        paddingTop: new FormControl<number | ''>('', {
            validators: this.numberFieldValidators(),
        }),
        paddingOut: new FormControl<number | ''>('', {
            validators: this.numberFieldValidators(),
        }),
        paddingBottom: new FormControl<number | ''>('', {
            validators: this.numberFieldValidators(),
        }),
        paddingIn: new FormControl<number | ''>('', {
            validators: this.numberFieldValidators(),
        }),
        photoBorderRadius: new FormControl<number | ''>('', {
            validators: this.numberFieldValidators(),
        }),
    });

    ngAfterViewInit(): void {
        this.setDefaultValues();
        setTimeout(() => this.setDefaultValuesInForm());
    }

    resolveMode(): SettingsMode {
        return this.dialogData?.mode ?? this.mode();
    }

    setDefaultValues() {
        const album = this.albumStore.activeAlbum();
        if (!album) return;
        const label =
            this.resolveMode() === 'album'
                ? getAlbumSectionLabel(album)
                : album.pages[this.pageIndex()!]?.sectionLabel;
        const margin =
            label?.margin === undefined
                ? null
                : getSectionMargins(label.margin);
        this.initialLabel = {
            position: label?.position ?? '',
            onTop:
                label?.onTop ?? (this.resolveMode() === 'album' ? false : null),
            padding: label?.padding ?? null,
            borderRadius: label?.borderRadius ?? null,
            fontSize: label?.fontSize ?? null,
            top: margin?.top ?? null,
            bottom: margin?.bottom ?? null,
            in: margin?.in ?? null,
            out: margin?.out ?? null,
            backgroundColor: label?.backgroundColor ?? null,
            fontColor: label?.fontColor ?? null,
        };

        let format: Partial<PageFormat> | undefined;
        let gap: number | undefined;
        let paddingTop: number | undefined;
        let paddingOut: number | undefined;
        let paddingBottom: number | undefined;
        let paddingIn: number | undefined;
        let photoBorderRadius: number | undefined;

        if (this.resolveMode() === 'album') {
            const settings = album.settings;
            format = settings.format;
            gap = settings.gap;
            paddingTop = settings.paddingTop;
            paddingOut = settings.paddingOut ?? settings.paddingLeft;
            paddingBottom = settings.paddingBottom;
            paddingIn = settings.paddingIn ?? settings.paddingRight;
            photoBorderRadius = settings.photoBorderRadius;
        } else {
            const page = album.pages[this.pageIndex()!];
            format = page.format;
            gap = page.gap;
            paddingTop = page.paddingTop;
            const keys = getPagePaddingKeys(this.pageIndex()!);
            paddingOut =
                page.paddingOut ??
                (keys.right === 'paddingOut'
                    ? page.paddingRight
                    : page.paddingLeft);
            paddingBottom = page.paddingBottom;
            paddingIn =
                page.paddingIn ??
                (keys.left === 'paddingIn'
                    ? page.paddingLeft
                    : page.paddingRight);
            photoBorderRadius = page.photoBorderRadius;
        }

        if (format?.height !== undefined)
            this.defaultHeight.set(Number(format.height));
        if (format?.width !== undefined)
            this.defaultWidth.set(Number(format.width));
        if (gap !== undefined) this.defaultGap.set(Number(gap));
        if (paddingTop !== undefined)
            this.defaultPaddingTop.set(Number(paddingTop));
        if (paddingOut !== undefined)
            this.defaultPaddingOut.set(Number(paddingOut));
        if (paddingBottom !== undefined)
            this.defaultPaddingBottom.set(Number(paddingBottom));
        if (paddingIn !== undefined)
            this.defaultPaddingIn.set(Number(paddingIn));
        if (photoBorderRadius !== undefined)
            this.defaultPhotoBorderRadius.set(Number(photoBorderRadius));
    }

    setDefaultValuesInForm() {
        this.labelForm.reset(this.initialLabel);
        this.form.setValue({
            gap: this.defaultGap(),
            pageWidth: this.defaultWidth(),
            pageHeight: this.defaultHeight(),
            paddingTop: this.defaultPaddingTop(),
            paddingOut: this.defaultPaddingOut(),
            paddingBottom: this.defaultPaddingBottom(),
            paddingIn: this.defaultPaddingIn(),
            photoBorderRadius: this.defaultPhotoBorderRadius(),
        });
    }

    get formHasNoChanges() {
        const defaultValues = JSON.stringify([
            this.defaultGap(),
            this.defaultWidth(),
            this.defaultHeight(),
            this.defaultPaddingTop(),
            this.defaultPaddingOut(),
            this.defaultPaddingBottom(),
            this.defaultPaddingIn(),
            this.defaultPhotoBorderRadius(),
        ]);
        const formValues = JSON.stringify(
            Object.values(this.form.value).map((val) =>
                val ? Number(val) : val,
            ),
        );
        return formValues !== defaultValues;
    }

    isSaveButtonDisabled() {
        return (
            this.form.invalid ||
            this.labelForm.invalid ||
            (!this.formHasNoChanges && !this.labelHasChanges())
        );
    }

    private labelHasChanges(): boolean {
        return (
            JSON.stringify(this.labelForm.getRawValue()) !==
            JSON.stringify(this.initialLabel)
        );
    }

    inheritedOnTop(): boolean {
        const album = this.albumStore.activeAlbum();
        return album ? (getAlbumSectionLabel(album).onTop ?? false) : false;
    }

    private getLabelSettings(): Partial<SectionLabelSettings> {
        const values = this.labelForm.getRawValue();
        const { position, onTop, backgroundColor, fontColor } = values;
        const settings: Partial<SectionLabelSettings> = {};
        if (position) settings.position = position;
        if (onTop !== null) settings.onTop = onTop;
        for (const { key } of this.labelNumbers) {
            const value = values[key];
            if (value !== null) settings[key] = value;
        }
        const margin = Object.fromEntries(
            this.marginSides.flatMap((side) =>
                values[side] === null ? [] : [[side, values[side]]],
            ),
        );
        if (Object.keys(margin).length) settings.margin = margin;
        if (backgroundColor) settings.backgroundColor = backgroundColor;
        if (fontColor) settings.fontColor = fontColor;
        return settings;
    }

    saveSettings() {
        if (this.resolveMode() === 'album' && !this.formHasNoChanges) {
            const album = this.albumStore.activeAlbum();
            if (!album) return;
            this.albumStore.updateAlbumSettings({
                ...album.settings,
                sectionLabel: this.getLabelSettings(),
            });
            this.setDefaultValues();
            this.setDefaultValuesInForm();
            return;
        }

        const {
            gap,
            pageWidth,
            pageHeight,
            paddingTop,
            paddingOut,
            paddingBottom,
            paddingIn,
            photoBorderRadius,
        } = this.form.value;

        if (this.resolveMode() === 'album') {
            this.saveAlbumSettings({
                gap,
                pageWidth,
                pageHeight,
                paddingTop,
                paddingOut,
                paddingBottom,
                paddingIn,
                photoBorderRadius,
            });
        } else {
            this.savePageSettings({
                gap,
                pageWidth,
                pageHeight,
                paddingTop,
                paddingOut,
                paddingBottom,
                paddingIn,
                photoBorderRadius,
            });
        }
    }

    private saveAlbumSettings(
        values: Record<string, number | '' | null | undefined>,
    ) {
        const {
            gap,
            pageWidth,
            pageHeight,
            paddingTop,
            paddingOut,
            paddingBottom,
            paddingIn,
            photoBorderRadius,
        } = values;

        const settings: StyleSettings = {
            sectionLabel: this.labelHasChanges()
                ? this.getLabelSettings()
                : this.albumStore.activeAlbum()?.settings.sectionLabel,
            format: {
                width: this.valueIsNumber(pageWidth) ? Number(pageWidth) : 0,
                height: this.valueIsNumber(pageHeight) ? Number(pageHeight) : 0,
            },
            gap: this.valueIsNumber(gap) ? Number(gap) : 0,
            paddingTop: this.valueIsNumber(paddingTop) ? Number(paddingTop) : 0,
            paddingOut: this.valueIsNumber(paddingOut) ? Number(paddingOut) : 0,
            paddingBottom: this.valueIsNumber(paddingBottom)
                ? Number(paddingBottom)
                : 0,
            paddingIn: this.valueIsNumber(paddingIn) ? Number(paddingIn) : 0,
        };

        if (this.valueIsNumber(photoBorderRadius)) {
            settings.photoBorderRadius = Number(photoBorderRadius);
        }

        this.albumStore.updateAlbumSettings(settings);
        this.setDefaultValues();
        this.setDefaultValuesInForm();
    }

    private savePageSettings(
        values: Record<string, number | '' | null | undefined>,
    ) {
        const {
            gap,
            pageWidth,
            pageHeight,
            paddingTop,
            paddingOut,
            paddingBottom,
            paddingIn,
            photoBorderRadius,
        } = values;

        let pageStyles: PageStyles = {};

        if (pageWidth || pageHeight) {
            pageStyles = {
                format: {} as PageFormat,
            };
            if (this.valueIsNumber(pageHeight))
                pageStyles!.format!.height = Number(pageHeight);
            if (this.valueIsNumber(pageWidth))
                pageStyles!.format!.width = Number(pageWidth);
        }
        if (this.valueIsNumber(gap)) pageStyles.gap = Number(gap);
        if (this.valueIsNumber(paddingTop))
            pageStyles.paddingTop = Number(paddingTop);
        if (this.valueIsNumber(paddingOut))
            pageStyles.paddingOut = Number(paddingOut);
        if (this.valueIsNumber(paddingBottom))
            pageStyles.paddingBottom = Number(paddingBottom);
        if (this.valueIsNumber(paddingIn))
            pageStyles.paddingIn = Number(paddingIn);
        if (this.valueIsNumber(photoBorderRadius))
            pageStyles.photoBorderRadius = Number(photoBorderRadius);
        pageStyles.sectionLabel = this.getLabelSettings();

        this.albumStore
            .updatePageSettings({
                pageStyles,
                pageIndex: this.pageIndex()!,
            })
            .subscribe(() => {
                this.setDefaultValues();
                this.setDefaultValuesInForm();
            });
    }

    valueIsNumber(val: number | '' | null | undefined): boolean {
        return val !== '' && val !== null && !isNaN(Number(val));
    }

    resetForm() {
        this.setDefaultValuesInForm();
    }

    cancelForm() {
        this.resetForm();
        if (this.resolveMode() === 'album') {
            this.dialogRef?.close();
        } else {
            this.closeMenu.emit();
        }
    }

    clearForm() {
        this.form.reset();
        this.labelForm.reset();
    }

    numberFieldValidators() {
        return [isNumberValidator, isNumberPositiveValidator];
    }

    onFormSubmit() {
        this.saveSettings();
    }
}
