import express from "express";
import {
  EntityManager,
  FindOptionsWhere,
  In,
  IsNull,
  Like,
  Not,
} from "typeorm";

import { AppDataSource } from "../data-source";
import { Car } from "../entities/Car";
import { Category } from "../entities/Category";
import { Feature } from "../entities/Feature";
import { Game } from "../entities/Game";
import { GameCar } from "../entities/GameCar";
import { GameFeature } from "../entities/GameFeature";
import { GameTrack } from "../entities/GameTrack";
import { Track } from "../entities/Track";
import {
  camposFaltantes,
  errorServidor,
  idValido,
  siguienteId,
  textoBusqueda,
} from "../utils/http";

const router = express.Router();

const CAMPOS_OBLIGATORIOS = [
  "Title",
  "Relace_date",
  "Price",
  "Developer",
  "Publisher",
  "Rating",
  "Platform",
  "Game_mode",
];

// Opciones de carga para traer el juego con su categoría y sus tres N:M.
const RELACIONES = {
  categoria: true,
  gameTracks: { pista: true },
  gameFeatures: { caracteristica: true },
  gameCars: { auto: true },
} as const;

function repositorio() {
  return AppDataSource.getRepository(Game);
}

function repositorioCoches() {
  return AppDataSource.getRepository(Car);
}

// Acepta [1, 2], 1 o [{ "Tracks-id": 1 }] y devuelve ids únicos.
function normalizarIds(valor: unknown, campo: string): number[] {
  if (valor === undefined || valor === null) {
    return [];
  }

  const lista = Array.isArray(valor) ? valor : [valor];

  const ids = lista.map((elemento) => {
    if (typeof elemento === "number" || typeof elemento === "string") {
      return Number(elemento);
    }

    return Number((elemento as Record<string, unknown>)[campo]);
  });

  return [...new Set(ids)];
}

// Acepta tanto una lista de ids [1, 2] como una lista de objetos
// [{ "Car-id": 1, "max-speed": 280 }]. También acepta un solo elemento.
function normalizarCoches(valor: unknown): Array<Record<string, unknown>> {
  if (valor === undefined || valor === null) {
    return [];
  }

  const lista = Array.isArray(valor) ? valor : [valor];

  return lista.map((elemento) => {
    if (typeof elemento === "number" || typeof elemento === "string") {
      return { "Car-id": Number(elemento) };
    }

    return (elemento ?? {}) as Record<string, unknown>;
  });
}

function booleano(valor: unknown): boolean {
  return (
    valor === true ||
    valor === 1 ||
    valor === "1" ||
    valor === "true" ||
    valor === "si"
  );
}

function datosCoche(coche: Record<string, unknown>) {
  return {
    "max-speed": (coche["max-speed"] as string) ?? null,
    Aceleration: (coche.Aceleration as string) ?? null,
    handling: (coche.handling as string) ?? null,
    Rarity: (coche.Rarity as string) ?? null,
    Unlockable: booleano(coche.Unlockable),
  };
}

async function validarCategoria(valor: unknown): Promise<string | null> {
  if (valor === undefined || valor === null || valor === "") {
    return null;
  }

  const id = Number(valor);

  if (!Number.isInteger(id) || id <= 0) {
    return "El campo 'Categori-id' debe ser un numero entero positivo";
  }

  const categoria = await AppDataSource.getRepository(Category).findOneBy({
    "Categori-id": id,
    "Deleted-at": IsNull(),
  });

  return categoria ? null : `No existe o esta eliminada la categoria ${id}`;
}

async function validarPistas(ids: number[]): Promise<string | null> {
  if (ids.length === 0) {
    return null;
  }

  if (ids.some((id) => !Number.isInteger(id) || id <= 0)) {
    return "Cada 'Tracks-id' debe ser un entero positivo";
  }

  const existentes = await AppDataSource.getRepository(Track).find({
    where: { "Tracks-id": In(ids), "Deleted-at": IsNull() },
  });
  const encontrados = new Set(existentes.map((pista) => pista["Tracks-id"]));
  const faltantes = ids.filter((id) => !encontrados.has(id));

  return faltantes.length
    ? `No existen o estan eliminadas las pistas: ${faltantes.join(", ")}`
    : null;
}

