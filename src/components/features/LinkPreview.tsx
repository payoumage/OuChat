import { useState, useEffect } from 'react';
import { ExternalLink, Link2 } from 'lucide-react';
import { extractUrls } from '@/lib/url-utils';

interface LinkPreviewProps {
    url: string;
}

const getDomain = (url: string): string => {
    try {
        return new URL(url).hostname.replace('www.', '');
    } catch {
        return url;
    }
};

const getFavicon = (url: string): string => {
    try {
        const domain = new URL(url).hostname;
        return `https://www.google.com/s2/favicons?domain=${domain}&sz=64`;
    } catch {
        return '';
    }
};

const LinkPreview = ({ url }: LinkPreviewProps) => {
    const [meta, setMeta] = useState<{ title?: string; description?: string; image?: string }>({});
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;
        // Try to fetch OpenGraph metadata via a simple no-cors HEAD/fetch
        // For production, replace with Supabase Edge Function or backend proxy
        const fetchMeta = async () => {
            try {
                // Use a simple public CORS proxy or skip if unavailable
                const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`;
                const res = await fetch(proxyUrl, { signal: AbortSignal.timeout(5000) });
                const html = await res.text();
                if (cancelled) return;

                const doc = new DOMParser().parseFromString(html, 'text/html');
                const getMeta = (prop: string) =>
                    doc.querySelector(`meta[property="og:${prop}"]`)?.getAttribute('content') ||
                    doc.querySelector(`meta[name="${prop}"]`)?.getAttribute('content');

                setMeta({
                    title: getMeta('title') || doc.title || getDomain(url),
                    description: getMeta('description') || '',
                    image: getMeta('image') || '',
                });
            } catch {
                setMeta({ title: getDomain(url) });
            } finally {
                setLoading(false);
            }
        };
        fetchMeta();
        return () => { cancelled = true; };
    }, [url]);

    const domain = getDomain(url);
    const favicon = getFavicon(url);

    return (
        <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="block mt-2 rounded-2xl border border-border/40 bg-black/5 hover:bg-black/10 transition-colors overflow-hidden max-w-xs"
            onClick={(e) => e.stopPropagation()}
        >
            {meta.image && !loading && (
                <div className="w-full h-28 bg-secondary overflow-hidden">
                    <img src={meta.image} alt="" className="w-full h-full object-cover" loading="lazy" referrerPolicy="no-referrer" />
                </div>
            )}
            <div className="p-3 flex items-start gap-2.5">
                {favicon ? (
                    <img src={favicon} alt="" className="w-5 h-5 rounded-sm mt-0.5 flex-shrink-0" loading="lazy" />
                ) : (
                    <Link2 size={16} className="text-muted-foreground mt-0.5 flex-shrink-0" />
                )}
                <div className="min-w-0">
                    <p className="text-xs font-semibold text-foreground truncate">{meta.title || domain}</p>
                    {meta.description && (
                        <p className="text-[10px] text-muted-foreground line-clamp-2 mt-0.5">{meta.description}</p>
                    )}
                    <div className="flex items-center gap-1 mt-1">
                        <ExternalLink size={8} className="text-muted-foreground" />
                        <span className="text-[9px] text-muted-foreground truncate">{domain}</span>
                    </div>
                </div>
            </div>
        </a>
    );
};

export default LinkPreview;

