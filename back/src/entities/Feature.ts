import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryColumn,
  OneToMany,
  UpdateDateColumn,
} from "typeorm";

import { GameFeature } from "./GameFeature";

// Catálogo de características reutilizables (HDR, mundo abierto, etc.).
// Ya no guarda el juego: la relación vive en GAME-FEATURES.
@Entity("FEATURES")
export class Feature {
  @PrimaryColumn({ name: "Features-id", type: "int" })
  "Features-id": number;

  @Column({ name: "Feature-name", type: "varchar", length: 100 })
  "Feature-name": string;

  @Column({
    name: "Feature-value",
    type: "varchar",
    length: 250,
    nullable: true,
  })
  "Feature-value": string | null;

  @CreateDateColumn({ name: "Create-at", type: "timestamp" })
  "Create-at": Date;

  @UpdateDateColumn({ name: "Updated-at", type: "timestamp" })
  "Updated-at": Date;

  @Column({ name: "Deleted-at", type: "timestamp", nullable: true })
  "Deleted-at": Date | null;

  @Column({ name: "Created-by", type: "varchar", length: 250, nullable: true })
  "Created-by": string | null;

  @Column({ name: "Updated-by", type: "varchar", length: 250, nullable: true })
  "Updated-by": string | null;

  @OneToMany(() => GameFeature, (enlace) => enlace.caracteristica)
  gameFeatures: GameFeature[];
}
