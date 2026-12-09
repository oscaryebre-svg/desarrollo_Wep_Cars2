import { HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';

export interface Estado {
  'Deleted-at': string | null;
}

export interface FilaCatalogo extends Estado {
  [campo: string]: string | number | null;
}

export interface AutoEnJuego {
  'Car-id': number;
  'max-speed': string | null;
  Aceleration: string | null;
  handling: string | null;
  Rarity: string | null;
  Unlockable: boolean;
  auto: FilaCatalogo;
}

export interface Juego extends Estado {
  'id-game-car': number;
  Title: string;
  Desc: string | null;
  Relace_date: string;
  Price: string;
  Developer: string;
  Publisher: string;
  Rating: string;
  Platform: string;
  Game_mode: string;
  'Categori-id': number | null;
  Categoria: string | null;
  autos: AutoEnJuego[];
}

// Todos los catálogos de la API usan el mismo contrato de borrado lógico.
export abstract class ServicioRecurso<T extends Estado> {
  private readonly http = inject(HttpClient);
  protected abstract readonly url: string;

  listar() {
    return this.http.get<T[]>(`${this.url}/todos`);
  }

  guardar(id: number | null, datos: object) {
    return id === null
      ? this.http.post<{ mensaje: string }>(this.url, datos)
      : this.http.put<{ mensaje: string }>(`${this.url}/${id}`, datos);
  }

  cambiarEstado(id: number, restaurar: boolean) {
    return restaurar
      ? this.http.patch<{ mensaje: string }>(`${this.url}/${id}/restaurar`, {})
      : this.http.delete<{ mensaje: string }>(`${this.url}/${id}`);
  }
}