async function validarCaracteristicas(ids: number[]): Promise<string | null> {
  if (ids.length === 0) {
    return null;
  }

  if (ids.some((id) => !Number.isInteger(id) || id <= 0)) {
    return "Cada 'Features-id' debe ser un entero positivo";
  }

  const existentes = await AppDataSource.getRepository(Feature).find({
    where: { "Features-id": In(ids), "Deleted-at": IsNull() },
  });
  const encontrados = new Set(
    existentes.map((caracteristica) => caracteristica["Features-id"]),
  );
  const faltantes = ids.filter((id) => !encontrados.has(id));

  return faltantes.length
    ? `No existen o estan eliminadas las caracteristicas: ${faltantes.join(", ")}`
    : null;
}

async function validarCoches(
  coches: Array<Record<string, unknown>>,
): Promise<string | null> {
  if (coches.length === 0) {
    return null;
  }

  const ids = coches.map((coche) => Number(coche["Car-id"]));

  if (ids.some((id) => !Number.isInteger(id) || id <= 0)) {
    return "Cada coche debe incluir un 'Car-id' entero positivo";
  }

  const unicos = [...new Set(ids)];
  const existentes = await repositorioCoches().find({
    where: { "Car-id": In(unicos), "Deleted-at": IsNull() },
  });

  if (existentes.length === unicos.length) {
    return null;
  }

  const encontrados = new Set(existentes.map((coche) => coche["Car-id"]));
  const faltantes = unicos.filter((id) => !encontrados.has(id));

  return `No existen o estan eliminados los coches: ${faltantes.join(", ")}`;
}

// Guarda la N:M games <-> TRACKS. Si `reemplazar` es true, los vínculos
// activos que ya no vienen en la lista se dan de baja lógica. Si el vínculo
// ya existía (incluso eliminado), se reactiva para respetar la llave única.
async function guardarPistas(
  manager: EntityManager,
  idJuego: number,
  ids: number[],
  reemplazar: boolean,
): Promise<void> {
  const existentes = await manager.find(GameTrack, {
    where: { "id-game-car": idJuego },
  });
  const porPista = new Map(
    existentes.map((enlace) => [enlace["Tracks-id"], enlace]),
  );

  if (reemplazar) {
    for (const enlace of existentes) {
      if (enlace["Deleted-at"] === null && !ids.includes(enlace["Tracks-id"])) {
        await manager.update(GameTrack, enlace["Game-track-id"], {
          "Deleted-at": new Date(),
        });
      }
    }
  }

  for (const idPista of ids) {
    const enlace = porPista.get(idPista);

    if (enlace) {
      if (enlace["Deleted-at"] !== null) {
        await manager.update(GameTrack, enlace["Game-track-id"], {
          "Deleted-at": null,
        });
      }
    } else {
      await manager.save(
        manager.create(GameTrack, {
          "id-game-car": idJuego,
          "Tracks-id": idPista,
          "Deleted-at": null,
        }),
      );
    }
  }
}

// Igual que guardarPistas, pero para la N:M games <-> FEATURES.
async function guardarCaracteristicas(
  manager: EntityManager,
  idJuego: number,
  ids: number[],
  reemplazar: boolean,
): Promise<void> {
  const existentes = await manager.find(GameFeature, {
    where: { "id-game-car": idJuego },
  });
  const porCaracteristica = new Map(
    existentes.map((enlace) => [enlace["Features-id"], enlace]),
  );

  if (reemplazar) {
    for (const enlace of existentes) {
      if (
        enlace["Deleted-at"] === null &&
        !ids.includes(enlace["Features-id"])
      ) {
        await manager.update(GameFeature, enlace["Game-feature-id"], {
          "Deleted-at": new Date(),
        });
      }
    }
  }

  for (const idCaracteristica of ids) {
    const enlace = porCaracteristica.get(idCaracteristica);

    if (enlace) {
      if (enlace["Deleted-at"] !== null) {
        await manager.update(GameFeature, enlace["Game-feature-id"], {
          "Deleted-at": null,
        });
      }
    } else {
      await manager.save(
        manager.create(GameFeature, {
          "id-game-car": idJuego,
          "Features-id": idCaracteristica,
          "Deleted-at": null,
        }),
      );
    }
  }
}

