// Loads the .env file from the main project folder.
process.loadEnvFile(new URL('../../.env', import.meta.url));

export function env(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is missing from the .env file`);
  }
  return value;
}
