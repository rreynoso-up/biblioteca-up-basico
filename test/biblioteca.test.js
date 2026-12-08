import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Biblioteca, calcularMulta } from '../src/biblioteca.js';
import { abrirRepositorio } from '../src/datos/index.js';

// Cada prueba usa una base de datos nueva en memoria: no toca datos/biblioteca.db.
const nuevaBiblioteca = () => new Biblioteca(abrirRepositorio(':memory:'));

test('lista todos los libros del catálogo', () => {
  assert.ok(nuevaBiblioteca().listar().length >= 6);
});

test('busca libros por título', () => {
  const resultado = nuevaBiblioteca().buscarPorTitulo('Pedro');
  assert.equal(resultado.length, 1);
  assert.equal(resultado[0].autor, 'Juan Rulfo');
});

test('#1 busca por título sin importar mayúsculas', () => {
  const resultado = nuevaBiblioteca().buscarPorTitulo('pedro');
  assert.equal(resultado.length, 1);
  assert.equal(resultado[0].titulo, 'Pedro Páramo');
});

test('#1 busca por título sin importar acentos', () => {
  const resultado = nuevaBiblioteca().buscarPorTitulo('paramo');
  assert.equal(resultado.length, 1);
  assert.equal(resultado[0].titulo, 'Pedro Páramo');
});

test('un libro prestado deja de estar disponible', () => {
  const biblioteca = nuevaBiblioteca();
  const total = biblioteca.disponibles().length;
  biblioteca.prestar('9786070000027', 'ana@up.edu.mx');
  assert.equal(biblioteca.disponibles().length, total - 1);
});

test('devolver un libro lo marca como disponible', () => {
  const biblioteca = nuevaBiblioteca();
  biblioteca.prestar('9786070000027', 'ana@up.edu.mx');
  biblioteca.devolver('9786070000027');
  assert.equal(biblioteca.obtener('9786070000027').prestado, false);
});

test('devolver el mismo día no genera multa', () => {
  const hoy = new Date('2026-11-10T10:00:00');
  assert.equal(calcularMulta(hoy, hoy), 0);
});

test('obtener un ISBN inexistente lanza error', () => {
  assert.throws(() => nuevaBiblioteca().obtener('0000000000000'));
});

test('#2 el error de libro no encontrado incluye el ISBN', () => {
  assert.throws(() => nuevaBiblioteca().obtener('123'), {
    message: 'Libro no encontrado: 123',
  });
});
