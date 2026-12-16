import type {
  AnalysisSection,
  CalculatedMetrics,
  CommunityPost,
  CommunityWorkAggregate,
  MediaCategory,
  ReviewItem,
  WorkProfile,
} from '../types/review';

export const STORAGE_KEYS = {
  WORKSPACE: 'cisteks_workspace_v2',
  REVIEWS_DB: 'cisteks_reviews_db_v2',
  LAST_BACKUP: 'cisteks_last_backup_v2',
  SESSION_FLAG: 'cisteks_session_active',
  USER_MODE_PREF: 'cisteks_user_mode_pref',
  TUTORIAL_DONE: 'cisteks_tutorial_done_v1',
  // Legacy fallback keys for seamless migration
  LEGACY_WORKSPACE: 'ckriecs_workspace_v2',
  LEGACY_REVIEWS_DB: 'ckriecs_reviews_db_v2',
  LEGACY_LAST_BACKUP: 'ckriecs_last_backup_v2',
};

export interface CategoryMeta {
  key: MediaCategory;
  emoji: string;
  shortLabel: string;
  noun: string;
  inProgressVerb: string;
  platformLabel: string;
  platformPlaceholder: string;
  genreLabel: string;
  genrePlaceholder: string;
  durationLabel: string;
  durationPlaceholder: string;
  presetType: 'game' | 'media' | 'book' | 'store' | 'restaurant' | 'web';
}

export const MEDIA_CATEGORIES: CategoryMeta[] = [
  {
    key: 'Videojuego',
    emoji: '🎮',
    shortLabel: 'Juego',
    noun: 'videojuego',
    inProgressVerb: 'Aún continúas jugando',
    platformLabel: 'Plataforma / Consola',
    platformPlaceholder: 'Ej. PC (Steam), PS5, Xbox, Switch...',
    genreLabel: 'Género / Estudio',
    genrePlaceholder: 'Ej. RPG Acción, Metroidvania, FromSoftware...',
    durationLabel: 'Horas Jugadas / Progreso Actual',
    durationPlaceholder: 'Ej. 28.5 hrs • Acto II / Misión Principal',
    presetType: 'game',
  },
  {
    key: 'Película',
    emoji: '🎬',
    shortLabel: 'Cine',
    noun: 'película',
    inProgressVerb: 'Aún continúas viendo la película',
    platformLabel: 'Plataforma / Cine',
    platformPlaceholder: 'Ej. IMAX, Netflix, Prime Video, Max...',
    genreLabel: 'Género / Director',
    genrePlaceholder: 'Ej. Ciencia Ficción, Thriller, Denis Villeneuve...',
    durationLabel: 'Duración / Minuto Actual',
    durationPlaceholder: 'Ej. 2h 35m • Vista completa',
    presetType: 'media',
  },
  {
    key: 'Serie',
    emoji: '📺',
    shortLabel: 'Serie',
    noun: 'serie',
    inProgressVerb: 'Aún continúas viendo la serie',
    platformLabel: 'Streaming / Canal',
    platformPlaceholder: 'Ej. Apple TV+, Netflix, HBO Max, Crunchyroll...',
    genreLabel: 'Género / Estudio',
    genrePlaceholder: 'Ej. Drama, Suspenso, Anime...',
    durationLabel: 'Temporadas / Episodios Vistos',
    durationPlaceholder: 'Ej. Temp 1 Ep 6 de 8',
    presetType: 'media',
  },
  {
    key: 'Libro',
    emoji: '📖',
    shortLabel: 'Libro',
    noun: 'libro',
    inProgressVerb: 'Aún continúas leyendo el libro',
    platformLabel: 'Editorial / Formato',
    platformPlaceholder: 'Ej. Físico, Kindle, Minotauro, Planeta...',
    genreLabel: 'Autor / Género Literario',
    genrePlaceholder: 'Ej. Brandon Sanderson • Fantasía Épica...',
    durationLabel: 'Páginas / Capítulos Leídos',
    durationPlaceholder: 'Ej. Pág. 210 de 480 • Cap. 12',
    presetType: 'book',
  },
  {
    key: 'Tienda',
    emoji: '🛍️',
    shortLabel: 'Tienda',
    noun: 'tienda',
    inProgressVerb: 'Aún evalúas tu experiencia en la tienda',
    platformLabel: 'Ubicación / Sucursal o Sitio',
    platformPlaceholder: 'Ej. Sucursal Centro, Online, Plaza Mayor...',
    genreLabel: 'Rubro / Tipo de Productos',
    genrePlaceholder: 'Ej. Electrónica, Ropa, Supermercado, Librería...',
    durationLabel: 'Visitas / Experiencia de Compra',
    durationPlaceholder: 'Ej. 3 compras • Envío y atención en tienda',
    presetType: 'store',
  },
  {
    key: 'Restaurante',
    emoji: '🍽️',
    shortLabel: 'Restaurante',
    noun: 'restaurante',
    inProgressVerb: 'Aún evalúas tus visitas al restaurante',
    platformLabel: 'Ciudad / Zona / Dirección',
    platformPlaceholder: 'Ej. Col. Roma, Centro, Av. Reforma...',
    genreLabel: 'Tipo de Cocina / Especialidad',
    genrePlaceholder: 'Ej. Italiana, Tacos, Sushi, Cafetería...',
    durationLabel: 'Visitas / Ocasión / Cuenta aprox.',
    durationPlaceholder: 'Ej. Cena para 2 • ~450 MXN p/p',
    presetType: 'restaurant',
  },
  {
    key: 'Página Web',
    emoji: '🌐',
    shortLabel: 'Web',
    noun: 'página web',
    inProgressVerb: 'Aún continúas probando la página web',
    platformLabel: 'Dominio / URL',
    platformPlaceholder: 'Ej. https://ejemplo.com',
    genreLabel: 'Categoría / Utilidad del Sitio',
    genrePlaceholder: 'Ej. Herramienta SaaS, Noticias, E-commerce...',
    durationLabel: 'Tiempo de Uso / Frecuencia',
    durationPlaceholder: 'Ej. Uso diario durante 2 semanas',
    presetType: 'web',
  },
];

