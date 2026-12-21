const IDENTIFIER = /^[A-Za-z_]\w*$/;
const TYPE = /^[A-Za-z_][\w.]*(\s*<[\w.<>,?\[\]\s]+>)?(\?|\[\])*$/;

const RESERVED = {
  csharp: 'abstract as base bool break byte case catch char checked class const continue decimal default delegate do double else enum event explicit extern false finally fixed float for foreach goto if implicit in int interface internal is lock long namespace new null object operator out override params private protected public readonly ref return sbyte sealed short sizeof stackalloc static string struct switch this throw true try typeof uint ulong unchecked unsafe ushort using virtual void volatile while'.split(' '),
  java: 'abstract assert boolean break byte case catch char class const continue default do double else enum extends final finally float for goto if implements import instanceof int interface long native new null package private protected public return short static strictfp super switch synchronized this throw throws transient true false try void volatile while'.split(' ')
};

const pascal = s => s[0].toUpperCase() + s.slice(1);
const camel = s => s[0].toLowerCase() + s.slice(1);

export class InputError extends Error {
  constructor(code, detail = '') { super(code); this.detail = detail; }
}

function identifier(name, lang, reservedOk = false) {
  if (!IDENTIFIER.test(name) || (!reservedOk && RESERVED[lang].includes(name))) throw new InputError('name', name);
  return name;
}

function type(text) {
  if (!TYPE.test(text)) throw new InputError('type', text);
  return text;
}

/** "Box<T, U>" -> { name: "Box", generics: ["T", "U"] } */
export function parseClassName(text, lang) {
  const match = /^([A-Za-z_]\w*)\s*(?:<\s*([^<>]+)\s*>)?$/.exec(text.trim());
  if (!match) throw new InputError('name', text);
  return {
    name: identifier(match[1], lang),
    generics: match[2] ? match[2].split(',').map(g => identifier(g.trim(), lang)) : []
  };
}

const lines = text => text.split('\n').map(l => l.trim().replace(/;$/, '')).filter(Boolean);

/** "List<string> Tags" -> { type, name }. The name is the last word. */
function declaration(line, lang) {
  const match = /^(.+?)\s+([A-Za-z_]\w*)$/.exec(line);
  if (!match) throw new InputError('line', line);
  return { type: type(match[1].trim()), name: identifier(match[2], lang, true) };
}

// Splits "a, Map<k, v> b" on top-level commas only.
function splitList(text) {
  const items = [];
  let depth = 0, start = 0;
  [...text].forEach((c, i) => {
    if (c === '<') depth++;
    else if (c === '>') depth--;
    else if (c === ',' && depth === 0) { items.push(text.slice(start, i)); start = i + 1; }
  });
  items.push(text.slice(start));
  return items.map(s => s.trim()).filter(Boolean);
}

function method(line, lang) {
  const match = /^(.+?)\s+([A-Za-z_]\w*)\s*\((.*)\)$/.exec(line);
  if (!match) throw new InputError('line', line);
  return {
    returns: type(match[1].trim()),
    name: identifier(match[2], lang),
    params: splitList(match[3]).map(p => declaration(p, lang))
  };
}

// Method names the generator itself writes when an option is chosen.
const GENERATED = { equatable: ['equals', 'gethashcode', 'hashcode'], cloneable: ['clone'], disposable: ['dispose', 'close'], tostring: ['tostring'] };

function model(options, lang) {
  const cls = parseClassName(options.className, lang);
  const properties = lines(options.properties ?? '').map(l => declaration(l, lang));
  const seen = new Set();
  for (const p of properties) {
    const key = p.name.toLowerCase();
    if (seen.has(key) || key === cls.name.toLowerCase()) throw new InputError('duplicate', p.name);
    seen.add(key);
  }
  let compare = null;
  if (options.compareBy?.trim()) {
    compare = properties.find(p => p.name.toLowerCase() === options.compareBy.trim().toLowerCase());
    if (!compare) throw new InputError('compare', options.compareBy);
  }
  const namespace = (options.namespace ?? '').trim();
  if (namespace) namespace.split('.').forEach(part => identifier(part, lang));
  const methods = lines(options.methods ?? '').map(l => method(l, lang));
  const taken = Object.entries(GENERATED).flatMap(([option, names]) => options[option] ? names : []);
  if (compare) taken.push('compareto');
  for (const fn of methods) {
    const key = fn.name.toLowerCase();
    if (taken.includes(key) || seen.has(key) || key === cls.name.toLowerCase()) throw new InputError('duplicate', fn.name);
  }
  return { ...cls, properties, compare, namespace, methods };
}

