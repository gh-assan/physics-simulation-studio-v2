export interface IFileSystemService {
  readdirSync(path: string): string[];
  readFileSync(path: string, encoding: string): string;
  existsSync(path: string): boolean;
  join(...paths: string[]): string;
  resolve(...paths: string[]): string;
}