export const VALID_CATEGORIES: MediaCategory[] = MEDIA_CATEGORIES.map((c) => c.key);

export function normalizeCategory(raw?: unknown): MediaCategory {
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    const match = VALID_CATEGORIES.find((c) => c === trimmed);
    if (match) return match;
  }
  return 'Videojuego';
}

export function getCategoryMeta(category?: unknown): CategoryMeta {
  const norm = normalizeCategory(category);
  return MEDIA_CATEGORIES.find((c) => c.key === norm) || MEDIA_CATEGORIES[0];
}

export const PRESET_SECTIONS_GAME = [
  {icon: '🎮', title: 'Jugabilidad'},
  {icon: '📖', title: 'Historia'},
  {icon: '🌍', title: 'Mundo / Ambientación'},
  {icon: '🎨', title: 'Gráficos'},
  {icon: '🎵', title: 'Sonido'},
  {icon: '⚙️', title: 'Rendimiento / Bugs'},
  {icon: '⭐', title: 'Lo Mejor'},
  {icon: '💀', title: 'Lo Peor'},
];

export const PRESET_SECTIONS_MEDIA = [
  {icon: '📖', title: 'Trama / Guion'},
  {icon: '🎭', title: 'Actuaciones'},
  {icon: '🎬', title: 'Dirección y Fotografía'},
  {icon: '⏱️', title: 'Ritmo'},
  {icon: '🎵', title: 'Banda Sonora'},
  {icon: '⭐', title: 'Lo Mejor'},
  {icon: '💀', title: 'Lo Peor'},
];

