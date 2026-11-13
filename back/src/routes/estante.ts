import express from "express";
import { In, IsNull, Not } from "typeorm";

import { AppDataSource } from "../data-source";
import { Estante } from "../entities/Estante";
import { Game } from "../entities/Game";
import { errorServidor } from "../utils/http";

const router = express.Router();

// La vista `estante` es el JOIN entre games y GAME_CATEGORIES. Como la vista
// no filtra el borrado lógico, aquí se excluyen los juegos eliminados para
// que el escaparate muestre solo el catálogo activo.
router.get("/", async (_req, res) => {
  // La API debe entregar el JSON completo al frontend durante el desarrollo,
  // no una respuesta 304 sin cuerpo basada en caché del navegador.
  res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");

  try {
    const eliminados = await AppDataSource.getRepository(Game).find({
      where: { "Deleted-at": Not(IsNull()) },
      select: { "id-game-car": true },
    });

    const idsEliminados = eliminados.map((juego) => juego["id-game-car"]);
    const repositorio = AppDataSource.getRepository(Estante);

    res.json(
      idsEliminados.length === 0
        ? await repositorio.find({ order: { game_id: "ASC" } })
        : await repositorio.find({
            where: { game_id: Not(In(idsEliminados)) },
            order: { game_id: "ASC" },
          }),
    );
  } catch (error) {
    errorServidor(res, "Error al consultar la vista estante", error);
  }
});

export default router;
