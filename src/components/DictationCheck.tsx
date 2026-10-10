'use client';

import { useState } from 'react';
import type { Segment } from '@/lib/dictation/transcript';
import { DictationStudio } from './DictationStudio';

export function DictationCheck() {
  const [segments, setSegments] = useState<Segment[]>([]);
  return <DictationStudio segments={segments} onChange={setSegments} />;
}
