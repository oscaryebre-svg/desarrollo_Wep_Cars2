import { Component, inject } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { AutosService } from '../../services/autos';
import { Catalogo } from '../catalogo';

@Component({
  selector: 'app-autos',
  imports: [ReactiveFormsModule],
  templateUrl: '../catalogo.html',
})
export class Autos extends Catalogo {
  constructor() {
    super('Autos', 'Car-id', [
      { clave: 'Car-name', etiqueta: 'Modelo', obligatorio: true, longitud: 255 },
      { clave: 'Manufacturer', etiqueta: 'Fabricante', obligatorio: true, longitud: 255 },
      { clave: 'Year', etiqueta: 'Año', tipo: 'number' },
      { clave: 'Car-class', etiqueta: 'Clase', longitud: 50 },
    ], inject(AutosService));
  }
}
