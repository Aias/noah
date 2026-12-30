# /// script
# requires-python = ">=3.12"
# dependencies = ["fonttools[woff]~=4.67.0"]
# ///
import io
import math
import re
import sqlite3
import unicodedata
import urllib.request
import zipfile
from pathlib import Path

from fontTools import subset
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.areaPen import AreaPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.recordingPen import DecomposingRecordingPen, RecordingPen
from fontTools.pens.t2CharStringPen import T2CharStringPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables import otTables as ot
from fontTools.varLib.instancer import instantiateVariableFont

OLD_STANDARD = 'https://mirrors.ctan.org/fonts/oldstandard.zip'
BESLEY = 'https://github.com/google/fonts/raw/85c5cea9da66117723c05bf5d7a7143fd10a411b/ofl/besley/Besley%5Bwght%5D.ttf'
GOOGLE_FONTS = 'https://raw.githubusercontent.com/google/fonts/85c5cea9da66117723c05bf5d7a7143fd10a411b/ofl/'
SAMPLE_FONTS = 'https://raw.githubusercontent.com/google/fonts/d50d12f162efc7bde4ce60f64b03949c56c9f317/ofl/'
DONORS = {
    'notomusic/NotoMusic-Regular.ttf': (0x2669, 0x266A, 0x266D, 0x266E, 0x266F, 0x1D10B, 0x1D110, 0x1D135, 0x1D197, 0x1D198, 0x1D19A, 0x1D1B8),
    'notosanssymbols2/NotoSansSymbols2-Regular.ttf': (0x25B3, 0x261E, 0x2BC9),
    'notosanssymbols/NotoSansSymbols%5Bwght%5D.ttf': (0x2312, 0x26B9, 0x26E2),
    'notosansmath/NotoSansMath-Regular.ttf': (0x221B, 0x223D, 0x23DC, 0x23DD, 0x23E0, 0x23E1),
    'notosansphoenician/NotoSansPhoenician-Regular.ttf': (0x10900,),
    'notoserif/NotoSerif-Regular.ttf': (0x283, 0x1D7A),
    'cardo/Cardo-Regular.ttf': (0x20B0, 0x2125, 0x2609, 0x260A, 0x260B, 0x260C, 0x260D, 0x263F, 0x2640, *range(0x2642, 0x2647), *range(0x2648, 0x2654)),
}
# The typefaces of the type samples, by the class that sets each: a name, a file, and its place on the font's axes.
SAMPLES = {
    'old-english': ('ManufacturingConsent', 'manufacturingconsent/ManufacturingConsent-Regular.ttf', {}),
    'old-style': ('GoudyBookletter', 'goudybookletter1911/GoudyBookletter1911.ttf', {}),
    'french-elzevir': ('PlayfairDisplay', 'playfairdisplay/PlayfairDisplay%5Bwght%5D.ttf', {'wght': 400}),
    'antique': ('ZillaSlab', 'zillaslab/ZillaSlab-Bold.ttf', {}),
    'gothic': ('LibreFranklin', 'librefranklin/LibreFranklin%5Bwght%5D.ttf', {'wght': (400, 700)}),
    'typewriter': ('CourierPrime', 'courierprime/CourierPrime-Regular.ttf', {}),
    'script': ('PinyonScript', 'pinyonscript/PinyonScript-Regular.ttf', {}),
    'german-text': ('GrenzeGotisch', 'grenzegotisch/GrenzeGotisch%5Bwght%5D.ttf', {'wght': 300}),
    'extended': ('RobotoSerif-Extended', 'robotoserif/RobotoSerif%5BGRAD,opsz,wdth,wght%5D.ttf', {'GRAD': 0, 'opsz': 14, 'wdth': 150, 'wght': 300}),
    'ionic': ('Besley-Regular', 'besley/Besley%5Bwght%5D.ttf', {'wght': 400}),
}
# The size of the bold beside that of the text, which `app/(dictionary)/styles.ts` gives it.
BOLD_SCALE = 0.88
APP = Path(__file__).resolve().parents[1] / 'app'
OUT = APP / 'fonts'
# Latin letters and punctuation, for the text of the site itself.
INTERFACE = {*range(0x20, 0x180), *range(0x2010, 0x2050)}
DOTLESS = {0x69: 0x131, 0x6A: 0x237}
BARRED = {0xA792: 'C', 0xA793: 'c'}


def fetch(url):
    with urllib.request.urlopen(url) as response:
        return response.read()


def parts(codepoint):
    return {*map(ord, unicodedata.normalize('NFD', chr(codepoint)))}


