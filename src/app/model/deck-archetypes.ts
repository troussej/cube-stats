import { ConfigService } from 'app/service/config.service';
import _ from 'lodash';

type ArchetypeConfig = Pick<ConfigService['config'], 'deckNameRegex' | 'archetypes'>;

export function extractDeckArchetypes(deckName: string, config: ArchetypeConfig) {
  const match = config.deckNameRegex.exec(deckName);
  const description = match ? match[3] : '';
  const tags = _.chain([description])
    .map(_.lowerCase)
    .map(d => _.reduce(config.archetypes.mapping, (acc, value, key) => acc.replaceAll(key, value), d))
    .split(' ')
    .flatMap(s => _.split(s, '/'))
    .map(_.trim)
    .filter(tag => !config.archetypes.reject.includes(tag.toLowerCase()))
    .map(tag => tag.toLowerCase())
    .value();

  const archetypes = tags.filter(tag => config.archetypes.macro.includes(tag)).map(_.capitalize);
  const themes = tags.filter(tag => !config.archetypes.macro.includes(tag)).map(_.capitalize);

  return { archetypes: archetypes.length > 0 ? archetypes : ['Autres'], themes };
}
