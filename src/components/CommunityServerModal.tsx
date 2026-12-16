import React, {useMemo, useState} from 'react';
import type {User} from 'firebase/auth';
import {
  Award,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Globe,
  Loader2,
  LogIn,
  PenTool,
  PlusCircle,
  Search,
  Send,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type {
  CommunityPost,
  InternetWorkCandidate,
  MediaCategory,
  WorkProfile,
} from '../types/review';
import {
  aggregateCommunityWorks,
  getCategoryEmoji,
  MEDIA_CATEGORIES,
} from '../utils/reviewEngine';

interface CommunityServerModalProps {
  isOpen: boolean;
  user: User | null;
  posts: CommunityPost[];
  workProfiles: WorkProfile[];
  publishing: boolean;
  canPublishActiveTab: boolean;
  activeTabTitle: string;
  onClose: () => void;
  onPublishActiveTab: () => void;
  onDeletePost: (postId: string) => void;
  onSignInGoogle: () => void;
  onSelectWorkForReview: (work: {
    title: string;
    category: MediaCategory;
    platform?: string;
    genre?: string;
  }) => void;
  onCreateWorkProfile: (candidate: InternetWorkCandidate) => Promise<void>;
}

export const CommunityServerModal: React.FC<CommunityServerModalProps> = ({
  isOpen,
  user,
  posts,
  workProfiles,
  publishing,
  canPublishActiveTab,
  activeTabTitle,
  onClose,
  onPublishActiveTab,
  onDeletePost,
  onSignInGoogle,
  onSelectWorkForReview,
  onCreateWorkProfile,
}) => {
  const [viewMode, setViewMode] = useState<'ranking' | 'feed'>('ranking');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | MediaCategory>(
    'ALL',
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedWorkKey, setExpandedWorkKey] = useState<string | null>(null);

  const [internetLoading, setInternetLoading] = useState(false);
  const [internetError, setInternetError] = useState<string | null>(null);
  const [internetResults, setInternetResults] = useState<
    InternetWorkCandidate[] | null
  >(null);
  const [creatingProfileIdx, setCreatingProfileIdx] = useState<number | null>(
    null,
  );

  const allAggregatedWorks = useMemo(
    () => aggregateCommunityWorks(posts, workProfiles),
    [posts, workProfiles],
  );

  const filteredAggregatedWorks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allAggregatedWorks.filter((work) => {
      if (categoryFilter !== 'ALL' && work.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      const postNames = work.posts.map((p) => p.authorName).join(' ');
      const hay =
        `${work.title} ${work.category} ${work.profile?.platform || ''} ${work.profile?.genre || ''} ${work.profile?.summary || ''} ${postNames}`.toLowerCase();
      return hay.includes(q);
    });
  }, [allAggregatedWorks, categoryFilter, searchQuery]);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter((p) => {
      if (categoryFilter !== 'ALL' && p.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      const hay =
        `${p.title} ${p.category} ${p.authorName} ${p.platform} ${p.genre}`.toLowerCase();
      return hay.includes(q);
    });
  }, [posts, categoryFilter, searchQuery]);

  const handleSearchInternet = async () => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setInternetError(
        'Escribe al menos 2 caracteres en el buscador para consultar en internet.',
      );
      return;
    }
    setInternetLoading(true);
    setInternetError(null);
    setInternetResults(null);
    try {
      const res = await fetch('/api/search-work', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({query: q, category: categoryFilter}),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Error buscando en internet');
      }
      const results = Array.isArray(data?.results)
        ? (data.results as InternetWorkCandidate[])
        : [];
      setInternetResults(results);
    } catch (err) {
      setInternetError(
        err instanceof Error
          ? err.message
          : 'No se pudo consultar en internet.',
      );
    } finally {
      setInternetLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/85 backdrop-blur-sm z-50 flex items-center justify-center p-2.5 sm:p-5 overflow-y-auto">
      <div className="bg-steam-topbar border border-steam-blue/40 rounded-2xl max-w-4xl w-full max-h-[92dvh] flex flex-col shadow-2xl animate-modal overflow-hidden">
        {/* Header del Servidor Comunitario */}
        <div className="p-3.5 sm:p-5 border-b border-white/10 bg-[#12151a] flex items-start justify-between gap-2.5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-steam-blue/20 border border-steam-blue/40 flex items-center justify-center shrink-0">
              <Globe className="w-5 h-5 text-steam-blue" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm sm:text-base font-black uppercase tracking-wider text-white">
                  Servidor Comunitario
                </h3>
                <span className="text-[11px] font-medium text-steam-pos tabular-nums">
                  {allAggregatedWorks.length} perfiles · {posts.length} reseñas
                </span>
              </div>
              <p className="text-[11px] text-steam-muted line-clamp-2">
                Encuentra o crea perfiles desde internet y suma tu calificación al
                consenso comunitario.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar Servidor Comunitario"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg hover:bg-steam-cardLight text-steam-muted hover:text-white transition cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Barra superior de Publicación y Filtros */}
        <div className="p-3 sm:p-4 border-b border-white/10 bg-steam-card/60 space-y-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-[#101822] border border-steam-blue/25 rounded-xl p-3">
            <div className="min-w-0">
              <div className="text-xs font-bold text-white truncate">
                {user
                  ? `Publicar tu análisis actual: "${activeTabTitle || 'Sin título'}"`
                  : 'Inicia sesión con Google para crear perfiles y publicar reseñas'}
              </div>
              <div className="text-[11px] text-steam-muted">
                {user
                  ? 'Tu nota se sumará automáticamente al perfil comunitario de esa obra, lugar o web.'
                  : 'Como invitado puedes consultar perfiles, reseñas y puntajes globales.'}
              </div>
            </div>

            {user ? (
              <button
                type="button"
                disabled={publishing || !canPublishActiveTab}
                onClick={onPublishActiveTab}
                className="btn-steam-green min-h-[42px] px-4 py-2 rounded-lg text-xs font-extrabold uppercase tracking-wider flex items-center justify-center gap-1.5 shrink-0 shadow cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>
                  {publishing ? 'Publicando...' : 'Publicar Reseña Actual'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignInGoogle}
                className="btn-steam-blue min-h-[42px] px-4 py-2 rounded-lg text-xs font-extrabold uppercase tracking-wider flex items-center justify-center gap-1.5 shrink-0 shadow cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Conectar con Google</span>
              </button>
            )}
          </div>

          {/* Controles de vista + búsqueda local e internet */}
          <div className="flex flex-col gap-2.5">
            <div className="flex flex-col md:flex-row gap-2 items-stretch md:items-center justify-between">
              <div className="grid grid-cols-2 gap-1.5 bg-[#101822] p-1 rounded-lg border border-steam-cardLight shrink-0">
                <button
                  type="button"
                  onClick={() => setViewMode('ranking')}
                  className={`min-h-[40px] px-3 py-1.5 rounded text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    viewMode === 'ranking'
                      ? 'bg-steam-cardLight text-white shadow'
                      : 'text-steam-muted hover:text-white'
                  }`}
                >
                  <Award className="w-3.5 h-3.5 text-steam-pos shrink-0" />
                  <span>Perfiles ({filteredAggregatedWorks.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('feed')}
                  className={`min-h-[40px] px-3 py-1.5 rounded text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    viewMode === 'feed'
                      ? 'bg-steam-cardLight text-white shadow'
                      : 'text-steam-muted hover:text-white'
                  }`}
                >
                  <Users className="w-3.5 h-3.5 text-steam-blue shrink-0" />
                  <span>Reseñas ({filteredPosts.length})</span>
                </button>
              </div>

              <div className="flex flex-1 gap-2 min-w-0">
                <div className="relative flex-1 min-w-0">
                  <Search className="w-3.5 h-3.5 text-steam-muted absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setInternetResults(null);
                      setInternetError(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleSearchInternet();
                      }
                    }}
                    placeholder="Buscar juego, cine, serie, libro, tienda, restaurante o web..."
                    className="w-full min-h-[42px] bg-[#101822] border border-steam-cardLight focus:border-steam-blue rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-steam-muted/50 focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  disabled={internetLoading}
                  onClick={handleSearchInternet}
                  title="Buscar en internet para generar su perfil comunitario"
                  className="btn-steam-blue min-h-[42px] px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 shrink-0 shadow cursor-pointer"
                >
                  {internetLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span className="hidden sm:inline">Buscar en Internet</span>
                  <span className="sm:hidden">Web</span>
                </button>
              </div>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto tabs-scroll pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
              <button
                type="button"
                onClick={() => setCategoryFilter('ALL')}
                className={`min-h-[36px] px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer whitespace-nowrap shrink-0 ${
                  categoryFilter === 'ALL'
                    ? 'bg-steam-cardLight text-white border-steam-blue/50'
                    : 'bg-[#101822] text-steam-muted border-white/10 hover:text-white'
                }`}
              >
                Todos
              </button>
              {MEDIA_CATEGORIES.map((cat) => (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => setCategoryFilter(cat.key)}
                  className={`min-h-[36px] px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer whitespace-nowrap shrink-0 ${
                    categoryFilter === cat.key
                      ? 'bg-steam-cardLight text-white border-steam-blue/50'
                      : 'bg-[#101822] text-steam-muted border-white/10 hover:text-white'
                  }`}
                >
                  {cat.emoji} {cat.shortLabel}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Contenido Scrollable */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Resultados de Búsqueda en Internet */}
          {internetError && (
            <div className="bg-steam-negBg/35 border border-steam-neg/50 rounded-xl p-3 text-xs text-white flex items-center justify-between gap-2">
              <span>{internetError}</span>
              <button
                type="button"
                onClick={() => setInternetError(null)}
                className="text-steam-muted hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {internetResults && (
            <div className="bg-[#101822] border border-steam-blue/45 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-steam-blue">
                  <Sparkles className="w-4 h-4" />
                  <span>
                    Resultados encontrados en internet ({internetResults.length})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setInternetResults(null)}
                  className="text-xs text-steam-muted hover:text-white cursor-pointer"
                >
                  Cerrar
                </button>
              </div>

              {internetResults.length === 0 ? (
                <p className="text-xs text-steam-muted">
                  No se encontró información verificable en internet para "{searchQuery}".
                </p>
              ) : (
                <div className="space-y-2.5">
                  {internetResults.map((cand, idx) => (
                    <div
                      key={`${cand.title}_${idx}`}
                      className="bg-steam-card border border-white/10 rounded-lg p-3 space-y-2"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span>{getCategoryEmoji(cand.category)}</span>
                            <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-steam-cardLight text-steam-blue">
                              {cand.category}
                            </span>
                            {cand.releaseInfo && (
                              <span className="text-[10px] text-steam-muted">
                                • {cand.releaseInfo}
                              </span>
                            )}
                          </div>
                          <h4 className="text-sm font-black text-white mt-0.5">
                            {cand.title}
                          </h4>
                          {(cand.platform || cand.genre) && (
                            <p className="text-[11px] text-steam-blue">
                              {[cand.platform, cand.genre]
                                .filter(Boolean)
                                .join(' · ')}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={creatingProfileIdx === idx}
                            onClick={async () => {
                              setCreatingProfileIdx(idx);
                              try {
                                await onCreateWorkProfile(cand);
                                setInternetResults(null);
                              } finally {
                                setCreatingProfileIdx(null);
                              }
                            }}
                            className="btn-steam-green px-3 py-1.5 rounded text-[11px] font-bold flex items-center gap-1 shadow cursor-pointer"
                          >
                            <PlusCircle className="w-3.5 h-3.5" />
                            <span>
                              {creatingProfileIdx === idx
                                ? 'Guardando...'
                                : user
                                  ? 'Crear Perfil y Calificar'
                                  : 'Abrir en Editor'}
                            </span>
                          </button>
                        </div>
                      </div>

                      {cand.summary && (
                        <p className="text-xs text-steam-text/90 leading-relaxed">
                          {cand.summary}
                        </p>
                      )}

                      {(cand.officialUrl || cand.sourceUrls.length > 0) && (
                        <div className="flex flex-wrap items-center gap-2 pt-1 text-[10px]">
                          {cand.officialUrl && (
                            <a
                              href={cand.officialUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-steam-pos hover:underline"
                            >
                              <ExternalLink className="w-3 h-3" /> Sitio / Ficha
                            </a>
                          )}
                          {cand.sourceUrls.slice(0, 3).map((src, sIdx) => (
                            <a
                              key={`${src.url}_${sIdx}`}
                              href={src.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-steam-blue hover:underline max-w-[200px] truncate"
                            >
                              <ExternalLink className="w-3 h-3 shrink-0" />
                              <span className="truncate">{src.title}</span>
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {viewMode === 'ranking' ? (
            filteredAggregatedWorks.length === 0 ? (
              <div className="text-center py-12 px-4 border border-dashed border-white/10 rounded-xl space-y-2.5">
                <Globe className="w-8 h-8 text-steam-blue mx-auto opacity-70" />
                <div className="text-sm font-bold text-white">
                  No hay perfiles comunitarios con este filtro
                </div>
                <p className="text-xs text-steam-muted max-w-md mx-auto">
                  Escribe el nombre arriba y pulsa "Buscar en Internet" para
                  encontrarlo automáticamente y crear su perfil compartido.
                </p>
              </div>
            ) : (
              filteredAggregatedWorks.map((work) => {
                const isExpanded = expandedWorkKey === work.workKey;
                const prof = work.profile;
                return (
                  <div
                    key={work.workKey}
                    className="bg-steam-card border border-white/10 hover:border-steam-blue/40 rounded-xl overflow-hidden transition shadow-lg"
                  >
                    <div
                      onClick={() =>
                        setExpandedWorkKey(isExpanded ? null : work.workKey)
                      }
                      className="p-4 flex flex-wrap items-center justify-between gap-4 cursor-pointer"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-base">
                            {getCategoryEmoji(work.category)}
                          </span>
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-steam-cardLight text-steam-blue">
                            {work.category}
                          </span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#101822] text-steam-text border border-white/10">
                            {work.posts.length === 0
                              ? 'Sin calificaciones aún'
                              : `${work.posts.length} ${work.posts.length === 1 ? 'usuario opinó' : 'usuarios opinaron'}`}
                          </span>
                          {prof?.summary && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-steam-blue/15 text-steam-blue border border-steam-blue/30">
                              Perfil Web
                            </span>
                          )}
                        </div>
                        <h4 className="text-base font-black text-white truncate">
                          {work.title}
                        </h4>
                        <div className="flex items-center gap-3 text-xs flex-wrap">
                          <span className={`font-bold ${work.labelColor}`}>
                            {work.steamLabel}
                          </span>
                          {work.posts.length > 0 && (
                            <span className="text-steam-muted">
                              • Consenso: {work.averagePosPercent}% Positivo
                            </span>
                          )}
                          {(prof?.platform || prof?.genre) && (
                            <span className="text-steam-muted truncate">
                              • {[prof.platform, prof.genre].filter(Boolean).join(' · ')}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Puntaje General Sumado + Promedio */}
                      <div className="flex items-center gap-3 shrink-0">
                        <div className="bg-[#101822] border border-steam-blue/30 rounded-xl px-3.5 py-2 text-right">
                          <div className="text-[10px] uppercase tracking-wider font-bold text-steam-muted">
                            Puntaje General
                          </div>
                          <div className="flex items-baseline justify-end gap-1">
                            <span className="text-2xl font-black text-white">
                              {work.averageScore10 !== null
                                ? work.averageScore10.toFixed(1)
                                : '--'}
                            </span>
                            <span className="text-xs font-bold text-steam-muted">
                              / 10
                            </span>
                          </div>
                          {work.ratedCount > 0 && (
                            <div className="text-[10px] text-steam-pos font-semibold">
                              Suma: {work.sumScores} pts ÷ {work.ratedCount}
                            </div>
                          )}
                        </div>

                        <div className="text-steam-muted">
                          {isExpanded ? (
                            <ChevronUp className="w-5 h-5" />
                          ) : (
                            <ChevronDown className="w-5 h-5" />
                          )}
                        </div>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="border-t border-white/10 bg-[#101822]/75 p-4 space-y-3">
                        <div className="bg-steam-card/80 border border-steam-blue/25 rounded-lg p-3 flex flex-wrap items-center justify-between gap-3">
                          <div className="min-w-0 flex-1 space-y-1.5">
                            {prof?.summary ? (
                              <p className="text-xs text-steam-text leading-relaxed">
                                {prof.summary}
                              </p>
                            ) : (
                              <p className="text-xs text-steam-muted">
                                Perfil comunitario de "{work.title}" ({work.category}).
                              </p>
                            )}
                            {(prof?.officialUrl || (prof?.sourceUrls && prof.sourceUrls.length > 0)) && (
                              <div className="flex flex-wrap items-center gap-2 text-[10px]">
                                {prof.officialUrl && (
                                  <a
                                    href={prof.officialUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-steam-pos hover:underline"
                                  >
                                    <ExternalLink className="w-3 h-3" /> Enlace oficial
                                  </a>
                                )}
                                {(prof.sourceUrls || []).slice(0, 3).map((src, idx) => (
                                  <a
                                    key={`${src.url}_${idx}`}
                                    href={src.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-steam-blue hover:underline max-w-[200px] truncate"
                                  >
                                    <ExternalLink className="w-3 h-3 shrink-0" />
                                    <span className="truncate">{src.title}</span>
                                  </a>
                                ))}
                              </div>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              onSelectWorkForReview({
                                title: work.title,
                                category: work.category,
                                platform: prof?.platform || work.posts[0]?.platform || '',
                                genre: prof?.genre || work.posts[0]?.genre || '',
                              });
                              onClose();
                            }}
                            className="btn-steam-blue px-3.5 py-2 rounded-lg text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5 shrink-0 shadow cursor-pointer"
                          >
                            <PenTool className="w-3.5 h-3.5" />
                            <span>Calificar / Reseñar</span>
                          </button>
                        </div>

                        {work.posts.length === 0 ? (
                          <div className="text-center py-4 text-xs text-steam-muted border border-dashed border-white/10 rounded-lg">
                            Aún nadie ha publicado su calificación aquí. ¡Sé el primero en calificarlo!
                          </div>
                        ) : (
                          work.posts.map((post) => (
                            <CommunityPostCard
                              key={post.id}
                              post={post}
                              isAuthor={Boolean(user && user.uid === post.authorUid)}
                              onDelete={() => onDeletePost(post.id)}
                            />
                          ))
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )
          ) : filteredPosts.length === 0 ? (
            <div className="text-center py-12 px-4 border border-dashed border-white/10 rounded-xl space-y-2">
              <Globe className="w-8 h-8 text-steam-blue mx-auto opacity-70" />
              <div className="text-sm font-bold text-white">
                Aún no hay reseñas publicadas con este filtro
              </div>
              <p className="text-xs text-steam-muted max-w-md mx-auto">
                Sé el primero en publicar un análisis desde tu cuenta de Google
                para inaugurar el Puntaje General de la comunidad.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredPosts.map((post) => (
                <CommunityPostCard
                  key={post.id}
                  post={post}
                  isAuthor={Boolean(user && user.uid === post.authorUid)}
                  onDelete={() => onDeletePost(post.id)}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const CommunityPostCard: React.FC<{
  post: CommunityPost;
  isAuthor: boolean;
  onDelete: () => void;
}> = ({post, isAuthor, onDelete}) => {
  const dateStr = post.clientUpdatedAt
    ? new Date(post.clientUpdatedAt).toLocaleDateString('es-MX', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '';

  return (
    <div className="bg-steam-card border border-white/10 rounded-xl p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          {post.authorPhotoURL ? (
            <img
              src={post.authorPhotoURL}
              alt={post.authorName}
              className="w-8 h-8 rounded-full border border-steam-blue/40 object-cover shrink-0"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-steam-cardLight flex items-center justify-center text-xs font-bold text-white shrink-0">
              {post.authorName.slice(0, 1).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold text-white truncate">
                {post.authorName}
              </span>
              <span className="text-[10px] text-steam-muted">• {dateStr}</span>
              <span
                className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                  post.isCompleted
                    ? 'bg-steam-posBg/40 text-steam-pos'
                    : 'bg-steam-warn/20 text-steam-warn'
                }`}
              >
                {post.isCompleted ? 'Completado' : 'En Progreso'}
              </span>
            </div>
            <div className="text-xs font-semibold text-steam-blue truncate">
              {getCategoryEmoji(post.category)} {post.title}
              {post.platform ? ` • ${post.platform}` : ''}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="text-right bg-[#101822] border border-white/10 rounded-lg px-2.5 py-1">
            <div className="text-sm font-black text-white">
              {post.score10 !== null ? post.score10.toFixed(1) : '--'}
              <span className="text-[10px] text-steam-muted">/10</span>
            </div>
            <div className="text-[10px] text-steam-pos font-semibold">
              {post.posPercent}% Pos
            </div>
          </div>

          {isAuthor && (
            <button
              type="button"
              onClick={onDelete}
              title="Eliminar mi publicación del servidor"
              aria-label="Eliminar publicación"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg bg-[#101822] hover:bg-steam-negBg text-steam-muted hover:text-white transition cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {post.verdictText && (
        <p className="text-xs sm:text-sm text-steam-text leading-relaxed whitespace-pre-line bg-[#101822]/70 border border-white/5 rounded-lg p-3">
          {post.verdictText}
        </p>
      )}

      {(post.positives.length > 0 || post.negatives.length > 0) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
          {post.positives.length > 0 && (
            <div className="bg-steam-posBg/15 border border-steam-pos/25 rounded-lg p-2.5 space-y-1">
              <div className="font-bold text-steam-pos flex items-center gap-1">
                <ThumbsUp className="w-3 h-3" /> Lo Positivo
              </div>
              {post.positives.slice(0, 4).map((p, idx) => (
                <div key={p.id || idx} className="text-steam-text truncate">
                  + [{p.weight}/5] {p.text}
                </div>
              ))}
            </div>
          )}

          {post.negatives.length > 0 && (
            <div className="bg-steam-negBg/15 border border-steam-neg/25 rounded-lg p-2.5 space-y-1">
              <div className="font-bold text-steam-neg flex items-center gap-1">
                <ThumbsDown className="w-3 h-3" /> Lo Negativo
              </div>
              {post.negatives.slice(0, 4).map((n, idx) => (
                <div key={n.id || idx} className="text-steam-text truncate">
                  - [{n.weight}/5] {n.text}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