def lacking(font):
    cmap = font.getBestCmap().keys()
    return sorted(codepoint for codepoint in dictionary - cmap if not parts(codepoint) <= cmap)


def map_codepoint(font, codepoint, name):
    for table in font['cmap'].tables:
        if table.isUnicode() and (codepoint <= 0xFFFF or table.format in (12, 13)):
            table.cmap[codepoint] = name


def add_glyph(font, codepoint, advance, draw):
    name = f'uni{codepoint:04X}' if codepoint <= 0xFFFF else f'u{codepoint:05X}'
    cff = font['CFF '].cff
    top = cff.topDictIndex[0]
    assert name not in top.CharStrings.charStrings, name
    pen, box = T2CharStringPen(advance, None), BoundsPen(None)
    draw(pen)
    draw(box)
    top.CharStrings.charStringsIndex.append(pen.getCharString(private=top.Private, globalSubrs=cff.GlobalSubrs))
    top.CharStrings.charStrings[name] = len(top.CharStrings.charStringsIndex) - 1
    top.charset.append(name)
    font.setGlyphOrder(top.charset)
    font['hmtx'][name] = (advance, round(box.bounds[0]))
    font['GDEF'].table.GlyphClassDef.classDefs[name] = 3 if unicodedata.combining(chr(codepoint)) else 1
    map_codepoint(font, codepoint, name)


def barred(glyphs, letter, macron):
    """Draws a letter with a bar as heavy as a macron, from outside its back to near its opening."""
    outline, box, bar, area = DecomposingRecordingPen(glyphs), BoundsPen(glyphs), BoundsPen(glyphs), AreaPen(glyphs)
    for pen in (outline, box, area):
        glyphs[letter].draw(pen)
    glyphs[macron].draw(bar)
    left, low, right, high = box.bounds
    weight, middle = bar.bounds[3] - bar.bounds[1], (low + high) / 2
    x0, x1 = round(left - 0.12 * (right - left)), round(right - 0.2 * (right - left))
    y0, y1 = round(middle - weight / 2), round(middle + weight / 2)
    corners = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    start, *others = corners if area.value > 0 else corners[::-1]

    def draw(pen):
        outline.replay(pen)
        pen.moveTo(start)
        for point in others:
            pen.lineTo(point)
        pen.closePath()

    return draw


