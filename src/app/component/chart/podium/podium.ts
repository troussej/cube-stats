import { Component, computed, inject, input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ConfigService } from 'app/service/config.service';
import _ from 'lodash';

export class PodiumData {
  constructor(public player: string, public rank: number, public value: number, public ratio?: number, public colorClasses?: string) {

  }

}

@Component({
  imports: [CommonModule],
  selector: 'app-podium',
  styleUrl: './podium.css',
  templateUrl: './podium.html',
})
export class Podium {
  public config = inject(ConfigService).config;
  public title = input<string>();
  public podiumData = input.required<PodiumData[]>();
  public podiumSize = input(this.config.podiumSize);
  public podiumSizeState = signal(0);

  constructor() {
    this.podiumSizeState.set(this.podiumSize());
  }

  public increaseSize() {
    this.podiumSizeState.update(size => Math.min(size + 1, this.podiumData().length));
  }

  public decreaseSize() {
    this.podiumSizeState.update(size => Math.max(size - 1, 1));
  }

  public preparedData = computed(() => {
    const filtered = _.take(this.podiumData(), this.podiumSizeState());
    const isSmallPodium = this.podiumSizeState() <= 3;

    const res = _.chain(filtered)
      .map((data, index) => {
        let colorClasses: string;
        const displayRank = index + 1;

        if (index === 0) {
          colorClasses = 'from-yellow-800 to-yellow-400';
        } else if (index === 1) {
          colorClasses = 'from-gray-800 to-gray-400';
        } else {
          // For rank 3+, use base amber
          colorClasses = 'from-amber-800 to-amber-500';
        }

        return {
          ...data,
          ratio: (filtered.length - index) / filtered.length * 100,
          colorClasses,
          displayRank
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