const generic = list => list.length ? `<${list.join(', ')}>` : '';
const body = (lines, indent) => lines.map(l => `${indent}${l}\n`).join('');
const typeFile = (declarationLine, members, annotations = []) =>
  `${annotations.map(a => `${a}\n`).join('')}${declarationLine}\n{\n${members.join('\n\n')}${members.length ? '\n' : ''}}\n`;
const block = (head, lines) => `    ${head}\n    {\n${body(lines, '        ')}    }`;
const javaBlock = (head, lines) => `    ${head} {\n${body(lines, '        ')}    }`;

function csharp(options) {
  const m = model(options, 'csharp');
  const safe = n => RESERVED.csharp.includes(n) ? `@${n}` : n;
  const props = m.properties.map(p => ({ type: p.type, name: pascal(p.name), local: safe(camel(p.name)), field: `_${camel(p.name)}` }));
  const self = m.name + generic(m.generics);
  const contract = options.interface ? `I${m.name}${generic(m.generics)}` : null;
  const baseName = `${m.name}Base`;
  const base = options.abstract ? baseName + generic(m.generics) : null;
  const compare = m.compare && props.find(p => p.name === pascal(m.compare.name));
  const useConstructor = options.constructor && props.length > 0;
  const signature = fn => `${fn.returns} ${pascal(fn.name)}(${fn.params.map(p => `${p.type} ${safe(p.name)}`).join(', ')})`;
  const stub = fn => fn.returns === 'void' ? [] : ['throw new NotImplementedException();'];
  const properties = props.map(p => `    public ${p.type} ${p.name} { get; set; }${useConstructor || p.type.endsWith('?') ? '' : ' = default!;'}`).join('\n');
  const params = props.map(p => `${p.type} ${p.local}`).join(', ');
  const assign = props.map(p => `${p.name} = ${p.local};`);
  const files = [];

  if (contract) {
    const members = [];
    if (props.length) members.push(props.map(p => `    ${p.type} ${p.name} { get; set; }`).join('\n'));
    if (m.methods.length) members.push(m.methods.map(fn => `    ${signature(fn)};`).join('\n'));
    files.push({ name: `I${m.name}`, code: typeFile(`public interface ${contract}`, members) });
  }
  if (base) {
    const members = [];
    if (properties) members.push(properties);
    if (useConstructor) {
      members.push(block(`protected ${baseName}(${params})`, assign));
    }
    if (m.methods.length) members.push(m.methods.map(fn => `    public abstract ${signature(fn)};`).join('\n'));
    files.push({ name: baseName, code: typeFile(`public abstract class ${base}${contract ? ` : ${contract}` : ''}`, members) });
  }

  const members = [];
  if (!base && properties) members.push(properties);
  if (useConstructor) members.push(base
    ? `    public ${m.name}(${params})\n        : base(${props.map(p => p.local).join(', ')})\n    {\n    }`
    : block(`public ${m.name}(${params})`, assign));
  for (const fn of m.methods) members.push(block(`public ${base ? 'override ' : ''}${signature(fn)}`, stub(fn)));
  if (compare) members.push(`    public int CompareTo(${self}? other) =>\n        other is null ? 1 : Comparer<${compare.type}>.Default.Compare(${compare.name}, other.${compare.name});`);
  if (options.equatable) {
    const same = props.map(p => ` &&\n        EqualityComparer<${p.type}>.Default.Equals(${p.name}, other.${p.name})`).join('');
    members.push(`    public bool Equals(${self}? other) =>\n        other is not null${same};`);
    members.push(`    public override bool Equals(object? obj) => Equals(obj as ${self});`);
    members.push(block('public override int GetHashCode()', ['var hash = new HashCode();', ...props.map(p => `hash.Add(${p.name});`), 'return hash.ToHashCode();']));
  }
  if (options.cloneable) members.push('    public object Clone() => MemberwiseClone();');
  if (options.disposable) members.push(block('public void Dispose()', ['// Release owned resources here.', 'GC.SuppressFinalize(this);']));
  if (options.tostring) {
    const values = props.map(p => `${p.name} = {${p.name}}`).join(', ');
    members.push(`    public override string ToString() => ${props.length ? `$"${m.name} {{ ${values} }}"` : `"${m.name}"`};`);
  }
  const parents = [base ?? contract, compare && `IComparable<${self}>`, options.equatable && `IEquatable<${self}>`, options.cloneable && 'ICloneable', options.disposable && 'IDisposable'].filter(Boolean);
  files.push({ name: m.name, code: typeFile(`public class ${self}${parents.length ? ` : ${parents.join(', ')}` : ''}`, members) });

  if (options.builder) {
    const builder = `${m.name}Builder${generic(m.generics)}`;
    const create = useConstructor
      ? `new(${props.map(p => p.field).join(', ')})`
      : props.length ? `new() { ${props.map(p => `${p.name} = ${p.field}`).join(', ')} }` : 'new()';
    const parts = [];
    if (props.length) parts.push(props.map(p => `    private ${p.type} ${p.field}${p.type.endsWith('?') ? '' : ' = default!'};`).join('\n'));
    for (const p of props) parts.push(block(`public ${builder} With${p.name}(${p.type} ${p.local})`, [`${p.field} = ${p.local};`, 'return this;']));
    parts.push(`    public ${self} Build() => ${create};`);
    files.push({ name: `${m.name}Builder`, code: typeFile(`public class ${builder}`, parts) });
  }
  const header = ['using System;', 'using System.Collections.Generic;', '', ...(m.namespace ? [`namespace ${m.namespace};`, ''] : [])].join('\n');
  return files.map(f => ({ file: `${f.name}.cs`, code: `${header}\n${f.code}` }));
}

