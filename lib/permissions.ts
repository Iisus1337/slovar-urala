/**
 * Роли и права доступа «Словаря Урала» — единый источник истины для интерфейса.
 *
 * Иерархия: гость → ученик → преподаватель → контент-менеджер → администратор.
 * Каждая следующая роль включает возможности предыдущей, поэтому права задаются
 * минимальным рангом, а не длинными списками на каждую роль.
 *
 * Правила Firestore проверяют те же роли самостоятельно — интерфейс лишь
 * скрывает недоступное и не даёт случайно зайти не туда.
 */

export type Role = 'student' | 'teacher' | 'content_manager' | 'admin';

export type Permission =
  // доступно всем, включая гостя
  | 'read_articles'
  | 'use_search'
  | 'use_map'
  | 'take_exercises'
  | 'use_local_progress'
  // ученик и выше
  | 'sync_progress'
  | 'keep_notes'
  | 'save_words'
  | 'report_typo'
  | 'use_reviews'
  // преподаватель и выше
  | 'create_lessons'
  | 'create_quizzes'
  | 'export_cards'
  // контент-менеджер и выше
  | 'edit_articles'
  | 'publish_articles'
  | 'view_reports'
  // администратор
  | 'manage_roles'
  | 'manage_invites'
  | 'export_backup';

export const ROLE_RANK: Record<Role, number> = {
  student: 1,
  teacher: 2,
  content_manager: 3,
  admin: 4,
};

const ROLE_LABELS: Record<Role, string> = {
  student: 'Ученик',
  teacher: 'Преподаватель',
  content_manager: 'Контент-менеджер',
  admin: 'Администратор',
};

/** Возможности, которые не требуют входа в аккаунт. */
const PUBLIC_PERMISSIONS: readonly Permission[] = [
  'read_articles',
  'use_search',
  'use_map',
  'take_exercises',
  'use_local_progress',
];

/** Минимальный ранг для каждого закрытого права. */
const MIN_RANK: Partial<Record<Permission, number>> = {
  sync_progress: ROLE_RANK.student,
  keep_notes: ROLE_RANK.student,
  save_words: ROLE_RANK.student,
  report_typo: ROLE_RANK.student,
  use_reviews: ROLE_RANK.student,
  create_lessons: ROLE_RANK.teacher,
  create_quizzes: ROLE_RANK.teacher,
  export_cards: ROLE_RANK.teacher,
  edit_articles: ROLE_RANK.content_manager,
  publish_articles: ROLE_RANK.content_manager,
  view_reports: ROLE_RANK.content_manager,
  manage_roles: ROLE_RANK.admin,
  manage_invites: ROLE_RANK.admin,
  export_backup: ROLE_RANK.admin,
};

/**
 * Старое имя роли «контент-менеджера» — editor: документы, выданные до
 * перехода на новые роли, продолжают работать.
 */
export function normalizeRole(value: unknown): Role | null {
  if (value === 'student' || value === 'teacher' || value === 'content_manager' || value === 'admin') {
    return value;
  }
  if (value === 'editor') return 'content_manager';
  return null;
}

export function hasPermission(role: Role | null, permission: Permission): boolean {
  if (PUBLIC_PERMISSIONS.includes(permission)) return true;
  const required = MIN_RANK[permission];
  if (!required) return false;
  return role !== null && ROLE_RANK[role] >= required;
}

/** Самая сильная из нескольких ролей — профиль может опережать legacy-документ. */
export function highestRole(...roles: (Role | null | undefined)[]): Role | null {
  let result: Role | null = null;
  for (const role of roles) {
    if (!role) continue;
    if (!result || ROLE_RANK[role] > ROLE_RANK[result]) result = role;
  }
  return result;
}

export function roleLabel(role: Role | null): string {
  return role ? ROLE_LABELS[role] : 'Гость';
}
