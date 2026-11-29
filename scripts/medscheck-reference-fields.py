"""Writes the field list of the four Ministry MedsCheck forms to
docs/reference/medscheck-ministry-forms/fields.json.

The Ministry's forms are encrypted, which the app's PDF library cannot open,
so the tests check the app against this list instead of the files. The forms
are decrypted in memory only; no unlocked ministry file is written.

Needs pypdf:  python3 -I scripts/medscheck-reference-fields.py
"""
import hashlib, json, re, sys
from pathlib import Path
import xml.etree.ElementTree as ET
from pypdf import PdfReader

X = "{http://www.xfa.org/schema/xfa-template/3.3/}"
HERE = Path(__file__).resolve().parent.parent
REFERENCE = HERE / "docs" / "reference" / "medscheck-ministry-forms"
FORMS = {"4975-47e": "Acknowledgement", "4967-47e": "Worksheet", "4968-47e": "Record", "4976-47e": "Notification"}


def text(el):
    return " ".join("".join(el.itertext()).split()) if el is not None else ""


def fields(root):
    out, stack = [], []

    def walk(el):
        for ch in el:
            if ch.tag == X + "pageArea":
                continue
            if ch.tag not in (X + "subform", X + "exclGroup", X + "field"):
                continue
            name = ch.get("name")
            if ch.tag == X + "field":
                if name:
                    ui = ch.find(X + "ui")
                    ui_kind = list(ui)[0].tag.replace(X, "") if ui is not None and len(list(ui)) else "?"
                    bind = ch.find(X + "bind")
                    bound = not (bind is not None and bind.get("match") == "none")
                    if ui_kind != "button" and bound:
                        cap = ch.find(X + "caption")
                        out.append({"path": ".".join(stack + [name]), "kind": ui_kind, "caption": text(cap), "readOnly": ch.get("access") == "readOnly"})
                continue
            if ch.tag == X + "exclGroup" and name:
                cap = ch.find(X + "caption")
                out.append({"path": ".".join(stack + [name]), "kind": "exclGroup", "caption": text(cap), "readOnly": False})
            if name:
                stack.append(name)
                walk(ch)
                stack.pop()
            else:
                walk(ch)

    walk(root)
    for f in out:
        f["path"] = re.sub(r"^form1\.", "", f["path"])
    return out


result = {}
for form, label in FORMS.items():
    pdf = REFERENCE / f"{form}.pdf"
    reader = PdfReader(pdf)
    if reader.is_encrypted:
        reader.decrypt("")
    xfa = reader.trailer["/Root"]["/AcroForm"].get_object()["/XFA"]
    names = [str(xfa[i]) for i in range(0, len(xfa), 2)]
    template = xfa[2 * names.index("template") + 1].get_object().get_data()
    result[form] = {
        "name": label,
        "ministryFileSha256": hashlib.sha256(pdf.read_bytes()).hexdigest(),
        "fields": fields(ET.fromstring(template)),
    }
(REFERENCE / "fields.json").write_text(json.dumps(result, indent=1, ensure_ascii=False) + "\n")
print({form: len(v["fields"]) for form, v in result.items()})
