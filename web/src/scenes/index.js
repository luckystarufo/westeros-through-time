// The registry of event animations: one module per event type (the file name is the type id). To add a type, see CONTRIBUTING.md
// (tools/new.py event-type <id> does this for you).
import battle from "./battle.js";
import naval from "./naval.js";
import dragonfire from "./dragonfire.js";
import wildfire from "./wildfire.js";
import massacre from "./massacre.js";
import undead from "./undead.js";
import ceremony from "./ceremony.js";
import assassination from "./assassination.js";
import ritual from "./ritual.js";
import voyage from "./voyage.js";
import duel from "./duel.js";
import dragon_duel from "./dragon_duel.js";
import siege from "./siege.js";

export const SCENES = { battle, naval, dragonfire, wildfire, massacre, undead, ceremony, assassination, ritual, voyage, duel, dragon_duel, siege };
