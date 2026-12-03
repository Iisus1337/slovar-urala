'use client';

import { useEffect, useMemo, useState } from 'react';
import { roleLabel, ROLE_RANK, type Role } from '@/lib/permissions';
import {
  STAFF_ROLES,
  createInvite,
  deleteInvite,
  roleErrorText,
  subscribeInvites,
  subscribeStaff,
  updateUserRole,
  type InviteDoc,
  type StaffDoc,
  type StaffRole,
} from '@/lib/roles';

/** Роли, которые может выставить администратор в строке пользователя. */
const ROLE_OPTIONS: Role[] = ['student', 'teacher', 'content_manager', 'admin'];

/** Управление доступом: роли пользователей и приглашения по почте. */
export default function AdminPanel({ uid, email }: { uid: string; email: string }) {
  const [staff, setStaff] = useState<StaffDoc[]>([]);
  const [invites, setInvites] = useState<InviteDoc[]>([]);
  const [value, setValue] = useState('');
  const [inviteRole, setInviteRole] = useState<StaffRole>('teacher');
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState('');

  useEffect(() => {
    const stopStaff = subscribeStaff(setStaff, () =>
      setError('Не удалось загрузить список пользователей. Проверьте правила Firestore.'),
    );
    const stopInvites = subscribeInvites(setInvites);
    return () => {
      stopStaff();
      stopInvites();
    };
  }, []);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? staff.filter(
          (item) => item.email.toLowerCase().includes(q) || item.name.toLowerCase().includes(q),
        )
      : staff.filter((item) => item.role !== 'student');
    return [...list].sort(
      (a, b) => ROLE_RANK[b.role] - ROLE_RANK[a.role] || a.email.localeCompare(b.email),
    );
  }, [staff, query]);

  const onInvite = async () => {
    const target = value.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(target)) {
      setError('Введите почту преподавателя, например ivan@school.ru');
      return;
    }
    setBusy('invite');
    setError('');
    setDone('');
    try {
      await createInvite(target, inviteRole, email);
      setValue('');
      setDone(
        `Приглашение сохранено: после входа с почтой ${target} появится роль «${roleLabel(inviteRole)}».`,
      );
    } catch (caught) {
      setError(roleErrorText(caught, 'Не удалось выдать приглашение.'));
    } finally {
      setBusy('');
    }
  };

  const onChangeRole = async (item: StaffDoc, next: Role) => {
    if (next === item.role || busy) return;
    setBusy(item.uid);
    setError('');
    setDone('');
    try {
      await updateUserRole(item.uid, next);
      setDone(
        next === 'student'
          ? `Доступ ${item.email || item.name} снят: теперь это ученик.`
          : `${item.email || item.name}: роль «${roleLabel(next)}».`,
      );
    } catch (caught) {
      setError(roleErrorText(caught, 'Не удалось изменить роль.'));
    } finally {
      setBusy('');
    }
  };

  return (
    <div className="admin">
      <section className="admin__card">
        <h2>Пригласить преподавателя</h2>
        <p className="admin__lead">
          Впишите почту — сотрудник регистрируется на сайте с этой почтой и сразу получает выбранную роль.
          Преподаватель собирает уроки и мини-тесты, контент-менеджер редактирует статьи, администратор
          управляет ролями.
        </p>
        <div className="admin__invite">
          <label className="field">
            <span>Почта сотрудника</span>
            <input
              type="email"
              value={value}
              placeholder="ivan@school.ru"
              onChange={(event) => setValue(event.target.value)}
            />
          </label>
          <label className="field">
            <span>Роль</span>
            <select
              className="admin__select"
              value={inviteRole}
              onChange={(event) => {
                const next = event.target.value as StaffRole;
                if ((STAFF_ROLES as string[]).includes(next)) setInviteRole(next);
              }}
            >
              {STAFF_ROLES.map((role) => (
                <option key={role} value={role}>
                  {roleLabel(role)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="admin__actions">
          <button type="button" className="btn btn--accent" onClick={onInvite} disabled={busy === 'invite'}>
            {busy === 'invite' ? 'Выдаём…' : 'Пригласить'}
          </button>
        </div>
        {error ? <p className="form-note form-note--error">{error}</p> : null}
        {done ? <p className="form-note form-note--ok">{done}</p> : null}
      </section>

      {invites.length > 0 ? (
        <section className="admin__card">
          <h2>Ожидают входа</h2>
          <p className="admin__lead">
            Роль появится, когда человек войдёт на сайт с этой почтой. Приглашение можно отозвать заранее.
          </p>
          <ul className="admin__list">
            {invites.map((invite) => (
              <li key={invite.email}>
                <span>
                  {invite.email}
                  <em className="admin__role">{roleLabel(invite.role)}</em>
                </span>
                <button type="button" className="cabinet__remove" onClick={() => deleteInvite(invite.email)}>
                  Отозвать
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="admin__card">
        <h2>Роли пользователей</h2>
        <p className="admin__lead">
          Роль меняется сразу — перезагружать сайт сотруднику не нужно. Чтобы найти ученика, впишите его
          почту или имя.
        </p>
        <label className="field admin__search">
          <span>Найти пользователя</span>
          <input
            type="search"
            value={query}
            placeholder="Почта или имя"
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        {visible.length === 0 ? (
          <p className="admin__lead">
            {query.trim()
              ? 'Никого не нашли — проверьте написание почты.'
              : 'Роли пока никому не выданы. Пригласите преподавателя или найдите ученика по почте.'}
          </p>
        ) : (
          <ul className="admin__list">
            {visible.map((item) => (
              <li key={item.uid}>
                <span className="admin__person">
                  {item.email || item.name || 'Без почты'}
                  {item.name ? <small className="admin__name">{item.name}</small> : null}
                </span>
                {item.uid === uid ? (
                  <span className="admin__self">это вы · {roleLabel(item.role)}</span>
                ) : (
                  <select
                    className="admin__select"
                    value={item.role}
                    disabled={busy === item.uid}
                    onChange={(event) => {
                      const next = event.target.value as Role;
                      if (ROLE_OPTIONS.includes(next)) void onChangeRole(item, next);
                    }}
                  >
                    {ROLE_OPTIONS.map((role) => (
                      <option key={role} value={role}>
                        {roleLabel(role)}
                      </option>
                    ))}
                  </select>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
