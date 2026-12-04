import { ConfigService } from 'app/service/config.service';
import _ from 'lodash';

type ColorConfig = Pick<ConfigService['config'], 'deckNameRegex'>;

export function extractColorInfo(deck: string, config: ColorConfig) {
  const match = config.deckNameRegex.exec(deck);
  const colors = match ? [...new Set(match[1].toUpperCase())] : [];
  return {
    archetype: match ? match[3] : '',
    colors: _.sortBy(colors),
    splash: match?.[2]?.split('') ?? [],
    w: colors.includes('W'),
    u: colors.includes('U'),
    b: colors.includes('B'),
    r: colors.includes('R'),
    g: colors.includes('G'),
  };
}
