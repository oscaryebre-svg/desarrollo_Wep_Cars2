import { signal } from '@angular/core';
import { Observable } from 'rxjs';

export abstract class PaginaCrud {
  readonly ocupado = signal(false);
  readonly mensaje = signal('');
  readonly error = signal('');
  readonly editando = signal<number | null>(null);
  abstract cargar(): void;
  abstract cancelar(): void;

  mostrarError(error: { error?: { mensaje?: string } }) {
    this.error.set(error?.error?.mensaje ?? 'No se pudo completar la operación. Comprueba la conexión con la API.');
    this.ocupado.set(false);
  }

  aplicar(operacion: Observable<{ mensaje: string }>) {
    if (this.ocupado()) return;
    this.ocupado.set(true);
    this.mensaje.set('');
    this.error.set('');
    operacion.subscribe({
      next: respuesta => {
        this.cancelar();
        this.mensaje.set(respuesta.mensaje);
        this.cargar();
      },
      error: error => this.mostrarError(error),
    });
  }
}
