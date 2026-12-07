// The YouTube player (IFrame API, from youtube-nocookie.com), with what the transcript needs: the
// time now, and a jump to a time. The API's script loads once, on the first video page.
import { useEffect, useRef, useState } from "react";

interface YtPlayer {
  getCurrentTime(): number;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  playVideo(): void;
  getPlayerState(): number;
  destroy(): void;
}

interface YtApi {
  Player: new (
    element: HTMLElement,
    options: {
      videoId: string;
      host: string;
      playerVars: Record<string, string | number>;
      events: { onReady: () => void };
    },
  ) => YtPlayer;
}

declare global {
  interface Window {
    YT?: YtApi;
    onYouTubeIframeAPIReady?: () => void;
  }
}

const PLAYING = 1;
let api: Promise<YtApi> | null = null;

function loadApi(): Promise<YtApi> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  api ??= new Promise((resolve) => {
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      resolve(window.YT!);
    };
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.async = true;
    document.head.append(script);
  });
  return api;
}

/** A player in the element of `mount`: the time now (while it plays), and `seek` to a time and play. */
export function useYouTube(videoId: string) {
  const mount = useRef<HTMLDivElement>(null);
  const player = useRef<YtPlayer | null>(null);
  const [time, setTime] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    let timer: number | undefined;
    void loadApi().then((YT) => {
      if (!alive || !mount.current) return;
      player.current = new YT.Player(mount.current, {
        videoId,
        host: "https://www.youtube-nocookie.com",
        playerVars: { rel: 0, playsinline: 1, cc_load_policy: 0 },
        events: {
          onReady: () => {
            if (!alive) return;
            setReady(true);
            timer = window.setInterval(() => {
              const p = player.current;
              if (p && p.getPlayerState() === PLAYING) setTime(p.getCurrentTime());
            }, 250);
          },
        },
      });
    });
    return () => {
      alive = false;
      window.clearInterval(timer);
      player.current?.destroy();
      player.current = null;
    };
  }, [videoId]);

  const seek = (seconds: number) => {
    setTime(seconds);
    player.current?.seekTo(seconds, true);
    player.current?.playVideo();
  };

  return { mount, time, ready, seek };
}
