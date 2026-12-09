import { Routes } from '@angular/router';

import { Autos } from './components/autos/autos';
import { Caracteristicas } from './components/caracteristicas/caracteristicas';
import { Categorias } from './components/categorias/categorias';
import { Estante } from './components/estante/estante';
import { Pistas } from './components/pistas/pistas';
import { Videojuegos } from './components/videojuegos/videojuegos';

export const routes: Routes = [
  { path: '', redirectTo: 'videojuegos', pathMatch: 'full' },
  { path: 'videojuegos', component: Videojuegos },
  { path: 'categorias', component: Categorias },
  { path: 'autos', component: Autos },
  { path: 'pistas', component: Pistas },
  { path: 'caracteristicas', component: Caracteristicas },
  { path: 'estante', component: Estante },
  { path: '**', redirectTo: 'videojuegos' },
];
