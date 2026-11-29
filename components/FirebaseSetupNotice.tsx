/**
 * Заглушка на случай, когда база ещё не подключена: вместо формы показываем
 * понятную инструкцию, какие переменные окружения нужны сайту.
 */
export default function FirebaseSetupNotice() {
  return (
    <div className="setup-notice">
      <h2>Аккаунты ещё не подключены</h2>
      <p>
        Сайт собирается как статический экспорт, поэтому вход и личный кабинет работают через облачную
        базу Firebase (Authentication + Firestore). Добавьте ключи проекта в файл <code>.env.local</code> и
        перезапустите сборку.
      </p>
      <pre>{`NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=`}</pre>
      <p className="setup-notice__hint">
        Значения — в консоли Firebase: «Настройки проекта» → «Ваши приложения» → конфигурация веб-приложения.
        Не забудьте включить вход по электронной почте и паролю и опубликовать правила Firestore из
        <code> firebase/firestore.rules</code>.
      </p>
    </div>
  );
}
