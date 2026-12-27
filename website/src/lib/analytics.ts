import {useEffect} from 'react';

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

const measurementId = 'G-EQ616F6B8Y';
const initialPageLocation = location.origin + location.pathname;
let scheduled = false;

export function useAnalyticsAfterRender(ready: boolean): void {
  useEffect(() => {
    if (!ready || scheduled || !['notreda.me', 'www.notreda.me'].includes(location.hostname)) {
      return;
    }
    scheduled = true;

    // Give the browser a rendering opportunity before starting the tag download.
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const dataLayer = (window.dataLayer ??= []);
        const gtag = function () {
          // Use the Arguments object expected by the Google tag command queue.
          // eslint-disable-next-line prefer-rest-params
          dataLayer.push(arguments);
        } as (...args: unknown[]) => void;
        gtag('js', new Date());
        gtag('config', measurementId, {page_location: initialPageLocation});

        const script = document.createElement('script');
        script.async = true;
        script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
        document.head.appendChild(script);
      });
    });
  }, [ready]);
}
