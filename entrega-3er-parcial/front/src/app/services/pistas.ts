import { Injectable } from '@angular/core';
import { FilaCatalogo, ServicioRecurso } from './recurso';

@Injectable({ providedIn: 'root' })
export class PistasService extends ServicioRecurso<FilaCatalogo> {
  protected readonly url = '/api/tracks';
}