export const PRESET_SECTIONS_BOOK = [
  {icon: '📖', title: 'Trama / Contenido'},
  {icon: '✍️', title: 'Estilo y Escritura'},
  {icon: '🎭', title: 'Personajes / Ideas'},
  {icon: '⏱️', title: 'Ritmo de Lectura'},
  {icon: '📚', title: 'Edición / Traducción'},
  {icon: '⭐', title: 'Lo Mejor'},
  {icon: '💀', title: 'Lo Peor'},
];

export const PRESET_SECTIONS_STORE = [
  {icon: '🏷️', title: 'Calidad de Productos'},
  {icon: '💲', title: 'Precios y Ofertas'},
  {icon: '🤝', title: 'Atención al Cliente'},
  {icon: '📦', title: 'Variedad / Stock'},
  {icon: '🚚', title: 'Ambiente / Envíos'},
  {icon: '⭐', title: 'Lo Mejor'},
  {icon: '💀', title: 'Lo Peor'},
];

export const PRESET_SECTIONS_RESTAURANT = [
  {icon: '🍽️', title: 'Sabor y Calidad'},
  {icon: '🤝', title: 'Servicio y Atención'},
  {icon: '🏮', title: 'Ambiente y Lugar'},
  {icon: '💲', title: 'Relación Precio-Calidad'},
  {icon: '✨', title: 'Limpieza y Presentación'},
  {icon: '⭐', title: 'Lo Mejor'},
  {icon: '💀', title: 'Lo Peor'},
];

export const PRESET_SECTIONS_WEB = [
  {icon: '🎨', title: 'Diseño y Usabilidad (UX/UI)'},
  {icon: '📋', title: 'Contenido / Utilidad'},
  {icon: '⚡', title: 'Velocidad y Rendimiento'},
  {icon: '🔒', title: 'Confiabilidad y Seguridad'},
  {icon: '⚙️', title: 'Funciones y Soporte'},
  {icon: '⭐', title: 'Lo Mejor'},
  {icon: '💀', title: 'Lo Peor'},
];

export function getPresetForCategory(category: MediaCategory) {
  switch (category) {
    case 'Videojuego':
      return PRESET_SECTIONS_GAME;
    case 'Película':
    case 'Serie':
      return PRESET_SECTIONS_MEDIA;
    case 'Libro':
      return PRESET_SECTIONS_BOOK;
    case 'Tienda':
      return PRESET_SECTIONS_STORE;
    case 'Restaurante':
      return PRESET_SECTIONS_RESTAURANT;
    case 'Página Web':
      return PRESET_SECTIONS_WEB;
    default:
      return PRESET_SECTIONS_GAME;
  }
}

export function createSectionsFromPreset(
  preset: Array<{icon: string; title: string}>,
): AnalysisSection[] {
  return preset.map((item, idx) => ({
    id: `sec_${Date.now()}_${idx}_${Math.random().toString(36).substring(2, 6)}`,
    icon: item.icon,
    title: item.title,
    rating: '',
    content: '',
  }));
}

