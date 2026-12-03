import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('getItDone', {
  notify: (title: string, body: string) => ipcRenderer.send('activity:started', { title, body })
})
