import { Component, inject, OnInit, signal } from '@angular/core';
import { GamesCar2Service, JuegoEstante } from './services/games-car2';

@Component({
  imports: [],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App implements OnInit {
  private readonly juegosService = inject(GamesCar2Service);
  juegos = signal<JuegoEstante[]>([]);
  cargando = signal(true);
  error = signal('');

  ngOnInit(): void {
    this.juegosService.obtenerJuegos().subscribe({
      next: (juegos) => {
        this.juegos.set(juegos);
        this.cargando.set(false);
      },
      error: (error: unknown) => {
        console.error('No se pudo consultar el catálogo:', error);
        this.error.set('No fue posible cargar el catálogo. Verifica que el backend esté activo.');
        this.cargando.set(false);
      },
    });
  }
}
