import { ViewColumn, ViewEntity } from "typeorm";

// La vista `estante` ya existe en la base (la crea bdDump.sql) y une
// games con GAME_CATEGORIES. Se mapea como entidad de solo lectura para
// consultarla con el repositorio en lugar de SQL directo.
@ViewEntity({ name: "estante", synchronize: false })
export class Estante {
  @ViewColumn({ name: "game_id" })
  game_id: number;

  @ViewColumn({ name: "Title" })
  Title: string;

  @ViewColumn({ name: "Desc_resumen" })
  Desc_resumen: string;

  @ViewColumn({ name: "Categoria" })
  Categoria: string;

  @ViewColumn({ name: "Image_portada" })
  "Image_portada": string | null;
}
