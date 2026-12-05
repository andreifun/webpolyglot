// The two `next/headers` functions `webpolyglot/next` uses, so the package
// needs no Next.js install to build. Apps bring their own Next.js.
declare module 'next/headers' {
  export function headers(): Promise<{ get(name: string): string | null }>;
  export function cookies(): Promise<{
    set(name: string, value: string, options?: { path?: string; maxAge?: number; sameSite?: 'lax' | 'strict' | 'none' }): void;
  }>;
}
