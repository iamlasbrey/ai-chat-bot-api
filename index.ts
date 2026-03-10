import concurrently from 'concurrently';

concurrently([
   {
      command: 'bun run dev',
      name: 'SERVER',
      cwd: 'packages/server',
      prefixColor: 'cyan',
   },
   {
      command: 'bun run dev',
      name: 'CLIENT',
      cwd: 'packages/client',
      prefixColor: 'magenta',
   },
]);
