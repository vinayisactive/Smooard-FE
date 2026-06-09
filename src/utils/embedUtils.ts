/**
 * Detects if a URL is embeddable and returns the embed URL + platform metadata.
 * Supports: YouTube, Vimeo, Spotify, SoundCloud, Loom, Figma, CodePen, Twitter/X
 */

export interface EmbedInfo {
  embedUrl: string;
  platform: string;
  aspectRatio?: string; // e.g. "16/9"
  type: 'video' | 'audio' | 'rich';
}

export function getEmbedInfo(url: string): EmbedInfo | null {
  try {
    const parsed = new URL(url);
    const hostname = parsed.hostname.toLowerCase();

    // YouTube
    if (hostname.includes('youtube.com') || hostname.includes('youtu.be')) {
      let videoId = '';
      if (hostname.includes('youtu.be')) {
        videoId = parsed.pathname.slice(1).split('?')[0];
      } else {
        videoId = parsed.searchParams.get('v') || '';
      }
      if (videoId) {
        return {
          embedUrl: `https://www.youtube.com/embed/${videoId}`,
          platform: 'YouTube',
          aspectRatio: '16/9',
          type: 'video',
        };
      }
    }

    // Vimeo
    if (hostname.includes('vimeo.com')) {
      const vimeoId = parsed.pathname.split('/').filter(Boolean).pop();
      if (vimeoId && /^\d+$/.test(vimeoId)) {
        return {
          embedUrl: `https://player.vimeo.com/video/${vimeoId}`,
          platform: 'Vimeo',
          aspectRatio: '16/9',
          type: 'video',
        };
      }
    }

    // Spotify (track, album, playlist, episode)
    if (hostname.includes('open.spotify.com')) {
      const spotifyPath = parsed.pathname; // e.g. /track/abc123
      return {
        embedUrl: `https://open.spotify.com/embed${spotifyPath}`,
        platform: 'Spotify',
        aspectRatio: spotifyPath.includes('/track/') ? '400/152' : '400/352',
        type: 'audio',
      };
    }

    // Loom
    if (hostname.includes('loom.com') && parsed.pathname.includes('/share/')) {
      const loomId = parsed.pathname.split('/share/')[1]?.split('?')[0];
      if (loomId) {
        return {
          embedUrl: `https://www.loom.com/embed/${loomId}`,
          platform: 'Loom',
          aspectRatio: '16/9',
          type: 'video',
        };
      }
    }

    // Figma
    if (hostname.includes('figma.com') && (parsed.pathname.includes('/file/') || parsed.pathname.includes('/proto/'))) {
      return {
        embedUrl: `https://www.figma.com/embed?embed_host=smooard&url=${encodeURIComponent(url)}`,
        platform: 'Figma',
        aspectRatio: '16/10',
        type: 'rich',
      };
    }

    // CodePen
    if (hostname.includes('codepen.io') && parsed.pathname.includes('/pen/')) {
      const parts = parsed.pathname.split('/');
      const user = parts[1];
      const penId = parts[parts.indexOf('pen') + 1];
      if (user && penId) {
        return {
          embedUrl: `https://codepen.io/${user}/embed/${penId}?default-tab=result`,
          platform: 'CodePen',
          aspectRatio: '16/9',
          type: 'rich',
        };
      }
    }

    // SoundCloud
    if (hostname.includes('soundcloud.com')) {
      return {
        embedUrl: `https://w.soundcloud.com/player/?url=${encodeURIComponent(url)}&auto_play=false&visual=true`,
        platform: 'SoundCloud',
        aspectRatio: '16/9',
        type: 'audio',
      };
    }

    // Google Maps
    if (hostname.includes('google.com') && parsed.pathname.includes('/maps/')) {
      return {
        embedUrl: `https://maps.google.com/maps?output=embed&q=${encodeURIComponent(url)}`,
        platform: 'Google Maps',
        aspectRatio: '16/9',
        type: 'rich',
      };
    }

    return null;
  } catch {
    return null;
  }
}

/** Returns a list of paste options for a given URL */
export type PasteOption = {
  label: string;
  icon: string; // emoji or keyword
  action: 'embed' | 'bookmark' | 'url' | 'image';
};

export function getPasteOptions(url: string): PasteOption[] {
  const embed = getEmbedInfo(url);
  const options: PasteOption[] = [];

  if (embed) {
    const verb = embed.type === 'video' ? 'Embed video' :
                 embed.type === 'audio' ? 'Embed audio' : 'Embed';
    options.push({ label: verb, icon: '▶', action: 'embed' });
  }

  options.push({ label: 'Embed image', icon: '🖼️', action: 'image' });
  options.push({ label: 'Bookmark', icon: '🔖', action: 'bookmark' });
  options.push({ label: 'Paste as URL', icon: '🔗', action: 'url' });

  return options;
}
