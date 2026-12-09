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
  return (
    <footer className="bg-gray-950 text-white border-t border-gray-900">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-3 lg:px-8">
        {/* Columna 1: Marca & Lema */}
        <div>
          <Link href="/" className="inline-block text-3xl font-black italic tracking-tighter text-red-500 hover:scale-105 transition-transform">
            VELOCI<span className="text-yellow-400">CAT</span>
          </Link>
          <p className="mt-4 max-w-sm text-sm text-gray-400 leading-relaxed font-medium">
            {profile?.tagline || "Escuderia de ral·li i vehicles de competició. Competició, preparació i passió pel crono."}
          </p>
          <div className="mt-6 flex flex-wrap gap-2 text-xs font-bold uppercase text-gray-500">
            <span className="rounded bg-gray-900 px-2.5 py-1">FIA Regulations</span>
            <span className="rounded bg-gray-900 px-2.5 py-1">Catalunya</span>
            <span className="rounded bg-gray-900 px-2.5 py-1">Racing Team</span>
          </div>
        </div>

        {/* Columna 2: Navegació Completa */}
        <div>
          <h3 className="font-black uppercase tracking-wider text-yellow-400 text-sm">Explora</h3>
          <div className="mt-4 grid grid-cols-2 gap-2 text-sm text-gray-300 font-medium">
            <Link href="/escuderia" className="hover:text-yellow-400 transition">L&apos;escuderia</Link>
            <Link href="/uneix-te" className="font-bold text-yellow-400 hover:text-yellow-300 transition">Corre amb nosaltres</Link>
            <Link href="/flota" className="hover:text-yellow-400 transition">La Flota</Link>
            <Link href="/rallys" className="hover:text-yellow-400 transition">Calendari</Link>
            <Link href="/live" className="inline-flex items-center gap-1.5 text-red-400 hover:text-red-300 transition font-bold">
              <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
              Rally LIVE
            </Link>
            <Link href="/resultats" className="hover:text-yellow-400 transition">Resultats</Link>
            <Link href="/noticies" className="hover:text-yellow-400 transition">Actualitat</Link>
            <Link href="/galeria" className="hover:text-yellow-400 transition">Galeria</Link>
            <Link href="/pilots" className="hover:text-yellow-400 transition">Pilots</Link>
            <Link href="/patrocinadors" className="hover:text-yellow-400 transition">Patrocinadors</Link>
            <Link href="/contacte" className="hover:text-yellow-400 transition">Contacte</Link>
          </div>
        </div>

        {/* Columna 3: Contacte & Xarxes */}
        <div>
          <h3 className="font-black uppercase tracking-wider text-yellow-400 text-sm">Contacte & Seu</h3>
          <div className="mt-4 space-y-2 text-sm text-gray-300 font-medium">
            {profile?.location && (
              <p className="flex items-center gap-2">
                <span>📍</span> {profile.location}
              </p>
            )}
            {profile?.email && (
              <p className="flex items-center gap-2">
                <span>✉️</span>{" "}
                <a href={`mailto:${profile.email}`} className="hover:text-yellow-400 transition">
                  {profile.email}
                </a>
              </p>
            )}
            {profile?.phone && (
              <p className="flex items-center gap-2">
                <span>📞</span>{" "}
                <a href={`tel:${profile.phone}`} className="hover:text-yellow-400 transition font-mono">
                  {profile.phone}
                </a>
              </p>
            )}

            <div className="flex flex-wrap gap-3 pt-3 text-xs font-black uppercase text-gray-400">
              {profile?.instagram_url && (
                <a href={profile.instagram_url} target="_blank" rel="noreferrer" className="hover:text-yellow-400 transition">
                  Instagram ↗
                </a>
              )}
              {profile?.youtube_url && (
                <a href={profile.youtube_url} target="_blank" rel="noreferrer" className="hover:text-yellow-400 transition">
                  YouTube ↗
                </a>
              )}
              {profile?.facebook_url && (
                <a href={profile.facebook_url} target="_blank" rel="noreferrer" className="hover:text-yellow-400 transition">
                  Facebook ↗
                </a>
              )}
              {profile?.tiktok_url && (
                <a href={profile.tiktok_url} target="_blank" rel="noreferrer" className="hover:text-yellow-400 transition">
                  TikTok ↗
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 px-4 py-5 text-xs text-gray-500 font-medium">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 sm:flex-row sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} VelociCAT Racing Team. Tots els drets reservats.</p>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/privacitat" className="hover:text-yellow-400 transition">
              Política de privacitat
            </Link>
            <Link href="/avis-legal" className="hover:text-yellow-400 transition">
              Avís legal
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
