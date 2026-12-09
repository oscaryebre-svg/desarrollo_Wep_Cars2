import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

// Representa la respuesta de GET /api/estante del backend games-cars.
export interface JuegoEstante {
  game_id: number;
  Title: string;
  Desc_resumen: string;
  Categoria: string;
  Image_portada: string | null;
}

@Injectable({ providedIn: 'root' })
export class GamesCar2Service {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = '/api/estante';

  obtenerJuegos(): Observable<JuegoEstante[]> {
    return this.http.get<JuegoEstante[]>(this.apiUrl, { params: { activos: '1' } });
  }
}
