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

test('#3 busca por autor sin importar mayúsculas', () => {
  const resultado = nuevaBiblioteca().buscarPorAutor('borges');
  assert.equal(resultado.length, 1);
  assert.equal(resultado[0].titulo, 'Ficciones');
});

test('un libro prestado deja de estar disponible', () => {
  const biblioteca = nuevaBiblioteca();
  const total = biblioteca.disponibles().length;
  biblioteca.prestar('9786070000027', 'ana@up.edu.mx');
  assert.equal(biblioteca.disponibles().length, total - 1);
});

test('#5 prestar un libro ya prestado lanza error con el ISBN', () => {
  const biblioteca = nuevaBiblioteca();
  biblioteca.prestar('9786070000027', 'ana@up.edu.mx');
  assert.throws(() => biblioteca.prestar('9786070000027', 'luis@up.edu.mx'), {
    message: 'El libro ya está prestado: 9786070000027',
  });
});

test('#7 prestamosDe da los préstamos activos del usuario con título y fecha', () => {
  const biblioteca = nuevaBiblioteca();
  const fecha = new Date('2026-11-10T10:00:00');
  biblioteca.prestar('9786070000027', 'ana@up.edu.mx', fecha);
  biblioteca.prestar('9786070000065', 'ana@up.edu.mx', fecha);
  biblioteca.prestar('9786070000010', 'luis@up.edu.mx', fecha);
  biblioteca.devolver('9786070000065');

  const prestamos = biblioteca.prestamosDe('ana@up.edu.mx');
  assert.equal(prestamos.length, 1);
  assert.equal(prestamos[0].titulo, 'Pedro Páramo');
  assert.deepEqual(prestamos[0].fecha, fecha);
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

test('#4 devolver a los 3 días no genera multa', () => {
  const prestamo = new Date('2026-11-10T10:00:00');
  const devolucion = new Date('2026-11-13T10:00:00');
  assert.equal(calcularMulta(prestamo, devolucion), 0);
});

test('#4 devolver a los 10 días cobra 3 días de atraso ($15)', () => {
  const prestamo = new Date('2026-11-10T10:00:00');
  const devolucion = new Date('2026-11-20T10:00:00');
  assert.equal(calcularMulta(prestamo, devolucion), 15);
});

test('obtener un ISBN inexistente lanza error', () => {
  assert.throws(() => nuevaBiblioteca().obtener('0000000000000'));
});

test('#2 el error de libro no encontrado incluye el ISBN', () => {
  assert.throws(() => nuevaBiblioteca().obtener('123'), {
    message: 'Libro no encontrado: 123',
  });
});
