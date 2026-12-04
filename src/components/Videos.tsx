import React from 'react';
import { Video } from 'lucide-react';
import { VideoItem } from '../types';
import { getSafeHref, isSafeMediaUrl } from '../utils/safeUrl';

interface VideosProps {
  videos: VideoItem[];
}

function isDirectVideoFile(url: string): boolean {
  const lower = url.toLowerCase();
  return (
    lower.startsWith('/uploads/') ||
    lower.endsWith('.mp4') ||
    lower.endsWith('.webm') ||
    lower.endsWith('.mov') ||
    lower.endsWith('.ogg') ||
    lower.includes('.mp4?') ||
    lower.includes('.webm?')
  );
}

function getEmbedUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    if (parsed.hostname.includes('youtube.com') && parsed.pathname === '/watch') {
      const v = parsed.searchParams.get('v');
      if (v) return `https://www.youtube.com/embed/${encodeURIComponent(v)}`;
    }
    if (parsed.hostname === 'youtu.be') {
      const id = parsed.pathname.slice(1).split('/')[0];
      if (id) return `https://www.youtube.com/embed/${encodeURIComponent(id)}`;
    }
    if (parsed.hostname.includes('vimeo.com') && !parsed.hostname.includes('player.vimeo.com')) {
      const id = parsed.pathname.slice(1).split('/')[0];
      if (id) return `https://player.vimeo.com/video/${encodeURIComponent(id)}`;
    }
    return getSafeHref(url);
  } catch {
    return null;
  }
}

export const Videos: React.FC<VideosProps> = ({ videos }) => {
  if (!videos || videos.length === 0) return null;

  return (
    <section id="videos" className="py-24 bg-slate-950 text-slate-100 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto space-y-4 mb-16">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold uppercase tracking-wider">
            <Video className="w-3.5 h-3.5" />
            <span>Video Presentations</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight">
            Featured Videos & Showcases
          </h2>
          <p className="text-slate-400 text-base sm:text-lg">
            Watch walkthroughs, announcements, and digital growth presentations.
          </p>
        </div>

        <div className={`grid gap-8 ${videos.length === 1 ? 'max-w-3xl mx-auto' : 'md:grid-cols-2'}`}>
          {videos.map((video) => (
            <div
              key={video.id}
              className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-xl flex flex-col"
            >
              <div className="aspect-video w-full bg-black overflow-hidden">
                {isDirectVideoFile(video.videoUrl) && isSafeMediaUrl(video.videoUrl) ? (
                  <video
                    src={video.videoUrl}
                    poster={isSafeMediaUrl(video.thumbnailUrl) ? video.thumbnailUrl : undefined}
                    controls
                    className="w-full h-full object-contain"
                  />
                ) : getEmbedUrl(video.videoUrl) ? (
                  <iframe
                    src={getEmbedUrl(video.videoUrl)!}
                    title={video.title}
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  ></iframe>
                ) : null}
              </div>

              <div className="p-6 space-y-2">
                <h3 className="text-xl font-bold text-white">{video.title}</h3>
                {video.description && (
                  <p className="text-slate-400 text-sm leading-relaxed">{video.description}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
