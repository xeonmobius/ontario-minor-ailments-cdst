# Ministry MedsCheck forms: reference files and shipped templates

## Reference files (this folder)

The four files `4975-47e.pdf`, `4967-47e.pdf`, `4968-47e.pdf`, `4976-47e.pdf` are the
Ontario Ministry of Health's own MedsCheck forms, edition 2022/11, downloaded
unmodified from the Central Forms Repository (forms.mgcs.gov.on.ca). They are kept
as the reference the app is checked against. Three of them are encrypted by the
Ministry with a permissions password, which the app's PDF library cannot open.
They are never served to the browser.

`fields.json` lists every field of each Ministry form. It is generated from these
files by `scripts/medscheck-reference-fields.py`, which decrypts them in memory
only and writes no unlocked file. `ministryFileSha256` in it identifies the exact
file each list came from.

## Shipped templates (`public/medscheck/`)

| Form | What ships | Why |
|---|---|---|
| 4975-47e Acknowledgement | Static artwork, unlocked, no boxes | The Ministry's file is encrypted |
| 4967-47e Worksheet | Static artwork, unlocked, no boxes | The Ministry's file is encrypted |
| 4968-47e Record | The Ministry's own file, unmodified | The Ministry publishes it unlocked; it takes values through its data section |
| 4976-47e Notification | Static artwork, unlocked, no boxes | The Ministry's file is encrypted |

The static artwork is a straight print of each Ministry form, carrying only the
Ministry's own print: wording, layout and the King's Printer line. The boxes are
added by the app when the form is filled, at positions taken from the Ministry's
template and measured on the Ministry's printed lines.

### How the artwork was checked against the Ministry's forms

- **Wording:** every word of the Ministry's template appears in the artwork, with
  nothing added, for all four forms.
- **Layout:** every word sits within about two points of its place in a second,
  independently produced copy of the same form.
- **Logos:** each logo is the Ministry's own image file, taken from the Ministry's
  PDF; the print had re-compressed copies.
- **Metadata:** nothing identifying the source of the print. Author is
  "Ontario Ministry of Health".

Not checked by machine, because the Ministry's dynamic forms cannot be rendered
on the development machine: a side-by-side look at the artwork and the Ministry's
form in Adobe Acrobat. That check is still to be done.
