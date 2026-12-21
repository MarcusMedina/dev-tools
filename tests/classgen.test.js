import test from 'node:test';
import assert from 'node:assert/strict';
import { generate } from '../classgen/logic.js';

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
