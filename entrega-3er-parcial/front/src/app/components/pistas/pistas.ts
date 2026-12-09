import { Component, inject } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { PistasService } from '../../services/pistas';
import { VideojuegosService } from '../../services/videojuegos';
import { Catalogo } from '../catalogo';

@Component({
  selector: 'app-pistas',
  imports: [ReactiveFormsModule],
  templateUrl: '../catalogo.html',
})
export class Pistas extends Catalogo {
  constructor() {
    super('Pistas', 'Tracks-id', [
      { clave: 'Track-name', etiqueta: 'Nombre', obligatorio: true, longitud: 250 },
      { clave: 'Track-type', etiqueta: 'Tipo', obligatorio: true, longitud: 50 },
      { clave: 'Location', etiqueta: 'Ubicación', longitud: 500 },
      { clave: 'Length-km', etiqueta: 'Longitud (km)', tipo: 'number' },
      { clave: 'difficulty-level', etiqueta: 'Dificultad', longitud: 50 },
      { clave: 'id-game-car', etiqueta: 'Videojuego', tipo: 'juego' },
    ], inject(PistasService), inject(VideojuegosService));
  }
}
