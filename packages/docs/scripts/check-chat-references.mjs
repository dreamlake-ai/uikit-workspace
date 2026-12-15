// Keep the reference index and the prop tables in step with the public Chat exports.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const docs = fileURLToPath(new URL('../', import.meta.url))
const source = path.resolve(docs, '../uikit/src')
const entry = path.join(source, 'components/Chat/index.ts')
const pages = path.join(docs, 'pages/components/chat')
const config = ts.readConfigFile(path.join(source, '../tsconfig.json'), ts.sys.readFile)
const options = ts.parseJsonConfigFileContent(config.config, ts.sys, path.dirname(source)).options
const program = ts.createProgram([entry], options)
const checker = program.getTypeChecker()
const module = checker.getSymbolAtLocation(program.getSourceFile(entry))
const overview = fs.readFileSync(path.join(pages, '+Page.mdx'), 'utf8')
const problems = []
let count = 0
let propCount = 0

for (const exported of checker.getExportsOfModule(module)) {
  const name = exported.getName()
  if (!/^[A-Z]/.test(name)) continue
  const target = exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported
  if (!target.valueDeclaration) continue
  // The old name must keep resolving to the same API and documentation.
  if (name === 'ChatThoughtChain') {
    const redirects = fs.readFileSync(path.join(docs, 'public/_redirects'), 'utf8')
    if (target.name !== 'ChatActivity' || !/^\/components\/chat\/chat-thought-chain\/\s+\/components\/chat\/chat-activity\/\s+301$/m.test(redirects))
      problems.push('ChatThoughtChain must alias ChatActivity and redirect to its reference')
    continue
  }
  const component = checker.getTypeOfSymbolAtLocation(target, target.valueDeclaration)
  const signature = component.getCallSignatures()[0]
  if (!signature) continue

  count++
  const slug = name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
  const file = path.join(pages, slug, '+Page.mdx')
  if (!fs.existsSync(file)) {
    problems.push(name + ': missing reference page')
    continue
  }
  if (!overview.includes('href="/components/chat/' + slug + '/"')) {
    problems.push(name + ': missing from the component index')
  }
  const page = fs.readFileSync(file, 'utf8')
  // A prop has its own first cell. React's inherited HTML attributes can be described together.
  const rows = new Set(Array.from(page.matchAll(/^\|\s*`([A-Za-z$_][\w$]*)`\s*\|/gm), match => match[1]))
  const props = signature.getParameters()[0]
  const type = checker.getTypeOfSymbolAtLocation(props, target.valueDeclaration)
  const names = new Set()
  for (const variant of type.isUnion() ? type.types : [type]) {
    for (const field of variant.getProperties()) {
      if (field.declarations?.some(d => d.getSourceFile().fileName.startsWith(source + path.sep))) {
        names.add(field.getName())
      }
    }
  }
  propCount += names.size
  for (const prop of names) if (!rows.has(prop)) problems.push(name + ': missing prop table row for ' + prop)
}

if (count !== 10) problems.push('Expected ten Chat components, found ' + count)

if (problems.length) {
  console.error(problems.join('\n') || 'No public Chat components found')
  process.exitCode = 1
} else {
  console.log('Verified ' + count + ' Chat references and ' + propCount + ' declared component props.')
}
