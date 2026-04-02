import { useState, useEffect, useRef, useCallback } from 'react';

/**
 * Progressive text reveal hook - simulates streaming by revealing 
 * the full text character-by-character with a typing animation.
 */
export function useStreamingText(
  fullText: string,
  isNew: boolean = false,
  charsPerTick: number = 8,
  tickMs: number = 15
) {
  const [displayedText, setDisplayedText] = useState(isNew ? '' : fullText);
  const [isStreaming, setIsStreaming] = useState(false);
  const indexRef = useRef(isNew ? 0 : fullText.length);
  const intervalRef = useRef<ReturnType<typeof setInterval>>();

  useEffect(() => {
    if (!isNew || !fullText) {
      setDisplayedText(fullText);
      indexRef.current = fullText.length;
      return;
    }

    // Start streaming animation
    setIsStreaming(true);
    indexRef.current = 0;
    setDisplayedText('');

    intervalRef.current = setInterval(() => {
      indexRef.current = Math.min(indexRef.current + charsPerTick, fullText.length);
      setDisplayedText(fullText.slice(0, indexRef.current));

      if (indexRef.current >= fullText.length) {
        clearInterval(intervalRef.current);
        setIsStreaming(false);
      }
    }, tickMs);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [fullText, isNew, charsPerTick, tickMs]);

  const skipToEnd = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    setDisplayedText(fullText);
    indexRef.current = fullText.length;
    setIsStreaming(false);
  }, [fullText]);

  return { displayedText, isStreaming, skipToEnd };
}
