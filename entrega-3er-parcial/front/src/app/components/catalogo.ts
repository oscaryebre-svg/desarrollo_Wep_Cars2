import { Directive, OnInit, signal } from '@angular/core';
import { FormControl, FormRecord, Validators } from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { FilaCatalogo, Juego, ServicioRecurso } from '../services/recurso';
import { VideojuegosService } from '../services/videojuegos';
import { PaginaCrud } from './pagina-crud';

interface Campo {
  clave: string;
  etiqueta: string;
  tipo?: 'number' | 'juego';
  obligatorio?: boolean;
  longitud?: number;
}

@Directive()
export abstract class Catalogo extends PaginaCrud implements OnInit {
  readonly filas = signal<FilaCatalogo[]>([]);
  readonly juegos = signal<Juego[]>([]);
  readonly formulario = new FormRecord<FormControl<string | number | null>>({});

  constructor(
    readonly titulo: string, readonly llave: string, readonly campos: Campo[],
    private readonly servicio: ServicioRecurso<FilaCatalogo>,
    private readonly juegosService?: VideojuegosService,
  ) {
    super();
    for (const campo of campos) {
      const reglas = campo.obligatorio ? [Validators.required, Validators.pattern(/\S/)] : [];
      if (campo.longitud) reglas.push(Validators.maxLength(campo.longitud));
      if (campo.tipo === 'number') reglas.push(Validators.pattern(/^\d+$/));
      this.formulario.addControl(campo.clave, new FormControl<string | number | null>(null, reglas));
    }
  }

  ngOnInit() { this.cargar(); }

  cargar() {
    this.ocupado.set(true);
    this.error.set('');
    forkJoin({
      filas: this.servicio.listar(),
      juegos: this.juegosService?.listar() ?? of([]),
    }).subscribe({
      next: ({ filas, juegos }) => {
        this.filas.set(filas);
        this.juegos.set(juegos);
        this.ocupado.set(false);
      },
      error: error => this.mostrarError(error),
    });
  }

  nombreJuego(id: string | number | null) {
    return this.juegos().find(juego => juego['id-game-car'] === id)?.Title ?? 'Sin juego';
  }

  editar(fila: FilaCatalogo) {
    this.mensaje.set('');
    this.error.set('');
    this.editando.set(Number(fila[this.llave]));
    this.formulario.reset(fila);
  }

  cancelar() {
    this.editando.set(null);
    this.formulario.reset();
    this.error.set('');
  }

  guardar() {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      this.error.set('Revisa los campos señalados antes de guardar.');
      return;
    }
    this.aplicar(this.servicio.guardar(this.editando(), this.formulario.getRawValue()));
  }

  cambiarEstado(fila: FilaCatalogo) {
    this.aplicar(this.servicio.cambiarEstado(Number(fila[this.llave]), !!fila['Deleted-at']));
  }
}
