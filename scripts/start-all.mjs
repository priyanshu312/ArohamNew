import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const services = [
  { name: "backend", color: "\x1b[36m", cwd: path.join(rootDir, "backend"), cmd: "npm start" },
  { name: "web", color: "\x1b[32m", cwd: path.join(rootDir, "apps", "web"), cmd: "npm run dev" },
];

const reset = "\x1b[0m";
const children = [];

function pipeWithPrefix(stream, prefix, target) {
  let buffer = "";
  stream.on("data", (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (line.trim() !== "") target.write(`${prefix} ${line}\n`);
    }
  });
  stream.on("end", () => {
    if (buffer.trim() !== "") target.write(`${prefix} ${buffer}\n`);
  });
}

for (const svc of services) {
  const child = spawn(svc.cmd, {
    cwd: svc.cwd,
    shell: true,
    stdio: ["ignore", "pipe", "pipe"],
    env: process.env,
  });
  const prefix = `${svc.color}[${svc.name}]${reset}`;
  pipeWithPrefix(child.stdout, prefix, process.stdout);
  pipeWithPrefix(child.stderr, prefix, process.stderr);
  child.on("exit", (code) => {
    console.log(`${prefix} exited with code ${code ?? 0}`);
  });
  children.push(child);
}

function shutdown() {
  for (const child of children) {
    if (!child.killed) {
      child.kill("SIGTERM");
    }
  }
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
