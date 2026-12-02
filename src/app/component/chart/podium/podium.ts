import { Component, computed, input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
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
  public title = input<string>();


  public podiumData = input.required<PodiumData[]>();

  public preparedData = computed(() => {

    const res = _.chain(this.podiumData())
      // .sortBy(['value'], 'desc')
      .map((data, index) => {
        const colorClasses = index === 0
          ? 'from-yellow-800 to-yellow-400'
          : index === 1
            ? 'from-gray-800 to-gray-400'
            : 'from-amber-800 to-amber-500';

        const displayRank = index === 0 ? 1 : index === 1 ? 2 : 3;

        return {
          ...data,
          ratio: (3 - index) / 3 * 100,
          colorClasses,
          displayRank
        };
      })
      .value();
    if (res.length > 2) {
      //invert positions 0 and 1
      const temp = res[0];
      res[0] = res[1];
      res[1] = temp;
    }
    return res;
  });


}