export function createBlankReviewObject(
  category: MediaCategory = 'Videojuego',
): ReviewItem {
  const normCat = normalizeCategory(category);
  const preset = getPresetForCategory(normCat);
  return {
    id: `rev_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    title: '',
    category: normCat,
    platform: '',
    genre: '',
    duration: '',
    isCompleted: false,
    sessions: [],
    includeSessionsInManual: false,
    sections: createSectionsFromPreset(preset),
    positives: [],
    negatives: [],
    generationMode: 'ai',
    verdictText: '',
    updatedAt: new Date().toISOString(),
  };
}

export function normalizeReviewItem(raw: Partial<ReviewItem>): ReviewItem {
  const cat = normalizeCategory(raw.category);
  const blank = createBlankReviewObject(cat);
  const safeId =
    typeof raw.id === 'string' && /^[a-zA-Z0-9_-]+$/.test(raw.id)
      ? raw.id
      : blank.id;

  return {
    ...blank,
    ...raw,
    id: safeId,
    category: cat,
    title: typeof raw.title === 'string' ? raw.title : '',
    platform: typeof raw.platform === 'string' ? raw.platform : '',
    genre: typeof raw.genre === 'string' ? raw.genre : '',
    duration: typeof raw.duration === 'string' ? raw.duration : '',
    isCompleted: Boolean(raw.isCompleted),
    includeSessionsInManual: Boolean(raw.includeSessionsInManual),
    generationMode:
      raw.generationMode === 'manual' || raw.generationMode === 'hybrid'
        ? raw.generationMode
        : 'ai',
    verdictText: typeof raw.verdictText === 'string' ? raw.verdictText : '',
    sessions: Array.isArray(raw.sessions) ? raw.sessions : [],
    sections:
      Array.isArray(raw.sections) && raw.sections.length > 0
        ? raw.sections
        : blank.sections,
    positives: Array.isArray(raw.positives) ? raw.positives : [],
    negatives: Array.isArray(raw.negatives) ? raw.negatives : [],
    updatedAt:
      typeof raw.updatedAt === 'string'
        ? raw.updatedAt
        : new Date().toISOString(),
  };
}

export function tabHasUserContent(tab?: ReviewItem | null): boolean {
  if (!tab) return false;
  if ((tab.title || '').trim().length > 0) return true;
  if ((tab.platform || '').trim().length > 0) return true;
  if ((tab.genre || '').trim().length > 0) return true;
  if ((tab.duration || '').trim().length > 0) return true;
  if ((tab.verdictText || '').trim().length > 0) return true;
  if (Array.isArray(tab.sessions) && tab.sessions.length > 0) return true;
  if (Array.isArray(tab.positives) && tab.positives.length > 0) return true;
  if (Array.isArray(tab.negatives) && tab.negatives.length > 0) return true;
  if (
    Array.isArray(tab.sections) &&
    tab.sections.some(
      (s) =>
        (s.content || '').trim().length > 0 || String(s.rating || '').length > 0,
    )
  ) {
    return true;
  }
  return false;
}

export function getCategoryEmoji(category?: string): string {
  return getCategoryMeta(category).emoji;
}

export function getSteamLabelFromPercent(
  posPercent: number,
  hasCritical5 = false,
): {steamLabel: string; labelColor: string} {
  if (posPercent >= 90 && !hasCritical5) {
    return {steamLabel: 'Extremadamente positivos', labelColor: 'text-steam-blue'};
  }
  if (posPercent >= 80) {
    return {steamLabel: 'Muy positivos', labelColor: 'text-steam-blue'};
  }
  if (posPercent >= 70) {
    return {steamLabel: 'Mayormente positivos', labelColor: 'text-steam-pos'};
  }
  if (posPercent >= 45) {
    return {steamLabel: 'Variados', labelColor: 'text-steam-warn'};
  }
  if (posPercent >= 25) {
    return {steamLabel: 'Mayormente negativos', labelColor: 'text-steam-neg'};
  }
  return {steamLabel: 'Extremadamente negativos', labelColor: 'text-steam-neg'};
}

export function calculateMetricsForTab(tab: ReviewItem): CalculatedMetrics {
  const positives = tab.positives || [];
  const negatives = tab.negatives || [];

  const posSum = positives.reduce(
    (acc, item) => acc + (Number(item.weight) || 0),
    0,
  );
  const negSum = negatives.reduce(
    (acc, item) => acc + (Number(item.weight) || 0),
    0,
  );
  const totalWeight = posSum + negSum;

  const hasCritical5 = negatives.some((item) => Number(item.weight) === 5);
  const severe4PlusCount = negatives.filter(
    (item) => Number(item.weight) >= 4,
  ).length;

  if (totalWeight === 0) {
    return {
      posSum: 0,
      negSum: 0,
      totalWeight: 0,
      posPercent: 0,
      negPercent: 0,
      score10: null,
      steamLabel: 'Sin datos suficientes',
      labelColor: 'text-steam-muted',
      hasCritical5: false,
      severe4PlusCount: 0,
    };
  }

  const posPercent = Math.round((posSum / totalWeight) * 100);
  const negPercent = 100 - posPercent;

  let rawScore = (posSum / totalWeight) * 10;
  if (hasCritical5) {
    rawScore = Math.max(1.0, rawScore - 1.2);
  } else if (severe4PlusCount > 0) {
    rawScore = Math.max(1.0, rawScore - 0.3 * severe4PlusCount);
  }
  const score10 = Number(rawScore.toFixed(1));

  const {steamLabel, labelColor} = getSteamLabelFromPercent(
    posPercent,
    hasCritical5,
  );

  return {
    posSum,
    negSum,
    totalWeight,
    posPercent,
    negPercent,
    score10,
    steamLabel,
    labelColor,
    hasCritical5,
    severe4PlusCount,
  };
}

export function compileManualSections(tab: ReviewItem): string {
  const filled = (tab.sections || []).filter(
    (s) => (s.content || '').trim().length > 0 || s.rating,
  );
  const blocks: string[] = [];

  filled.forEach((sec) => {
    const ratingStr = sec.rating ? ` [${sec.rating}/5]` : '';
    const body = (sec.content || '').trim() || 'Sin comentarios adicionales.';
    blocks.push(`${sec.icon} ${sec.title.toUpperCase()}${ratingStr}:\n${body}`);
  });

  if (tab.includeSessionsInManual && (tab.sessions || []).length > 0) {
    blocks.push(
      '📓 BITÁCORA DE SESIONES:\n' +
        tab.sessions
          .map((s) => `• Sesión #${s.number} (${s.progress}): ${s.notes}`)
          .join('\n'),
    );
  }

  return blocks.join('\n\n');
}

