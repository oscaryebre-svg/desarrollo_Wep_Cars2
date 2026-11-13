import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from "typeorm";

import { Feature } from "./Feature";
import { Game } from "./Game";

// Tabla intermedia N:M entre games y FEATURES.
@Entity("GAME-FEATURES")
export class GameFeature {
  @PrimaryGeneratedColumn({ name: "Game-feature-id", type: "int" })
  "Game-feature-id": number;

  @Column({ name: "id-game-car", type: "int" })
  "id-game-car": number;

  @Column({ name: "Features-id", type: "int" })
  "Features-id": number;

  @CreateDateColumn({ name: "Create-at", type: "timestamp" })
  "Create-at": Date;

  @Column({ name: "Deleted-at", type: "timestamp", nullable: true })
  "Deleted-at": Date | null;

  @ManyToOne(() => Game, (juego) => juego.gameFeatures, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "id-game-car" })
  juego: Game;

  @ManyToOne(() => Feature, (caracteristica) => caracteristica.gameFeatures, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "Features-id" })
  caracteristica: Feature;
}
