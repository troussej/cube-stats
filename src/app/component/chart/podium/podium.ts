import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ConfigService } from 'app/service/config.service';
import _ from 'lodash';

export class PodiumData {
  constructor(public player: string, public rank: number, public value: number, public ratio?: number, public colorClasses?: string) {

  }

}

@Component({
  imports: [CommonModule, RouterLink],
  selector: 'app-podium',
  styleUrl: './podium.css',
  templateUrl: './podium.html',
})
export class Podium {
  public config = inject(ConfigService).config;
  public title = input<string>();
  public podiumData = input.required<PodiumData[]>();
  public podiumSize = input(this.config.podiumSize);
  public podiumSizeState = signal(this.config.podiumSize);

  constructor() {
    effect(() => {
      this.podiumSizeState.set(this.podiumSize());
    });
  }

  public increaseSize() {
    this.podiumSizeState.update(size => Math.min(size + 1, this.podiumData().length));
  }

  public decreaseSize() {
    this.podiumSizeState.update(size => Math.max(size - 1, 1));
  }

  public setMinimumSize() {
    this.podiumSizeState.set(1);
  }

  public setMaximumSize() {
    this.podiumSizeState.set(this.podiumData().length);
  }

  public canDecrease = computed(() => this.podiumSizeState() !== 1);

  public canIncrease = computed(() => this.podiumSizeState() !== this.podiumData().length);

  public preparedData = computed(() => {
    const filtered = _.take(this.podiumData(), this.podiumSizeState());
    const isSmallPodium = this.podiumSizeState() <= 3;
    const columnWidth = Math.round(100 / (this.podiumSizeState() + 1));

    const res = _.chain(filtered)
      .map((data, index) => {
        // Calculate rank accounting for ties
        let displayRank = 1;
        for (let i = 0; i < index; i++) {
          if (filtered[i].value !== filtered[index].value) {
            displayRank++;
          }
        }

        let colorClasses: string;
        if (displayRank === 1) {
          colorClasses = 'from-yellow-800 to-yellow-400';
        } else if (displayRank === 2) {
          colorClasses = 'from-gray-800 to-gray-400';
        } else {
          // For rank 3+, use amber with increasing intensity on "to" value
          let toValue = 500 + ((displayRank - 3) * 100);
          toValue = Math.max(50, Math.min(900, toValue));
          colorClasses = `from-amber-800 to-amber-${toValue}`;
        }

        // Calculate ratio based on rank position
        const ratio = (filtered.length - (displayRank - 1)) / filtered.length * 100;

        return {
          ...data,
          ratio,
          colorClasses,
          displayRank,
          columnWidth
        };
      })
      .value();
    if (res.length > 2 && isSmallPodium) {
      //invert positions 0 and 1
      const temp = res[0];
      res[0] = res[1];
      res[1] = temp;
    }
    return res;
  });


}