def patch_old_standard(font):
    cmap, glyphs = font.getBestCmap(), font.getGlyphSet()
    macron, acute, o = cmap[0x304], cmap[0x301], cmap[0x6F]
    lookups = font['GPOS'].table.LookupList.Lookup
    slant = math.tan(math.radians(-font['post'].italicAngle))

    def subtables(kind):
        return [st for lookup in lookups if lookup.LookupType == kind for st in lookup.SubTable]

    def mark_anchor(st, glyph):
        anchor = st.MarkArray.MarkRecord[st.MarkCoverage.glyphs.index(glyph)].MarkAnchor
        return anchor.XCoordinate, anchor.YCoordinate

    def bounds(glyph):
        pen = BoundsPen(glyphs)
        glyphs[glyph].draw(pen)
        return pen.bounds

    ax, ay = mark_anchor(next(st for st in subtables(4) if acute in st.MarkCoverage.glyphs), acute)
    _, acute_bottom, _, acute_top = bounds(acute)
    _, macron_bottom, _, macron_top = bounds(macron)
    width, bottom = macron_top - macron_bottom, acute_bottom
    top = bottom + round(0.62 * (acute_top - acute_bottom))
    x = lambda y: ax + (y - ay) * slant
    tick = [(round(x(bottom) - width / 2), bottom), (round(x(bottom) + width / 2), bottom), (round(x(top) + width / 2), top), (round(x(top) - width / 2), top)]

    def polygon(points):
        def draw(pen):
            pen.moveTo(points[0])
            for point in points[1:]:
                pen.lineTo(point)
            pen.closePath()

        return draw

    add_glyph(font, 0x030D, 0, polygon(tick))
    for st in subtables(4):
        if acute in st.MarkCoverage.glyphs:
            st.MarkCoverage.glyphs.append('uni030D')
            st.MarkArray.MarkRecord.append(st.MarkArray.MarkRecord[st.MarkCoverage.glyphs.index(acute)])
            st.MarkArray.MarkCount += 1
    for st in subtables(6):
        if acute in st.Mark1Coverage.glyphs and macron in st.Mark2Coverage.glyphs:
            acute_record = st.Mark1Array.MarkRecord[st.Mark1Coverage.glyphs.index(acute)]
            perch = st.Mark2Array.Mark2Record[st.Mark2Coverage.glyphs.index(macron)].Mark2Anchor[0]
            gap = perch.YCoordinate + bottom - acute_record.MarkAnchor.YCoordinate - macron_top
            record, record.MarkAnchor = ot.MarkRecord(), ot.Anchor()
            record.Class, record.MarkAnchor.Format = acute_record.Class, 1
            record.MarkAnchor.XCoordinate = acute_record.MarkAnchor.XCoordinate
            record.MarkAnchor.YCoordinate = acute_record.MarkAnchor.YCoordinate + gap - round(width / 4)
            st.Mark1Coverage.glyphs.append('uni030D')
            st.Mark1Array.MarkRecord.append(record)
            st.Mark1Array.MarkCount += 1
            mx, my = mark_anchor(next(s for s in subtables(4) if macron in s.MarkCoverage.glyphs), macron)
            stack = (perch.XCoordinate - mx - record.MarkAnchor.XCoordinate, perch.YCoordinate - my - record.MarkAnchor.YCoordinate)

    macron_letters = {
        glyph: cmap[DOTLESS.get(base, base)]
        for codepoint, glyph in cmap.items()
        if (m := re.fullmatch(r'([0-9A-F]{4,5}) 0304', unicodedata.decomposition(chr(codepoint))))
        and (base := int(m[1], 16)) in cmap
        and DOTLESS.get(base, base) in cmap
    }
    for st in subtables(4):
        if 'uni030D' not in st.MarkCoverage.glyphs:
            continue
        assert st.ClassCount == 1
        tx, ty = mark_anchor(st, 'uni030D')
        pairs = list(zip(st.BaseCoverage.glyphs, st.BaseArray.BaseRecord))
        for glyph, base in macron_letters.items():
            if glyph in st.BaseCoverage.glyphs or base not in st.BaseCoverage.glyphs:
                continue
            base_anchor = st.BaseArray.BaseRecord[st.BaseCoverage.glyphs.index(base)].BaseAnchor[0]
            record, anchor = ot.BaseRecord(), ot.Anchor()
            anchor.Format, anchor.XCoordinate, anchor.YCoordinate = 1, base_anchor.XCoordinate + stack[0] + tx, base_anchor.YCoordinate + stack[1] + ty
            record.BaseAnchor = [anchor]
            pairs.append((glyph, record))
        pairs.sort(key=lambda pair: font.getGlyphID(pair[0]))
        st.BaseCoverage.glyphs, st.BaseArray.BaseRecord = [g for g, _ in pairs], [r for _, r in pairs]
        st.BaseArray.BaseCount = len(pairs)

    base_st = next(st for st in subtables(4) if macron in st.MarkCoverage.glyphs and o in st.BaseCoverage.glyphs)
    mx, my = mark_anchor(base_st, macron)
    o_anchor = base_st.BaseArray.BaseRecord[base_st.BaseCoverage.glyphs.index(o)].BaseAnchor[0]
    advance, middle = font['hmtx'][o][0], sum(bounds(macron)[0::2]) / 2
    outline = RecordingPen()
    glyphs[macron].draw(outline)
    move = lambda p: (round(p[0] - mx + o_anchor.XCoordinate - (advance if p[0] < middle else 0)), round(p[1] - my + o_anchor.YCoordinate))

    def draw_double_macron(pen):
        for operator, points in outline.value:
            getattr(pen, operator)(*map(move, points))

    add_glyph(font, 0x035E, 0, draw_double_macron)

    for codepoint in (0x227, 0x1EBD, 0x1EE5):
        base, mark = (cmap[ord(c)] for c in unicodedata.normalize('NFD', chr(codepoint)))
        st = next(st for st in subtables(4) if mark in st.MarkCoverage.glyphs and base in st.BaseCoverage.glyphs)
        (mx, my), anchor = mark_anchor(st, mark), st.BaseArray.BaseRecord[st.BaseCoverage.glyphs.index(base)].BaseAnchor[0]

        def draw_letter(pen):
            glyphs[base].draw(pen)
            glyphs[mark].draw(TransformPen(pen, (1, 0, 0, 1, anchor.XCoordinate - mx, anchor.YCoordinate - my)))

        add_glyph(font, codepoint, font['hmtx'][base][0], draw_letter)

    for codepoint, letter in BARRED.items():
        add_glyph(font, codepoint, font['hmtx'][cmap[ord(letter)]][0], barred(glyphs, cmap[ord(letter)], macron))

    t, h = cmap[0x74], cmap[0x68]
    _, low, _, high = bounds(cmap[0x331])
    left, right = bounds(t)[0] - font['hmtx'][t][0], bounds(h)[2]
    under = [(round(x + y * slant), y) for x, y in ((left, low), (right, low), (right, high), (left, high))]
    add_glyph(font, 0x035F, 0, polygon(under))


