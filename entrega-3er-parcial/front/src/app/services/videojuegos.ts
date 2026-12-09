import { Injectable } from '@angular/core';
import { Juego, ServicioRecurso } from './recurso';

@Injectable({ providedIn: 'root' })
export class VideojuegosService extends ServicioRecurso<Juego> {
  protected readonly url = '/api/games';
}
