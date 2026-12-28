/** 讀程式用的：把一份 TypeScript 拆成一層一層的語法，查寫法的測試（habits、old-phone）共用。型別和註解先拿掉，字串裡寫什麼都不算 */
import ts from 'typescript';

export { ts };
const parsers = { ts: new Bun.Transpiler({ loader: 'ts' }), tsx: new Bun.Transpiler({ loader: 'tsx' }) };
export const plain = (code: string, kind: 'ts' | 'tsx' = 'ts'): string => parsers[kind].transformSync(code);
export interface Tree { js: string; nodes: ts.Node[]; declared: Set<string>; from: Map<string, string> }
/** nodes 是每一個節點，外層在前；declared 是檔案裡自己取的名字，不在裡面的就是全域的；from 是引入的名字原來叫什麼（bun:test 的 spyOn 記成 bun:test#spyOn），改名、再指給別的名字也認得 */
export function tree(code: string, kind: 'ts' | 'tsx' = 'ts'): Tree {
  const js = plain(code, kind), nodes: ts.Node[] = [], declared = new Set<string>(), from = new Map<string, string>();
  const visit = (n: ts.Node): void => {
    nodes.push(n);
    if ((ts.isVariableDeclaration(n) || ts.isParameter(n) || ts.isBindingElement(n) || ts.isFunctionDeclaration(n) || ts.isClassDeclaration(n) || ts.isImportClause(n) || ts.isNamespaceImport(n) || ts.isImportSpecifier(n)) && n.name && ts.isIdentifier(n.name)) declared.add(n.name.text);
    if (ts.isImportDeclaration(n) && ts.isStringLiteral(n.moduleSpecifier)) {
      const at = n.moduleSpecifier.text, named = n.importClause?.namedBindings;
      if (named && ts.isNamedImports(named)) for (const one of named.elements) from.set(one.name.text, `${at}#${(one.propertyName ?? one.name).text}`);
    }
    if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.initializer && ts.isIdentifier(n.initializer)) { const was = from.get(n.initializer.text); if (was) from.set(n.name.text, was); }
    ts.forEachChild(n, visit);
  };
  ts.forEachChild(ts.createSourceFile('x.js', js, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS), visit);
  return { js, nodes, declared, from };
}
/** 去掉括號 */
export const bare = (n: ts.Expression): ts.Expression => (ts.isParenthesizedExpression(n) ? bare(n.expression) : n);
/** a.b、a['b'] 寫成「a.b」；開頭是 window、globalThis、self 的去掉那一段，所以 window.fetch 和 fetch 一樣。不是這種寫法，回傳空的 */
export function path(n: ts.Expression): string {
  const at = bare(n);
  if (ts.isIdentifier(at)) return at.text;
  const name = ts.isPropertyAccessExpression(at) ? at.name.text : ts.isElementAccessExpression(at) ? (ts.isStringLiteralLike(at.argumentExpression) ? at.argumentExpression.text : '[]') : '';
  const root = name && (ts.isPropertyAccessExpression(at) || ts.isElementAccessExpression(at)) ? path(at.expression) : '';
  return !root ? '' : /^(window|globalThis|self)$/.test(root) ? name : `${root}.${name}`;
}
/** 最前面那個名字 */
export function root(n: ts.Expression): string { const at = bare(n); return ts.isIdentifier(at) ? at.text : ts.isPropertyAccessExpression(at) || ts.isElementAccessExpression(at) ? root(at.expression) : ''; }
