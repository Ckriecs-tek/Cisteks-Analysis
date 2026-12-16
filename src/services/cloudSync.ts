import type {User} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import {db, handleFirestoreError, OperationType} from '../firebase';
import type {
  CommunityPost,
  InternetWorkCandidate,
  ReviewItem,
  WorkProfile,
  WorkspaceState,
} from '../types/review';
import {
  buildWorkKey,
  buildWorkProfileId,
  calculateMetricsForTab,
  normalizeCategory,
  normalizeReviewItem,
} from '../utils/reviewEngine';

function clampString(val: unknown, max: number): string {
  const s = typeof val === 'string' ? val : String(val ?? '');
  return s.slice(0, max);
}

function sanitizeId(id: string, fallbackPrefix: string): string {
  const clean = id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return clean.length > 0 ? clean : `${fallbackPrefix}_${Date.now()}`;
}

function buildSanitizedReviewFields(uid: string, review: ReviewItem) {
  const norm = normalizeReviewItem(review);
  const metrics = calculateMetricsForTab(norm);
  const safeId = sanitizeId(norm.id, 'rev');
  const title = (norm.title || '').trim() || `${norm.category} sin título`;

  return {
    id: safeId,
    ownerId: uid,
    title: clampString(title, 250),
    category: norm.category,
    platform: clampString(norm.platform, 150),
    genre: clampString(norm.genre, 150),
    duration: clampString(norm.duration, 150),
    isCompleted: Boolean(norm.isCompleted),
    includeSessionsInManual: Boolean(norm.includeSessionsInManual),
    generationMode: norm.generationMode,
    verdictText: clampString(norm.verdictText, 50000),
    sessions: (norm.sessions || []).slice(0, 200).map((s, i) => ({
      id: clampString(s.id || `ses_${i}`, 80),
      number: Number(s.number) || i + 1,
      date: clampString(s.date, 60),
      progress: clampString(s.progress, 200),
      notes: clampString(s.notes, 2000),
    })),
    sections: (norm.sections || []).slice(0, 50).map((s, i) => ({
      id: clampString(s.id || `sec_${i}`, 80),
      icon: clampString(s.icon || '🎮', 12),
      title: clampString(s.title, 120),
      rating: clampString(s.rating, 10),
      content: clampString(s.content, 4000),
    })),
    positives: (norm.positives || []).slice(0, 100).map((p, i) => ({
      id: clampString(p.id || `pt_${i}`, 80),
      text: clampString(p.text, 500),
      weight: Math.min(5, Math.max(1, Number(p.weight) || 3)),
    })),
    negatives: (norm.negatives || []).slice(0, 100).map((n, i) => ({
      id: clampString(n.id || `pt_${i}`, 80),
      text: clampString(n.text, 500),
      weight: Math.min(5, Math.max(1, Number(n.weight) || 3)),
    })),
    score10:
      metrics.score10 !== null
        ? Math.min(10, Math.max(0, Number(metrics.score10)))
        : null,
    steamLabel: clampString(metrics.steamLabel, 80),
    posPercent: Math.min(100, Math.max(0, Math.round(metrics.posPercent))),
    negPercent: Math.min(100, Math.max(0, Math.round(metrics.negPercent))),
    clientUpdatedAt: clampString(
      norm.updatedAt || new Date().toISOString(),
      50,
    ),
  };
}

