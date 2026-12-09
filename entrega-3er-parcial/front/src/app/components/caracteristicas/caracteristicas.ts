import { Component, inject } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { CaracteristicasService } from '../../services/caracteristicas';
import { VideojuegosService } from '../../services/videojuegos';
import { Catalogo } from '../catalogo';

@Component({
  selector: 'app-caracteristicas',
  imports: [ReactiveFormsModule],
  templateUrl: '../catalogo.html',
})
export class Caracteristicas extends Catalogo {
  constructor() {
    super('Características', 'Features-id', [
      { clave: 'Feature-name', etiqueta: 'Nombre', obligatorio: true, longitud: 100 },
      { clave: 'Feature-value', etiqueta: 'Valor', longitud: 250 },
      { clave: 'id-game-car', etiqueta: 'Videojuego', tipo: 'juego' },
    ], inject(CaracteristicasService), inject(VideojuegosService));
  }
}
