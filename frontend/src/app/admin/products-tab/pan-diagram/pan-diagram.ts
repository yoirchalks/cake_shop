import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { injectLocale } from '../../../shared/locale';
import { BilingualPipe } from '../../../shared/pipes/bilingual';
import { PanSize } from '../../../shared/pan-sizes';

const DRAW_WIDTH = 180;
const DRAW_HEIGHT = 110;
const ORIGIN_X = 40;
const ORIGIN_Y = 12;
const RULER_GAP = 12;
const RULER_HEIGHT = 16;

@Component({
  selector: 'app-pan-diagram',
  imports: [TranslatePipe, BilingualPipe],
  templateUrl: './pan-diagram.html',
  styleUrl: './pan-diagram.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PanDiagram {
  readonly pan = input.required<PanSize>();

  protected readonly locale = injectLocale();
  protected readonly originX = ORIGIN_X;
  protected readonly originY = ORIGIN_Y;
  protected readonly rulerHeight = RULER_HEIGHT;

  protected readonly layout = computed(() => {
    const pan = this.pan();
    const scale = Math.min(DRAW_WIDTH / pan.lengthCm, DRAW_HEIGHT / pan.widthCm);
    const length = pan.lengthCm * scale;
    const width = pan.widthCm * scale;
    const rulerY = ORIGIN_Y + width + RULER_GAP;
    const ticks = Array.from({ length: pan.lengthCm + 1 }, (_, cm) => ({
      x: ORIGIN_X + cm * scale,
      major: cm % 5 === 0,
      label: cm % 5 === 0 ? cm : null,
    }));
    return {
      length,
      width,
      centerX: ORIGIN_X + length / 2,
      centerY: ORIGIN_Y + width / 2,
      radius: width / 2,
      rulerY,
      ticks,
      viewHeight: rulerY + RULER_HEIGHT + 36,
    };
  });
}
