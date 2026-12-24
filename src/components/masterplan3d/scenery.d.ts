import type * as THREE from 'three';
export declare const SPOTS: { id: string; name: string; at: [number, number]; img: string[] }[];
export declare function buildSurroundings(scene: THREE.Scene, layout: unknown, renderer: THREE.WebGLRenderer): THREE.Mesh;
