import { createMigrationDataSource } from './data-source';

async function main(): Promise<void> {
  const dataSource = createMigrationDataSource();
  await dataSource.initialize();
  try {
    await dataSource.undoLastMigration({ transaction: 'all' });
    process.stdout.write('Reverted last migration.\n');
  } finally {
    await dataSource.destroy();
  }
}

void main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : 'Migration revert failed';
  process.stderr.write(`${message}\n`);
  process.exitCode = 1;
});
