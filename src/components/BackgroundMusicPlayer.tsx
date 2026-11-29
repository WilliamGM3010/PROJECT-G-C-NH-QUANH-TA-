import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Music2,
  Pause,
  Play,
  Plus,
  Repeat,
  Share,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume1,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { BgMusicSettings } from '../services/siteSettingsService';
import type { AppTab } from '../types/artisan';

const FALLBACK_COVER_SRC = '/logo-gtqt.jpg';
const MAX_CONSECUTIVE_ERRORS = 12;

interface YTVideoData {
  video_id?: string;
  title?: string;
  author?: string;
}

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  nextVideo: () => void;
  previousVideo: () => void;
  playVideoAt?: (index: number) => void;
  setVolume: (volume: number) => void;
  getVolume: () => number;
  mute: () => void;
  unMute: () => void;
  isMuted: () => boolean;
  setLoop: (loopPlaylists: boolean) => void;
  setShuffle: (shufflePlaylist: boolean) => void;
  getPlayerState: () => number;
  getVideoData?: () => YTVideoData;
  destroy: () => void;
}

interface YTPlayerOptions {
  width?: number | string;
  height?: number | string;
  playerVars?: Record<string, string | number>;
  events?: {
    onReady?: (event: { target: YTPlayerInstance }) => void;
    onStateChange?: (event: { target: YTPlayerInstance; data: number }) => void;
    onError?: (event: { target: YTPlayerInstance; data: number }) => void;
  };
}

interface YTNamespace {
  Player: new (
    element: HTMLElement | string,
    options: YTPlayerOptions
  ) => YTPlayerInstance;
  PlayerState?: {
    UNSTARTED: number;
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
    BUFFERING: number;
    CUED: number;
  };
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<YTNamespace> | null = null;

function loadYouTubeIframeAPI(): Promise<YTNamespace> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('No window environment'));
  }
  if (window.YT?.Player) {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) {
    return ytApiPromise;
  }

  ytApiPromise = new Promise<YTNamespace>((resolve, reject) => {
    const previousReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof previousReady === 'function') {
        try {
          previousReady();
        } catch {
          // Bỏ qua callback cũ nếu có lỗi
        }
      }
      if (window.YT?.Player) {
        resolve(window.YT);
      } else {
        reject(new Error('YouTube IFrame API không khả dụng'));
      }
    };

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://www.youtube.com/iframe_api"]'
    );
    if (!existingScript) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => {
        ytApiPromise = null;
        reject(new Error('Không thể tải YouTube IFrame API'));
      };
      document.head.appendChild(script);
    }
  });

  return ytApiPromise;
}

function normalizeVolume(value: number | undefined, fallback = 35): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(0, Math.min(100, Math.round(value)));
}

function cleanYoutubeAuthor(author: string | undefined): string {
  if (!author) return 'Góc Thợ Quanh Ta Playlist';
  const cleaned = author.replace(/\s*-\s*Topic$/i, '').trim();
  return cleaned || 'Góc Thợ Quanh Ta Playlist';
}

interface TrackMeta {
  videoId: string;
  title: string;
  author: string;
}

interface BackgroundMusicPlayerProps {
  settings: BgMusicSettings;
  activeTab: AppTab;
  isAdminView: boolean;
}

