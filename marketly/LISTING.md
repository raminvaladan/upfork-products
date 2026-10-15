# Marketly on UpFork

Marketly is already listed (Pro plan). This adds its **Code & live preview**: Admin → Products → Marketly → Code, then
drop `marketly.zip` (or this folder) on the editor. With `registry/` there, only it is imported.

| What | Value |
| --- | --- |
| Files | 94 installed (`registry/`, made by `pnpm registry`): the 8 pages in `app/`, the components in `components/marketly/`, the data layer in `lib/marketly/` |
| Demos | `default` (the landing page), `markets`, `pricing`, `brokers`, `ideas`, `features`; all full page, and the links inside them open the other pages in the preview |
| Styles | `registry/app/globals.css` (Marketly's tokens; dark theme on the `dark` class) |
| Assets | 40, found from the code: the Earth textures, posters, idea pictures, avatar and 25 round flags (`public/flags/`) |
| Preview font | System (Marketly's text is a system font stack; its headlines load Plus Jakarta Sans themselves) |
| Extra downloads | keep the 1.0.0 ZIP release as it is |

Checked with the site's importer and builder (2.1 MB preview, no warnings) and against the real app at 1440 px: all six
pages match it.
