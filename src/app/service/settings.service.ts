import { Service, signal } from '@angular/core';

@Service()
export class SettingsService {
  readonly players = signal<string[]>([]);
  readonly year = signal<number | null>(new Date().getFullYear());
}
