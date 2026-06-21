# Book Translator

Загрузи EPUB, выбери язык, получи переведённый EPUB с сохранённой структурой. Перевод через твой собственный DeepL ключ (BYOK — Bring Your Own Key).

**Live (после деплоя):** https://book-translator.bimross.com

## Как это устроено

- Полностью client-side EPUB парсинг через JSZip — твой файл никуда не уходит с твоей машины (кроме самих текстовых строк, которые идут в DeepL через прокси).
- DeepL ключ хранится в твоём `localStorage`, на сервер не сохраняется. Запросы к DeepL идут через `/api/translate` потому что у DeepL нет CORS для браузера.
- На входе EPUB → распаковываем zip → для каждого xhtml/html файла парсим DOM → собираем text-ноды (пропуская `<script>/<style>/<code>/<pre>`) → батчим в DeepL пачками по ~40 строк → подменяем nodeValue → сериализуем обратно → пакуем в новый EPUB.
- Структура (главы, абзацы, теги, css, картинки, шрифты) сохраняется автоматически потому что мы трогаем только text-ноды.

## Что НЕ работает в v0

- Только EPUB. PDF / DOCX будут в v1.
- Только DeepL. Gemini / OpenAI / Groq добавятся как дропдаун в v1.
- Translation cache отсутствует — если запустить тот же файл дважды, он переведётся дважды (и съест дважды квоту).

## Получить DeepL ключ

1. https://www.deepl.com/signup?cta=free-api
2. Free план: 500 000 символов/месяц, карта не нужна, ключ заканчивается на `:fx`
3. Вставь его на главной странице, он сохранится в твоём браузере

## Dev

```sh
npm install
npm run dev    # http://localhost:3000
npm run build
```

## Deploy

`git tag v0.X.Y && git push --tags` → GitHub Actions собирает образ → Docker Hub `geeemoney/book-translator` → auto-PR в `BimRoss/rancher-admin` через `gitops-release.yml@v1`.

Первый раз нужно вручную внести манифесты из `deploy/rancher-admin/` в `BimRoss/rancher-admin` — см. `deploy/rancher-admin/README.md`.
