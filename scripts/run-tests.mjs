// Enumera test/*.test.mjs e invoca o runner do Node com os arquivos
// explícitos. Necessário porque o glob entre aspas
// (`node --test "test/*.test.mjs"`) só é expandido pelo Node 22+;
// no Node 20 o runner procura um arquivo literal com esse nome e falha.
// Sem dependência de shell, funciona em Node 20/22 e no Windows.
import { readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const testDir = join(root, "test");
const files = readdirSync(testDir)
  .filter((name) => name.endsWith(".test.mjs"))
  .sort()
  .map((name) => join(testDir, name));

if (files.length === 0) {
  console.error("run-tests: nenhum arquivo test/*.test.mjs encontrado");
  process.exit(1);
}

const result = spawnSync(process.execPath, ["--test", ...files], {
  stdio: "inherit",
  cwd: root,
});

if (result.error) {
  console.error(`run-tests: falha ao iniciar o runner: ${result.error.message}`);
  process.exit(1);
}
process.exit(result.status ?? 1);
