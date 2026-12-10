import Link from "next/link";

interface ProfileData {
  tagline?: string | null;
  location?: string | null;
  email?: string | null;
  phone?: string | null;
  instagram_url?: string | null;
  youtube_url?: string | null;
  facebook_url?: string | null;
  tiktok_url?: string | null;
}

export default function SiteFooter({ profile }: { profile?: ProfileData | null }) {
  const instagramUrl = profile?.instagram_url || "https://www.instagram.com/veloci.cat/";

  return (
    <footer className="border-t-4 border-yellow-400 bg-gray-950 text-white">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-6 text-xs sm:px-6 md:flex-row lg:px-8">
        {/* Esquerra: copyright i enllaços legals */}
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-gray-300 md:justify-start">
          <span className="font-bold text-white">
            © {new Date().getFullYear()} VelociCat Junior Team
          </span>
          <span className="text-gray-600" aria-hidden="true">|</span>
          <Link href="/avis-legal" className="hover:text-yellow-400 transition">
            Avís legal
          </Link>
          <span className="text-gray-600" aria-hidden="true">|</span>
          <Link href="/privacitat" className="hover:text-yellow-400 transition">
            Política de protecció de dades
          </Link>
          <span className="text-gray-600" aria-hidden="true">|</span>
          <Link href="/cookies" className="hover:text-yellow-400 transition">
            Política de cookies
          </Link>
        </div>

        {/* Dreta: xarxes socials */}
        <div className="flex flex-wrap items-center gap-4 border-t border-white/10 pt-3 md:border-t-0 md:border-l md:pl-5 md:pt-0">
          <a
            href={instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 font-black uppercase tracking-wider text-white transition hover:text-yellow-400"
          >
            <span className="text-gray-400 font-bold">Segueix-nos a</span>
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
              <rect x="2.5" y="2.5" width="19" height="19" rx="5" />
              <circle cx="12" cy="12" r="4.2" />
              <circle cx="17.5" cy="6.5" r="1.1" fill="currentColor" stroke="none" />
            </svg>
            <span>Instagram</span>
          </a>
          {profile?.youtube_url && (
            <a
              href={profile.youtube_url}
              target="_blank"
              rel="noopener noreferrer"
              className="font-black uppercase tracking-wider text-gray-300 transition hover:text-yellow-400"
            >
              YouTube
            </a>
          )}
          {profile?.facebook_url && (
            <a
              href={profile.facebook_url}
              target="_blank"
              rel="noopener noreferrer"
              className="font-black uppercase tracking-wider text-gray-300 transition hover:text-yellow-400"
            >
              Facebook
            </a>
          )}
          {profile?.tiktok_url && (
            <a
              href={profile.tiktok_url}
              target="_blank"
              rel="noopener noreferrer"
              className="font-black uppercase tracking-wider text-gray-300 transition hover:text-yellow-400"
            >
              TikTok
            </a>
          )}
        </div>
      </div>
    </footer>
  );
}