export function buildOfflineSmartOpinion(
  tab: ReviewItem,
  metrics: CalculatedMetrics,
): string {
  const title = (tab.title || 'esta obra').trim();
  const typeWord = getCategoryMeta(tab.category).noun;
  const scopeHeader = tab.isCompleted
    ? `[RESEÑA FINAL COMPLETADA] Tras completar el análisis de ${title}, el balance ponderado en Cisteks Studio Analysis marca "${metrics.steamLabel}" (${metrics.posPercent}% positivo · ${metrics.score10 !== null ? metrics.score10 + '/10' : 'Sin nota'}).`
    : `[IMPRESIONES HASTA EL MOMENTO] Con ${tab.sessions.length || 1} sesiones registradas y el análisis aún en progreso, ${title} mantiene una tendencia "${metrics.steamLabel}" (${metrics.posPercent}% positivo · ${metrics.score10 !== null ? metrics.score10 + '/10' : 'Sin nota'}).`;

  const topPos = [...(tab.positives || [])]
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 2);
  const topNeg = [...(tab.negatives || [])]
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 2);

  const posStr =
    topPos.length > 0
      ? `Entre sus puntos más fuertes destacan ${topPos.map((p) => `"${p.text}" (${p.weight}/5)`).join(' y ')}.`
      : '';
  const negStr =
    topNeg.length > 0
      ? `En el apartado negativo se ve afectado por ${topNeg.map((n) => `"${n.text}" (${n.weight}/5)`).join(' y ')}.`
      : '';

  let verdict = '';
  if (metrics.hasCritical5) {
    verdict = `Debido a fallos críticos de gravedad 5/5, este ${typeWord} deja bastante que desear en su estado actual.`;
  } else if (metrics.posPercent >= 75) {
    verdict = `En conclusión, es una propuesta muy sólida y recomendable en su categoría (${tab.category}).`;
  } else if (metrics.posPercent >= 50) {
    verdict = `En conclusión, es una experiencia aceptable pero irregular: tiene virtudes claras, aunque sus fallos frenan el conjunto.`;
  } else {
    verdict = `En conclusión, el peso de los problemas supera sus aciertos y deja que desear.`;
  }

  return `${scopeHeader} ${posStr}\n\n${negStr} ${verdict}`.trim();
}