def copy_glyphs(font, donor, codepoints):
    glyphs, cmap = donor.getGlyphSet(), donor.getBestCmap()
    scale = font['OS/2'].sCapHeight / donor['OS/2'].sCapHeight
    for codepoint in codepoints:
        source, outline = glyphs[cmap[codepoint]], DecomposingRecordingPen(glyphs)
        source.draw(outline)
        add_glyph(font, codepoint, round(source.width * scale), lambda pen: outline.replay(TransformPen(pen, (scale, 0, 0, scale, 0, 0))))


def patch_besley(font, donor):
    cmap, donor_cmap, donor_glyphs, glyf = font.getBestCmap(), donor.getBestCmap(), donor.getGlyphSet(), font['glyf']
    scale = font['OS/2'].sCapHeight / donor['OS/2'].sCapHeight

    def add(codepoint, advance, draw):
        name, pen = f'uni{codepoint:04X}', TTGlyphPen(None)
        draw(pen)
        glyf[name] = glyph = pen.glyph()
        glyph.recalcBounds(glyf)
        font['hmtx'][name] = (advance, glyph.xMin)
        cmap[codepoint] = name

    for codepoint, letter in BARRED.items():
        add(codepoint, font['hmtx'][cmap[ord(letter)]][0], barred(font.getGlyphSet(), cmap[ord(letter)], cmap[0xAF]))
    marks = next(st for lookup in font['GPOS'].table.LookupList.Lookup if lookup.LookupType == 4 for st in lookup.SubTable)
    glyphs = font.getGlyphSet()

    def bounds(codepoint):
        pen = BoundsPen(glyphs)
        glyphs[cmap[codepoint]].draw(pen)
        return pen.bounds

    def middle(codepoint):
        return sum(bounds(codepoint)[0::2]) / 2

    def mark_offset(letter, mark):
        if cmap[mark] not in marks.MarkCoverage.glyphs or cmap[letter] not in marks.BaseCoverage.glyphs:
            return round(middle(letter) - middle(mark)), 0
        record = marks.MarkArray.MarkRecord[marks.MarkCoverage.glyphs.index(cmap[mark])]
        anchor = marks.BaseArray.BaseRecord[marks.BaseCoverage.glyphs.index(cmap[letter])].BaseAnchor[record.Class]
        return anchor.XCoordinate - record.MarkAnchor.XCoordinate, anchor.YCoordinate - record.MarkAnchor.YCoordinate

    for codepoint in sorted(dictionary - cmap.keys()):
        letter, *rest = map(ord, unicodedata.normalize('NFD', chr(codepoint)))
        if len(rest) == 1 and cmap.keys() >= {letter, *rest}:
            mark, = rest

            def draw(pen):
                glyphs[cmap[letter]].draw(pen)
                glyphs[cmap[mark]].draw(TransformPen(pen, (1, 0, 0, 1, *mark_offset(letter, mark))))

            add(codepoint, font['hmtx'][cmap[letter]][0], draw)
        elif not parts(codepoint) <= cmap.keys():
            copy = lambda pen: donor_glyphs[donor_cmap[codepoint]].draw(TransformPen(Cu2QuPen(pen, 1), (scale, 0, 0, scale, 0, 0)))
            add(codepoint, round(donor['hmtx'][donor_cmap[codepoint]][0] * scale), copy)
    tabular, advance = font['hmtx']['uniFF11'][0], font['hmtx']['zero'][0]
    pen = TTGlyphPen(font.getGlyphSet())
    pen.addComponent('zero', (1, 0, 0, 1, round((tabular - advance) / 2), 0))
    glyf['uniFF10'] = zero = pen.glyph()
    zero.recalcBounds(glyf)
    font['hmtx']['uniFF10'] = (tabular, zero.xMin)
    font.setGlyphOrder(glyf.glyphOrder)
    FontBuilder(font=font).setupCharacterMap(cmap)

    def anchor(x, y):
        point = ot.Anchor()
        point.Format, point.XCoordinate, point.YCoordinate = 1, round(x), round(y)
        return point

    above, tick = marks.MarkArray.MarkRecord[marks.MarkCoverage.glyphs.index(cmap[0x304])].Class, ot.MarkRecord()
    tick.Class, tick.MarkAnchor = above, anchor(middle(0x30D), bounds(0x30D)[1])
    marks.MarkCoverage.glyphs.append(cmap[0x30D])
    marks.MarkArray.MarkRecord.append(tick)
    marks.MarkArray.MarkCount += 1
    bases = dict(zip(marks.BaseCoverage.glyphs, marks.BaseArray.BaseRecord))
    for letter in map(ord, 'āēīōūĀĒĪŌŪ'):
        record = bases[cmap[letter]] = ot.BaseRecord()
        record.BaseAnchor = [anchor(middle(letter), bounds(letter)[3]) if kind == above else None for kind in range(marks.ClassCount)]
    marks.BaseCoverage.glyphs = sorted(bases, key=font.getGlyphID)
    marks.BaseArray.BaseRecord = [bases[glyph] for glyph in marks.BaseCoverage.glyphs]
    marks.BaseArray.BaseCount = len(bases)


