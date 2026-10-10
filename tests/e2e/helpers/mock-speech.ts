/* eslint-disable @typescript-eslint/no-explicit-any -- code runs in the browser page context against untyped window globals */
import type { Page } from '@playwright/test';
export async function installMockSpeech(page: Page) {
  await page.addInitScript(() => {
    class MockRecognition {
      continuous = false; interimResults = false; lang = 'en-US';
      onresult: any = null; onerror: any = null; onend: any = null; onstart: any = null;
      private results: any[] = [];
      start() { (window as any).__mockSpeech.active = this; setTimeout(() => this.onstart?.(), 0); }
      stop() { setTimeout(() => this.onend?.(), 0); (window as any).__mockSpeech.active = null; }
      abort() { (window as any).__mockSpeech.active = null; }
      emit(text: string) {
        const r: any = [{ transcript: text, confidence: 0.95 }]; r.isFinal = true;
        this.results.push(r);
        this.onresult?.({ resultIndex: this.results.length - 1, results: this.results });
      }
    }
    (window as any).SpeechRecognition = MockRecognition;
    (window as any).webkitSpeechRecognition = MockRecognition;
    (window as any).__mockSpeech = {
      active: null as any,
      say(text: string, ms: number) { return new Promise<void>(res => setTimeout(() => { (window as any).__mockSpeech.active?.emit(text); res(); }, ms)); },
    };
  });
}
export async function removeSpeechSupport(page: Page) {
  await page.addInitScript(() => { delete (window as any).SpeechRecognition; delete (window as any).webkitSpeechRecognition; });
}
/** Speaks `n` utterances of `wordsEach` words, each taking `msEach` ms (default 3 × 30 words × 8 s ≈ 24 s, 3.75 wps). */
export async function dictate(page: Page, opts: { utterances?: number; wordsEach?: number; msEach?: number } = {}) {
  const { utterances = 3, wordsEach = 30, msEach = 8000 } = opts;
  for (let u = 0; u < utterances; u++) {
    const text = Array.from({ length: wordsEach }, (_, i) => ['strong', 'impact', 'quantify', 'bullet', 'clarity', 'tighten'][i % 6]).join(' ');
    await page.evaluate(([t, ms]) => (window as any).__mockSpeech.say(t, ms), [text, msEach] as const);
  }
}
