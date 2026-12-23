import { createMigrationDataSource } from './data-source';

async function main(): Promise<void> {
  const dataSource = createMigrationDataSource();
  await dataSource.initialize();
  try {
    const applied = await dataSource.runMigrations({ transaction: 'all' });
    process.stdout.write(`Applied ${applied.length} migration(s).\n`);
  } finally {
    await dataSource.destroy();
  }
}

void main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : 'Migration failed';
  process.stderr.write(`${message}\n`);
  process.exitCode = 1;
});