// Guarda la N:M games <-> CAR, que además tiene atributos propios
// (velocidad, rareza, desbloqueable...).
async function guardarCoches(
  manager: EntityManager,
  idJuego: number,
  coches: Array<Record<string, unknown>>,
  reemplazar: boolean,
): Promise<void> {
  const existentes = await manager.find(GameCar, {
    where: { "id-game-car": idJuego },
  });
  const porCoche = new Map(
    existentes.map((relacion) => [relacion["Car-id"], relacion]),
  );

  const unicos = new Map<number, Record<string, unknown>>();
  for (const coche of coches) {
    unicos.set(Number(coche["Car-id"]), coche);
  }

  if (reemplazar) {
    for (const relacion of existentes) {
      if (relacion["Deleted-at"] === null && !unicos.has(relacion["Car-id"])) {
        await manager.update(GameCar, relacion["Game-car-id"], {
          "Deleted-at": new Date(),
        });
      }
    }
  }

  for (const [idCoche, coche] of unicos) {
    const datos = {
      ...datosCoche(coche),
      "Deleted-at": null,
    };
    const existente = porCoche.get(idCoche);

    if (existente) {
      await manager.update(GameCar, existente["Game-car-id"], datos);
    } else {
      await manager.save(
        manager.create(GameCar, {
          "id-game-car": idJuego,
          "Car-id": idCoche,
          ...datos,
        }),
      );
    }
  }
}

// Convierte la entidad (con sus relaciones cargadas por TypeORM) en la
// respuesta plana que consume el cliente: Categoria, tracks, features y cars.
function formatearJuego(juego: Game, incluirEliminados = false) {
  const { categoria, gameTracks, gameFeatures, gameCars, ...datos } = juego;

  const tracks: Track[] = [];
  for (const enlace of gameTracks ?? []) {
    const pista = enlace.pista;

    if (!pista) {
      continue;
    }

    if (
      !incluirEliminados &&
      (enlace["Deleted-at"] !== null || pista["Deleted-at"] !== null)
    ) {
      continue;
    }

    tracks.push(pista);
  }
  tracks.sort((a, b) => a["Tracks-id"] - b["Tracks-id"]);

  const features: Feature[] = [];
  for (const enlace of gameFeatures ?? []) {
    const caracteristica = enlace.caracteristica;

    if (!caracteristica) {
      continue;
    }

    if (
      !incluirEliminados &&
      (enlace["Deleted-at"] !== null || caracteristica["Deleted-at"] !== null)
    ) {
      continue;
    }

    features.push(caracteristica);
  }
  features.sort((a, b) => a["Features-id"] - b["Features-id"]);

  const cars: Array<Record<string, unknown>> = [];
  for (const enlace of gameCars ?? []) {
    const { auto, ...datosEnlace } = enlace;

    if (!auto) {
      continue;
    }

    if (
      !incluirEliminados &&
      (enlace["Deleted-at"] !== null || auto["Deleted-at"] !== null)
    ) {
      continue;
    }

    cars.push({
      ...datosEnlace,
      "Car-name": auto["Car-name"],
      Manufacturer: auto.Manufacturer,
      Year: auto.Year,
      "Car-class": auto["Car-class"],
    });
  }
  cars.sort((a, b) => Number(a["Car-id"]) - Number(b["Car-id"]));

  return {
    ...datos,
    Categoria: categoria?.Name ?? null,
    tracks,
    features,
    cars,
  };
}

async function listarJuegos(
  where: FindOptionsWhere<Game> = {},
  incluirEliminados = false,
) {
  const juegos = await repositorio().find({
    where,
    relations: RELACIONES,
    order: { "id-game-car": "ASC" },
  });

  return juegos.map((juego) => formatearJuego(juego, incluirEliminados));
}

// Lista los juegos activos con categoría, pistas, características y autos.
router.get("/", async (_req, res) => {
  try {
    res.json(await listarJuegos({ "Deleted-at": IsNull() }));
  } catch (error) {
    errorServidor(res, "Error al consultar los juegos", error);
  }
});

// Lista todos los juegos (incluidos los eliminados) y todas sus relaciones.
router.get("/todos", async (_req, res) => {
  try {
    res.json(await listarJuegos({}, true));
  } catch (error) {
    errorServidor(res, "Error al consultar los juegos", error);
  }
});

// Busca juegos activos por título. El criterio viaja en el body: {"q":"..."}
router.post("/buscar/nombre", async (req, res) => {
  const q = textoBusqueda(req.body);

  if (!q) {
    return res.status(400).json({
      mensaje: "El campo 'q' es obligatorio en el body para buscar por nombre",
    });
  }

  try {
    res.json(
      await listarJuegos({ Title: Like(`%${q}%`), "Deleted-at": IsNull() }),
    );
  } catch (error) {
    errorServidor(res, "Error al buscar juegos por nombre", error);
  }
});

