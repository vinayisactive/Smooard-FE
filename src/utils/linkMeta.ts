export interface LinkMetaData {
  title?: string;
  description?: string;
  image?: { url: string };
  logo?: { url: string };
  publisher?: string;
}

export async function fetchLinkMeta(url: string): Promise<LinkMetaData> {
  const parsed = new URL(url);
  const hostname = parsed.hostname.toLowerCase();
  
  // 1. Fallback heuristic for common platforms (zero API calls needed!)
  if (hostname.includes('youtube.com') || hostname.includes('youtu.be')) {
    let videoId = '';
    if (hostname.includes('youtu.be')) {
      videoId = parsed.pathname.slice(1).split('?')[0];
    } else {
      videoId = parsed.searchParams.get('v') || '';
    }
    
    if (videoId) {
      return {
        title: 'YouTube Video',
        description: '',
        publisher: 'YouTube',
        logo: { url: 'https://www.google.com/s2/favicons?domain=youtube.com&sz=128' },
        image: { url: `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg` }
      };
    }
  }
  
  if (hostname.includes('github.com')) {
    const parts = parsed.pathname.split('/').filter(Boolean);
    const repo = parts.length >= 2 ? `${parts[0]}/${parts[1]}` : 'GitHub';
    return {
      title: repo,
      description: '',
      publisher: 'GitHub',
      logo: { url: 'https://github.githubassets.com/favicons/favicon.svg' },
    };
  }

  if (hostname.includes('twitter.com') || hostname.includes('x.com')) {
    return {
      title: 'X (formerly Twitter)',
      description: '',
      publisher: 'X',
      logo: { url: 'https://abs.twimg.com/favicons/twitter.3.ico' }
    };
  }

  // 2. Fallback to API for other links (Microlink)
  try {
    const res = await fetch(`https://api.microlink.io?url=${encodeURIComponent(url)}`);
    if (res.ok) {
      const json = await res.json();
      if (json.status === 'success') {
        return json.data;
      }
    }
  } catch (err) {
    console.error("Microlink fetch error:", err);
  }

  // 3. Absolute Fallback: return minimal data based on URL
  return {
    title: hostname,
    publisher: hostname,
  };
}