export function buildFormattedTextForWork(
  workObj: ReviewItem,
  format: 'clean' | 'bbcode',
): string {
  const m = calculateMetricsForTab(workObj);
  const title = (workObj.title || 'Análisis sin título').trim();
  const scopeText = workObj.isCompleted
    ? 'RESEÑA FINAL COMPLETADA'
    : `IMPRESIONES HASTA EL MOMENTO (${(workObj.sessions || []).length} sesiones · En progreso)`;

  const scoreStr =
    m.score10 !== null
      ? `${m.score10.toFixed(1)}/10 — ${m.steamLabel} (${m.posPercent}% Positivo | ${m.negPercent}% Negativo)`
      : 'Sin puntuación calculada';

  let out = '';

  if (format === 'bbcode') {
    out += `[h1]${title} (${workObj.category})[/h1]\n`;
    if (workObj.platform || workObj.genre) {
      out += `[i]${[workObj.platform, workObj.genre].filter(Boolean).join(' · ')}[/i]\n`;
    }
    out += `[b]Estado:[/b] ${scopeText}\n`;
    if (workObj.duration) {
      out += `[b]Progreso / Detalle:[/b] ${workObj.duration}\n`;
    }
    out += `[b]Veredicto Cisteks Studio Analysis:[/b] [u]${scoreStr}[/u]\n\n`;

    if ((workObj.verdictText || '').trim()) {
      out += `[h2]Análisis y Veredicto[/h2]\n${workObj.verdictText.trim()}\n\n`;
    }

    if ((workObj.positives || []).length > 0) {
      out += `[h3]✔ Puntos Positivos (+${m.posSum} pts)[/h3]\n[list]\n`;
      workObj.positives.forEach((p) => {
        out += `[*] [b][${p.weight}/5][/b] ${p.text}\n`;
      });
      out += `[/list]\n\n`;
    }

    if ((workObj.negatives || []).length > 0) {
      out += `[h3]✘ Puntos Negativos (-${m.negSum} pts)[/h3]\n[list]\n`;
      workObj.negatives.forEach((n) => {
        out += `[*] [b][${n.weight}/5][/b] ${n.text}\n`;
      });
      out += `[/list]\n\n`;
    }

    out += `[i]Analizado con Cisteks Studio Analysis[/i]`;
  } else {
    out += `============================================\n`;
    out += `${title.toUpperCase()} (${workObj.category})\n`;
    if (workObj.platform || workObj.genre) {
      out += `${[workObj.platform, workObj.genre].filter(Boolean).join(' · ')}\n`;
    }
    out += `Estado: ${scopeText}\n`;
    if (workObj.duration) out += `Progreso: ${workObj.duration}\n`;
    out += `PUNTAJE FINAL: ${scoreStr}\n`;
    out += `============================================\n\n`;

    if ((workObj.verdictText || '').trim()) {
      out += `${workObj.verdictText.trim()}\n\n`;
    }

    if ((workObj.positives || []).length > 0) {
      out += `PUNTOS POSITIVOS (+${m.posSum} pts):\n`;
      workObj.positives.forEach((p) => {
        out += `  + [${p.weight}/5] ${p.text}\n`;
      });
      out += `\n`;
    }

    if ((workObj.negatives || []).length > 0) {
      out += `PUNTOS NEGATIVOS (-${m.negSum} pts):\n`;
      workObj.negatives.forEach((n) => {
        out += `  - [${n.weight}/5] ${n.text}\n`;
      });
      out += `\n`;
    }

    out += `— Cisteks Studio Analysis`;
  }

  return out.trim();
}