// Busca juegos activos por descripción. Criterio en el body: {"q":"..."}
router.post("/buscar/descripcion", async (req, res) => {
  const q = textoBusqueda(req.body);

  if (!q) {
    return res.status(400).json({
      mensaje:
        "El campo 'q' es obligatorio en el body para buscar por descripcion",
    });
  }

  try {
    res.json(
      await listarJuegos({ Desc: Like(`%${q}%`), "Deleted-at": IsNull() }),
    );
  } catch (error) {
    errorServidor(res, "Error al buscar juegos por descripcion", error);
  }
});

// Pistas activas de un juego.
router.get("/:id/tracks", async (req, res) => {
  const id = idValido(req.params.id);

  if (id === null) {
    return res.status(400).json({ mensaje: "El id debe ser un numero entero" });
  }

  try {
    const [juego] = await listarJuegos({ "id-game-car": id });

    if (!juego) {
      return res.status(404).json({ mensaje: "Juego no encontrado" });
    }

    res.json(juego.tracks);
  } catch (error) {
    errorServidor(res, "Error al consultar las pistas del juego", error);
  }
});

// Características activas de un juego.
router.get("/:id/features", async (req, res) => {
  const id = idValido(req.params.id);

  if (id === null) {
    return res.status(400).json({ mensaje: "El id debe ser un numero entero" });
  }

  try {
    const [juego] = await listarJuegos({ "id-game-car": id });

    if (!juego) {
      return res.status(404).json({ mensaje: "Juego no encontrado" });
    }

    res.json(juego.features);
  } catch (error) {
    errorServidor(
      res,
      "Error al consultar las caracteristicas del juego",
      error,
    );
  }
});

// Autos activos de un juego, con los datos del catálogo CAR.
router.get("/:id/cars", async (req, res) => {
  const id = idValido(req.params.id);

  if (id === null) {
    return res.status(400).json({ mensaje: "El id debe ser un numero entero" });
  }

  try {
    const [juego] = await listarJuegos({ "id-game-car": id });

    if (!juego) {
      return res.status(404).json({ mensaje: "Juego no encontrado" });
    }

    res.json(juego.cars);
  } catch (error) {
    errorServidor(res, "Error al consultar los autos del juego", error);
  }
});

// Vincula una o varias pistas existentes a un juego.
router.post("/:id/tracks", async (req, res) => {
  const id = idValido(req.params.id);

  if (id === null) {
    return res.status(400).json({ mensaje: "El id debe ser un numero entero" });
  }

  try {
    const juego = await repositorio().findOneBy({
      "id-game-car": id,
      "Deleted-at": IsNull(),
    });

    if (!juego) {
      return res
        .status(404)
        .json({ mensaje: "Juego no encontrado o eliminado" });
    }

    const cuerpo = req.body ?? {};
    const valor = Array.isArray(cuerpo) ? cuerpo : (cuerpo.tracks ?? cuerpo);
    const ids = normalizarIds(valor, "Tracks-id");

    if (ids.length === 0) {
      return res.status(400).json({
        mensaje: "Debe indicar al menos una pista para vincular",
      });
    }

    const errorPistas = await validarPistas(ids);

    if (errorPistas) {
      return res.status(400).json({ mensaje: errorPistas });
    }

    await AppDataSource.transaction(async (manager) => {
      await guardarPistas(manager, id, ids, false);
    });

    res.status(201).json({
      "id-game-car": id,
      tracks: ids.length,
      mensaje: "Pistas vinculadas",
    });
  } catch (error) {
    errorServidor(res, "Error al vincular las pistas", error);
  }
});

// Desvincula (borrado lógico) una pista de un juego.
router.delete("/:id/tracks/:trackId", async (req, res) => {
  const id = idValido(req.params.id);
  const idPista = idValido(req.params.trackId);

  if (id === null || idPista === null) {
    return res
      .status(400)
      .json({ mensaje: "Los ids deben ser numeros enteros" });
  }

  try {
    const resultado = await AppDataSource.getRepository(GameTrack).update(
      { "id-game-car": id, "Tracks-id": idPista, "Deleted-at": IsNull() },
      { "Deleted-at": new Date() },
    );

    if (resultado.affected === 0) {
      return res.status(404).json({
        mensaje: "Relacion juego-pista no encontrada o ya estaba eliminada",
      });
    }

    res.json({
      "id-game-car": id,
      "Tracks-id": idPista,
      mensaje: "Pista desvinculada del juego",
    });
  } catch (error) {
    errorServidor(res, "Error al desvincular la pista", error);
  }
});

