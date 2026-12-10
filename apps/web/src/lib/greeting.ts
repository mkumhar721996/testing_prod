export function greeting(name?: string): string {
  const who = name?.trim();
  return who ? `Hello, ${who}!` : "Hello, world!";
}
