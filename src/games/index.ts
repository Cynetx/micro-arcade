import type { GameId } from '../core/games';
import type { GameContext, MiniGame } from '../core/types';
import { EchoGame } from './echo';
import { KabobGame } from './kabob';
import { SumoGame } from './sumo';
import { TornadoGame } from './tornado';
import { WoollyGame } from './woolly';

export function createGame(id: GameId, ctx: GameContext): MiniGame {
  switch (id) {
    case 'kabob':
      return new KabobGame(ctx);
    case 'tornado':
      return new TornadoGame(ctx);
    case 'sumo':
      return new SumoGame(ctx);
    case 'echo':
      return new EchoGame(ctx);
    case 'woolly':
      return new WoollyGame(ctx);
  }
}
