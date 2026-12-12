import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { AutosService } from '../../services/autos';
import { CategoriasService } from '../../services/categorias';
import { VideojuegosService } from '../../services/videojuegos';
import { AutoEnJuego, FilaCatalogo, Juego } from '../../services/recurso';
import { PaginaCrud } from '../pagina-crud';

const requerido = [Validators.required, Validators.pattern(/\S/)];

@Component({
  imports: [ReactiveFormsModule, NgTemplateOutlet],
  templateUrl: './videojuegos.html',
  styleUrl: './videojuegos.css',
})
export class Videojuegos extends PaginaCrud implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly servicio = inject(VideojuegosService);
  private readonly categoriasService = inject(CategoriasService);
  private readonly autosService = inject(AutosService);
  readonly juegos = signal<Juego[]>([]);
  readonly categorias = signal<FilaCatalogo[]>([]);
  readonly autos = signal<FilaCatalogo[]>([]);
  readonly busqueda = signal('');
  readonly categoriaFiltro = signal('');
  readonly vista = signal<'tarjetas' | 'tabla'>('tarjetas');
  readonly juegosVisibles = computed(() => {
    const texto = this.busqueda().trim().toLocaleLowerCase('es');
    const categoria = this.categoriaFiltro();
    return this.juegos().filter(juego =>
      (!categoria || String(juego['Categori-id']) === categoria) &&
      `${juego.Title} ${juego.Desc ?? ''}`.toLocaleLowerCase('es').includes(texto)
    );
  });
  readonly camposTexto = [
    { clave: 'Developer', etiqueta: 'Desarrollador', longitud: 250 },
    { clave: 'Publisher', etiqueta: 'Editor', longitud: 250 },
    { clave: 'Rating', etiqueta: 'Clasificación', longitud: 50 },
    { clave: 'Platform', etiqueta: 'Plataforma', longitud: 50 },
    { clave: 'Game_mode', etiqueta: 'Modo de juego', longitud: 50 },
  ] as const;
  readonly enlaces = this.fb.array<ReturnType<typeof this.filaAuto>>([]);
  readonly formulario = this.fb.group({
    Title: ['', requerido], Desc: [''], Relace_date: ['', Validators.required],
    Price: [null as number | null, [Validators.required, Validators.min(0), Validators.pattern(/^\d{1,10}$/)]],
    Developer: ['', requerido], Publisher: ['', requerido], Rating: ['', requerido],
    Platform: ['', requerido], Game_mode: ['', requerido],
    'Categori-id': [null as number | null], autos: this.enlaces,
  });

  ngOnInit() { this.cargar(); }

  cargar() {
    this.ocupado.set(true);
    this.error.set('');
    forkJoin({
      juegos: this.servicio.listar(), categorias: this.categoriasService.listar(), autos: this.autosService.listar(),
    }).subscribe({
      next: ({ juegos, categorias, autos }) => {
        this.juegos.set(juegos);
        this.categorias.set(categorias);
        this.autos.set(autos);
        this.ocupado.set(false);
      },
      error: error => this.mostrarError(error),
    });
  }

  private filaAuto(enlace?: AutoEnJuego) {
    const decimal = [Validators.min(0), Validators.pattern(/^\d+(\.\d{1,2})?$/)];
    return this.fb.group({
      'Car-id': [enlace?.['Car-id'] ?? null, Validators.required],
      'max-speed': [enlace?.['max-speed'] ?? null, [...decimal, Validators.max(9999.99)]],
      Aceleration: [enlace?.Aceleration ?? null, [...decimal, Validators.max(99.99)]],
      handling: [enlace?.handling ?? null, [...decimal, Validators.max(99.99)]],
      Rarity: [enlace?.Rarity ?? null], Unlockable: [enlace?.Unlockable ?? false],
    });
  }

  agregarAuto() { this.enlaces.push(this.filaAuto()); }

  editar(juego: Juego) {
    this.cancelar();
    this.mensaje.set('');
    this.editando.set(juego['id-game-car']);
    this.formulario.patchValue({ ...juego, Price: Number(juego.Price), autos: [] });
    for (const enlace of juego.autos) this.enlaces.push(this.filaAuto(enlace));
  }

  cancelar() {
    this.enlaces.clear();
    this.formulario.reset();
    this.editando.set(null);
    this.error.set('');
  }

  guardar() {
    const datos = this.formulario.getRawValue();
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      this.error.set('Completa los campos obligatorios (*) y revisa los valores numéricos.');
      return;
    }
    const elegidos = datos.autos.map(auto => auto['Car-id']);
    if (new Set(elegidos).size !== elegidos.length) {
      this.error.set('Un auto no puede repetirse en el mismo videojuego.');
      return;
    }
    this.aplicar(this.servicio.guardar(this.editando(), datos));
  }

  cambiarEstado(juego: Juego) {
    this.aplicar(this.servicio.cambiarEstado(juego['id-game-car'], !!juego['Deleted-at']));
  }
}
