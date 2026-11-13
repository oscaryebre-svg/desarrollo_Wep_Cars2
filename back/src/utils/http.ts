import type { Response } from "express";
import type { EntityManager, EntityTarget, ObjectLiteral } from "typeorm";

// Misma forma que PickKeysByType<T, number> de TypeORM: solo claves numéricas.
type ClaveNumerica<T> = string &
  keyof {
    [P in keyof T as T[P] extends number ? P : never]: T[P];
  };

// Las tablas de Car_2 no usan AUTO_INCREMENT: la llave se calcula con
// MAX(columna) + 1 dentro de la misma transacción que hace el INSERT.
// Se usa el repositorio de TypeORM para no escribir SQL directo.
export async function siguienteId<T extends ObjectLiteral>(
  manager: EntityManager,
  entidad: EntityTarget<T>,
  columna: ClaveNumerica<T>,
): Promise<number> {
  const maximo = await manager.getRepository(entidad).maximum(columna);

  return Number(maximo ?? 0) + 1;
}

// Devuelve los campos obligatorios que no llegaron en el body.
export function camposFaltantes(
  cuerpo: Record<string, unknown> | undefined,
  obligatorios: string[],
): string[] {
  const datos = cuerpo ?? {};

  return obligatorios.filter((campo) => {
    const valor = datos[campo];

    return (
      valor === undefined ||
      valor === null ||
      (typeof valor === "string" && valor.trim() === "")
    );
  });
}

// Responde un 500 con el mismo formato para todas las rutas. El detalle
// técnico queda en la consola del servidor, no en la respuesta al cliente.
export function errorServidor(
  res: Response,
  mensaje: string,
  error: unknown,
): void {
  console.error(`${mensaje}:`, error);

  const codigo = (error as { code?: string } | null)?.code;

  res.status(500).json({ mensaje, codigo });
}

// Valida un id numérico (positivo) que llega por la URL.
export function idValido(valor: string): number | null {
  const id = Number(valor);

  return Number.isInteger(id) && id > 0 ? id : null;
}

// Las búsquedas reciben el criterio en el body JSON: { "q": "texto" }.
// Devuelve el texto ya recortado o null si no vino o está vacío.
export function textoBusqueda(cuerpo: unknown): string | null {
  const q = (cuerpo as { q?: unknown } | null | undefined)?.q;

  if (typeof q !== "string") {
    return null;
  }

  const texto = q.trim();

  return texto === "" ? null : texto;
}
