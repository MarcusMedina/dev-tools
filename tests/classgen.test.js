import test from 'node:test';
import assert from 'node:assert/strict';
import { generate, javaType } from '../classgen/logic.js';
import { templates } from '../classgen/templates.js';
import { tokenize } from '../classgen/highlight.js';

const base = { className: 'Person', namespace: 'demo', properties: 'string Name\nint Age', methods: 'void Save()\nint Score(int bonus)', compareBy: 'name', constructor: true, builder: true };

test('C#: properties, constructor, compare and builder', () => {
  const files = generate('csharp', base);
  assert.deepEqual(files.map(f => f.file), ['Person.cs', 'PersonBuilder.cs']);
  const code = files.map(f => f.code).join('');
  for (const part of ['class Person : IComparable<Person>', 'public string Name { get; set; }', 'public Person(string name, int age)', 'class PersonBuilder', 'WithAge(int age)', 'throw new NotImplementedException();'])
    assert.ok(code.includes(part), part);
});

test('Java: Lombok instead of hand-written boilerplate', () => {
  const code = generate('java', base)[0].code;
  for (const part of ['@Builder', '@AllArgsConstructor', '@NoArgsConstructor', 'private String name;', 'implements Comparable<Person>']) assert.ok(code.includes(part), part);
  assert.doesNotMatch(code, /getName|PersonBuilder/);
});

test('bad input is rejected', () => {
  for (const bad of [{ className: 'class' }, { properties: 'int 1x' }, { properties: 'int a; Evil() Name' }, { properties: 'int A\nint a' }, { compareBy: 'Nope' }, { methods: 'void X' }])
    assert.throws(() => generate('csharp', { ...base, compareBy: '', ...bad }), undefined, JSON.stringify(bad));
});

test('interface and abstract base are separate files', () => {
  const options = { ...base, interface: true, abstract: true, builder: false };
  assert.deepEqual(generate('csharp', options).map(f => f.file), ['IPerson.cs', 'PersonBase.cs', 'Person.cs']);
  assert.deepEqual(generate('java', options).map(f => f.file), ['PersonContract.java', 'PersonBase.java', 'Person.java']);
});

test('a method cannot clash with generated members', () => {
  assert.throws(() => generate('csharp', { ...base, disposable: true, methods: 'void Dispose()' }), /duplicate/);
});

test('id variants', () => {
  const cs = generate('csharp', { ...base, id: 'mongo' })[0].code;
  assert.ok(cs.includes('[BsonId]') && cs.includes('using MongoDB.Bson;') && cs.includes('public Person(string name, int age)'));
  assert.ok(generate('csharp', { ...base, id: 'guid' })[0].code.includes('Guid.NewGuid()'));
  const java = generate('java', { ...base, id: 'mongo' })[0].code;
  assert.ok(java.includes('@BsonId') && java.includes('private ObjectId id;'));
  assert.throws(() => generate('csharp', { ...base, id: 'int', properties: 'int Id\nstring Name' }), /duplicate/);
});

test('C# types are translated for Java', () => {
  assert.equal(javaType('List<int>'), 'List<Integer>');
  assert.equal(javaType('Dictionary<string, bool>'), 'Dictionary<String, Boolean>');
  assert.equal(javaType('DateTime?'), 'LocalDateTime');
  assert.equal(javaType('int?'), 'Integer');
});

test('highlighting never changes the code', () => {
  for (const t of Object.values(templates)) for (const lang of ['csharp', 'java'])
    for (const { code } of generate(lang, { ...t, constructor: true, builder: true, tostring: true, id: 'mongo' }))
      assert.equal(tokenize(code).map(([text]) => text).join(''), code);
});
