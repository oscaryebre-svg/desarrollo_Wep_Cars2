import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from "typeorm";

import { Game } from "./Game";
import { Track } from "./Track";

// Tabla intermedia N:M entre games y TRACKS. Es una entidad propia porque
// además del vínculo guarda su propio borrado lógico.
@Entity("GAME-TRACKS")
export class GameTrack {
  @PrimaryGeneratedColumn({ name: "Game-track-id", type: "int" })
  "Game-track-id": number;

  @Column({ name: "id-game-car", type: "int" })
  "id-game-car": number;

  @Column({ name: "Tracks-id", type: "int" })
  "Tracks-id": number;

  @CreateDateColumn({ name: "Create-at", type: "timestamp" })
  "Create-at": Date;

  @Column({ name: "Deleted-at", type: "timestamp", nullable: true })
  "Deleted-at": Date | null;

  @ManyToOne(() => Game, (juego) => juego.gameTracks, { onDelete: "CASCADE" })
  @JoinColumn({ name: "id-game-car" })
  juego: Game;

  @ManyToOne(() => Track, (pista) => pista.gameTracks, { onDelete: "CASCADE" })
  @JoinColumn({ name: "Tracks-id" })
  pista: Track;
}
