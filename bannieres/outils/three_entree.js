// Paquet three.js du jeu (r160, reproduit à l’identique le 18/12) : dans un dossier avec node_modules/three 0.160 : esbuild three_entree.js --bundle --format=iife --global-name=THREE --minify --outfile=jeu/lib/three.js
export * from 'three';
export {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
export {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as BGU from 'three/addons/utils/BufferGeometryUtils.js';
export {BGU};
export {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
