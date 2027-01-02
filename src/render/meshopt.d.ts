/** The plain JavaScript decoder of meshoptimizer (MIT, Arseny Kapoulkine), copied here because the package does not export it. */
export const MeshoptDecoder: { supported: boolean; ready: Promise<void>; decodeGltfBuffer(target: Uint8Array, count: number, size: number, source: Uint8Array, mode: string, filter?: string): void }
