import { Component, inject } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { CategoriasService } from '../../services/categorias';
import { Catalogo } from '../catalogo';

@Component({
  selector: 'app-categorias',
  imports: [ReactiveFormsModule],
  templateUrl: '../catalogo.html',
})
export class Categorias extends Catalogo {
  constructor() {
    super('Categorías', 'Categori-id', [
      { clave: 'Name', etiqueta: 'Nombre', obligatorio: true, longitud: 250 },
    ], inject(CategoriasService));
  }
}
