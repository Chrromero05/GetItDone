export {}

declare global {
  interface Window {
    getItDone: {
      notify: (title: string, body: string) => void
    }
  }
}