def match_height(font, other):
    """Makes a line of the bold as tall as one of the text around it, so that the marks behind both are level."""
    scale = font['head'].unitsPerEm / other['head'].unitsPerEm / BOLD_SCALE
    for table, names in {'hhea': ('ascent', 'descent'), 'OS/2': ('sTypoAscender', 'sTypoDescender', 'usWinAscent', 'usWinDescent')}.items():
        for name in names:
            setattr(font[table], name, round(getattr(other[table], name) * scale))


def save(font, name, characters):
    # macOS draws the edges of bold letters differently when their glyphs have no names.
    options = subset.Options(layout_features=['*'], name_IDs=['*'], notdef_outline=True, glyph_names=True)
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=characters)
    subsetter.subset(font)
    font.recalcTimestamp = False
    font.flavor = 'woff2'
    font.save(OUT / f'{name}.woff2')


def save_complete(font, name):
    assert not lacking(font), f'{name} lacks {" ".join(map(chr, lacking(font)))}. Add them to DONORS.'
    save(font, name, dictionary | INTERFACE | {codepoint for codepoint in font.getBestCmap() if parts(codepoint) <= dictionary})


with sqlite3.connect(APP.parent / '.next' / 'cache' / 'dictionary.db') as db:
    entries = '\n'.join(entry for (entry,) in db.execute('SELECT data FROM entries'))
dictionary = {*map(ord, entries)} - {0x0A}
for name in ('pronunciation-guide', 'front-matter'):
    dictionary |= {ord(c) for line in (APP.parent / 'src' / f'{name}.jsonl').open() for c in line.rstrip()}
(OUT / 'characters.txt').write_text('\n'.join(map(chr, sorted(dictionary))) + '\n')

archive = zipfile.ZipFile(io.BytesIO(fetch(OLD_STANDARD)))
old_standard = lambda style: TTFont(io.BytesIO(archive.read(f'oldstandard/opentype/OldStandard-{style}.otf')))
donors = {path: TTFont(io.BytesIO(fetch(GOOGLE_FONTS + path))) for path in DONORS}
faces = {style: old_standard(style) for style in ('Regular', 'Italic', 'BoldItalic', 'Bold')}
for style, font in faces.items():
    patch_old_standard(font)
    for path, codepoints in DONORS.items():
        copy_glyphs(font, donors[path], codepoints)
    copy_glyphs(font, faces['Regular'], lacking(font))
variable = fetch(BESLEY)
besley = instantiateVariableFont(TTFont(io.BytesIO(variable)), {'wght': 800})
patch_besley(besley, faces['Bold'])
match_height(besley, faces['Regular'])
for style in ('Regular', 'Italic', 'BoldItalic'):
    save_complete(faces[style], f'OldStandard-{style}')
save_complete(besley, 'Besley-ExtraBold')
semibold = instantiateVariableFont(TTFont(io.BytesIO(variable)), {'wght': 600})
save(semibold, 'Besley-SemiBold-Capitals', range(ord('A'), ord('Z') + 1))

samples = re.findall(r'class=\\"type-([a-z-]+)[^>]*>(?:<strong>)?([^<]*)', entries)
drawn = lambda sample: {ord(c) for name, text in samples if name == sample for c in text}
save(faces['Bold'], 'OldStandard-Bold', drawn('boldface'))
for sample, (name, path, axes) in SAMPLES.items():
    font = TTFont(io.BytesIO(fetch(SAMPLE_FONTS + path)))
    save(instantiateVariableFont(font, axes) if axes else font, name, drawn(sample))
