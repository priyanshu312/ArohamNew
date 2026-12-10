#!/usr/bin/env python3
"""Convert a fragment of the agency's static HTML to JSX.

Usage: html2jsx.py FILE.html [START_REGEX [END_REGEX]] > out.txt
Mechanical only: attribute names, inline styles, void tags, comments,
boolean attributes. Links, handlers and data still get wired by hand.
"""
import re, sys

ATTR = {
    "class": "className", "for": "htmlFor", "tabindex": "tabIndex", "autocomplete": "autoComplete",
    "inputmode": "inputMode", "maxlength": "maxLength", "minlength": "minLength", "readonly": "readOnly",
    "colspan": "colSpan", "rowspan": "rowSpan", "crossorigin": "crossOrigin", "srcset": "srcSet",
    "novalidate": "noValidate", "autofocus": "autoFocus", "enterkeyhint": "enterKeyHint",
    "allowfullscreen": "allowFullScreen", "playsinline": "playsInline", "frameborder": "frameBorder",
    "datetime": "dateTime", "charset": "charSet", "spellcheck": "spellCheck", "contenteditable": "contentEditable",
    "xlink:href": "href",
}
BOOL = {"hidden", "checked", "disabled", "required", "selected", "multiple", "autoplay", "muted", "loop",
        "controls", "open", "novalidate", "readonly", "autofocus", "playsinline", "allowfullscreen", "defer", "async"}
UNCONTROLLED = {"checked": "defaultChecked", "value": "defaultValue", "selected": "defaultValue"}
NUMERIC = {"maxLength", "minLength", "tabIndex", "rows", "cols", "colSpan", "rowSpan", "size", "span", "start"}
VOID = r"area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr"


def camel(s):
    return re.sub(r"-([a-z])", lambda m: m.group(1).upper(), s)


def style_obj(css):
    out = []
    for decl in [d for d in css.split(";") if d.strip()]:
        if ":" not in decl:
            continue
        k, v = decl.split(":", 1)
        k = k.strip()
        key = k if k.startswith("--") else camel(k)
        key = f'"{key}"' if key.startswith("--") else key
        out.append(f'{key}: {repr(v.strip()).replace(chr(39), chr(34))}' if "'" not in v else f'{key}: "{v.strip().replace(chr(34), chr(39))}"')
    return "{{ " + ", ".join(out) + " }}"


def convert_attrs(tag, attrs):
    def one(m):
        name, val = m.group(1), m.group(3)
        low = name.lower()
        if low.startswith("on"):
            return f' data-todo-{low}=""'  # inline handlers are rewired by hand
        if low == "style" and val is not None:
            return f" style={style_obj(val)}"
        if low in BOOL and (val is None or val == "" or val.lower() == low):
            new = ATTR.get(low, camel(low))
            if tag in ("input", "option") and low in ("checked", "selected"):
                new = UNCONTROLLED[low]
            return f" {new}"
        if tag in ("input", "textarea", "select") and low == "value":
            return f' defaultValue="{val}"'
        if low.startswith(("data-", "aria-")):
            return f' {low}="{val}"' if val is not None else f" {low}"
        new = ATTR.get(low) or (camel(low) if "-" in low or ":" in low else name)
        if new in NUMERIC and val is not None and re.fullmatch(r"-?\d+", val):
            return f" {new}={{{val}}}"
        return f' {new}="{val}"' if val is not None else f" {new}"
    return re.sub(r'\s+([a-zA-Z_:][-a-zA-Z0-9_:.]*)(=("([^"]*)"|\'([^\']*)\'|([^\s>]+)))?',
                  lambda m: one(type("M", (), {"group": lambda self, i, m=m: (m.group(1) if i == 1 else (m.group(4) if m.group(4) is not None else m.group(5) if m.group(5) is not None else m.group(6)) if i == 3 else m.group(i))})()),
                  attrs)


def convert(html):
    html = re.sub(r"<!--(.*?)-->", lambda m: "{/*" + m.group(1).replace("*/", "* /") + "*/}", html, flags=re.S)
    html = re.sub(r"<script\b.*?</script>", "", html, flags=re.S)

    def tag(m):
        close, name, attrs, selfclose = m.group(1), m.group(2), m.group(3) or "", m.group(4)
        if close:
            return f"</{name}>"
        attrs = convert_attrs(name.lower(), attrs)
        if re.fullmatch(VOID, name.lower()) or selfclose:
            return f"<{name}{attrs} />"
        return f"<{name}{attrs}>"
    html = re.sub(r"<(/?)([a-zA-Z][a-zA-Z0-9-]*)((?:\s+[^<>]*?)?)\s*(/?)>", tag, html)
    # Curly braces in text would be read as JSX expressions.
    return html


if __name__ == "__main__":
    src = open(sys.argv[1], encoding="utf-8").read()
    if len(sys.argv) > 2:
        start = re.search(sys.argv[2], src, flags=re.S)
        src = src[start.start():]
        if len(sys.argv) > 3:
            end = re.search(sys.argv[3], src, flags=re.S)
            src = src[: end.end()]
    print(convert(src))
