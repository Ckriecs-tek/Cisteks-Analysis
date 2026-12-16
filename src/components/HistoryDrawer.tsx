import React, {useState} from 'react';
import {
  Copy,
  Globe,
  Hourglass,
  Library,
  Search,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import type {MediaCategory, ReviewItem} from '../types/review';
import {
  calculateMetricsForTab,
  getCategoryEmoji,
  MEDIA_CATEGORIES,
} from '../utils/reviewEngine';

interface HistoryDrawerProps {
  isOpen: boolean;
  initialTab: 'in_progress' | 'completed';
  reviewsDb: ReviewItem[];
  onClose: () => void;
  onOpenWorkInTab: (workId: string, inNewTab: boolean) => void;
  onCopyClean: (workId: string) => void;
  onPublishWork: (work: ReviewItem) => void;
  onDeleteWork: (workId: string) => void;
}

export const HistoryDrawer: React.FC<HistoryDrawerProps> = ({
  isOpen,
  initialTab,
  reviewsDb,
  onClose,
  onOpenWorkInTab,
  onCopyClean,
  onPublishWork,
  onDeleteWork,
}) => {
  const [activeTab, setActiveTab] = useState<'in_progress' | 'completed'>(
    initialTab,
  );
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | MediaCategory>(
    'ALL',
  );
  const [searchQuery, setSearchQuery] = useState('');

  React.useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  const inProgressCount = reviewsDb.filter((r) => !r.isCompleted).length;
  const completedCount = reviewsDb.filter((r) => r.isCompleted).length;

  const filtered = reviewsDb.filter((item) => {
    const matchesStatus =
      activeTab === 'in_progress'
        ? !item.isCompleted
        : Boolean(item.isCompleted);
    if (!matchesStatus) return false;
    if (categoryFilter !== 'ALL' && item.category !== categoryFilter) {
      return false;
    }
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    const hay =
      `${item.title || ''} ${item.category || ''} ${item.platform || ''} ${item.genre || ''}`.toLowerCase();
    return hay.includes(q);
  });

  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-40 transition-opacity"
        />
      )}
      <aside
        className={`fixed top-0 right-0 h-[100dvh] w-full sm:max-w-md bg-steam-topbar border-l border-steam-cardLight z-50 transform transition-transform duration-300 flex flex-col shadow-2xl pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="p-3.5 sm:p-4 border-b border-steam-cardLight flex items-center justify-between gap-2 bg-[#12151a]">
          <div className="flex items-center gap-2 min-w-0">
            <Library className="w-5 h-5 text-steam-blue shrink-0" />
            <div className="min-w-0">
              <h3 className="font-bold text-white text-sm uppercase tracking-wider truncate">
                Mis Obras / Historial
              </h3>
              <p className="text-[10px] text-steam-muted truncate">
                Cisteks Studio Analysis
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar historial"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg hover:bg-steam-cardLight text-steam-muted hover:text-white transition cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5 p-3 bg-[#12151a]/80 border-b border-steam-cardLight">
          <button
            type="button"
            onClick={() => setActiveTab('in_progress')}
            className={`min-h-[44px] py-2 px-3 rounded text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              activeTab === 'in_progress'
                ? 'bg-steam-warn/20 text-steam-warn border border-steam-warn/40'
                : 'bg-steam-card text-steam-muted border border-white/10 hover:text-white'
            }`}
          >
            <Hourglass className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">En Progreso ({inProgressCount})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('completed')}
            className={`min-h-[44px] py-2 px-3 rounded text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              activeTab === 'completed'
                ? 'bg-steam-posBg/30 text-steam-pos border border-steam-pos/40'
                : 'bg-steam-card text-steam-muted border border-white/10 hover:text-white'
            }`}
          >
            <Trophy className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Terminadas ({completedCount})</span>
          </button>
        </div>

        <div className="p-3 space-y-2.5 border-b border-white/5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-steam-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por título, lugar, plataforma o categoría..."
              className="w-full min-h-[40px] bg-[#101822] border border-steam-cardLight focus:border-steam-blue rounded pl-8 pr-3 py-2 text-xs text-white placeholder-steam-muted/50 focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto tabs-scroll pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
            <button
              type="button"
              onClick={() => setCategoryFilter('ALL')}
              className={`min-h-[36px] px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                categoryFilter === 'ALL'
                  ? 'bg-steam-cardLight text-white'
                  : 'bg-[#101822] text-steam-muted hover:text-white'
              }`}
            >
              Todos
            </button>
            {MEDIA_CATEGORIES.map((cat) => (
              <button
                key={cat.key}
                type="button"
                onClick={() => setCategoryFilter(cat.key)}
                className={`min-h-[36px] px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                  categoryFilter === cat.key
                    ? 'bg-steam-cardLight text-white'
                    : 'bg-[#101822] text-steam-muted hover:text-white'
                }`}
              >
                {cat.emoji} {cat.shortLabel}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-3">
          {filtered.length === 0 ? (
            <div className="text-center py-10 px-4 border border-dashed border-white/10 rounded-lg text-xs text-steam-muted space-y-1.5">
              <p>
                {activeTab === 'in_progress'
                  ? 'No hay obras en progreso con este filtro.'
                  : 'No hay reseñas terminadas con este filtro.'}
              </p>
            </div>
          ) : (
            filtered.map((item) => {
              const emoji = getCategoryEmoji(item.category);
              const m = calculateMetricsForTab(item);
              const scoreStr = m.score10 !== null ? m.score10.toFixed(1) : '--';
              const sessionsCount = (item.sessions || []).length;

              return (
                <div
                  key={item.id}
                  className="bg-steam-card border border-white/10 hover:border-steam-blue/40 rounded-lg p-3.5 space-y-2.5 transition"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span>{emoji}</span>
                        <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-steam-cardLight text-steam-blue">
                          {item.category}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                            item.isCompleted
                              ? 'bg-steam-posBg/40 text-steam-pos'
                              : 'bg-steam-warn/20 text-steam-warn'
                          }`}
                        >
                          {item.isCompleted ? 'Terminada' : 'En Progreso'}
                        </span>
                      </div>
                      <h4 className="text-sm font-bold text-white mt-1 truncate">
                        {item.title || 'Sin título'}
                      </h4>
                      <p className="text-[11px] text-steam-muted truncate">
                        {sessionsCount} sesiones ·{' '}
                        {item.duration || 'Sin progreso'}
                      </p>
                    </div>
                    <div className="text-right shrink-0 tabular-nums">
                      <div className="text-lg font-black text-white">
                        {scoreStr}
                        <span className="text-[11px] text-steam-muted">/10</span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-white/5">
                    <button
                      type="button"
                      onClick={() => onOpenWorkInTab(item.id, false)}
                      className="min-h-[40px] py-2 px-2 rounded bg-steam-blue/20 hover:bg-steam-blue text-steam-blue hover:text-steam-topbar text-[11px] font-bold transition cursor-pointer"
                    >
                      Pestaña Actual
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenWorkInTab(item.id, true)}
                      className="min-h-[40px] py-2 px-2 rounded bg-steam-posBg/35 hover:bg-steam-posBg text-steam-pos hover:text-white text-[11px] font-bold transition cursor-pointer"
                    >
                      Nueva Pestaña
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <button
                      type="button"
                      onClick={() => onPublishWork(item)}
                      title="Publicar en el Servidor Comunitario"
                      className="min-h-[38px] px-2.5 py-1.5 rounded bg-steam-blue/15 hover:bg-steam-blue text-steam-blue hover:text-steam-topbar text-[11px] font-bold flex items-center gap-1 transition cursor-pointer"
                    >
                      <Globe className="w-3.5 h-3.5" /> Publicar
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onCopyClean(item.id)}
                        title="Copiar resultado"
                        className="min-h-[38px] px-2.5 py-1.5 rounded bg-[#101822] hover:bg-steam-cardLight text-steam-text text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5 text-steam-pos" /> Copiar
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteWork(item.id)}
                        title="Eliminar definitivamente"
                        className="min-h-[38px] px-2.5 py-1.5 rounded bg-[#101822] hover:bg-steam-negBg text-steam-muted hover:text-white text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Borrar
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </aside>
    </>
  );
};
