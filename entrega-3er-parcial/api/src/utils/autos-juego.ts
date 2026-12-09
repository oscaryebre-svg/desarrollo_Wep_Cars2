import { EntityManager, In, IsNull } from "typeorm";
import { GameCar } from "../entities/GameCar";

export type DatosAuto = Pick<GameCar,
  "Car-id" | "max-speed" | "Aceleration" | "handling" | "Rarity" | "Unlockable"
>;

function decimalValido(valor: unknown, maximo: number) {
  return valor == null || (
    (typeof valor === "number" || typeof valor === "string") &&
    /^\d+(\.\d{1,2})?$/.test(String(valor)) && Number(valor) <= maximo
  );
}

export function autosValidos(autos: unknown): autos is DatosAuto[] {
  if (!Array.isArray(autos)) return false;
  const ids = new Set<number>();
  for (const auto of autos) {
    const id = auto?.["Car-id"];
    if (!Number.isInteger(id) || id <= 0 || ids.has(id)) return false;
    if (!decimalValido(auto["max-speed"], 9999.99) ||
        !decimalValido(auto.Aceleration, 99.99) ||
        !decimalValido(auto.handling, 99.99)) return false;
    if (auto.Rarity != null && (typeof auto.Rarity !== "string" || auto.Rarity.length > 50)) return false;
    if (auto.Unlockable != null && typeof auto.Unlockable !== "boolean") return false;
    ids.add(id);
  }
  return true;
}

// La llave única es (juego, auto). Si el enlace existía, se reutiliza.
export async function guardarAutos(manager: EntityManager, juego: number, autos: DatosAuto[]) {
  const repo = manager.getRepository(GameCar);
  const anteriores = await repo.findBy({ "id-game-car": juego });
  const elegidos = new Set(autos.map(auto => auto["Car-id"]));
  const bajas = anteriores.filter(enlace => !enlace["Deleted-at"] && !elegidos.has(enlace["Car-id"]));
  if (bajas.length) {
    await repo.update({ "Game-car-id": In(bajas.map(enlace => enlace["Game-car-id"])), "Deleted-at": IsNull() },
      { "Deleted-at": new Date() });
  }
  for (const auto of autos) {
    const anterior = anteriores.find(enlace => enlace["Car-id"] === auto["Car-id"]);
    await repo.save(repo.create({
      ...anterior, "id-game-car": juego, "Car-id": auto["Car-id"], "Deleted-at": null,
      "max-speed": auto["max-speed"] ?? null, Aceleration: auto.Aceleration ?? null,
      handling: auto.handling ?? null, Rarity: auto.Rarity ?? null, Unlockable: auto.Unlockable ?? false,
    }));
  }
}
