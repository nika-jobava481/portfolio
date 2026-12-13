import { Orbit } from './orbit';
import { Grapple } from './grapple';
import { Lumen } from './lumen';
import { Replay } from './replay';
import { Beacon } from './beacon';
import { Fission } from './fission';
import { Polar } from './polar';

/** Every game on the console, in home-screen order. */
export const createGames = () => [new Orbit(), new Grapple(), new Lumen(), new Replay(), new Beacon(), new Fission(), new Polar()];
