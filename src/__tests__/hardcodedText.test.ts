import * as ts from 'typescript';

// Projede Node tür tanımları yok; yalnızca gereken iki fonksiyon tanımlanır.
declare const __dirname: string;
const fs = jest.requireActual('fs') as {
  readFileSync(file: string, encoding: 'utf8'): string;
  existsSync(file: string): boolean;
  readdirSync(dir: string): string[];
  statSync(file: string): { isDirectory(): boolean };
};

const ROOT = `${__dirname}/..`;
const fileOf = (file: string) => `${ROOT}/${file}`;

/** Taranmayan dosyalar: çeviri modülü, testler, test yardımcısı; bildirim dosyalarını Görev 10 kapsar. */
const EXCLUDED = new Set(['testHabit.ts', 'notifications.ts', 'reminders.ts']);

function listFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(`${ROOT}/${dir}`)) {
    const relative = dir ? `${dir}/${entry}` : entry;
    if (fs.statSync(fileOf(relative)).isDirectory()) {
      if (relative === 'i18n' || relative === '__tests__') continue;
      out.push(...listFiles(relative));
    } else if (/\.(ts|tsx)$/.test(entry) && !EXCLUDED.has(relative)) {
      out.push(relative);
    }
  }
  return out;
}

/** Taranan dosyalar: src altındaki tüm .ts/.tsx dosyaları. */
const FILES = listFiles('');

const TURKISH_LETTER = /[çğıöşüÇĞİÖŞÜ]/;
const LETTER = /\p{L}/u;
/** Kullanıcıya gösterilen metin taşıyan prop ve nesne alanları */
const TEXT_PROPS = new Set(['title', 'label', 'placeholder', 'accessibilityLabel', 'accessibilityHint']);
/** Metin olmayan simge değerleri: Alert düğme türü ve tema adı */
const TOKEN_PROPS = new Set(['style', 'userInterfaceStyle']);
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
  'getMonthComparison',
  'getYearComparison',
  'getInsights',
  'getYearInsights',
  'describeDay',
  'describeMonth',
  'getBuckets',
  'getWeeks',
  'getWeekdayBars',
  'getDailyTargets',
  'getWeekTargets',
  'getGroups',
  'getRemaining',
  'getDailyGoal',
  'getDaySummary',
  'formatTick',
  'formatWeekdays',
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

const isTextLiteral = (node: ts.Node): node is ts.StringLiteral | ts.NoSubstitutionTemplateLiteral | ts.TemplateHead | ts.TemplateMiddle | ts.TemplateTail =>
  ts.isStringLiteral(node) ||
  ts.isNoSubstitutionTemplateLiteral(node) ||
  ts.isTemplateHead(node) ||
  ts.isTemplateMiddle(node) ||
  ts.isTemplateTail(node);

const calleeName = (call: ts.CallExpression) =>
  ts.isIdentifier(call.expression) ? call.expression.text : '';

/** t('anahtar') çağrısının anahtar bağımsız değişkeni (koşullu olsa da) metin sayılmaz. */
function isMessageKey(node: ts.Node): boolean {
  let child = node;
  let parent = node.parent;
  while (parent && (ts.isConditionalExpression(parent) || ts.isParenthesizedExpression(parent))) {
    if (ts.isConditionalExpression(parent) && parent.condition === child) return false;
    child = parent;
    parent = parent.parent;
  }
  return !!parent && ts.isCallExpression(parent) && parent.arguments[0] === child && MESSAGE_CALLS.has(calleeName(parent));
}

/** Düğümün altındaki, harf içeren sabit metinler; simge değerleri ve mesaj anahtarları atlanır. */
function lettersIn(root: ts.Node, found: (node: ts.Node, text: string) => void) {
  const visit = (node: ts.Node) => {
    if (ts.isPropertyAssignment(node) && TOKEN_PROPS.has(node.name.getText())) return;
    // dayName(d, 'long') gibi çağrı bağımsız değişkenleri biçim seçeneğidir; Alert metinleri hariç.
    const call = node.parent && ts.isCallExpression(node.parent) ? node.parent : undefined;
    const alertCall: boolean = !!call && isAlertCall(call);
    const isOption = !!call && !alertCall && call.arguments.some((argument) => argument === node);
    if (isTextLiteral(node) && !isMessageKey(node) && !isOption && LETTER.test(node.text)) found(node, node.text);
    node.forEachChild(visit);
  };
  visit(root);
}

/** JSX çocuğu olarak doğrudan görünen sabit metinler: ifadenin kendisi, koşul dalları ve &&, ||, ?? işleneni. */
function directLiterals(expression: ts.Expression, found: (node: ts.Node, text: string) => void) {
  if (ts.isParenthesizedExpression(expression)) return directLiterals(expression.expression, found);
  if (ts.isConditionalExpression(expression)) {
    directLiterals(expression.whenTrue, found);
    directLiterals(expression.whenFalse, found);
    return;
  }
  if (ts.isBinaryExpression(expression)) {
    const op = expression.operatorToken.kind;
    if (op === ts.SyntaxKind.AmpersandAmpersandToken || op === ts.SyntaxKind.BarBarToken || op === ts.SyntaxKind.QuestionQuestionToken) {
      directLiterals(expression.left, found);
      directLiterals(expression.right, found);
    }
    return;
  }
  if (ts.isStringLiteral(expression) || ts.isNoSubstitutionTemplateLiteral(expression)) {
    if (LETTER.test(expression.text)) found(expression, expression.text);
    return;
  }
  if (ts.isTemplateExpression(expression)) {
    for (const part of [expression.head, ...expression.templateSpans.map((span) => span.literal)]) {
      if (LETTER.test(part.text)) found(part, part.text);
    }
  }
}

const isAlertCall = (node: ts.Node): node is ts.CallExpression =>
  ts.isCallExpression(node) &&
  ts.isPropertyAccessExpression(node.expression) &&
  node.expression.expression.getText() === 'Alert' &&
  node.expression.name.text === 'alert';

describe('sabit metin taraması', () => {
  it('taranan dosyalar mevcut', () => {
    expect(FILES.length).toBeGreaterThan(40);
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

  it('JSX metninde ve metin prop\'larında harfli sabit metin yok', () => {
    const found: string[] = [];
    for (const file of FILES) {
      const source = parse(file);
      const report = (node: ts.Node, text: string) => {
        const { line } = source.getLineAndCharacterOfPosition(node.getStart());
        found.push(`${file}:${line + 1} ${JSON.stringify(text.trim())}`);
      };
      walk(source, (node) => {
        if (ts.isJsxText(node) && LETTER.test(node.text)) report(node, node.text);
        // {'Metin'} ve {`Metin ${x}`} biçimindeki JSX çocukları da metindir.
        if (ts.isJsxExpression(node) && node.expression && (ts.isJsxElement(node.parent) || ts.isJsxFragment(node.parent))) {
          directLiterals(node.expression, report);
        }
        if (ts.isJsxAttribute(node) && TEXT_PROPS.has(node.name.getText()) && node.initializer) {
          lettersIn(node.initializer, report);
        }
        // Stil nesneleri (title: { ... }) metin taşımaz.
        if (
          ts.isPropertyAssignment(node) &&
          TEXT_PROPS.has(node.name.getText()) &&
          !ts.isObjectLiteralExpression(node.initializer)
        ) {
          lettersIn(node.initializer, report);
        }
        if (isAlertCall(node)) node.arguments.forEach((argument) => lettersIn(argument, report));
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
