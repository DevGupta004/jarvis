export abstract class BasePlugin {
  abstract readonly name: string;
  abstract readonly description: string;

  abstract run(args: Record<string, unknown>): Promise<string>;
}
