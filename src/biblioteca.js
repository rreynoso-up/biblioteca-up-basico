import { abrirRepositorio } from './datos/index.js';

export const DIAS_DE_PRESTAMO = 7;
export const MULTA_POR_DIA = 5; // pesos mexicanos

const MS_POR_DIA = 1000 * 60 * 60 * 24;

/**
 * Días de atraso entre la fecha de préstamo y la de devolución,
 * descontando los días de préstamo permitidos.
 */
export function diasDeAtraso(fechaPrestamo, fechaDevolucion, diasPermitidos = DIAS_DE_PRESTAMO) {
  const dias = Math.floor((fechaDevolucion - fechaPrestamo) / MS_POR_DIA);
  return Math.max(0, dias - diasPermitidos);
}

/** Pasa a minúsculas y quita acentos, para comparar textos: 'Páramo' → 'paramo'. */
function normalizar(texto) {
  return texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}

export function calcularMulta(fechaPrestamo, fechaDevolucion) {
  return diasDeAtraso(fechaPrestamo, fechaDevolucion) * MULTA_POR_DIA;
}

export class Biblioteca {
  /** @param repo repositorio de datos; por defecto, el archivo datos/biblioteca.db */
  constructor(repo = abrirRepositorio()) {
    this.repo = repo;
  }

  listar() {
    return this.repo.listarLibros();
  }

  disponibles() {
    return this.listar().filter((libro) => !libro.prestado);
  }

  buscarPorTitulo(texto) {
    const buscado = normalizar(texto);
    return this.listar().filter((libro) => normalizar(libro.titulo).includes(buscado));
  }

  buscarPorAutor(texto) {
    const buscado = normalizar(texto);
    return this.listar().filter((libro) => normalizar(libro.autor).includes(buscado));
  }

  obtener(isbn) {
    const libro = this.repo.buscarLibro(isbn);
    if (!libro) {
      throw new Error(`Libro no encontrado: ${isbn}`);
    }
    return libro;
  }

  prestar(isbn, usuario, fecha = new Date()) {
    const libro = this.obtener(isbn);
    if (libro.prestado) {
      throw new Error(`El libro ya está prestado: ${isbn}`);
    }
    this.repo.marcarPrestado(isbn, true);
    return this.repo.crearPrestamo({ isbn, usuario, fecha });
  }

  /** Préstamos activos (sin devolver) de un usuario, con el título de cada libro. */
  prestamosDe(usuario) {
    return this.repo.prestamosActivosDe(usuario).map((prestamo) => ({
      ...prestamo,
      titulo: this.repo.buscarLibro(prestamo.isbn)?.titulo,
    }));
  }

  devolver(isbn, fecha = new Date()) {
    const prestamo = this.repo.prestamoActivo(isbn);
    if (!prestamo) {
      throw new Error(`No hay un préstamo activo para el ISBN ${isbn}`);
    }
    this.repo.cerrarPrestamo(prestamo.id);
    this.repo.marcarPrestado(isbn, false);
    return { ...prestamo, devuelto: true, multa: calcularMulta(prestamo.fecha, fecha) };
  }
}