// Vincula una o varias características existentes a un juego.
router.post("/:id/features", async (req, res) => {
  const id = idValido(req.params.id);

  if (id === null) {
    return res.status(400).json({ mensaje: "El id debe ser un numero entero" });
  }

  try {
    const juego = await repositorio().findOneBy({
      "id-game-car": id,
      "Deleted-at": IsNull(),
    });

    if (!juego) {
      return res
        .status(404)
        .json({ mensaje: "Juego no encontrado o eliminado" });
    }

    const cuerpo = req.body ?? {};
    const valor = Array.isArray(cuerpo) ? cuerpo : (cuerpo.features ?? cuerpo);
    const ids = normalizarIds(valor, "Features-id");

    if (ids.length === 0) {
      return res.status(400).json({
        mensaje: "Debe indicar al menos una caracteristica para vincular",
      });
    }

    const errorCaracteristicas = await validarCaracteristicas(ids);

    if (errorCaracteristicas) {
      return res.status(400).json({ mensaje: errorCaracteristicas });
    }

    await AppDataSource.transaction(async (manager) => {
      await guardarCaracteristicas(manager, id, ids, false);
    });

    res.status(201).json({
      "id-game-car": id,
      features: ids.length,
      mensaje: "Caracteristicas vinculadas",
    });
  } catch (error) {
    errorServidor(res, "Error al vincular las caracteristicas", error);
  }
});

// Desvincula (borrado lógico) una característica de un juego.
router.delete("/:id/features/:featureId", async (req, res) => {
  const id = idValido(req.params.id);
  const idCaracteristica = idValido(req.params.featureId);

  if (id === null || idCaracteristica === null) {
    return res
      .status(400)
      .json({ mensaje: "Los ids deben ser numeros enteros" });
  }

  try {
    const resultado = await AppDataSource.getRepository(GameFeature).update(
      {
        "id-game-car": id,
        "Features-id": idCaracteristica,
        "Deleted-at": IsNull(),
      },
      { "Deleted-at": new Date() },
    );

    if (resultado.affected === 0) {
      return res.status(404).json({
        mensaje:
          "Relacion juego-caracteristica no encontrada o ya estaba eliminada",
      });
    }

    res.json({
      "id-game-car": id,
      "Features-id": idCaracteristica,
      mensaje: "Caracteristica desvinculada del juego",
    });
  } catch (error) {
    errorServidor(res, "Error al desvincular la caracteristica", error);
  }
});

// Vincula uno o varios autos a un juego sin reemplazar los existentes.
router.post("/:id/cars", async (req, res) => {
  const id = idValido(req.params.id);

  if (id === null) {
    return res.status(400).json({ mensaje: "El id debe ser un numero entero" });
  }

  try {
    const juego = await repositorio().findOneBy({
      "id-game-car": id,
      "Deleted-at": IsNull(),
    });

    if (!juego) {
      return res.status(404).json({
        mensaje: "Juego no encontrado o eliminado",
      });
    }

    const cuerpo = req.body ?? {};
    const valor = Array.isArray(cuerpo) ? cuerpo : (cuerpo.cars ?? cuerpo);
    const coches = normalizarCoches(valor);

    if (coches.length === 0) {
      return res.status(400).json({
        mensaje: "Debe indicar al menos un coche para vincular",
      });
    }

    const errorCoches = await validarCoches(coches);

    if (errorCoches) {
      return res.status(400).json({ mensaje: errorCoches });
    }

    await AppDataSource.transaction(async (manager) => {
      await guardarCoches(manager, id, coches, false);
    });

    res.status(201).json({
      "id-game-car": id,
      cars: coches.length,
      mensaje: "Coches vinculados",
    });
  } catch (error) {
    errorServidor(res, "Error al vincular los coches", error);
  }
});

