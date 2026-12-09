import express from "express";

import { AppDataSource } from "../data-source";
import { errorServidor } from "../utils/http";

const router = express.Router();

// La vista `estante` es el JOIN entre games y GAME_CATEGORIES. Se consulta
// completa porque su único propósito es alimentar las tarjetas del catálogo.
router.get("/", async (req, res) => {
  try {
    const consulta = req.query.activos === "1"
      ? "SELECT e.* FROM estante e JOIN games g ON g.`id-game-car` = e.game_id WHERE g.`Deleted-at` IS NULL"
      : "SELECT * FROM estante";
    const filas = await AppDataSource.query(consulta);

    res.json(filas);
  } catch (error) {
    errorServidor(res, "Error al consultar la vista estante", error);
  }
});

export default router;
