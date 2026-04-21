import { useState, useEffect, ReactNode } from 'react';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { FloatingSupportButton } from './FloatingSupportButton';
import { GameIconStrip } from './GameIconStrip';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [showVideo, setShowVideo] = useState(false);
  const [videoReady, setVideoReady] = useState(false);

  // Defer video mounting until after first paint, skip on mobile / reduced motion
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const isMobile = window.matchMedia('(max-width: 767px)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (isMobile || reducedMotion) return;

    const schedule = (cb: () => void) => {
      const ric = (window as unknown as { requestIdleCallback?: (cb: () => void) => number })
        .requestIdleCallback;
      if (ric) ric(cb);
      else setTimeout(cb, 200);
    };
    schedule(() => setShowVideo(true));
  }, []);

  return (
    <div className="relative flex h-screen overflow-hidden bg-background">
      {/* Video background — lazy mounted, fades in when ready */}
      {showVideo && (
        <video
          autoPlay
          loop
          muted
          playsInline
          preload="none"
          poster="/bg-poster.jpg"
          disablePictureInPicture
          // @ts-expect-error fetchpriority is a valid HTML attribute not yet in React types
          fetchpriority="low"
          onCanPlay={() => setVideoReady(true)}
          className={`fixed inset-0 w-full h-full object-cover z-0 transition-opacity duration-700 ${
            videoReady ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <source src="/bg-video.webm" type="video/webm" />
          <source src="/bg-video.mp4" type="video/mp4" />
        </video>
      )}
      <div className="fixed inset-0 bg-background/85 z-0" />

      {/* Mobile overlay */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 bg-background/80 backdrop-blur-sm z-40 md:hidden"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      {/* Game icon strip — hidden on mobile */}
      <div className="hidden md:flex flex-shrink-0 relative z-10">
        <GameIconStrip />
      </div>

      {/* Sidebar — hidden on mobile unless open */}
      <div
        onMouseEnter={() => setSidebarCollapsed(false)}
        onMouseLeave={() => setSidebarCollapsed(true)}
        className={`
          fixed md:relative z-50 md:z-auto h-full
          transition-all duration-300
          ${mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        `}
      >
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed(c => !c)}
        />
      </div>

      {/* Main content area */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0 relative z-10">
        <TopBar onMenuToggle={() => setMobileSidebarOpen(o => !o)} />
        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
      <FloatingSupportButton />
    </div>
  );
}