// Desvincula (borrado lógico) un auto de un juego.
router.delete("/:id/cars/:carId", async (req, res) => {
  const id = idValido(req.params.id);
  const idCoche = idValido(req.params.carId);

  if (id === null || idCoche === null) {
    return res
      .status(400)
      .json({ mensaje: "Los ids deben ser numeros enteros" });
  }

  try {
    const resultado = await AppDataSource.getRepository(GameCar).update(
      {
        "id-game-car": id,
        "Car-id": idCoche,
        "Deleted-at": IsNull(),
      },
      { "Deleted-at": new Date() },
    );

    if (resultado.affected === 0) {
      return res.status(404).json({
        mensaje: "Relacion juego-auto no encontrada o ya estaba eliminada",
      });
    }

    res.json({
      "id-game-car": id,
      "Car-id": idCoche,
      mensaje: "Auto desvinculado del juego",
    });
  } catch (error) {
    errorServidor(res, "Error al desvincular el auto", error);
  }
});

// Obtiene un juego por su id, con sus relaciones activas.
router.get("/:id", async (req, res) => {
  const id = idValido(req.params.id);

  if (id === null) {
    return res.status(400).json({ mensaje: "El id debe ser un numero entero" });
  }

  try {
    const [juego] = await listarJuegos({ "id-game-car": id });

    if (!juego) {
      return res.status(404).json({ mensaje: "Juego no encontrado" });
    }

    res.json(juego);
  } catch (error) {
    errorServidor(res, "Error al consultar el juego", error);
  }
});

// Crea un juego. Si el body trae `tracks`, `features` o `cars`, se vinculan
// en la misma transacción; si algo falla, no queda nada a medias.
router.post("/", async (req, res) => {
  const cuerpo = req.body ?? {};
  const faltantes = camposFaltantes(cuerpo, CAMPOS_OBLIGATORIOS);

  if (faltantes.length > 0) {
    return res.status(400).json({
      mensaje: `Faltan campos obligatorios del juego: ${faltantes.join(", ")}`,
    });
  }

  const pistas = normalizarIds(cuerpo.tracks, "Tracks-id");
  const caracteristicas = normalizarIds(cuerpo.features, "Features-id");
  const coches = normalizarCoches(cuerpo.cars);

  const idCategoria =
    cuerpo["Categori-id"] === undefined ||
    cuerpo["Categori-id"] === null ||
    cuerpo["Categori-id"] === ""
      ? null
      : Number(cuerpo["Categori-id"]);

  const errorCategoria = await validarCategoria(cuerpo["Categori-id"]);
  const errorPistas = await validarPistas(pistas);
  const errorCaracteristicas = await validarCaracteristicas(caracteristicas);
  const errorCoches = await validarCoches(coches);
  const primerError =
    errorCategoria ?? errorPistas ?? errorCaracteristicas ?? errorCoches;

  if (primerError) {
    return res.status(400).json({ mensaje: primerError });
  }

  try {
    const id = await AppDataSource.transaction(async (manager) => {
      const idJuego = await siguienteId(manager, Game, "id-game-car");

      await manager.save(
        manager.create(Game, {
          "id-game-car": idJuego,
          Title: cuerpo.Title,
          Desc: cuerpo.Desc ?? null,
          Relace_date: cuerpo.Relace_date,
          Price: cuerpo.Price,
          Developer: cuerpo.Developer,
          Publisher: cuerpo.Publisher,
          Rating: cuerpo.Rating,
          Platform: cuerpo.Platform,
          Game_mode: cuerpo.Game_mode,
          "Categori-id": idCategoria,
          "Image-fondo": cuerpo["Image-fondo"] ?? null,
          "Image-portada": cuerpo["Image-portada"] ?? null,
          "Image-contenido": cuerpo["Image-contenido"] ?? null,
        }),
      );

      await guardarPistas(manager, idJuego, pistas, true);
      await guardarCaracteristicas(manager, idJuego, caracteristicas, true);
      await guardarCoches(manager, idJuego, coches, true);

      return idJuego;
    });

    res.status(201).json({
      "id-game-car": id,
      mensaje: "Juego creado",
      tracks: pistas.length,
      features: caracteristicas.length,
      cars: coches.length,
    });
  } catch (error) {
    errorServidor(res, "Error al crear el juego", error);
  }
});

