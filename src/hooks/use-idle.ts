
'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

interface IdleHookProps {
  onIdle: () => void;
  idleTimeout: number; // in milliseconds
  warningTimeout: number; // in milliseconds
}

export const useIdle = ({ onIdle, idleTimeout, warningTimeout }: IdleHookProps) => {
  const [isIdle, setIsIdle] = useState(false);
  const [idleTimeRemaining, setIdleTimeRemaining] = useState(warningTimeout);

  const idleTimer = useRef<NodeJS.Timeout | null>(null);
  const warningTimer = useRef<NodeJS.Timeout | null>(null);

  const resetTimers = useCallback(() => {
    if (idleTimer.current) clearTimeout(idleTimer.current);
    if (warningTimer.current) clearTimeout(warningTimer.current);

    setIsIdle(false);
    setIdleTimeRemaining(warningTimeout);

    warningTimer.current = setTimeout(() => {
      setIsIdle(true);
    }, idleTimeout - warningTimeout);

    idleTimer.current = setTimeout(() => {
      onIdle();
    }, idleTimeout);
  }, [onIdle, idleTimeout, warningTimeout]);
  
   useEffect(() => {
    if (isIdle) {
      const countdown = setInterval(() => {
        setIdleTimeRemaining(prev => Math.max(0, prev - 1000));
      }, 1000);
      return () => clearInterval(countdown);
    }
  }, [isIdle]);

  useEffect(() => {
    const events = ['mousemove', 'keydown', 'mousedown', 'touchstart', 'scroll'];

    const eventHandler = () => {
      resetTimers();
    };

    events.forEach(event => window.addEventListener(event, eventHandler));
    resetTimers(); // Initial setup

    return () => {
      events.forEach(event => window.removeEventListener(event, eventHandler));
      if (idleTimer.current) clearTimeout(idleTimer.current);
      if (warningTimer.current) clearTimeout(warningTimer.current);
    };
  }, [resetTimers]);

  return { isIdle, resetIdleTimer: resetTimers, idleTimeRemaining };
};
