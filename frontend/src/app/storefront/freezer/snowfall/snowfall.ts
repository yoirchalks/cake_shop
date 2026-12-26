import { ChangeDetectionStrategy, Component } from '@angular/core';

interface Snowflake {
  readonly position: number;
  readonly sizeRem: number;
  readonly fallSeconds: number;
  readonly delaySeconds: number;
  readonly opacity: number;
}

const FLAKE_COUNT = 18;

@Component({
  selector: 'app-snowfall',
  templateUrl: './snowfall.html',
  styleUrl: './snowfall.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
})
export class Snowfall {
  protected readonly flakes: readonly Snowflake[] = Array.from(
    { length: FLAKE_COUNT },
    (_, index) => {
      const fallSeconds = 11 + Math.random() * 9;
      return {
        position: ((index + Math.random()) / FLAKE_COUNT) * 100,
        sizeRem: 0.6 + Math.random() * 0.8,
        fallSeconds,
        // A negative delay starts each flake partway down, so the snow is already falling.
        delaySeconds: -Math.random() * fallSeconds,
        opacity: 0.45 + Math.random() * 0.4,
      };
    },
  );
}