// Actualiza un juego. Si el body trae `tracks`, `features` o `cars`, se
// reemplazan los vínculos activos dentro de la misma transacción.
router.put("/:id", async (req, res) => {
  const id = idValido(req.params.id);

  if (id === null) {
    return res.status(400).json({ mensaje: "El id debe ser un numero entero" });
  }

  const cuerpo = req.body ?? {};
  const faltantes = camposFaltantes(cuerpo, CAMPOS_OBLIGATORIOS);

  if (faltantes.length > 0) {
    return res.status(400).json({
      mensaje: `Faltan campos obligatorios del juego: ${faltantes.join(", ")}`,
    });
  }

  const pistas = normalizarIds(cuerpo.tracks, "Tracks-id");
  const caracteristicas = normalizarIds(cuerpo.features, "Features-id");
  const coches = normalizarCoches(cuerpo.cars);

  const idCategoria =
    cuerpo["Categori-id"] === undefined ||
    cuerpo["Categori-id"] === null ||
    cuerpo["Categori-id"] === ""
      ? null
      : Number(cuerpo["Categori-id"]);

  const errorCategoria = await validarCategoria(cuerpo["Categori-id"]);
  const errorPistas = await validarPistas(pistas);
  const errorCaracteristicas = await validarCaracteristicas(caracteristicas);
  const errorCoches = await validarCoches(coches);
  const primerError =
    errorCategoria ?? errorPistas ?? errorCaracteristicas ?? errorCoches;

  if (primerError) {
    return res.status(400).json({ mensaje: primerError });
  }

  try {
    const juego = await repositorio().findOneBy({ "id-game-car": id });

    if (!juego) {
      return res.status(404).json({ mensaje: "Juego no encontrado" });
    }

    await AppDataSource.transaction(async (manager) => {
      await manager.update(Game, id, {
        Title: cuerpo.Title,
        Desc: cuerpo.Desc ?? null,
        Relace_date: cuerpo.Relace_date,
        Price: cuerpo.Price,
        Developer: cuerpo.Developer,
        Publisher: cuerpo.Publisher,
        Rating: cuerpo.Rating,
        Platform: cuerpo.Platform,
        Game_mode: cuerpo.Game_mode,
        "Categori-id": idCategoria,
        "Image-fondo": cuerpo["Image-fondo"] ?? null,
        "Image-portada": cuerpo["Image-portada"] ?? null,
        "Image-contenido": cuerpo["Image-contenido"] ?? null,
      });

      if (Array.isArray(cuerpo.tracks)) {
        await guardarPistas(manager, id, pistas, true);
      }

      if (Array.isArray(cuerpo.features)) {
        await guardarCaracteristicas(manager, id, caracteristicas, true);
      }

      if (cuerpo.cars !== undefined) {
        await guardarCoches(manager, id, coches, true);
      }
    });

    res.json({ "id-game-car": id, mensaje: "Juego actualizado" });
  } catch (error) {
    errorServidor(res, "Error al actualizar el juego", error);
  }
});

// Borrado lógico de un juego. Las pistas, características y autos quedan
// intactos; dejan de mostrarse porque el juego ya no está activo y vuelven
// a aparecer si el juego se restaura.
router.delete("/:id", async (req, res) => {
  const id = idValido(req.params.id);

  if (id === null) {
    return res.status(400).json({ mensaje: "El id debe ser un numero entero" });
  }

  try {
    const resultado = await repositorio().update(
      { "id-game-car": id, "Deleted-at": IsNull() },
      { "Deleted-at": new Date() },
    );

    if (resultado.affected === 0) {
      return res.status(404).json({
        mensaje: "Juego no encontrado o eliminado antes",
      });
    }

    res.json({
      "id-game-car": id,
      mensaje: "Juego eliminado logicamente",
    });
  } catch (error) {
    errorServidor(res, "Error al eliminar el juego", error);
  }
});

// Restaura un juego eliminado. Sus relaciones siguen intactas.
router.patch("/:id/restaurar", async (req, res) => {
  const id = idValido(req.params.id);

  if (id === null) {
    return res.status(400).json({ mensaje: "El id debe ser un numero entero" });
  }

  try {
    const resultado = await repositorio().update(
      { "id-game-car": id, "Deleted-at": Not(IsNull()) },
      { "Deleted-at": null },
    );

    if (resultado.affected === 0) {
      return res.status(404).json({
        mensaje: "Juego no encontrado o ya estaba activo",
      });
    }

    res.json({ "id-game-car": id, mensaje: "Juego restaurado" });
  } catch (error) {
    errorServidor(res, "Error al restaurar el juego", error);
  }
});

export default router;