export function BackgroundMusicPlayer({
  settings,
  activeTab,
  isAdminView,
}: BackgroundMusicPlayerProps) {
  const isActive = Boolean(settings.enabled && settings.playlistId);

  const defaultSessionVolume = normalizeVolume(settings.defaultVolume, 35);

  const [isReady, setIsReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isShuffled, setIsShuffled] = useState(false);
  const [isLooping, setIsLooping] = useState(true);
  const [volume, setVolume] = useState<number>(defaultSessionVolume);
  const [isMuted, setIsMuted] = useState<boolean>(defaultSessionVolume === 0);
  const [track, setTrack] = useState<TrackMeta>({
    videoId: '',
    title: 'Đang tải danh sách nhạc...',
    author: 'Góc Thợ Quanh Ta',
  });
  const [coverSrc, setCoverSrc] = useState<string>(FALLBACK_COVER_SRC);
  const [copiedNotice, setCopiedNotice] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const playerMountRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const copiedTimerRef = useRef<number | null>(null);
  const isDraggingVolumeRef = useRef(false);
  const userAdjustedVolumeRef = useRef(false);
  const userPausedManuallyRef = useRef(false);
  const autoStartedRef = useRef(false);
  const removeGestureListenersRef = useRef<(() => void) | null>(null);
  const lastNonZeroVolumeRef = useRef<number>(
    defaultSessionVolume > 0 ? defaultSessionVolume : 35
  );
  const consecutiveErrorsRef = useRef<number>(0);
  const isLoopingRef = useRef(isLooping);
  isLoopingRef.current = isLooping;
  const volumeRef = useRef(volume);
  volumeRef.current = volume;
  const isMutedRef = useRef(isMuted);
  isMutedRef.current = isMuted;
  const defaultVolumeRef = useRef(defaultSessionVolume);
  defaultVolumeRef.current = defaultSessionVolume;

  const effectiveVolume = isMuted ? 0 : volume;

  const clearGestureListeners = useCallback(() => {
    if (removeGestureListenersRef.current) {
      removeGestureListenersRef.current();
      removeGestureListenersRef.current = null;
    }
  }, []);

  // Cập nhật defaultVolume từ cấu hình Admin trong phiên hiện tại nếu người dùng chưa tự chỉnh thanh âm lượng
  useEffect(() => {
    if (userAdjustedVolumeRef.current) return;
    setVolume(defaultSessionVolume);
    setIsMuted(defaultSessionVolume === 0);
    if (defaultSessionVolume > 0) {
      lastNonZeroVolumeRef.current = defaultSessionVolume;
    }
    if (playerRef.current && isReady) {
      try {
        playerRef.current.setVolume(defaultSessionVolume);
        if (defaultSessionVolume === 0) {
          playerRef.current.mute();
        } else {
          playerRef.current.unMute();
        }
      } catch {
        // Bỏ qua nếu player chưa sẵn sàng
      }
    }
  }, [defaultSessionVolume, isReady]);

  const syncTrackMetadata = useCallback((player: YTPlayerInstance) => {
    try {
      const data = player.getVideoData?.();
      if (!data) return;
      const nextVideoId = (data.video_id || '').trim();
      const nextTitle = (data.title || '').trim();
      const nextAuthor = cleanYoutubeAuthor(data.author);

      if (nextVideoId || nextTitle) {
        setTrack((prev) => ({
          videoId: nextVideoId || prev.videoId,
          title: nextTitle || prev.title || 'Nhạc nền Góc Thợ Quanh Ta',
          author: nextAuthor || prev.author,
        }));
      }
    } catch {
      // Bỏ qua nếu trình duyệt hạn chế getVideoData trước khi phát
    }
  }, []);

  // Cập nhật ảnh bìa YouTube tự động theo videoId
  useEffect(() => {
    if (track.videoId) {
      setCoverSrc(`https://i.ytimg.com/vi/${track.videoId}/mqdefault.jpg`);
    } else {
      setCoverSrc(FALLBACK_COVER_SRC);
    }
  }, [track.videoId]);

  // Khởi tạo & dọn dẹp YT.Player độc lập theo từng phiên (tự động phát mặc định từ playlist gốc)
  useEffect(() => {
    if (!isActive || !settings.playlistId) {
      clearGestureListeners();
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // Bỏ qua
        }
        playerRef.current = null;
      }
      setIsReady(false);
      setIsPlaying(false);
      setIsExpanded(false);
      return;
    }

    let cancelled = false;
    let autoplayCheckTimer: number | null = null;
    consecutiveErrorsRef.current = 0;
    userPausedManuallyRef.current = false;
    autoStartedRef.current = false;

    const attachFirstGestureAutoplay = (player: YTPlayerInstance) => {
      if (
        removeGestureListenersRef.current ||
        userPausedManuallyRef.current ||
        autoStartedRef.current
      ) {
        return;
      }

      const triggerOnGesture = () => {
        if (
          cancelled ||
          userPausedManuallyRef.current ||
          autoStartedRef.current
        ) {
          clearGestureListeners();
          return;
        }
        try {
          const playingState = window.YT?.PlayerState?.PLAYING ?? 1;
          const state = player.getPlayerState();
          if (state === playingState) {
            autoStartedRef.current = true;
            clearGestureListeners();
            return;
          }
          const currentVol = volumeRef.current;
          if (!isMutedRef.current && currentVol > 0) {
            player.unMute();
            player.setVolume(currentVol);
          } else {
            player.setVolume(0);
            player.mute();
          }
          player.playVideo();
        } catch {
          // Bỏ qua nếu player chưa hoàn tất tương tác
        }
      };

      const events: (keyof WindowEventMap)[] = [
        'pointerdown',
        'click',
        'touchstart',
        'keydown',
      ];
      events.forEach((evt) =>
        window.addEventListener(evt, triggerOnGesture, { capture: true })
      );

      removeGestureListenersRef.current = () => {
        events.forEach((evt) =>
          window.removeEventListener(evt, triggerOnGesture, { capture: true })
        );
      };
    };

    void loadYouTubeIframeAPI()
      .then((YT) => {
        if (cancelled || !playerMountRef.current) return;

        // Dọn dẹp player cũ nếu đổi playlist
        if (playerRef.current) {
          try {
            playerRef.current.destroy();
          } catch {
            // Bỏ qua
          }
          playerRef.current = null;
        }

        // Tạo node mount sạch bên trong container ẩn an toàn
        playerMountRef.current.innerHTML = '';
        const targetNode = document.createElement('div');
        playerMountRef.current.appendChild(targetNode);

        const player = new YT.Player(targetNode, {
          width: 1,
          height: 1,
          playerVars: {
            listType: 'playlist',
            list: settings.playlistId,
            autoplay: 1,
            loop: 1,
            controls: 0,
            playsinline: 1,
            enablejsapi: 1,
            rel: 0,
            origin: window.location.origin,
          },
          events: {
            onReady: (event) => {
              if (cancelled) return;
              const p = event.target;
              playerRef.current = p;
              setIsReady(true);

              try {
                const startVol = userAdjustedVolumeRef.current
                  ? volumeRef.current
                  : defaultVolumeRef.current;
                p.setLoop(true);
                setIsLooping(true);
                if (startVol === 0) {
                  p.setVolume(0);
                  p.mute();
                  setVolume(0);
                  setIsMuted(true);
                } else {
                  p.unMute();
                  p.setVolume(startVol);
                  setVolume(startVol);
                  setIsMuted(false);
                }
                syncTrackMetadata(p);

                // Luôn chủ động phát ngay khi vào trang
                p.playVideo();

                const playingState = window.YT?.PlayerState?.PLAYING ?? 1;
                if (p.getPlayerState?.() === playingState) {
                  autoStartedRef.current = true;
                  setIsPlaying(true);
                  clearGestureListeners();
                } else {
                  // Gắn listener tương tác toàn trang để mở khóa mượt nếu Chrome/Safari chặn autoplay
                  attachFirstGestureAutoplay(p);
                  autoplayCheckTimer = window.setTimeout(() => {
                    if (
                      cancelled ||
                      userPausedManuallyRef.current ||
                      autoStartedRef.current
                    ) {
                      return;
                    }
                    try {
                      if (p.getPlayerState?.() !== playingState) {
                        attachFirstGestureAutoplay(p);
                      }
                    } catch {
                      attachFirstGestureAutoplay(p);
                    }
                  }, 600);
                }
              } catch {
                // Bỏ qua nếu YouTube API chưa hoàn tất
              }
            },
            onStateChange: (event) => {
              if (cancelled) return;
              const state = event.data;
              const PLAYING = window.YT?.PlayerState?.PLAYING ?? 1;
              const PAUSED = window.YT?.PlayerState?.PAUSED ?? 2;
              const BUFFERING = window.YT?.PlayerState?.BUFFERING ?? 3;
              const CUED = window.YT?.PlayerState?.CUED ?? 5;
              const ENDED = window.YT?.PlayerState?.ENDED ?? 0;

              if (state === PLAYING) {
                consecutiveErrorsRef.current = 0;
                autoStartedRef.current = true;
                setIsPlaying(true);
                syncTrackMetadata(event.target);
                clearGestureListeners();
              } else if (state === PAUSED) {
                setIsPlaying(false);
                syncTrackMetadata(event.target);
              } else if (state === BUFFERING || state === CUED) {
                syncTrackMetadata(event.target);
              } else if (state === ENDED) {
                if (isLoopingRef.current) {
                  try {
                    event.target.playVideoAt?.(0);
                    event.target.playVideo();
                  } catch {
                    // Bỏ qua
                  }
                } else {
                  setIsPlaying(false);
                }
              }
            },
            onError: (event) => {
              if (cancelled) return;
              const code = event.data;
              // Mã lỗi YouTube bị chặn nhúng / không tồn tại / tham số lỗi: 100, 101, 150, 2
              if (
                code === 101 ||
                code === 150 ||
                code === 100 ||
                code === 2
              ) {
                consecutiveErrorsRef.current += 1;
                if (consecutiveErrorsRef.current <= MAX_CONSECUTIVE_ERRORS) {
                  try {
                    event.target.nextVideo();
                  } catch {
                    // Bỏ qua
                  }
                } else {
                  setIsPlaying(false);
                }
              }
            },
          },
        });

        playerRef.current = player;
      })
      .catch(() => {
        // Bỏ qua nhẹ nếu trình duyệt chặn script YouTube
      });

    return () => {
      cancelled = true;
      if (autoplayCheckTimer !== null) {
        window.clearTimeout(autoplayCheckTimer);
      }
      clearGestureListeners();
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // Bỏ qua
        }
        playerRef.current = null;
      }
    };
  }, [isActive, settings.playlistId, syncTrackMetadata, clearGestureListeners]);

  // Đóng popup khi chạm/click ra ngoài vùng widget
  useEffect(() => {
    if (!isExpanded) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsExpanded(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsExpanded(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside, { passive: true });
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [isExpanded]);

  // Dọn dẹp timers khi unmount
  useEffect(() => {
    return () => {
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
      if (copiedTimerRef.current) window.clearTimeout(copiedTimerRef.current);
    };
  }, []);

  const clearHoverCloseTimer = useCallback(() => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const handleMouseEnter = useCallback(() => {
    clearHoverCloseTimer();
    setIsExpanded(true);
  }, [clearHoverCloseTimer]);

  const handleMouseLeave = useCallback(() => {
    if (isDraggingVolumeRef.current) return;
    clearHoverCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      if (!isDraggingVolumeRef.current) {
        setIsExpanded(false);
      }
    }, 300);
  }, [clearHoverCloseTimer]);

  const handleTogglePlay = useCallback(() => {
    const p = playerRef.current;
    if (!p) return;
    try {
      if (isPlaying) {
        userPausedManuallyRef.current = true;
        clearGestureListeners();
        p.pauseVideo();
        setIsPlaying(false);
      } else {
        userPausedManuallyRef.current = false;
        clearGestureListeners();
        if (!isMuted && volume > 0) {
          p.unMute();
          p.setVolume(volume);
        }
        p.playVideo();
        setIsPlaying(true);
      }
    } catch {
      // Bỏ qua
    }
  }, [clearGestureListeners, isMuted, isPlaying, volume]);

  const handlePrev = useCallback(() => {
    const p = playerRef.current;
    if (!p) return;
    try {
      userPausedManuallyRef.current = false;
      clearGestureListeners();
      p.previousVideo();
      window.setTimeout(() => syncTrackMetadata(p), 350);
    } catch {
      // Bỏ qua
    }
  }, [clearGestureListeners, syncTrackMetadata]);

  const handleNext = useCallback(() => {
    const p = playerRef.current;
    if (!p) return;
    try {
      userPausedManuallyRef.current = false;
      clearGestureListeners();
      p.nextVideo();
      window.setTimeout(() => syncTrackMetadata(p), 350);
    } catch {
      // Bỏ qua
    }
  }, [clearGestureListeners, syncTrackMetadata]);

  const handleToggleMute = useCallback(() => {
    const p = playerRef.current;
    userAdjustedVolumeRef.current = true;
    if (isMuted || volume === 0) {
      const restored = Math.max(10, lastNonZeroVolumeRef.current || 35);
      setIsMuted(false);
      setVolume(restored);
      if (p) {
        try {
          p.unMute();
          p.setVolume(restored);
        } catch {
          // Bỏ qua
        }
      }
    } else {
      lastNonZeroVolumeRef.current = volume;
      setIsMuted(true);
      if (p) {
        try {
          p.mute();
        } catch {
          // Bỏ qua
        }
      }
    }
  }, [isMuted, volume]);

  const handleVolumeChange = useCallback((nextVal: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(nextVal)));
    userAdjustedVolumeRef.current = true;
    setVolume(clamped);
    if (clamped > 0) {
      lastNonZeroVolumeRef.current = clamped;
      setIsMuted(false);
    } else {
      setIsMuted(true);
    }

    const p = playerRef.current;
    if (p) {
      try {
        p.setVolume(clamped);
        if (clamped === 0) {
          p.mute();
        } else {
          p.unMute();
        }
      } catch {
        // Bỏ qua
      }
    }
  }, []);

  const handleToggleShuffle = useCallback(() => {
    const nextVal = !isShuffled;
    setIsShuffled(nextVal);
    const p = playerRef.current;
    if (p) {
      try {
        p.setShuffle(nextVal);
      } catch {
        // Bỏ qua
      }
    }
  }, [isShuffled]);

  const handleToggleLoop = useCallback(() => {
    const nextVal = !isLooping;
    setIsLooping(nextVal);
    const p = playerRef.current;
    if (p) {
      try {
        p.setLoop(nextVal);
      } catch {
        // Bỏ qua
      }
    }
  }, [isLooping]);

  const youtubeTrackUrl = useMemo(() => {
    if (track.videoId && settings.playlistId) {
      return `https://www.youtube.com/watch?v=${encodeURIComponent(track.videoId)}&list=${encodeURIComponent(settings.playlistId)}`;
    }
    if (settings.playlistId) {
      return `https://www.youtube.com/playlist?list=${encodeURIComponent(settings.playlistId)}`;
    }
    return 'https://www.youtube.com';
  }, [settings.playlistId, track.videoId]);

  const handleShareTrack = useCallback(() => {
    const url = youtubeTrackUrl;
    const triggerCopied = () => {
      setCopiedNotice(true);
      if (copiedTimerRef.current) {
        window.clearTimeout(copiedTimerRef.current);
      }
      copiedTimerRef.current = window.setTimeout(() => {
        setCopiedNotice(false);
      }, 1500);
    };

    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(url)
        .then(triggerCopied)
        .catch(() => {
          try {
            const ta = document.createElement('textarea');
            ta.value = url;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
            triggerCopied();
          } catch {
            // Bỏ qua
          }
        });
    } else {
      try {
        const ta = document.createElement('textarea');
        ta.value = url;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        triggerCopied();
      } catch {
        // Bỏ qua
      }
    }
  }, [youtubeTrackUrl]);

  // Smart Offset né cụm nút bản đồ (/ban-do), thanh CTA (/tho/:id) và MobileBottomNav
  const positionClass = useMemo(() => {
    if (isAdminView) {
      return 'fixed bottom-5 right-5 z-[1100]';
    }
    if (activeTab === 'explore') {
      return 'fixed bottom-24 right-4 md:bottom-44 md:right-4 z-[1100]';
    }
    if (activeTab === 'artisan') {
      return 'fixed bottom-24 right-4 lg:bottom-5 lg:right-5 z-[1100]';
    }
    return 'fixed bottom-20 right-4 lg:bottom-5 lg:right-5 z-[1100]';
  }, [activeTab, isAdminView]);

  if (!isActive) {
    return null;
  }

  const VolumeIcon =
    effectiveVolume === 0
      ? VolumeX
      : effectiveVolume < 50
        ? Volume1
        : Volume2;

  const isActivelySpinning = isPlaying && effectiveVolume > 0;

  return (
    <>
      {/* Trình phát YouTube IFrame ẩn đúng chuẩn trình duyệt (TUYỆT ĐỐI KHÔNG dùng display: none) */}
      <div
        aria-hidden="true"
        className="fixed bottom-0 left-0 w-[1px] h-[1px] opacity-[0.001] pointer-events-none overflow-hidden"
      >
        <div ref={playerMountRef} />
      </div>

      {/* Nút nổi & Popup Mini Player xuyên suốt toàn website */}
      <div
        ref={containerRef}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className={`${positionClass} flex flex-col items-end gap-2.5 select-none`}
      >
        {/* Thẻ Popup mở rộng theo bố cục tối giản nền tối chuẩn ảnh mẫu */}
        <div
          role="region"
          aria-label="Trình phát nhạc nền Góc Thợ Quanh Ta"
          aria-hidden={!isExpanded}
          className={`w-[310px] sm:w-[348px] bg-[#222624]/95 backdrop-blur-xl text-white rounded-2xl shadow-2xl border border-white/10 p-4 origin-bottom-right transition-all duration-200 ${
            isExpanded
              ? 'opacity-100 scale-100 translate-y-0 pointer-events-auto'
              : 'opacity-0 scale-95 translate-y-2 pointer-events-none absolute bottom-14 right-0'
          }`}
        >
          {/* Hàng 1: Cụm 8 chấm lưới nhỏ ở giữa & nút X góc phải */}
          <div className="relative flex items-center justify-center h-5 mb-2">
            <div
              aria-hidden="true"
              className="grid grid-cols-4 gap-[3.5px] text-white/35"
            >
              {Array.from({ length: 8 }).map((_, idx) => (
                <span
                  key={idx}
                  className="w-[3px] h-[3px] rounded-full bg-current"
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() => setIsExpanded(false)}
              aria-label="Đóng trình phát nhạc"
              className="absolute right-0 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center text-white/65 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Hàng 2: Ảnh bìa + Tên bài hát / Nghệ sĩ + Nút tròn dấu (+) mở trên YouTube */}
          <div className="flex items-center gap-3">
            <img
              src={coverSrc}
              alt={track.title}
              onError={() => setCoverSrc(FALLBACK_COVER_SRC)}
              className="w-12 h-12 rounded-lg object-cover shrink-0 bg-white/10"
            />

            <div className="min-w-0 flex-1">
              <p
                title={track.title}
                className="font-semibold text-[15px] leading-snug text-white truncate"
              >
                {track.title}
              </p>
              <p
                title={track.author}
                className="text-xs text-white/60 truncate mt-0.5"
              >
                {track.author}
              </p>
            </div>

            <a
              href={youtubeTrackUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Mở trên YouTube"
              aria-label="Mở trên YouTube"
              className="w-8 h-8 rounded-full border-[1.75px] border-white/80 hover:border-white text-white/90 hover:text-white flex items-center justify-center shrink-0 transition-transform hover:scale-105"
            >
              <Plus className="w-4 h-4" strokeWidth={2.3} />
            </a>
          </div>

          {/* Hàng 3: 7 nút điều khiển trung tâm */}
          <div className="mt-4 flex items-center justify-between px-1">
            {/* 1. Loa (Mute/Unmute) */}
            <button
              type="button"
              onClick={handleToggleMute}
              title={effectiveVolume === 0 ? 'Bật tiếng' : 'Tắt tiếng'}
              aria-label={effectiveVolume === 0 ? 'Bật tiếng' : 'Tắt tiếng'}
              className="w-8 h-8 rounded-full flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <VolumeIcon className="w-[18px] h-[18px]" />
            </button>

            {/* 2. Shuffle */}
            <button
              type="button"
              onClick={handleToggleShuffle}
              title={isShuffled ? 'Tắt phát ngẫu nhiên' : 'Phát ngẫu nhiên'}
              aria-label={
                isShuffled ? 'Tắt phát ngẫu nhiên' : 'Phát ngẫu nhiên'
              }
              aria-pressed={isShuffled}
              className={`relative w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer hover:bg-white/10 ${
                isShuffled ? 'text-[#4ADE80]' : 'text-white/75 hover:text-white'
              }`}
            >
              <Shuffle className="w-[18px] h-[18px]" />
              {isShuffled && (
                <span className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-[#4ADE80]" />
              )}
            </button>

            {/* 3. Bài trước */}
            <button
              type="button"
              onClick={handlePrev}
              title="Bài trước"
              aria-label="Bài trước"
              className="w-8 h-8 rounded-full flex items-center justify-center text-white/90 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <SkipBack className="w-[19px] h-[19px] fill-current" />
            </button>

            {/* 4. Phát / Tạm dừng (Tâm điểm nút tròn trắng) */}
            <button
              type="button"
              onClick={handleTogglePlay}
              disabled={!isReady}
              title={isPlaying ? 'Tạm dừng' : 'Phát nhạc'}
              aria-label={isPlaying ? 'Tạm dừng' : 'Phát nhạc'}
              className="w-11 h-11 rounded-full bg-white text-[#1E2220] hover:scale-105 active:scale-95 disabled:opacity-60 flex items-center justify-center shadow-md transition-transform cursor-pointer"
            >
              {isPlaying ? (
                <Pause className="w-5 h-5 fill-current" />
              ) : (
                <Play className="w-5 h-5 fill-current ml-0.5" />
              )}
            </button>

            {/* 5. Bài tiếp theo */}
            <button
              type="button"
              onClick={handleNext}
              title="Bài tiếp theo"
              aria-label="Bài tiếp theo"
              className="w-8 h-8 rounded-full flex items-center justify-center text-white/90 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <SkipForward className="w-[19px] h-[19px] fill-current" />
            </button>

            {/* 6. Lặp lại (Repeat) */}
            <button
              type="button"
              onClick={handleToggleLoop}
              title={isLooping ? 'Đang bật lặp danh sách' : 'Bật lặp danh sách'}
              aria-label={
                isLooping ? 'Tắt lặp danh sách' : 'Bật lặp danh sách'
              }
              aria-pressed={isLooping}
              className={`relative w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer hover:bg-white/10 ${
                isLooping ? 'text-[#4ADE80]' : 'text-white/75 hover:text-white'
              }`}
            >
              <Repeat className="w-[18px] h-[18px]" />
              {isLooping && (
                <span className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-[#4ADE80]" />
              )}
            </button>

            {/* 7. Chia sẻ (Copy link) */}
            <button
              type="button"
              onClick={handleShareTrack}
              title={copiedNotice ? 'Đã chép link' : 'Sao chép liên kết bài hát'}
              aria-label="Sao chép liên kết bài hát"
              className={`relative w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer hover:bg-white/10 ${
                copiedNotice
                  ? 'text-[#4ADE80]'
                  : 'text-white/80 hover:text-white'
              }`}
            >
              {copiedNotice ? (
                <Check className="w-[18px] h-[18px]" />
              ) : (
                <Share className="w-[18px] h-[18px]" />
              )}
              {copiedNotice && (
                <span className="absolute -top-7 right-0 px-2 py-0.5 rounded-md bg-[#161918] border border-white/15 text-[10px] font-semibold text-[#4ADE80] whitespace-nowrap shadow-md">
                  Đã chép link
                </span>
              )}
            </button>
          </div>

          {/* Hàng 4: Thanh trượt chỉnh âm lượng 0% - 100% */}
          <div className="mt-3.5 pt-3 border-t border-white/10 flex items-center gap-3">
            <button
              type="button"
              onClick={handleToggleMute}
              title={effectiveVolume === 0 ? 'Bật tiếng' : 'Tắt tiếng'}
              aria-label="Bật hoặc tắt tiếng"
              className="text-white/75 hover:text-white transition-colors shrink-0 cursor-pointer"
            >
              <VolumeIcon className="w-4 h-4" />
            </button>

            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={effectiveVolume}
              aria-label="Âm lượng nhạc nền"
              onPointerDown={() => {
                isDraggingVolumeRef.current = true;
                clearHoverCloseTimer();
              }}
              onPointerUp={() => {
                isDraggingVolumeRef.current = false;
              }}
              onPointerCancel={() => {
                isDraggingVolumeRef.current = false;
              }}
              onChange={(e) => handleVolumeChange(Number(e.target.value))}
              className="flex-1 h-1.5 rounded-full appearance-none cursor-pointer accent-[#E86F2C] focus:outline-none"
              style={{
                background: `linear-gradient(to right, #E86F2C ${effectiveVolume}%, rgba(255,255,255,0.2) ${effectiveVolume}%)`,
              }}
            />

            <span className="font-mono text-[11px] text-white/75 w-9 text-right tabular-nums shrink-0">
              {effectiveVolume}%
            </span>
          </div>
        </div>

        {/* Nút nổi thu gọn (Collapsed Floating Button) */}
        <button
          type="button"
          onClick={() => setIsExpanded((prev) => !prev)}
          aria-expanded={isExpanded}
          aria-label={
            isPlaying
              ? `Nhạc nền đang phát: ${track.title}`
              : 'Mở trình phát nhạc nền'
          }
          title={isPlaying ? `${track.title} · ${track.author}` : 'Nhạc nền'}
          className="w-12 h-12 rounded-full bg-[#222624]/95 text-white border border-white/15 shadow-xl flex items-center justify-center cursor-pointer transition-transform hover:scale-105 active:scale-95 relative"
        >
          {isActivelySpinning ? (
            <>
              <img
                src={coverSrc}
                alt=""
                onError={() => setCoverSrc(FALLBACK_COVER_SRC)}
                className="w-9 h-9 rounded-full object-cover animate-[spin_10s_linear_infinite]"
              />
              <span
                aria-hidden="true"
                className="absolute top-0.5 right-0.5 w-2.5 h-2.5 rounded-full bg-[#4ADE80] ring-2 ring-[#222624]"
              />
            </>
          ) : effectiveVolume === 0 ? (
            <VolumeX className="w-5 h-5 text-white/75" />
          ) : (
            <Music2 className="w-5 h-5 text-white/90" />
          )}
        </button>
      </div>
    </>
  );
}
