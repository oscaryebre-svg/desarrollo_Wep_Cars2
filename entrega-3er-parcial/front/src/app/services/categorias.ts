import { Injectable } from '@angular/core';
import { FilaCatalogo, ServicioRecurso } from './recurso';

@Injectable({ providedIn: 'root' })
export class CategoriasService extends ServicioRecurso<FilaCatalogo> {
  protected readonly url = '/api/categories';
}