const BOXED = { int: 'Integer', long: 'Long', double: 'Double', float: 'Float', boolean: 'Boolean', char: 'Character', short: 'Short', byte: 'Byte' };
const IMPORTS = {
  List: 'java.util.List', Map: 'java.util.Map', Set: 'java.util.Set', Optional: 'java.util.Optional', UUID: 'java.util.UUID',
  LocalDate: 'java.time.LocalDate', LocalDateTime: 'java.time.LocalDateTime', Instant: 'java.time.Instant', BigDecimal: 'java.math.BigDecimal'
};

// Lombok's accessor names: primitive booleans use "is".
function accessors(p) {
  const bare = p.type === 'boolean' && /^is[A-Z]/.test(p.name) ? p.name.slice(2) : pascal(p.name);
  return [`${p.type} ${p.type === 'boolean' ? 'is' : 'get'}${bare}();`, `void set${bare}(${p.type} ${p.name});`];
}

// Java with Lombok: getters, setters, constructors and builder are annotations.
function java(options) {
  const m = model(options, 'java');
  const safe = n => RESERVED.java.includes(n) ? `${n}Value` : n;
  const props = m.properties.map(p => ({ type: p.type === 'string' ? 'String' : p.type, name: safe(camel(p.name)), raw: p.name }));
  const compare = m.compare && props.find(p => p.raw === m.compare.name);
  const bounds = generic(m.generics.map(g => compare?.type === g ? `${g} extends Comparable<? super ${g}>` : g));
  const self = m.name + generic(m.generics);
  const contract = options.interface ? `${m.name}Contract` : null;
  const base = options.abstract ? `${m.name}Base` : null;
  const builder = options.builder && props.length > 0;
  const constructors = options.constructor || builder;
  const signature = fn => `${fn.returns} ${camel(fn.name)}(${fn.params.map(p => `${p.type} ${safe(p.name)}`).join(', ')})`;
  const stub = fn => fn.returns === 'void' ? [] : ['throw new UnsupportedOperationException();'];
  const fields = modifier => props.map(p => `    ${modifier} ${p.type} ${p.name};`).join('\n');
  const files = [];
  const add = (name, declarationLine, members, lombok = [], imports = []) => {
    const code = `${declarationLine} {\n${members.join('\n\n')}${members.length ? '\n' : ''}}\n`;
    const used = [...Object.entries(IMPORTS).filter(([type]) => new RegExp(`(?<![\\w.])${type}(?!\\w)`).test(code)).map(([, path]) => path), ...lombok.map(a => a === 'SuperBuilder' ? 'lombok.experimental.SuperBuilder' : `lombok.${a.split('(')[0]}`), ...imports];
    const header = [...(m.namespace ? [`package ${m.namespace};`, ''] : []), ...used.sort().map(path => `import ${path};`), ...(used.length ? [''] : [])].join('\n');
    files.push({ file: `${name}.java`, code: `${header}${header ? '\n' : ''}${lombok.map(a => `@${a}\n`).join('')}${code}` });
  };

  if (contract) {
    const members = [];
    if (props.length) members.push(props.flatMap(accessors).map(a => `    ${a}`).join('\n'));
    if (m.methods.length) members.push(m.methods.map(fn => `    ${signature(fn)};`).join('\n'));
    add(contract, `public interface ${contract}${bounds}`, members);
  }
  const contractClause = contract ? [contract + generic(m.generics)] : [];
  if (base) {
    const members = [];
    if (props.length) members.push(fields('protected'));
    if (m.methods.length) members.push(m.methods.map(fn => `    public abstract ${signature(fn)};`).join('\n'));
    const lombok = ['Getter', 'Setter'];
    if (builder) lombok.push('SuperBuilder');
    if (constructors) lombok.push(...(props.length ? ['AllArgsConstructor'] : []), 'NoArgsConstructor');
    if (options.equatable && props.length) lombok.push('EqualsAndHashCode');
    if (options.tostring) lombok.push('ToString');
    add(base, `public abstract class ${base}${bounds}${contract ? ` implements ${contractClause[0]}` : ''}`, members, lombok);
  }

  const lombok = base ? [] : ['Getter', 'Setter'];
  if (builder) lombok.push(base ? 'SuperBuilder' : 'Builder');
  if (constructors) {
    if (!base && props.length) lombok.push('AllArgsConstructor');
    lombok.push('NoArgsConstructor');
  }
  if (options.equatable && props.length) lombok.push(base ? 'EqualsAndHashCode(callSuper = true)' : 'EqualsAndHashCode');
  if (options.tostring) lombok.push(base ? 'ToString(callSuper = true)' : 'ToString');
  const members = [];
  if (!base && props.length) members.push(fields('private'));
  if (base && constructors && props.length) members.push(javaBlock(`public ${m.name}(${props.map(p => `${p.type} ${p.name}`).join(', ')})`, [`super(${props.map(p => p.name).join(', ')});`]));
  for (const fn of m.methods) members.push(`${base || contract ? '    @Override\n' : ''}${javaBlock(`public ${signature(fn)}`, stub(fn))}`);
  if (compare) {
    const boxed = BOXED[compare.type];
    const line = boxed ? `return ${boxed}.compare(this.${compare.name}, other.${compare.name});` : `return this.${compare.name}.compareTo(other.${compare.name});`;
    members.push(`    @Override\n${javaBlock(`public int compareTo(${self} other)`, [line])}`);
  }
  if (options.cloneable) members.push(`    @Override\n${javaBlock(`public ${self} clone()`, [
    'try {', `    return (${self}) super.clone();`, '} catch (CloneNotSupportedException e) {', '    throw new AssertionError(e);', '}'])}`);
  if (options.disposable) members.push(`    @Override\n${javaBlock('public void close()', ['// Release owned resources here.'])}`);
  const implemented = [...(base ? [] : contractClause), compare && `Comparable<${self}>`, options.cloneable && 'Cloneable', options.disposable && 'AutoCloseable'].filter(Boolean);
  add(m.name, `public class ${m.name}${bounds}${base ? ` extends ${base}${generic(m.generics)}` : ''}${implemented.length ? ` implements ${implemented.join(', ')}` : ''}`, members, lombok);
  return files;
}

/** Returns one { file, code } per generated type. */
export const generate = (language, options) => (language === 'java' ? java : csharp)(options);
