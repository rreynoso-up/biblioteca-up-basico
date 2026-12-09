import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Biblioteca } from '../src/biblioteca.js';
import { abrirRepositorio } from '../src/datos/index.js';
import { crearServidor } from '../src/web/servidor.js';

const ISBN = '9786070000027'; // Pedro Páramo

// Levanta el servidor con una base en memoria en un puerto libre y lo cierra al terminar.
async function conServidor(prueba) {
  const servidor = crearServidor(new Biblioteca(abrirRepositorio(':memory:')));
  await new Promise((listo) => servidor.listen(0, listo));
  const base = `http://localhost:${servidor.address().port}`;
  const llamar = async (metodo, ruta, cuerpo) => {
    const res = await fetch(base + ruta, {
      method: metodo,
      headers: { 'Content-Type': 'application/json' },
      body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    });
    return { estado: res.status, datos: await res.json() };
  };
  try {
    await prueba(llamar);
  } finally {
    servidor.close();
  }
}

test('#3 GET /api/libros?autor= busca por autor', () =>
  conServidor(async (llamar) => {
    const { estado, datos } = await llamar('GET', '/api/libros?autor=borges');
    assert.equal(estado, 200);
    assert.deepEqual(datos.map((libro) => libro.titulo), ['Ficciones']);
  }));

test('#7 GET /api/usuarios/<correo>/prestamos da sus préstamos activos', () =>
  conServidor(async (llamar) => {
    await llamar('POST', '/api/prestamos', { isbn: ISBN, usuario: 'ana@up.edu.mx' });
    const { estado, datos } = await llamar('GET', `/api/usuarios/${encodeURIComponent('ana@up.edu.mx')}/prestamos`);
    assert.equal(estado, 200);
    assert.equal(datos.length, 1);
    assert.equal(datos[0].titulo, 'Pedro Páramo');
    assert.ok(datos[0].fecha);
  }));

test('#6 POST /api/prestamos presta el libro', () =>
  conServidor(async (llamar) => {
    const { estado } = await llamar('POST', '/api/prestamos', { isbn: ISBN, usuario: 'ana@up.edu.mx' });
    assert.equal(estado, 201);
    const { datos: libro } = await llamar('GET', `/api/libros/${ISBN}`);
    assert.equal(libro.prestado, true);
  }));

test('#6 POST /api/devoluciones devuelve el libro y da la multa', () =>
  conServidor(async (llamar) => {
    await llamar('POST', '/api/prestamos', { isbn: ISBN, usuario: 'ana@up.edu.mx' });
    const { estado, datos } = await llamar('POST', '/api/devoluciones', { isbn: ISBN, dias: 0 });
    assert.equal(estado, 200);
    assert.equal(datos.devuelto, true);
    assert.equal(datos.multa, 0);
    const { datos: libro } = await llamar('GET', `/api/libros/${ISBN}`);
    assert.equal(libro.prestado, false);
  }));

test('#6 devolver un libro que no está prestado responde 400 con el error', () =>
  conServidor(async (llamar) => {
    const { estado, datos } = await llamar('POST', '/api/devoluciones', { isbn: ISBN, dias: 0 });
    assert.equal(estado, 400);
    assert.match(datos.error, new RegExp(ISBN));
  }));
