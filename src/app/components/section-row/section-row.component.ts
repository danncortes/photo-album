import { Component, computed, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { IconComponent } from '../icon/icon.component';

@Component({
    selector: 'app-section-row',
    imports: [IconComponent, FormsModule],
    templateUrl: './section-row.component.html',
})
export class SectionRowComponent {
    name = input.required<string>();
    from = input.required<number>();
    to = input.required<number>();
    color = input<string>('#000000');
    fontColor = input<string>('#000000');
    pageCount = input.required<number>();
    showColorPicker = input(false);
    minPage = input(0);
    maxPage = input<number | null>(null);

    nameChange = output<string>();
    fromChange = output<number>();
    toChange = output<number>();
    colorChange = output<string>();
    fontColorChange = output<string>();
    addSubsection = output<void>();
    remove = output<void>();

    pageOptions = computed(() => {
        const min = this.minPage();
        const max = this.maxPage() ?? this.pageCount() - 1;
        return Array.from({ length: max - min + 1 }, (_, i) => min + i);
    });

    colorHex = computed(() => extractHex(this.color()));
    colorAlpha = computed(() => extractAlpha(this.color()));

    onNameChange(event: Event) {
        const value = (event.target as HTMLInputElement).value;
        this.nameChange.emit(value);
    }

    onColorHexChange(event: Event) {
        const hex = (event.target as HTMLInputElement).value;
        this.colorChange.emit(buildRgba(hex, this.colorAlpha()));
    }

    onColorAlphaChange(event: Event) {
        const alpha = parseFloat((event.target as HTMLInputElement).value);
        this.colorChange.emit(buildRgba(this.colorHex(), alpha));
    }

    onFontColorChange(event: Event) {
        const value = (event.target as HTMLInputElement).value;
        this.fontColorChange.emit(value);
    }
}
import { buildRgba, extractAlpha, extractHex } from '../../helpers/color-alpha';