export function buildWorkKey(title: string, category: MediaCategory): string {
  const cleanTitle = title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return `${normalizeCategory(category)}::${cleanTitle || 'sin titulo'}`.slice(0, 280);
}

export function buildWorkProfileId(
  title: string,
  category: MediaCategory,
): string {
  const key = buildWorkKey(title, category);
  const catSlug = normalizeCategory(category)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 20);
  const titleSlug = title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 72);

  // Deterministic 8-char FNV-1a hex hash so similar punctuation still stays unique
  let hash = 2166136261;
  for (let i = 0; i < key.length; i++) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const hex = (hash >>> 0).toString(16).padStart(8, '0');
  const raw = `wp_${catSlug || 'obra'}_${titleSlug || 'item'}_${hex}`;
  return raw.slice(0, 128);
}

export function aggregateCommunityWorks(
  posts: CommunityPost[],
  workProfiles: WorkProfile[] = [],
): CommunityWorkAggregate[] {
  const postMap = new Map<string, CommunityPost[]>();
  const profileMap = new Map<string, WorkProfile>();

  workProfiles.forEach((prof) => {
    const key = prof.workKey || buildWorkKey(prof.title, prof.category);
    profileMap.set(key, prof);
  });

  posts.forEach((post) => {
    const key = post.workKey || buildWorkKey(post.title, post.category);
    const arr = postMap.get(key) || [];
    arr.push(post);
    postMap.set(key, arr);
  });

  const allKeys = new Set<string>([
    ...Array.from(profileMap.keys()),
    ...Array.from(postMap.keys()),
  ]);

  const aggregates: CommunityWorkAggregate[] = [];

  allKeys.forEach((workKey) => {
    const workPosts = postMap.get(workKey) || [];
    const profile = profileMap.get(workKey) || null;
    const sorted = [...workPosts].sort((a, b) =>
      (b.clientUpdatedAt || '').localeCompare(a.clientUpdatedAt || ''),
    );
    const rated = sorted.filter(
      (p) => typeof p.score10 === 'number' && !Number.isNaN(p.score10),
    );
    const sumScores = Number(
      rated.reduce((acc, p) => acc + Number(p.score10 || 0), 0).toFixed(1),
    );
    const averageScore10 =
      rated.length > 0 ? Number((sumScores / rated.length).toFixed(1)) : null;

    const avgPosPercent =
      sorted.length > 0
        ? Math.round(
            sorted.reduce((acc, p) => acc + (Number(p.posPercent) || 0), 0) /
              sorted.length,
          )
        : 0;

    const {steamLabel, labelColor} =
      averageScore10 !== null
        ? getSteamLabelFromPercent(avgPosPercent, false)
        : {
            steamLabel: profile ? 'Perfil listo para calificar' : 'Sin puntaje numérico',
            labelColor: profile ? 'text-steam-blue' : 'text-steam-muted',
          };

    aggregates.push({
      workKey,
      title: profile?.title || sorted[0]?.title || 'Obra sin título',
      category: normalizeCategory(profile?.category || sorted[0]?.category),
      profile,
      posts: sorted,
      ratedCount: rated.length,
      sumScores,
      averageScore10,
      averagePosPercent: avgPosPercent,
      steamLabel,
      labelColor,
      latestUpdatedAt:
        sorted[0]?.clientUpdatedAt || profile?.clientUpdatedAt || '',
    });
  });

  return aggregates.sort((a, b) => {
    if (b.posts.length !== a.posts.length) {
      return b.posts.length - a.posts.length;
    }
    if ((b.averageScore10 ?? -1) !== (a.averageScore10 ?? -1)) {
      return (b.averageScore10 ?? -1) - (a.averageScore10 ?? -1);
    }
    return (b.latestUpdatedAt || '').localeCompare(a.latestUpdatedAt || '');
  });
}
