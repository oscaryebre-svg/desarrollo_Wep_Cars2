import { Injectable } from '@angular/core';
import { FilaCatalogo, ServicioRecurso } from './recurso';

@Injectable({ providedIn: 'root' })
export class CaracteristicasService extends ServicioRecurso<FilaCatalogo> {
  protected readonly url = '/api/features';
}
