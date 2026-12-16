import { Component, computed, input, inject } from '@angular/core';
import { Debug } from "../debug/debug";
import _ from 'lodash';
import { TagModule } from 'primeng/tag';
import { ConfigService } from 'app/service/config.service';
import { ImgPopover } from '../img-popover/img-popover';


const SYMBOLS_RGX = /^[WUBRG()]+/i

@Component({
  imports: [Debug, TagModule, ImgPopover],
  selector: 'app-deck-tag',
  styleUrl: './deck-tag.css',
  templateUrl: './deck-tag.html',
})
export class DeckTag {

  public config = inject(ConfigService).config;

  public deckDescription = input.required<string>();
  public deckImg = input<string>();
  public size = input<'sm' | 'md' | 'xl'>('md');


  public tag = computed(() => {
    // split the mana symbols from the rest of the description
    const symbols = this.deckDescription().match(SYMBOLS_RGX) || [];
    let manaString: string[] = [];
    if (symbols.length > 0) {
      manaString = _.chain(symbols[0]?.toLowerCase()).values()
        // .map(combo => this.config.colorOrder[combo as keyof typeof this.config.colorOrder] || combo)
        .value();
    }
    const description = this.deckDescription().replace(SYMBOLS_RGX, '').trim();
    return { manaString, description };
  });

  public colorClass(s: string) {
    switch (s) {
      case 'w':
        return 'text-yellow-300';
      case 'u':
        return 'text-cyan-300';
      case 'b':
        return 'text-violet-300';;
      case 'r':
        return 'text-red-300';;
      case 'g':
        return 'text-green-300';;
    }
    return '';
  }
}
