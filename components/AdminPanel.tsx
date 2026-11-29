'use client';

import { useEffect, useState } from 'react';
import { createInvite, deleteInvite, revokeRole, roleErrorText, subscribeInvites, subscribeRoles, type InviteDoc, type RoleDoc } from '@/lib/roles';

/** Управление доступом: приглашения по почте и список сотрудников редакции. */
export default function AdminPanel({ uid, email }: { uid: string; email: string }) {
  const [invites, setInvites] = useState<InviteDoc[]>([]);
  const [roles, setRoles] = useState<(RoleDoc & { uid: string })[]>([]);
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');

  useEffect(() => {
    const stopInvites = subscribeInvites(setInvites);
    const stopRoles = subscribeRoles(setRoles);
    return () => {
      stopInvites();
      stopRoles();
    };
  }, []);

  const onInvite = async () => {
    const target = value.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(target)) {
      setError('Введите почту контент-менеджера, например ivan@school.ru');
      return;
    }
    setBusy(true);
    setError('');
    setDone('');
    try {
      await createInvite(target, email);
      setValue('');
      setDone(`Доступ выдан. Пусть сотрудник зарегистрируется на сайте с почтой ${target} — роль появится автоматически.`);
    } catch (caught) {
      setError(roleErrorText(caught, 'Не удалось выдать доступ.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="admin">
      <section className="admin__card">
        <h2>Доступ к конструктору</h2>
        <p className="admin__lead">
          Впишите почту сотрудника — он регистрируется на сайте с этой почтой и сразу получает доступ к добавлению и
          правке статей. Свой аккаунт администратора не отзывайте.
        </p>
        <label className="field">
          <span>Почта контент-менеджера</span>
          <input
            type="email"
            value={value}
            placeholder="ivan@school.ru"
            onChange={(event) => setValue(event.target.value)}
          />
        </label>
        <div className="admin__actions">
          <button type="button" className="btn btn--accent" onClick={onInvite} disabled={busy}>
            {busy ? 'Выдаём…' : 'Выдать доступ'}
          </button>
        </div>
        {error ? <p className="form-note form-note--error">{error}</p> : null}
        {done ? <p className="form-note form-note--ok">{done}</p> : null}
      </section>

      {invites.length > 0 ? (
        <section className="admin__card">
          <h2>Ожидают регистрации</h2>
          <ul className="admin__list">
            {invites.map((invite) => (
              <li key={invite.email}>
                <span>{invite.email}</span>
                <button type="button" className="cabinet__remove" onClick={() => deleteInvite(invite.email)}>
                  Отозвать
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="admin__card">
        <h2>Редакция</h2>
        {roles.length === 0 ? (
          <p className="admin__lead">Роли пока никому не выданы.</p>
        ) : (
          <ul className="admin__list">
            {roles.map((role) => (
              <li key={role.uid}>
                <span>
                  {role.email}
                  <em className="admin__role">{role.role === 'admin' ? 'администратор' : 'контент-менеджер'}</em>
                </span>
                {role.uid === uid ? (
                  <span className="admin__self">это вы</span>
                ) : (
                  <button type="button" className="cabinet__remove" onClick={() => revokeRole(role.uid)}>
                    Отозвать
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
