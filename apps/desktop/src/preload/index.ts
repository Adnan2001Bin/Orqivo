// Sandboxed preload (CommonJS). The typed IPC bridge to the Local Core arrives in chunk C16.
import { contextBridge } from 'electron';

contextBridge.exposeInMainWorld('orqivo', { isElectron: true });
