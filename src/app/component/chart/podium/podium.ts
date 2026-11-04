import { Component, computed, input, OnInit } from '@angular/core';
import _ from 'lodash';

export class PodiumData {
  constructor(public player: string, public rank: number, public value: number, public ratio?: number) {

  }

}

@Component({
  imports: [],
  selector: 'app-podium',
  styleUrl: './podium.css',
  templateUrl: './podium.html',
})
export class Podium {
  public title = input<string>();


  public podiumData = input.required<PodiumData[]>();

  public preparedData = computed(() => {
    const max = _.maxBy(this.podiumData(), 'value')?.value;
    const res = _.chain(this.podiumData())
      // .sortBy(['value'], 'desc')
      .map((data, index) => ({
        ...data,
        ratio: (3 - index) / 3 * 100
      }))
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
