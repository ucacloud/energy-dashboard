import { Injectable, effect, signal } from '@angular/core';
import { GLOSSARY, GlossaryEntry, GlossaryKey } from './glossary';

const STORAGE_KEY = 'emlt.learnMode';

/** Global Learn mode state: on/off (persisted) and the term open in the side panel. */
@Injectable({ providedIn: 'root' })
export class LearnModeService {
  readonly enabled = signal<boolean>(readStored());
  readonly activeKey = signal<GlossaryKey | null>(null);

  constructor() {
    effect(() => {
      try {
        localStorage.setItem(STORAGE_KEY, String(this.enabled()));
      } catch {
        /* storage unavailable: keep in-memory state only */
      }
    });
  }

  toggle(): void {
    this.enabled.update((v) => !v);
    if (!this.enabled()) this.activeKey.set(null);
  }

  open(key: GlossaryKey): void {
    if (this.enabled()) this.activeKey.set(key);
  }

  close(): void {
    this.activeKey.set(null);
  }

  entry(key: GlossaryKey): GlossaryEntry {
    return GLOSSARY[key];
  }
}

function readStored(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}