export async function ensureUserProfile(
  user: User,
  lastBackupLabel = '',
): Promise<{lastBackupLabel: string; tutorialCompleted: boolean}> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        email: clampString(user.email || '', 320),
        displayName: clampString(user.displayName || 'Usuario Google', 120),
        photoURL: clampString(user.photoURL || '', 500),
        lastBackupLabel: clampString(lastBackupLabel, 80),
        tutorialCompleted: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return {lastBackupLabel, tutorialCompleted: false};
    } else {
      const existingData = snap.data();
      const nextBackup = lastBackupLabel || existingData.lastBackupLabel || '';
      const tutorialCompleted = Boolean(existingData.tutorialCompleted);
      await updateDoc(ref, {
        email: clampString(user.email || existingData.email || '', 320),
        displayName: clampString(
          user.displayName || existingData.displayName || 'Usuario Google',
          120,
        ),
        photoURL: clampString(user.photoURL || existingData.photoURL || '', 500),
        lastBackupLabel: clampString(nextBackup, 80),
        tutorialCompleted,
        updatedAt: serverTimestamp(),
      });
      return {lastBackupLabel: nextBackup, tutorialCompleted};
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function markTutorialCompletedInCloud(
  user: User,
): Promise<void> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const existingData = snap.data();
      await updateDoc(ref, {
        email: clampString(user.email || existingData.email || '', 320),
        displayName: clampString(
          user.displayName || existingData.displayName || 'Usuario Google',
          120,
        ),
        photoURL: clampString(user.photoURL || existingData.photoURL || '', 500),
        lastBackupLabel: clampString(existingData.lastBackupLabel || '', 80),
        tutorialCompleted: true,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveReviewToCloud(
  uid: string,
  review: ReviewItem,
): Promise<void> {
  const fields = buildSanitizedReviewFields(uid, review);
  const path = `users/${uid}/reviews/${fields.id}`;
  const ref = doc(db, 'users', uid, 'reviews', fields.id);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ...fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const {id: _id, ownerId: _ownerId, ...updatable} = fields;
      await updateDoc(ref, {
        ...updatable,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteReviewFromCloud(
  uid: string,
  reviewId: string,
): Promise<void> {
  const safeId = sanitizeId(reviewId, 'rev');
  const path = `users/${uid}/reviews/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'reviews', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveWorkspaceToCloud(
  uid: string,
  workspace: WorkspaceState,
): Promise<void> {
  const path = `users/${uid}/workspace/active`;
  const ref = doc(db, 'users', uid, 'workspace', 'active');
  const safeTabs = (workspace.tabs || [])
    .slice(0, 20)
    .map((tab) => buildSanitizedReviewFields(uid, tab));

  if (safeTabs.length === 0) return;

  const safeIndex = Math.min(
    Math.max(0, Math.trunc(workspace.activeTabIndex || 0)),
    safeTabs.length - 1,
  );

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ownerId: uid,
        activeTabIndex: safeIndex,
        tabs: safeTabs,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        activeTabIndex: safeIndex,
        tabs: safeTabs,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadUserWorkspaceFromCloud(
  uid: string,
): Promise<WorkspaceState | null> {
  const path = `users/${uid}/workspace/active`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'workspace', 'active'));
    if (!snap.exists()) return null;
    const data = snap.data();
    if (!Array.isArray(data.tabs) || data.tabs.length === 0) return null;
    const tabs = data.tabs.map((t: Partial<ReviewItem>) =>
      normalizeReviewItem(t),
    );
    const activeTabIndex = Math.min(
      Math.max(0, Number(data.activeTabIndex) || 0),
      tabs.length - 1,
    );
    return {tabs, activeTabIndex};
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function subscribeToUserWorkspace(
  uid: string,
  onData: (workspace: WorkspaceState) => void,
  onError: (err: unknown) => void,
): Unsubscribe {
  const path = `users/${uid}/workspace/active`;
  const ref = doc(db, 'users', uid, 'workspace', 'active');
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) return;
      const data = snap.data();
      if (!Array.isArray(data.tabs) || data.tabs.length === 0) return;
      const tabs = data.tabs.map((t: Partial<ReviewItem>) =>
        normalizeReviewItem(t),
      );
      const activeTabIndex = Math.min(
        Math.max(0, Number(data.activeTabIndex) || 0),
        tabs.length - 1,
      );
      onData({tabs, activeTabIndex});
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped);
      }
    },
  );
}

export async function fetchUserReviewsOnce(uid: string): Promise<ReviewItem[]> {
  const path = `users/${uid}/reviews`;
  try {
    const q = query(
      collection(db, 'users', uid, 'reviews'),
      where('ownerId', '==', uid),
      limit(200),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return normalizeReviewItem({
          ...data,
          updatedAt:
            typeof data.clientUpdatedAt === 'string'
              ? data.clientUpdatedAt
              : new Date().toISOString(),
        } as Partial<ReviewItem>);
      })
      .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeToUserReviews(
  uid: string,
  onData: (reviews: ReviewItem[]) => void,
  onError: (err: unknown) => void,
): Unsubscribe {
  const path = `users/${uid}/reviews`;
  const q = query(
    collection(db, 'users', uid, 'reviews'),
    where('ownerId', '==', uid),
    limit(200),
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => {
          const data = d.data();
          return normalizeReviewItem({
            ...data,
            updatedAt:
              typeof data.clientUpdatedAt === 'string'
                ? data.clientUpdatedAt
                : new Date().toISOString(),
          } as Partial<ReviewItem>);
        })
        .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped);
      }
    },
  );
}

// ==========================================
// PERFILES COMPARTIDOS DE OBRAS (INTERNET + COMUNIDAD)
// ==========================================
export async function upsertWorkProfile(
  user: User,
  candidate: InternetWorkCandidate,
): Promise<WorkProfile> {
  const normCategory = normalizeCategory(candidate.category);
  const cleanTitle = clampString((candidate.title || '').trim(), 250);
  if (!cleanTitle) {
    throw new Error('Title is required to create a work profile');
  }
  const profileId = buildWorkProfileId(cleanTitle, normCategory);
  const workKey = buildWorkKey(cleanTitle, normCategory);
  const path = `workProfiles/${profileId}`;
  const ref = doc(db, 'workProfiles', profileId);

  const safeSources = (candidate.sourceUrls || []).slice(0, 8).map((s) => ({
    title: clampString(s.title || s.url || 'Fuente', 200),
    url: clampString(s.url || '', 500),
  }));

  const payload = {
    id: profileId,
    workKey,
    title: cleanTitle,
    category: normCategory,
    platform: clampString(candidate.platform || '', 150),
    genre: clampString(candidate.genre || '', 150),
    releaseInfo: clampString(candidate.releaseInfo || '', 150),
    summary: clampString(candidate.summary || '', 2000),
    officialUrl: clampString(candidate.officialUrl || '', 500),
    sourceUrls: safeSources,
    createdByUid: user.uid,
    createdByName: clampString(user.displayName || 'Analista', 120) || 'Analista',
    isPublished: true as const,
    clientUpdatedAt: new Date().toISOString().slice(0, 50),
  };

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return payload;
    }

    const existing = snap.data();
    if (existing.createdByUid === user.uid) {
      const {
        id: _id,
        workKey: _wk,
        createdByUid: _uid,
        createdByName: _name,
        isPublished: _pub,
        ...updatable
      } = payload;
      await updateDoc(ref, {
        ...updatable,
        summary: payload.summary || clampString(existing.summary || '', 2000),
        officialUrl:
          payload.officialUrl || clampString(existing.officialUrl || '', 500),
        sourceUrls:
          payload.sourceUrls.length > 0
            ? payload.sourceUrls
            : Array.isArray(existing.sourceUrls)
              ? existing.sourceUrls.slice(0, 8)
              : [],
        updatedAt: serverTimestamp(),
      });
      return payload;
    }

    return {
      id: String(existing.id || profileId),
      workKey: String(existing.workKey || workKey),
      title: String(existing.title || cleanTitle),
      category: normalizeCategory(existing.category),
      platform: String(existing.platform || ''),
      genre: String(existing.genre || ''),
      releaseInfo: String(existing.releaseInfo || ''),
      summary: String(existing.summary || ''),
      officialUrl: String(existing.officialUrl || ''),
      sourceUrls: Array.isArray(existing.sourceUrls) ? existing.sourceUrls : [],
      createdByUid: String(existing.createdByUid || ''),
      createdByName: String(existing.createdByName || 'Analista'),
      isPublished: true,
      clientUpdatedAt: String(existing.clientUpdatedAt || ''),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeToWorkProfiles(
  onData: (profiles: WorkProfile[]) => void,
  onError: (err: unknown) => void,
): Unsubscribe {
  const path = 'workProfiles';
  const q = query(
    collection(db, 'workProfiles'),
    where('isPublished', '==', true),
    limit(200),
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: WorkProfile[] = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: String(data.id || d.id),
            workKey: String(data.workKey || ''),
            title: String(data.title || 'Sin título'),
            category: normalizeCategory(data.category),
            platform: String(data.platform || ''),
            genre: String(data.genre || ''),
            releaseInfo: String(data.releaseInfo || ''),
            summary: String(data.summary || ''),
            officialUrl: String(data.officialUrl || ''),
            sourceUrls: Array.isArray(data.sourceUrls) ? data.sourceUrls : [],
            createdByUid: String(data.createdByUid || ''),
            createdByName: String(data.createdByName || 'Analista'),
            isPublished: true,
            clientUpdatedAt: String(data.clientUpdatedAt || ''),
          };
        })
        .sort((a, b) =>
          (b.clientUpdatedAt || '').localeCompare(a.clientUpdatedAt || ''),
        );
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped);
      }
    },
  );
}

// ==========================================
// SERVIDOR COMUNITARIO PÚBLICO (SIN PII)
// ==========================================
export async function publishReviewToCommunity(
  user: User,
  review: ReviewItem,
): Promise<string> {
  const norm = normalizeReviewItem(review);
  const metrics = calculateMetricsForTab(norm);
  const cleanTitle = (norm.title || '').trim() || `${norm.category} sin título`;
  const reviewId = sanitizeId(norm.id, 'rev');
  const postId = sanitizeId(`${user.uid}_${reviewId}`, 'post');
  const path = `communityReviews/${postId}`;
  const ref = doc(db, 'communityReviews', postId);

  const payload = {
    id: postId,
    reviewId,
    authorUid: user.uid,
    authorName: clampString(user.displayName || 'Analista', 120),
    authorPhotoURL: clampString(user.photoURL || '', 500),
    workKey: buildWorkKey(cleanTitle, norm.category),
    title: clampString(cleanTitle, 250),
    category: norm.category,
    platform: clampString(norm.platform, 150),
    genre: clampString(norm.genre, 150),
    duration: clampString(norm.duration, 150),
    isCompleted: Boolean(norm.isCompleted),
    isPublished: true,
    verdictText: clampString(norm.verdictText, 50000),
    positives: (norm.positives || []).slice(0, 100).map((p, i) => ({
      id: clampString(p.id || `pt_${i}`, 80),
      text: clampString(p.text, 500),
      weight: Math.min(5, Math.max(1, Number(p.weight) || 3)),
    })),
    negatives: (norm.negatives || []).slice(0, 100).map((n, i) => ({
      id: clampString(n.id || `pt_${i}`, 80),
      text: clampString(n.text, 500),
      weight: Math.min(5, Math.max(1, Number(n.weight) || 3)),
    })),
    score10:
      metrics.score10 !== null
        ? Math.min(10, Math.max(0, Number(metrics.score10)))
        : null,
    steamLabel: clampString(metrics.steamLabel, 80),
    posPercent: Math.min(100, Math.max(0, Math.round(metrics.posPercent))),
    negPercent: Math.min(100, Math.max(0, Math.round(metrics.negPercent))),
    clientUpdatedAt: new Date().toISOString().slice(0, 50),
  };

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const {id: _id, reviewId: _revId, authorUid: _uid, ...updatable} = payload;
      await updateDoc(ref, {
        ...updatable,
        updatedAt: serverTimestamp(),
      });
    }

    // Asegurar que exista un perfil compartido para esta obra si el usuario tiene perfil creado
    await upsertWorkProfile(user, {
      title: cleanTitle,
      category: norm.category,
      platform: norm.platform,
      genre: norm.genre,
      releaseInfo: norm.duration,
      summary: '',
      officialUrl: '',
      sourceUrls: [],
    }).catch(() => undefined);

    return postId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCommunityPost(postId: string): Promise<void> {
  const safeId = sanitizeId(postId, 'post');
  const path = `communityReviews/${safeId}`;
  try {
    await deleteDoc(doc(db, 'communityReviews', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeToCommunityPosts(
  onData: (posts: CommunityPost[]) => void,
  onError: (err: unknown) => void,
): Unsubscribe {
  const path = 'communityReviews';
  const q = query(
    collection(db, 'communityReviews'),
    where('isPublished', '==', true),
    limit(200),
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: CommunityPost[] = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: String(data.id || d.id),
            reviewId: String(data.reviewId || ''),
            authorUid: String(data.authorUid || ''),
            authorName: String(data.authorName || 'Analista'),
            authorPhotoURL: String(data.authorPhotoURL || ''),
            workKey: String(data.workKey || ''),
            title: String(data.title || 'Sin título'),
            category: normalizeCategory(data.category),
            platform: String(data.platform || ''),
            genre: String(data.genre || ''),
            duration: String(data.duration || ''),
            isCompleted: Boolean(data.isCompleted),
            isPublished: true,
            verdictText: String(data.verdictText || ''),
            positives: Array.isArray(data.positives) ? data.positives : [],
            negatives: Array.isArray(data.negatives) ? data.negatives : [],
            score10:
              typeof data.score10 === 'number' ? Number(data.score10) : null,
            steamLabel: String(data.steamLabel || 'Sin datos'),
            posPercent: Number(data.posPercent) || 0,
            negPercent: Number(data.negPercent) || 0,
            clientUpdatedAt: String(data.clientUpdatedAt || ''),
          };
        })
        .sort((a, b) =>
          (b.clientUpdatedAt || '').localeCompare(a.clientUpdatedAt || ''),
        );
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped);
      }
    },
  );
}
