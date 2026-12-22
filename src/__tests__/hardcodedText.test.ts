import * as ts from 'typescript';

// Projede Node tür tanımları yok; yalnızca gereken iki fonksiyon tanımlanır.
declare const __dirname: string;
const fs = jest.requireActual('fs') as {
  readFileSync(file: string, encoding: 'utf8'): string;
  existsSync(file: string): boolean;
};

const ROOT = `${__dirname}/..`;
const fileOf = (file: string) => `${ROOT}/${file}`;

/** Taranan dosyalar; Görev 8 ve 9 kendi gruplarını ekler. */
const FILES = [
  'app/(tabs)/index.tsx',
  'app/(tabs)/_layout.tsx',
  'HabitCard.tsx',
  'CardFill.tsx',
  'cardParts.ts',
  'CheckButton.tsx',
  'DayCircle.tsx',
  'dayGroups.ts',
  'DaySheet.tsx',
  'DayStrip.tsx',
  'DetailSheet.tsx',
  'ItemCard.tsx',
  'NoteSheet.tsx',
  'OtherHabits.tsx',
  'HabitStripRow.tsx',
  'HabitStrips.tsx',
  'quickAdd.ts',
  'Toggle.tsx',
  'Segments.tsx',
  'ProgressRing.tsx',
];

const TURKISH_LETTER = /[çğıöşüÇĞİÖŞÜ]/;
const MESSAGE_CALLS = new Set(['t', 'tp', 'tl']);
const DISPLAY_CALLS = new Set([
  'formatLong',
  'formatShort',
  'formatDate',
  'formatMonthYear',
  'dayName',
  'monthName',
  'monthNames',
  'weekdayLabels',
  'unitLabel',
  'habitName',
]);

function parse(file: string) {
  const text = fs.readFileSync(fileOf(file), 'utf8');
  return ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
}

function walk(node: ts.Node, visit: (node: ts.Node) => void) {
  visit(node);
  node.forEachChild((child) => walk(child, visit));
}

describe('sabit metin taraması', () => {
  it('gruptaki dosyalar mevcut', () => {
    for (const file of FILES) expect(fs.existsSync(fileOf(file))).toBe(true);
  });

  it('kaynakta Türkçe harfli sabit metin kalmadı', () => {
    const found: string[] = [];
    for (const file of FILES) {
      const source = parse(file);
      walk(source, (node) => {
        const literal =
          ts.isStringLiteral(node) ||
          ts.isNoSubstitutionTemplateLiteral(node) ||
          ts.isTemplateHead(node) ||
          ts.isTemplateMiddle(node) ||
          ts.isTemplateTail(node) ||
          ts.isJsxText(node);
        if (!literal) return;
        const text = node.text;
        if (TURKISH_LETTER.test(text)) {
          const { line } = source.getLineAndCharacterOfPosition(node.getStart());
          found.push(`${file}:${line + 1} ${JSON.stringify(text.trim())}`);
        }
      });
    }
    expect(found).toEqual([]);
  });

  it('metin üreten useMemo bağımlılıklarında language var', () => {
    const missing: string[] = [];
    for (const file of FILES) {
      const source = parse(file);
      walk(source, (node) => {
        if (!ts.isCallExpression(node)) return;
        const callee = node.expression;
        const name = ts.isIdentifier(callee) ? callee.text : ts.isPropertyAccessExpression(callee) ? callee.name.text : '';
        if (name !== 'useMemo' || node.arguments.length < 2) return;
        let produces = false;
        walk(node.arguments[0], (inner) => {
          if (ts.isCallExpression(inner) && ts.isIdentifier(inner.expression)) {
            const callName = inner.expression.text;
            if (MESSAGE_CALLS.has(callName) || DISPLAY_CALLS.has(callName)) produces = true;
          }
        });
        if (!produces) return;
        const deps = node.arguments[1];
        const hasLanguage =
          ts.isArrayLiteralExpression(deps) && deps.elements.some((el) => ts.isIdentifier(el) && el.text === 'language');
        if (!hasLanguage) {
          const { line } = source.getLineAndCharacterOfPosition(node.getStart());
          missing.push(`${file}:${line + 1}`);
        }
      });
    }
    expect(missing).toEqual([]);
  });
});
